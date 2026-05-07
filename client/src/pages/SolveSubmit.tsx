import { useState, useMemo, useEffect } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { modelApi, presetApi, solverApi, taskApi } from "@/lib/api";
import { formatModelData } from "@/lib/formatter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Play,
  FileCode2,
  Cpu,
  SlidersHorizontal,
  ArrowRight,
  Loader2,
  Upload,
} from "lucide-react";

export default function SolveSubmit() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [taskName, setTaskName] = useState("");
  const [problemType, setProblemType] = useState<"LP" | "MIP" | "IP">("LP");
  const [solver, setSolver] = useState("cbc");
  const [inputFormat, setInputFormat] = useState<"json" | "lp">("json");
  const [modelData, setModelData] = useState("");
  const [selectedModelId, setSelectedModelId] = useState<string>("");
  const [selectedPresetId, setSelectedPresetId] = useState<string>("");

  useEffect(() => {
    const stored = sessionStorage.getItem("or_example_model");
    if (stored) {
      try {
        const example = JSON.parse(stored);
        setTaskName(example.name || "");
        setProblemType(example.problemType || "LP");
        setInputFormat(example.inputFormat || "json");
        setModelData(example.modelData || "");
        sessionStorage.removeItem("or_example_model");
      } catch {}
    }
  }, []);

  const { data: models } = useQuery({
    queryKey: ["models"],
    queryFn: modelApi.list,
    enabled: !!user,
  });

  const { data: presets } = useQuery({
    queryKey: ["presets"],
    queryFn: presetApi.list,
    enabled: !!user,
  });

  const { data: solvers } = useQuery({
    queryKey: ["solvers"],
    queryFn: solverApi.list,
  });

  const submitMutation = useMutation({
    mutationFn: taskApi.submit,
    onSuccess: (data) => {
      toast.success("求解任务已提交");
      setTimeout(() => {
        setLocation(`/tasks/${data.id}`);
      }, 1000);
    },
    onError: (err: any) => toast.error(`提交失败: ${err.response?.data?.detail || err.message}`),
  });

  function handleModelSelect(modelId: string) {
    setSelectedModelId(modelId);
    if (modelId && models) {
      const model = models.find((m: any) => String(m.id) === modelId);
      if (model) {
        setModelData(model.model_data);
        setProblemType(model.problem_type as any);
        setInputFormat(model.input_format as any);
        if (!taskName) setTaskName(model.name);
      }
    }
  }

  function getPresetParams(): string | undefined {
    if (!selectedPresetId || !presets) return undefined;
    const preset = presets.find((p: any) => String(p.id) === selectedPresetId);
    return preset?.parameters;
  }

  function handleSubmit() {
    if (!taskName.trim()) {
      toast.error("请输入任务名称");
      return;
    }
    if (!modelData.trim()) {
      toast.error("请输入或选择模型数据");
      return;
    }
    if (inputFormat === "json") {
      try {
        JSON.parse(modelData);
      } catch {
        toast.error("JSON格式无效，请检查模型数据");
        return;
      }
    }

    submitMutation.mutate({
      name: taskName,
      problem_type: problemType,
      solver,
      model_data: modelData,
      input_format: inputFormat,
      parameters: getPresetParams(),
      model_id: selectedModelId ? parseInt(selectedModelId) : undefined,
    });
  }

  const availableSolvers = solvers?.filter((s: any) => s.available) ?? [];

  function handleFileImport(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    const ext = file.name.split(".").pop()?.toLowerCase();
    if (ext !== "mps" && ext !== "lp") {
      toast.error("仅支持导入.mps和.lp格式的文件");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      if (ext === "lp") {
        const jsonModel = parseLpToJson(content);
        setModelData(JSON.stringify(jsonModel, null, 2));
        setInputFormat("json");
        
        const hasIntegerOrBinary = jsonModel.variables.some((v: any) => v.type === "integer" || v.type === "binary");
        if (hasIntegerOrBinary && problemType === "LP") {
          setProblemType("MIP");
        }
        
        toast.success("LP文件已成功转换为JSON格式");
      } else if (ext === "mps") {
        const jsonModel = parseMpsToJson(content);
        setModelData(JSON.stringify(jsonModel, null, 2));
        setInputFormat("json");
        
        const hasIntegerOrBinary = jsonModel.variables.some((v: any) => v.type === "integer" || v.type === "binary");
        if (hasIntegerOrBinary && problemType === "LP") {
          setProblemType("MIP");
        }
        
        toast.success("MPS文件已成功转换为JSON格式");
      }
    };
    reader.onerror = () => {
      toast.error("文件读取失败");
    };
    reader.readAsText(file);
  }

  function parseLpToJson(lpContent: string): any {
    const lines = lpContent.split("\n").map(line => line.trim()).filter(line => line && !line.startsWith("#"));
    
    let sense = "maximize";
    const objective: Record<string, number> = {};
    const constraints: any[] = [];
    const variables: any[] = [];
    const variableBounds: Record<string, { lb: number | null; ub: number | null }> = {};
    const integerVars: Set<string> = new Set();
    const binaryVars: Set<string> = new Set();
    
    let section = "";
    let currentConstraint: any = null;
    
    for (const line of lines) {
      if (line.startsWith("Maximize") || line.startsWith("maximize") || line === "max") {
        sense = "maximize";
        section = "objective";
      } else if (line.startsWith("Minimize") || line.startsWith("minimize") || line === "min") {
        sense = "minimize";
        section = "objective";
      } else if (line.startsWith("Subject To") || line.startsWith("subject to") || line === "st") {
        section = "constraints";
      } else if (line.startsWith("Bounds") || line.startsWith("bounds")) {
        section = "bounds";
      } else if (line.startsWith("Generals") || line.startsWith("generals") || line === "gen") {
        section = "generals";
      } else if (line.startsWith("Binaries") || line.startsWith("binaries") || line === "bin") {
        section = "binaries";
      } else if (line.startsWith("End") || line.startsWith("end")) {
        break;
      } else if (section === "objective") {
        const match = line.match(/^\s*(\w+)\s*:\s*(.*)/);
        if (match) {
          const expr = match[2];
          const terms = parseExpression(expr);
          Object.assign(objective, terms);
        } else {
          // Handle case where there's no objective name, just expression
          const terms = parseExpression(line);
          Object.assign(objective, terms);
        }
      } else if (section === "constraints") {
        if (line.includes(":")) {
          if (currentConstraint) {
            constraints.push(currentConstraint);
          }
          const [name, rest] = line.split(":", 2);
          currentConstraint = {
            name: name.trim(),
            coefficients: {} as Record<string, number>,
            sense: "<=" as "<=" | ">=" | "==",
            rhs: 0
          };
          if (rest && rest.trim()) {
            parseConstraintPart(rest.trim(), currentConstraint);
          }
        } else if (currentConstraint) {
          parseConstraintPart(line, currentConstraint);
        }
      } else if (section === "bounds") {
        parseBounds(line, variableBounds);
      } else if (section === "generals") {
        const vars = line.trim().split(/\s+/);
        vars.forEach(v => integerVars.add(v));
      } else if (section === "binaries") {
        const vars = line.trim().split(/\s+/);
        vars.forEach(v => binaryVars.add(v));
      }
    }
    
    if (currentConstraint) {
      constraints.push(currentConstraint);
    }
    
    const allVars = new Set<string>();
    Object.keys(objective).forEach(v => allVars.add(v));
    constraints.forEach(c => Object.keys(c.coefficients).forEach(v => allVars.add(v)));
    
    allVars.forEach(name => {
      const bounds = variableBounds[name] || { lb: null, ub: null };
      let type = "continuous";
      if (binaryVars.has(name)) {
        type = "binary";
        // For binary variables, ensure bounds are [0, 1]
        if (bounds.lb === null) bounds.lb = 0;
        if (bounds.ub === null) bounds.ub = 1;
      } else if (integerVars.has(name)) {
        type = "integer";
      }
      variables.push({
        name,
        type,
        lower_bound: bounds.lb,
        upper_bound: bounds.ub
      });
    });
    
    return {
      objective: { sense, coefficients: objective },
      variables,
      constraints
    };
  }

  function parseExpression(expr: string): Record<string, number> {
    const terms: Record<string, number> = {};
    // Handle HiGHS format: "+1 CMAX -1 X12 +100 Z121"
    const tokens = expr.match(/(?:[+\-]\d+(?:\.\d*)?|\d+(?:\.\d*)?[+\-]?|[a-zA-Z_]\w*)/g) || [];
    
    let i = 0;
    while (i < tokens.length) {
      const token = tokens[i].trim();
      
      // Check if this is a coefficient (starts with + or - followed by digits)
      if (token.match(/^[+\-]\d/)) {
        const coeff = parseFloat(token);
        // Look for variable name in next token
        if (i + 1 < tokens.length && tokens[i + 1].match(/^[a-zA-Z_]\w*$/)) {
          const varName = tokens[i + 1];
          terms[varName] = (terms[varName] || 0) + coeff;
          i += 2;
        } else {
          i++;
        }
      } 
      // Check if this is a variable name (starts with letter or underscore)
      else if (token.match(/^[a-zA-Z_]\w*$/)) {
        // Variable with implicit coefficient +1
        terms[token] = (terms[token] || 0) + 1;
        i++;
      }
      // Check if this is a number without sign (implicit +)
      else if (token.match(/^\d/)) {
        const coeff = parseFloat(token);
        if (i + 1 < tokens.length && tokens[i + 1].match(/^[a-zA-Z_]\w*$/)) {
          const varName = tokens[i + 1];
          terms[varName] = (terms[varName] || 0) + coeff;
          i += 2;
        } else {
          i++;
        }
      } else {
        i++;
      }
    }
    
    return terms;
  }

  function parseConstraintPart(part: string, constraint: any) {
    if (part.includes("<=") || part.includes(">=") || part.includes("=")) {
      let senseSymbol = "<=";
      let rhsStr = "";
      
      if (part.includes("<=")) {
        [part, rhsStr] = part.split("<=");
        senseSymbol = "<=";
      } else if (part.includes(">=")) {
        [part, rhsStr] = part.split(">=");
        senseSymbol = ">=";
      } else if (part.includes("=")) {
        const idx = part.indexOf("=");
        if (part[idx - 1] !== "<" && part[idx - 1] !== ">") {
          [part, rhsStr] = part.split("=");
          senseSymbol = "==";
        }
      }
      
      constraint.sense = senseSymbol as "<=" | ">=" | "==";
      // Handle +97, -1, etc. by removing leading +
      rhsStr = rhsStr.trim();
      if (rhsStr.startsWith('+')) {
        rhsStr = rhsStr.substring(1);
      }
      constraint.rhs = parseFloat(rhsStr);
    }
    
    const terms = parseExpression(part);
    Object.assign(constraint.coefficients, terms);
  }

  function parseBounds(line: string, variableBounds: Record<string, { lb: number | null; ub: number | null }>) {
    const parts = line.split(/\s+/).filter(p => p);
    if (parts.length >= 2) {
      let varName = "";
      let lb: number | null = null;
      let ub: number | null = null;
      
      if (parts.includes("<=")) {
        const idx = parts.indexOf("<=");
        if (idx === 1) {
          // Format: VAR <= VALUE
          varName = parts[0];
          ub = parseFloat(parts[2]);
        } else if (idx === 2) {
          // Format: LB <= VAR <= UB
          lb = parseFloat(parts[0]);
          varName = parts[1];
          ub = parseFloat(parts[3]);
        }
      } else if (parts.includes(">=")) {
        const idx = parts.indexOf(">=");
        if (idx === 1) {
          // Format: VAR >= VALUE  
          varName = parts[0];
          lb = parseFloat(parts[2]);
        } else if (idx === 0) {
          // Format: VALUE >= VAR (unusual but possible)
          lb = parseFloat(parts[1]);
          varName = parts[2];
        }
      } else if (parts[0].toLowerCase() === "inf") {
        varName = parts[1];
        ub = null;
      } else if (parts[1].toLowerCase() === "inf") {
        varName = parts[0];
        lb = null;
      } else {
        varName = parts[0];
      }
      
      if (varName) {
        if (!variableBounds[varName]) {
          variableBounds[varName] = { lb: null, ub: null };
        }
        if (lb !== null) variableBounds[varName].lb = lb;
        if (ub !== null) variableBounds[varName].ub = ub;
      }
    }
  }

  function parseMpsToJson(mpsContent: string): any {
    const lines = mpsContent.split("\n").map(line => line.trim()).filter(line => line && !line.startsWith("*"));
    
    let sense = "minimize";
    const objective: Record<string, number> = {};
    const constraints: Record<string, { coefficients: Record<string, number>; sense: "<=" | ">=" | "=="; rhs: number }> = {};
    const variableBounds: Record<string, { lb: number | null; ub: number | null; type: string }> = {};
    
    let section = "";
    let objectiveRowName: string | null = null;
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      
      if (line === "NAME") {
        continue;
      } else if (line === "OBJSENSE") {
        section = "objsense";
      } else if (line === "ROWS") {
        section = "rows";
      } else if (line === "COLUMNS") {
        section = "columns";
      } else if (line === "RHS") {
        section = "rhs";
      } else if (line === "BOUNDS") {
        section = "bounds";
      } else if (line === "ENDATA") {
        break;
      } else if (section === "objsense") {
        const parts = line.split(/\s+/).filter(p => p);
        if (parts.length > 0) {
          if (parts[0].toUpperCase() === "MAX" || parts[0].toUpperCase() === "MAXIMIZE") {
            sense = "maximize";
          } else if (parts[0].toUpperCase() === "MIN" || parts[0].toUpperCase() === "MINIMIZE") {
            sense = "minimize";
          }
        }
      } else if (section === "rows") {
        const parts = line.split(/\s+/).filter(p => p);
        if (parts.length >= 2) {
          const rowType = parts[0];
          const rowName = parts[1];
          
          if (rowType === "N") {
            sense = "minimize";
            objectiveRowName = rowName;
          } else if (rowType === "MAX") {
            sense = "maximize";
            objectiveRowName = rowName;
          } else if (rowType === "E") {
            constraints[rowName] = { coefficients: {}, sense: "==", rhs: 0 };
          } else if (rowType === "L") {
            constraints[rowName] = { coefficients: {}, sense: "<=", rhs: 0 };
          } else if (rowType === "G") {
            constraints[rowName] = { coefficients: {}, sense: ">=", rhs: 0 };
          }
        }
      } else if (section === "columns") {
        const parts = line.split(/\s+/).filter(p => p);
        if (parts.length >= 3) {
          const varName = parts[0];
          if (varName.startsWith("MARK") || varName.startsWith("MARKER")) {
            continue;
          }
          for (let j = 1; j < parts.length; j += 2) {
            const rowName = parts[j];
            if (rowName === "'MARKER'" || rowName.startsWith("MARK")) {
              continue;
            }
            const value = parseFloat(parts[j + 1]);
            
            if (rowName === objectiveRowName || rowName === "OBJ") {
              objective[varName] = (objective[varName] || 0) + value;
            } else if (constraints[rowName]) {
              constraints[rowName].coefficients[varName] = (constraints[rowName].coefficients[varName] || 0) + value;
            }
          }
        }
      } else if (section === "rhs") {
        const parts = line.split(/\s+/).filter(p => p);
        if (parts.length >= 3) {
          for (let j = 1; j < parts.length; j += 2) {
            const rowName = parts[j];
            const value = parseFloat(parts[j + 1]);
            if (constraints[rowName]) {
              constraints[rowName].rhs = value;
            }
          }
        }
      } else if (section === "bounds") {
        const parts = line.split(/\s+/).filter(p => p);
        if (parts.length >= 2) {
          const boundType = parts[0];
          // For BV and LI types, the variable name is at index 2
          // For LO, UP, FX types, the variable name is at index 1 and value at index 2
          let varName: string;
          let value: number | null = null;
          
          if (boundType === "BV" || boundType === "LI") {
            // BV BND1 VARNAME or LI BND1 VARNAME
            if (parts.length >= 3) {
              varName = parts[2];
            } else {
              continue;
            }
          } else {
            // LO BND1 VARNAME VALUE or UP BND1 VARNAME VALUE or FX BND1 VARNAME VALUE
            if (parts.length >= 4) {
              varName = parts[2];
              value = parseFloat(parts[3]);
            } else if (parts.length >= 3) {
              varName = parts[1];
              value = parseFloat(parts[2]);
            } else {
              continue;
            }
          }
          
          if (!variableBounds[varName]) {
            variableBounds[varName] = { lb: 0, ub: null, type: "continuous" };
          }
          
          if (boundType === "LO") {
            variableBounds[varName].lb = value;
          } else if (boundType === "UP") {
            variableBounds[varName].ub = value;
          } else if (boundType === "FX") {
            variableBounds[varName].lb = value;
            variableBounds[varName].ub = value;
          } else if (boundType === "FR") {
            variableBounds[varName].lb = null;
            variableBounds[varName].ub = null;
          } else if (boundType === "MI") {
            variableBounds[varName].lb = null;
          } else if (boundType === "PL") {
            variableBounds[varName].ub = null;
          } else if (boundType === "BV") {
            variableBounds[varName].lb = 0;
            variableBounds[varName].ub = 1;
            variableBounds[varName].type = "binary";
          } else if (boundType === "LI") {
            variableBounds[varName].type = "integer";
          }
        }
      }
    }
    
    const allVars = new Set<string>();
    Object.keys(objective).forEach(v => allVars.add(v));
    Object.values(constraints).forEach(c => Object.keys(c.coefficients).forEach(v => allVars.add(v)));
    
    const variables = Array.from(allVars).map(name => {
      const bounds = variableBounds[name] || { lb: 0, ub: null, type: "continuous" };
      return {
        name,
        type: bounds.type,
        lower_bound: bounds.lb,
        upper_bound: bounds.ub
      };
    });
    
    const constraintsArray = Object.entries(constraints).map(([name, c]) => ({
      name,
      coefficients: c.coefficients,
      sense: c.sense,
      rhs: c.rhs
    }));
    
    return {
      objective: { sense, coefficients: objective },
      variables,
      constraints: constraintsArray
    };
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">提交求解</h1>
          <p className="text-sm text-muted-foreground mt-1">
            选择模型、求解器和参数，提交优化求解任务
          </p>
        </div>
        <Button
          onClick={handleSubmit}
          disabled={submitMutation.isPending}
          size="lg"
          className="gap-2"
        >
          {submitMutation.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Play className="h-4 w-4" />
          )}
          提交求解
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <Card className="glass-card border-border/50">
            <CardContent className="p-5 space-y-4">
              <div className="space-y-2">
                <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">任务名称</Label>
                <Input
                  value={taskName}
                  onChange={(e) => setTaskName(e.target.value)}
                  placeholder="例如：生产计划优化 - 测试1"
                  className="bg-background/50"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">问题类型</Label>
                  <Select value={problemType} onValueChange={(v) => setProblemType(v as any)}>
                    <SelectTrigger className="bg-background/50">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="LP">LP（线性规划）</SelectItem>
                      <SelectItem value="MIP">MIP（混合整数规划）</SelectItem>
                      <SelectItem value="IP">IP（整数规划）</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">输入格式</Label>
                  <Select value={inputFormat} onValueChange={(v) => setInputFormat(v as any)}>
                    <SelectTrigger className="bg-background/50">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="json">JSON格式</SelectItem>
                      <SelectItem value="lp">LP格式</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card border-border/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Cpu className="h-4 w-4 text-primary" />
                求解器选择
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {(solvers ?? []).map((s: any) => (
                <button
                  key={s.name}
                  onClick={() => s.available && setSolver(s.name)}
                  disabled={!s.available}
                  className={`w-full flex items-center gap-3 p-3 rounded-lg border transition-all text-left ${
                    solver === s.name
                      ? "border-primary/50 bg-primary/5"
                      : s.available
                      ? "border-border/50 hover:bg-accent/50"
                      : "border-border/30 opacity-50 cursor-not-allowed"
                  }`}
                >
                  <div className={`h-8 w-8 rounded-md flex items-center justify-center text-xs font-bold ${
                    solver === s.name ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"
                  }`}>
                    {s.display_name.charAt(0)}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">{s.display_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {s.available ? "可用" : (s.name === "gurobi" || s.name === "copt" ? "需要商业许可证" : "未激活")}
                    </p>
                  </div>
                  {s.available ? (
                    <Badge variant="secondary" className="text-[10px] bg-emerald-500/10 text-emerald-400">
                      可用
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-[10px] text-muted-foreground">
                      未激活
                    </Badge>
                  )}
                </button>
              ))}
            </CardContent>
          </Card>

          <Card className="glass-card border-border/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-primary" />
                参数配置
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">选择参数预设</Label>
                <Select value={selectedPresetId} onValueChange={setSelectedPresetId}>
                  <SelectTrigger className="bg-background/50">
                    <SelectValue placeholder="使用默认参数" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default">默认参数</SelectItem>
                    {(presets ?? []).map((p: any) => (
                      <SelectItem key={p.id} value={String(p.id)}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  可在「参数调优」页面创建和管理参数预设
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="glass-card border-border/50">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <FileCode2 className="h-4 w-4 text-primary" />
                  模型数据
                </CardTitle>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1.5 px-3 py-1.5 h-7 text-xs border border-input rounded-md bg-background hover:bg-accent transition-colors cursor-pointer">
                    <Upload className="h-3 w-3" />
                    导入文件
                    <input
                      type="file"
                      accept=".mps,.lp"
                      onChange={handleFileImport}
                      className="hidden"
                    />
                  </label>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      try {
                        const formatted = formatModelData(modelData, inputFormat);
                        setModelData(formatted);
                        toast.success("格式化成功");
                      } catch (error) {
                        toast.error(`格式化失败: ${(error as Error).message}`);
                      }
                    }}
                    className="h-7 text-xs"
                  >
                    格式化
                  </Button>
                </div>
              </div>
              <CardDescription className="text-xs">
                从已保存模型加载，或直接输入模型数据
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">从已保存模型加载</Label>
                <Select value={selectedModelId} onValueChange={handleModelSelect}>
                  <SelectTrigger className="bg-background/50">
                    <SelectValue placeholder="选择已保存的模型..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">不使用已保存模型</SelectItem>
                    {(models ?? []).map((m: any) => (
                      <SelectItem key={m.id} value={String(m.id)}>
                        <div className="flex items-center gap-2">
                          {m.name}
                          <Badge variant="outline" className="text-[10px] px-1 py-0">{m.problem_type}</Badge>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Textarea
                value={modelData}
                onChange={(e) => setModelData(e.target.value)}
                className="code-editor min-h-[420px] bg-background/50 resize-y font-mono text-[13px] leading-relaxed"
                placeholder={inputFormat === "json" ? "输入JSON格式的模型数据..." : "输入LP格式的模型数据..."}
                spellCheck={false}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

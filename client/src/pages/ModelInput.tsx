import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { modelApi } from "@/lib/api";
import { formatModelData } from "@/lib/formatter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Save,
  FileCode2,
  Trash2,
  Plus,
  FileJson,
  Code,
  Upload,
} from "lucide-react";

const defaultJsonModel = `{
  "objective": {
    "sense": "maximize",
    "coefficients": {
      "x1": 5,
      "x2": 4
    }
  },
  "variables": [
    { "name": "x1", "type": "continuous", "lowerBound": 0 },
    { "name": "x2", "type": "continuous", "lowerBound": 0 }
  ],
  "constraints": [
    { "name": "c1", "coefficients": { "x1": 6, "x2": 4 }, "sense": "<=", "rhs": 24 },
    { "name": "c2", "coefficients": { "x1": 1, "x2": 2 }, "sense": "<=", "rhs": 6 }
  ]
}`;

const defaultLpModel = `Maximize
  obj: 5 x1 + 4 x2
Subject To
  c1: 6 x1 + 4 x2 <= 24
  c2: x1 + 2 x2 <= 6
Bounds
  0 <= x1
  0 <= x2
End`;

export default function ModelInput() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [problemType, setProblemType] = useState<"LP" | "MIP" | "IP">("LP");
  const [inputFormat, setInputFormat] = useState<"json" | "lp">("json");
  const [modelData, setModelData] = useState(defaultJsonModel);
  const [editingId, setEditingId] = useState<number | null>(null);

  const { data: models, isLoading: modelsLoading } = useQuery({
    queryKey: ["models"],
    queryFn: modelApi.list,
    enabled: !!user,
  });

  const createMutation = useMutation({
    mutationFn: modelApi.create,
    onSuccess: () => {
      toast.success("模型已保存");
      queryClient.invalidateQueries({ queryKey: ["models"] });
      resetForm();
    },
    onError: (err: any) => toast.error(`保存失败: ${err.response?.data?.detail || err.message}`),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, ...data }: { id: number; name: string; description?: string; problem_type: string; input_format: string; model_data: string }) => {
      return modelApi.update(id, data);
    },
    onSuccess: () => {
      toast.success("模型已更新");
      queryClient.invalidateQueries({ queryKey: ["models"] });
      resetForm();
    },
    onError: (err: any) => toast.error(`更新失败: ${err.response?.data?.detail || err.message}`),
  });

  const deleteMutation = useMutation({
    mutationFn: modelApi.delete,
    onSuccess: () => {
      toast.success("模型已删除");
      queryClient.invalidateQueries({ queryKey: ["models"] });
      if (editingId) resetForm();
    },
    onError: (err: any) => toast.error(`删除失败: ${err.response?.data?.detail || err.message}`),
  });

  function resetForm() {
    setName("");
    setDescription("");
    setProblemType("LP");
    setInputFormat("json");
    setModelData(defaultJsonModel);
    setEditingId(null);
  }

  function loadModel(model: any) {
    setName(model.name);
    setDescription(model.description || "");
    setProblemType(model.problem_type);
    setInputFormat(model.input_format);
    setModelData(model.model_data);
    setEditingId(model.id);
  }

  function handleSave() {
    if (!name.trim()) {
      toast.error("请输入模型名称");
      return;
    }
    if (!modelData.trim()) {
      toast.error("请输入模型数据");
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

    const payload = { name, description, problem_type: problemType, input_format: inputFormat, model_data: modelData };

    if (editingId) {
      updateMutation.mutate({ id: editingId, ...payload });
    } else {
      createMutation.mutate(payload);
    }
  }

  function handleFormatSwitch(format: string) {
    const f = format as "json" | "lp";
    setInputFormat(f);
    if (f === "json" && modelData === defaultLpModel) {
      setModelData(defaultJsonModel);
    } else if (f === "lp" && modelData === defaultJsonModel) {
      setModelData(defaultLpModel);
    }
  }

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
        
        const hasIntegerOrBinary = jsonModel.variables.some(v => v.type === "integer" || v.type === "binary");
        if (hasIntegerOrBinary && problemType === "LP") {
          setProblemType("MIP");
        }
        
        toast.success("LP文件已成功转换为JSON格式");
      } else if (ext === "mps") {
        const jsonModel = parseMpsToJson(content);
        setModelData(JSON.stringify(jsonModel, null, 2));
        
        const hasIntegerOrBinary = jsonModel.variables.some(v => v.type === "integer" || v.type === "binary");
        if (hasIntegerOrBinary && problemType === "LP") {
          setProblemType("MIP");
        }
        setInputFormat("json");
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

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">模型输入</h1>
          <p className="text-sm text-muted-foreground mt-1">
            定义优化问题的目标函数、约束条件和变量
          </p>
        </div>
        <div className="flex items-center gap-2">
          {editingId && (
            <Button variant="outline" size="sm" onClick={resetForm} className="gap-1.5">
              <Plus className="h-3.5 w-3.5" />
              新建
            </Button>
          )}
          <Button onClick={handleSave} disabled={isSaving} className="gap-1.5">
            <Save className="h-3.5 w-3.5" />
            {editingId ? "更新模型" : "保存模型"}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <Card className="glass-card border-border/50">
            <CardContent className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">模型名称</Label>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="例如：生产计划优化"
                    className="bg-background/50"
                  />
                </div>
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
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">模型描述</Label>
                <Input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="简要描述优化问题（可选）"
                  className="bg-background/50"
                />
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card border-border/50">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-semibold">模型数据</CardTitle>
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
                  <Tabs value={inputFormat} onValueChange={handleFormatSwitch}>
                    <TabsList className="h-8">
                      <TabsTrigger value="json" className="text-xs gap-1.5 px-3 h-7">
                        <FileJson className="h-3 w-3" />
                        JSON格式
                      </TabsTrigger>
                      <TabsTrigger value="lp" className="text-xs gap-1.5 px-3 h-7">
                        <Code className="h-3 w-3" />
                        LP格式
                      </TabsTrigger>
                    </TabsList>
                  </Tabs>
                </div>
              </div>
              <CardDescription className="text-xs">
                {inputFormat === "json"
                  ? "使用JSON格式定义目标函数（objective）、变量（variables）和约束条件（constraints）"
                  : "使用标准LP格式定义优化模型，包含Maximize/Minimize、Subject To、Bounds等段"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                value={modelData}
                onChange={(e) => setModelData(e.target.value)}
                className="code-editor min-h-[400px] bg-background/50 resize-y font-mono text-[13px] leading-relaxed"
                placeholder={inputFormat === "json" ? "输入JSON格式的模型数据..." : "输入LP格式的模型数据..."}
                spellCheck={false}
              />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="glass-card border-border/50">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-semibold">已保存模型</CardTitle>
                <Badge variant="secondary" className="text-xs">
                  {models?.length ?? 0}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              {modelsLoading ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-16 rounded-lg bg-muted/30 animate-pulse" />
                  ))}
                </div>
              ) : !models || models.length === 0 ? (
                <div className="flex flex-col items-center py-6 text-center">
                  <FileCode2 className="h-8 w-8 text-muted-foreground/30 mb-2" />
                  <p className="text-sm text-muted-foreground">暂无保存的模型</p>
                  <p className="text-xs text-muted-foreground/60 mt-1">在左侧编辑器中创建并保存模型</p>
                </div>
              ) : (
                <div className="space-y-2 max-h-[600px] overflow-y-auto">
                  {models.map((model: any) => (
                    <div
                      key={model.id}
                      className={`p-3 rounded-lg border transition-colors cursor-pointer group ${
                        editingId === model.id
                          ? "border-primary/50 bg-primary/5"
                          : "border-transparent hover:bg-accent/50"
                      }`}
                      onClick={() => loadModel(model)}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium truncate">{model.name}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                              {model.problem_type}
                            </Badge>
                            <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                              {model.input_format.toUpperCase()}
                            </Badge>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteMutation.mutate(model.id);
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                      {model.description && (
                        <p className="text-xs text-muted-foreground mt-1 truncate">{model.description}</p>
                      )}
                      <p className="text-[10px] text-muted-foreground/60 mt-1.5">
                        {new Date(model.updated_at).toLocaleDateString("zh-CN")}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

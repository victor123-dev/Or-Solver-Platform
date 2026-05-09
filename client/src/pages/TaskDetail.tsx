import { useEffect, useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { taskApi, aiModelingApi } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import { useLocation, useParams } from "wouter";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Download,
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
  Target,
  Timer,
  Hash,
  GitBranch,
  AlertTriangle,
  Sparkles,
  FileText,
} from "lucide-react";

const statusConfig: Record<string, { icon: any; color: string; bgColor: string; label: string }> = {
  queued: { icon: Clock, color: "text-yellow-400", bgColor: "bg-yellow-500/10", label: "排队中" },
  solving: { icon: Loader2, color: "text-blue-400", bgColor: "bg-blue-500/10", label: "求解中" },
  completed: { icon: CheckCircle2, color: "text-emerald-400", bgColor: "bg-emerald-500/10", label: "已完成" },
  failed: { icon: XCircle, color: "text-red-400", bgColor: "bg-red-500/10", label: "失败" },
};

export default function TaskDetail() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const params = useParams<{ id: string }>();
  const taskId = parseInt(params.id || "0");

  const { data: task, isLoading, refetch } = useQuery({
    queryKey: ["task", taskId],
    queryFn: () => taskApi.get(taskId),
    enabled: taskId > 0,
    refetchInterval: (data) => {
      if (data && (data.status === "queued" || data.status === "solving")) return 2000;
      return false;
    },
  });

  const result = task?.result ? (() => { try { return JSON.parse(task.result); } catch { return null; } })() : null;
  
  // Parse model data to get variable information
  const modelData = task?.model_data ? (() => { try { return JSON.parse(task.model_data); } catch { return null; } })() : null;
  
  // Parse input and output files
  const inputFiles = task?.input_files ? (() => { try { return JSON.parse(task.input_files); } catch { return []; } })() : [];
  const outputFiles = task?.output_files ? (() => { try { return JSON.parse(task.output_files); } catch { return []; } })() : [];
  
  const [businessAnalysis, setBusinessAnalysis] = useState<any>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      refetch();
    }, 2000);
    return () => clearInterval(interval);
  }, [refetch]);

  const generateBusinessAnalysis = async () => {
    if (!result || !task) return;
    
    setIsAnalyzing(true);
    try {
      const analysisData = {
        objective_value: parseFloat(result.objective_value),
        solve_time_ms: result.solve_time_ms,
        problem_type: task.problem_type,
        variables: result.variable_values || {},
        business_description: task.business_description || undefined
      };
      
      const analysis = await aiModelingApi.analyzeBusiness(analysisData);
      setBusinessAnalysis(analysis);
    } catch (error: any) {
      toast.error("AI分析失败，请重试");
    } finally {
      setIsAnalyzing(false);
    }
  };

  function exportCSV() {
    if (!result?.variables) return;
    const lines = ["Variable,Value"];
    for (const [name, value] of Object.entries(result.variables)) {
      lines.push(`${name},${value}`);
    }
    lines.push("");
    lines.push(`Objective Value,${result.objectiveValue ?? ""}`);
    lines.push(`Status,${result.status}`);
    lines.push(`Solve Time (ms),${result.solveTimeMs ?? ""}`);

    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${task?.name || "result"}_result.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("CSV文件已导出");
  }

  function exportJSON() {
    if (!result) return;
    const exportData = {
      taskName: task?.name,
      problemType: task?.problem_type,
      solver: task?.solver,
      status: result.status,
      objectiveValue: result.objectiveValue,
      variables: result.variables,
      solveTimeMs: result.solveTimeMs,
      iterations: result.iterations,
      nodes: result.nodes,
      gap: result.gap,
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${task?.name || "result"}_result.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("JSON文件已导出");
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!task) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground mb-4" />
        <p className="text-muted-foreground">任务正在创建中...</p>
        <Button variant="outline" size="sm" className="mt-4" onClick={() => refetch()}>
          刷新重试
        </Button>
      </div>
    );
  }

  const sc = statusConfig[task.status] || statusConfig.queued;
  const StatusIcon = sc.icon;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => setLocation("/tasks")} className="gap-1.5">
            <ArrowLeft className="h-4 w-4" />
            返回
          </Button>
          <Separator orientation="vertical" className="h-6" />
          <div>
            <h1 className="text-xl font-semibold tracking-tight">{task.name}</h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              任务 #{task.id} · {new Date(task.created_at).toLocaleString("zh-CN")}
            </p>
          </div>
        </div>
        {result && (
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={exportCSV} className="gap-1.5">
              <Download className="h-3.5 w-3.5" />
              导出CSV
            </Button>
            <Button variant="outline" size="sm" onClick={exportJSON} className="gap-1.5">
              <Download className="h-3.5 w-3.5" />
              导出JSON
            </Button>
          </div>
        )}
      </div>

      <Card className="glass-card border-border/50">
        <CardContent className="p-5">
          <div className="flex items-center gap-4">
            <div className={`h-12 w-12 rounded-xl ${sc.bgColor} flex items-center justify-center`}>
              <StatusIcon className={`h-6 w-6 ${sc.color} ${task.status === "solving" ? "animate-spin" : ""}`} />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="text-lg font-semibold">{sc.label}</span>
                <Badge variant="outline" className="text-xs">{task.problem_type}</Badge>
                <Badge variant="outline" className="text-xs">{task.solver}</Badge>
              </div>
              {task.error_message && (
                <p className="text-sm text-destructive mt-1 flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {task.error_message}
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {result && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="glass-card border-border/50">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Target className="h-4 w-4 text-primary" />
                <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">目标函数值</span>
              </div>
              <p className="text-xl font-bold font-mono">
                {result.objective_value !== undefined ? result.objective_value.toFixed(6) : "-"}
              </p>
            </CardContent>
          </Card>

          <Card className="glass-card border-border/50">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Timer className="h-4 w-4 text-blue-400" />
                <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">求解耗时</span>
              </div>
              <p className="text-xl font-bold font-mono">
                {result.solve_time_ms !== undefined ? `${result.solve_time_ms}ms` : "-"}
              </p>
            </CardContent>
          </Card>

          <Card className="glass-card border-border/50">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Hash className="h-4 w-4 text-emerald-400" />
                <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">迭代次数</span>
              </div>
              <p className="text-xl font-bold font-mono">
                {result.iterations ?? "-"}
              </p>
            </CardContent>
          </Card>

          <Card className="glass-card border-border/50">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <GitBranch className="h-4 w-4 text-purple-400" />
                <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">MIP Gap</span>
              </div>
              <p className="text-xl font-bold font-mono">
                {result.gap !== undefined ? `${(result.gap * 100).toFixed(4)}%` : "-"}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {task?.status === "completed" && (
        <Card className="glass-card border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">变量取值</CardTitle>
            <CardDescription className="text-xs">
              最优解中各决策变量的取值
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto max-h-[400px] overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider">变量名</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider text-right">取值</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider">单位</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(() => {
                    const rows = [];
                    
                    // Get variable values from result
                    const variableValues = result?.variable_values || {};
                    
                    // Get variable info from model data
                    const modelVariables = modelData?.variables || [];
                    const variableMap = new Map();
                    modelVariables.forEach((v: any) => {
                      variableMap.set(v.name, v);
                    });
                    
                    // Combine values and info
                    const allVariableNames = new Set([
                      ...Object.keys(variableValues),
                      ...modelVariables.map((v: any) => v.name)
                    ]);
                    
                    if (allVariableNames.size > 0) {
                      return Array.from(allVariableNames)
                        .sort()
                        .map(name => {
                          const value = variableValues[name] ?? 0;
                          const variableInfo = variableMap.get(name) || { name, description: "" };
                          
                          // Extract unit from description if available
                          let unit = "";
                          if (variableInfo.description) {
                            const match = variableInfo.description.match(/（([^）]+)）$/);
                            if (match) {
                              unit = match[1];
                            }
                          }
                          
                          return { name, value, unit };
                        })
                        .map(({ name, value, unit }) => (
                          <TableRow key={name}>
                            <TableCell className="font-mono text-sm">{name}</TableCell>
                            <TableCell className="font-mono text-sm text-right">
                              {typeof value === "number" ? value.toFixed(6) : String(value)}
                            </TableCell>
                            <TableCell className="text-sm">
                              {unit}
                            </TableCell>
                          </TableRow>
                        ));
                    } else {
                      // Show empty state
                      return (
                        <TableRow>
                          <TableCell colSpan={3} className="text-center text-muted-foreground py-4">
                            无变量数据
                          </TableCell>
                        </TableRow>
                      );
                    }
                  })()}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}



      {task?.status === "completed" && (
        <Card className="glass-card border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">AI业务分析报告</CardTitle>
            <CardDescription className="text-xs">
              基于求解结果的业务洞察和优化建议
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {!businessAnalysis ? (
              <div className="flex flex-col items-center justify-center py-8">
                <p className="text-sm text-muted-foreground mb-4">
                  点击下方按钮生成AI业务分析报告
                </p>
                <Button 
                  onClick={generateBusinessAnalysis} 
                  disabled={isAnalyzing}
                  className="gap-2"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      生成分析中...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      生成AI业务分析报告
                    </>
                  )}
                </Button>
              </div>
            ) : (
              <div className="space-y-6">
                <div>
                  <h4 className="font-medium mb-2">📊 结果解读</h4>
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                    {businessAnalysis.business_report}
                  </p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <h4 className="font-medium mb-2">💡 关键洞察</h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      {businessAnalysis.insights.map((insight: string, index: number) => (
                        <li key={index} className="flex items-start gap-2">
                          <span className="text-xs text-primary mt-0.5">•</span>
                          {insight}
                        </li>
                      ))}
                    </ul>
                  </div>
                  
                  <div>
                    <h4 className="font-medium mb-2">🚀 优化建议</h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      {businessAnalysis.recommendations.map((recommendation: string, index: number) => (
                        <li key={index} className="flex items-start gap-2">
                          <span className="text-xs text-emerald-500 mt-0.5">•</span>
                          {recommendation}
                        </li>
                      ))}
                    </ul>
                  </div>
                  
                  <div>
                    <h4 className="font-medium mb-2">⚠️ 风险提示</h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      {businessAnalysis.risks.map((risk: string, index: number) => (
                        <li key={index} className="flex items-start gap-2">
                          <span className="text-xs text-destructive mt-0.5">•</span>
                          {risk}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* File Management */}
      {(inputFiles.length > 0 || outputFiles.length > 0) && (
        <Card className="glass-card border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">文件管理</CardTitle>
            <CardDescription className="text-xs">
              与任务相关的输入和输出文件
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {inputFiles.length > 0 && (
              <div>
                <h4 className="font-medium mb-2 text-sm">输入文件</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {inputFiles.map((file: any, index: number) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-accent/10 rounded-md">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-mono">{file.name}</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => window.open(taskApi.download(taskId, file.name), '_blank')}
                        className="h-6 w-6 p-0"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {outputFiles.length > 0 && (
              <div>
                <h4 className="font-medium mb-2 text-sm">输出文件</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {outputFiles.map((file: any, index: number) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-accent/10 rounded-md">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-mono">{file.name}</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => window.open(taskApi.download(taskId, file.name), '_blank')}
                        className="h-6 w-6 p-0"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

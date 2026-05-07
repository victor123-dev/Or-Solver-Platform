import { useEffect } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { taskApi } from "@/lib/api";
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
    enabled: !!user && taskId > 0,
    refetchInterval: (data) => {
      if (data && (data.status === "queued" || data.status === "solving")) return 2000;
      return false;
    },
  });

  const result = task?.result ? (() => { try { return JSON.parse(task.result); } catch { return null; } })() : null;

  useEffect(() => {
    const interval = setInterval(() => {
      refetch();
    }, 2000);
    return () => clearInterval(interval);
  }, [refetch]);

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

      {result?.variables && Object.keys(result.variables).length > 0 && (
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
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {Object.entries(result.variables)
                    .sort(([a], [b]) => a.localeCompare(b))
                    .map(([name, value]) => (
                      <TableRow key={name}>
                        <TableCell className="font-mono text-sm">{name}</TableCell>
                        <TableCell className="font-mono text-sm text-right">
                          {typeof value === "number" ? value.toFixed(6) : String(value)}
                        </TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {result?.message && (
        <Card className="glass-card border-border/50">
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground font-mono">{result.message}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

import { useAuth } from "@/_core/hooks/useAuth";
import { taskApi } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  ListTodo,
  Play,
  RefreshCw,
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
  ArrowRight,
} from "lucide-react";

const statusConfig: Record<string, { icon: any; color: string; label: string }> = {
  queued: { icon: Clock, color: "bg-yellow-500/20 text-yellow-400", label: "排队中" },
  solving: { icon: Loader2, color: "bg-blue-500/20 text-blue-400", label: "求解中" },
  completed: { icon: CheckCircle2, color: "bg-emerald-500/20 text-emerald-400", label: "已完成" },
  failed: { icon: XCircle, color: "bg-red-500/20 text-red-400", label: "失败" },
};

export default function TaskList() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { data: tasks, isLoading, refetch } = useQuery({
    queryKey: ["tasks"],
    queryFn: taskApi.list,
    enabled: !!user,
    refetchInterval: 5000,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">任务管理</h1>
          <p className="text-sm text-muted-foreground mt-1">
            查看所有求解任务的状态与结果
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-1.5">
            <RefreshCw className="h-3.5 w-3.5" />
            刷新
          </Button>
          <Button onClick={() => setLocation("/solve")} className="gap-1.5">
            <Play className="h-3.5 w-3.5" />
            新建求解
          </Button>
        </div>
      </div>

      <Card className="glass-card border-border/50">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 flex items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : !tasks || tasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <ListTodo className="h-12 w-12 text-muted-foreground/20 mb-4" />
              <p className="text-sm text-muted-foreground">暂无求解任务</p>
              <p className="text-xs text-muted-foreground/60 mt-1 mb-4">提交您的第一个优化问题</p>
              <Button onClick={() => setLocation("/solve")} variant="outline" size="sm" className="gap-1.5">
                <Play className="h-3.5 w-3.5" />
                提交求解
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider">任务名称</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider">状态</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider">问题类型</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider">求解器</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider">目标值</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider">耗时</TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider">创建时间</TableHead>
                    <TableHead className="w-10"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tasks.map((task: any) => {
                    const sc = statusConfig[task.status] || statusConfig.queued;
                    const StatusIcon = sc.icon;
                    return (
                      <TableRow
                        key={task.id}
                        className="cursor-pointer hover:bg-accent/30 transition-colors"
                        onClick={() => setLocation(`/tasks/${task.id}`)}
                      >
                        <TableCell className="font-medium text-sm">{task.name}</TableCell>
                        <TableCell>
                          <Badge variant="secondary" className={`text-[11px] px-2 py-0.5 gap-1 ${sc.color}`}>
                            <StatusIcon className={`h-3 w-3 ${task.status === "solving" ? "animate-spin" : ""}`} />
                            {sc.label}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0">{task.problem_type}</Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">{task.solver}</TableCell>
                        <TableCell className="text-sm font-mono">
                          {task.objective_value ? Number(task.objective_value).toFixed(4) : "-"}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {task.solve_time ? `${task.solve_time}ms` : "-"}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {new Date(task.created_at).toLocaleString("zh-CN", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                        </TableCell>
                        <TableCell>
                          <ArrowRight className="h-4 w-4 text-muted-foreground" />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

import { useAuth } from "@/_core/hooks/useAuth";
import { modelApi, taskApi, solverApi } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  FileCode2,
  Play,
  CheckCircle2,
  Clock,
  AlertCircle,
  ArrowRight,
  Cpu,
  ListTodo,
  BookOpen,
} from "lucide-react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";

export default function Home() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  const { data: tasks } = useQuery({
    queryKey: ["tasks"],
    queryFn: taskApi.list,
    enabled: !!user,
  });

  const { data: models } = useQuery({
    queryKey: ["models"],
    queryFn: modelApi.list,
    enabled: !!user,
  });

  const { data: solvers } = useQuery({
    queryKey: ["solvers"],
    queryFn: solverApi.list,
  });

  const completedTasks = tasks?.filter((t: any) => t.status === "completed") ?? [];
  const failedTasks = tasks?.filter((t: any) => t.status === "failed") ?? [];
  const runningTasks = tasks?.filter((t: any) => t.status === "solving" || t.status === "queued") ?? [];
  const availableSolvers = solvers?.filter((s: any) => s.available) ?? [];

  const recentTasks = tasks?.slice(0, 5) ?? [];

  const statusConfig: Record<string, { color: string; label: string }> = {
    queued: { color: "bg-yellow-500/20 text-yellow-400", label: "排队中" },
    solving: { color: "bg-blue-500/20 text-blue-400", label: "求解中" },
    completed: { color: "bg-emerald-500/20 text-emerald-400", label: "已完成" },
    failed: { color: "bg-red-500/20 text-red-400", label: "失败" },
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {user ? `欢迎回来，${user.name || "用户"}` : "控制台"}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            运筹优化求解平台 — 管理您的优化模型与求解任务
          </p>
        </div>
        <Button onClick={() => setLocation("/solve")} className="gap-2">
          <Play className="h-4 w-4" />
          新建求解
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="glass-card border-border/50">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">保存模型</p>
                <p className="text-2xl font-bold mt-1">{models?.length ?? 0}</p>
              </div>
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <FileCode2 className="h-5 w-5 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card border-border/50">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">已完成任务</p>
                <p className="text-2xl font-bold mt-1">{completedTasks.length}</p>
              </div>
              <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                <CheckCircle2 className="h-5 w-5 text-emerald-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card border-border/50">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">进行中</p>
                <p className="text-2xl font-bold mt-1">{runningTasks.length}</p>
              </div>
              <div className="h-10 w-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                <Clock className="h-5 w-5 text-blue-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card border-border/50">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">可用求解器</p>
                <p className="text-2xl font-bold mt-1">{availableSolvers.length}</p>
              </div>
              <div className="h-10 w-10 rounded-lg bg-purple-500/10 flex items-center justify-center">
                <Cpu className="h-5 w-5 text-purple-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="glass-card border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">快速操作</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <button
              onClick={() => setLocation("/model")}
              className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-accent/50 transition-colors text-left group"
            >
              <div className="h-9 w-9 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                <FileCode2 className="h-4 w-4 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">创建新模型</p>
                <p className="text-xs text-muted-foreground">定义优化问题的目标函数与约束</p>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>

            <button
              onClick={() => setLocation("/examples")}
              className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-accent/50 transition-colors text-left group"
            >
              <div className="h-9 w-9 rounded-md bg-emerald-500/10 flex items-center justify-center shrink-0">
                <BookOpen className="h-4 w-4 text-emerald-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">经典示例</p>
                <p className="text-xs text-muted-foreground">运输、背包、调度等经典OR问题</p>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>

            <button
              onClick={() => setLocation("/solve")}
              className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-accent/50 transition-colors text-left group"
            >
              <div className="h-9 w-9 rounded-md bg-blue-500/10 flex items-center justify-center shrink-0">
                <Play className="h-4 w-4 text-blue-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">提交求解</p>
                <p className="text-xs text-muted-foreground">选择求解器并提交优化任务</p>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>

            <button
              onClick={() => setLocation("/solvers")}
              className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-accent/50 transition-colors text-left group"
            >
              <div className="h-9 w-9 rounded-md bg-purple-500/10 flex items-center justify-center shrink-0">
                <Cpu className="h-4 w-4 text-purple-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">求解器管理</p>
                <p className="text-xs text-muted-foreground">查看与切换可用求解器</p>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
          </CardContent>
        </Card>

        <Card className="glass-card border-border/50 lg:col-span-2">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-base font-semibold">最近任务</CardTitle>
            {(tasks?.length ?? 0) > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setLocation("/tasks")}
                className="text-xs text-muted-foreground"
              >
                查看全部
                <ArrowRight className="h-3 w-3 ml-1" />
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {recentTasks.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <ListTodo className="h-10 w-10 text-muted-foreground/30 mb-3" />
                <p className="text-sm text-muted-foreground">暂无求解任务</p>
                <p className="text-xs text-muted-foreground/60 mt-1">提交您的第一个优化问题开始体验</p>
              </div>
            ) : (
              <div className="space-y-2">
                {recentTasks.map((task: any) => {
                  const sc = statusConfig[task.status] || statusConfig.queued;
                  return (
                    <button
                      key={task.id}
                      onClick={() => setLocation(`/tasks/${task.id}`)}
                      className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-accent/50 transition-colors text-left"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium truncate">{task.name}</p>
                          <Badge variant="secondary" className={`text-[10px] px-1.5 py-0 ${sc.color}`}>
                            {sc.label}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-3 mt-1">
                          <span className="text-xs text-muted-foreground">{task.problem_type}</span>
                          <span className="text-xs text-muted-foreground">{task.solver}</span>
                          {task.solve_time && (
                            <span className="text-xs text-muted-foreground">{task.solve_time}ms</span>
                          )}
                        </div>
                      </div>
                      <span className="text-xs text-muted-foreground shrink-0">
                        {new Date(task.created_at).toLocaleDateString("zh-CN")}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

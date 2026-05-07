import { useQuery } from "@tanstack/react-query";
import { apsApi } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Factory,
  Package,
  Workflow,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Calendar,
  Settings,
  TrendingUp,
} from "lucide-react";
import { useLocation } from "wouter";

export default function ApsDashboard() {
  const [, setLocation] = useLocation();

  const { data: plants } = useQuery({
    queryKey: ["aps-plants"],
    queryFn: apsApi.plants.list,
  });

  const { data: resources } = useQuery({
    queryKey: ["aps-resources"],
    queryFn: apsApi.resources.list,
  });

  const { data: materials } = useQuery({
    queryKey: ["aps-materials"],
    queryFn: apsApi.materials.list,
  });

  const { data: orders } = useQuery({
    queryKey: ["aps-orders"],
    queryFn: apsApi.productionOrders.list,
  });

  const completedOrders = orders?.filter((o: any) => o.status === "completed") ?? [];
  const plannedOrders = orders?.filter((o: any) => o.status === "planned") ?? [];
  const availableResources = resources?.filter((r: any) => r.available) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">高级计划排程系统</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Advanced Planning and Scheduling System - APS
          </p>
        </div>
        <Button onClick={() => setLocation("/aps/schedule")} className="gap-2">
          <Calendar className="h-4 w-4" />
          运行排程
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="glass-card border-border/50">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">工厂数量</p>
                <p className="text-2xl font-bold mt-1">{plants?.length ?? 0}</p>
              </div>
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Factory className="h-5 w-5 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card border-border/50">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">可用资源</p>
                <p className="text-2xl font-bold mt-1">{availableResources.length}</p>
              </div>
              <div className="h-10 w-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                <Settings className="h-5 w-5 text-blue-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card border-border/50">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">物料种类</p>
                <p className="text-2xl font-bold mt-1">{materials?.length ?? 0}</p>
              </div>
              <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                <Package className="h-5 w-5 text-emerald-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card border-border/50">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">生产订单</p>
                <p className="text-2xl font-bold mt-1">{orders?.length ?? 0}</p>
              </div>
              <div className="h-10 w-10 rounded-lg bg-purple-500/10 flex items-center justify-center">
                <Workflow className="h-5 w-5 text-purple-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="glass-card border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">快速导航</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <button
              onClick={() => setLocation("/aps/data")}
              className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-accent/50 transition-colors text-left group"
            >
              <div className="h-9 w-9 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                <Package className="h-4 w-4 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">生产数据管理</p>
                <p className="text-xs text-muted-foreground">物料、BOM、工艺路线管理</p>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>

            <button
              onClick={() => setLocation("/aps/orders")}
              className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-accent/50 transition-colors text-left group"
            >
              <div className="h-9 w-9 rounded-md bg-blue-500/10 flex items-center justify-center shrink-0">
                <Workflow className="h-4 w-4 text-blue-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">生产订单管理</p>
                <p className="text-xs text-muted-foreground">创建和跟踪生产订单</p>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>

            <button
              onClick={() => setLocation("/aps/schedule")}
              className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-accent/50 transition-colors text-left group"
            >
              <div className="h-9 w-9 rounded-md bg-emerald-500/10 flex items-center justify-center shrink-0">
                <Calendar className="h-4 w-4 text-emerald-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">车间排程</p>
                <p className="text-xs text-muted-foreground">甘特图可视化排程</p>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>

            <button
              onClick={() => setLocation("/aps/mrp")}
              className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-accent/50 transition-colors text-left group"
            >
              <div className="h-9 w-9 rounded-md bg-orange-500/10 flex items-center justify-center shrink-0">
                <TrendingUp className="h-4 w-4 text-orange-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">MRP运算</p>
                <p className="text-xs text-muted-foreground">物料需求计划计算</p>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>

            <button
              onClick={() => setLocation("/aps/resources")}
              className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-accent/50 transition-colors text-left group"
            >
              <div className="h-9 w-9 rounded-md bg-purple-500/10 flex items-center justify-center shrink-0">
                <Settings className="h-4 w-4 text-purple-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">设备资源管理</p>
                <p className="text-xs text-muted-foreground">工厂、设备、日历配置</p>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
          </CardContent>
        </Card>

        <Card className="glass-card border-border/50 lg:col-span-2">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-base font-semibold">生产订单状态</CardTitle>
            {(orders?.length ?? 0) > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setLocation("/aps/orders")}
                className="text-xs text-muted-foreground"
              >
                查看全部
                <ArrowRight className="h-3 w-3 ml-1" />
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {orders?.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Workflow className="h-10 w-10 text-muted-foreground/30 mb-3" />
                <p className="text-sm text-muted-foreground">暂无生产订单</p>
                <p className="text-xs text-muted-foreground/60 mt-1">创建生产订单开始排程</p>
              </div>
            ) : (
              <div className="space-y-2">
                {orders.slice(0, 5).map((order: any) => (
                  <button
                    key={order.id}
                    onClick={() => setLocation("/aps/orders")}
                    className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-accent/50 transition-colors text-left"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium truncate">{order.order_no}</p>
                        <Badge variant="secondary" className={`text-[10px] px-1.5 py-0 ${
                          order.status === 'completed' ? 'bg-emerald-500/20 text-emerald-400' :
                          order.status === 'planned' ? 'bg-blue-500/20 text-blue-400' :
                          'bg-yellow-500/20 text-yellow-400'
                        }`}>
                          {order.status === 'completed' ? '已完成' : order.status === 'planned' ? '计划中' : '进行中'}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-xs text-muted-foreground">{order.material_code}</span>
                        <span className="text-xs text-muted-foreground">数量: {order.quantity}</span>
                        <span className="text-xs text-muted-foreground">截止: {new Date(order.due_date).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card className="glass-card border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">订单完成情况</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-center">
            <div className="relative w-48 h-48">
              <svg className="w-full h-full transform -rotate-90">
                <circle
                  cx="96"
                  cy="96"
                  r="88"
                  fill="none"
                  stroke="#e5e7eb"
                  strokeWidth="12"
                />
                <circle
                  cx="96"
                  cy="96"
                  r="88"
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={orders?.length ? `${(completedOrders.length / orders.length) * 553} 553` : '0 553'}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <p className="text-3xl font-bold">{orders?.length ? Math.round((completedOrders.length / orders.length) * 100) : 0}%</p>
                  <p className="text-xs text-muted-foreground">完成率</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">资源利用率</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {resources?.slice(0, 3).map((resource: any) => (
                <div key={resource.id}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-muted-foreground">{resource.name}</span>
                    <span>{resource.available ? '在线' : '离线'}</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full transition-all"
                      style={{ width: `${resource.efficiency * 100}%` }}
                    />
                  </div>
                </div>
              ))}
              {(!resources || resources.length === 0) && (
                <p className="text-sm text-muted-foreground text-center py-4">暂无资源数据</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
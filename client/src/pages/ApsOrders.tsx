import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apsApi } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Workflow,
  Plus,
  X,
  Calendar,
  Package,
  Clock,
} from "lucide-react";

export default function ApsOrders() {
  const queryClient = useQueryClient();
  const [showOrderForm, setShowOrderForm] = useState(false);

  const [orderForm, setOrderForm] = useState({
    order_no: "",
    material_code: "",
    quantity: 1,
    due_date: "",
    start_date: "",
    priority: 0,
    plant_id: undefined,
  });

  const { data: orders } = useQuery({
    queryKey: ["aps-orders"],
    queryFn: apsApi.productionOrders.list,
  });

  const { data: materials } = useQuery({
    queryKey: ["aps-materials"],
    queryFn: apsApi.materials.list,
  });

  const createOrder = useMutation({
    mutationFn: apsApi.productionOrders.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["aps-orders"] });
      setShowOrderForm(false);
      setOrderForm({ order_no: "", material_code: "", quantity: 1, due_date: "", start_date: "", priority: 0, plant_id: undefined });
    },
  });

  const handleOrderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const data = {
      ...orderForm,
      due_date: new Date(orderForm.due_date).toISOString(),
      start_date: orderForm.start_date ? new Date(orderForm.start_date).toISOString() : undefined,
    };
    createOrder.mutate(data);
  };

  const statusConfig: Record<string, { color: string; label: string }> = {
    planned: { color: "bg-blue-500/20 text-blue-400", label: "计划中" },
    scheduled: { color: "bg-yellow-500/20 text-yellow-400", label: "已排程" },
    production: { color: "bg-orange-500/20 text-orange-400", label: "生产中" },
    completed: { color: "bg-emerald-500/20 text-emerald-400", label: "已完成" },
    cancelled: { color: "bg-red-500/20 text-red-400", label: "已取消" },
  };

  const plannedOrders = orders?.filter((o: any) => o.status === "planned") ?? [];
  const scheduledOrders = orders?.filter((o: any) => o.status === "scheduled") ?? [];
  const productionOrders = orders?.filter((o: any) => o.status === "production") ?? [];
  const completedOrders = orders?.filter((o: any) => o.status === "completed") ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">生产订单管理</h1>
          <p className="text-sm text-muted-foreground mt-1">创建、跟踪和管理生产订单</p>
        </div>
        <Button onClick={() => setShowOrderForm(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          新建订单
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="glass-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                <Clock className="h-5 w-5 text-blue-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">计划订单</p>
                <p className="text-xl font-bold">{plannedOrders.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-yellow-500/10 flex items-center justify-center">
                <Calendar className="h-5 w-5 text-yellow-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">已排程</p>
                <p className="text-xl font-bold">{scheduledOrders.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-orange-500/10 flex items-center justify-center">
                <Workflow className="h-5 w-5 text-orange-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">生产中</p>
                <p className="text-xl font-bold">{productionOrders.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                <Package className="h-5 w-5 text-emerald-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">已完成</p>
                <p className="text-xl font-bold">{completedOrders.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="text-base font-semibold">订单列表</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>订单号</TableHead>
                <TableHead>物料</TableHead>
                <TableHead>数量</TableHead>
                <TableHead>状态</TableHead>
                <TableHead>优先级</TableHead>
                <TableHead>开始日期</TableHead>
                <TableHead>截止日期</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders?.map((order: any) => {
                const sc = statusConfig[order.status] || statusConfig.planned;
                return (
                  <TableRow key={order.id}>
                    <TableCell className="font-medium">{order.order_no}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Package className="h-3 w-3 text-muted-foreground" />
                        <span>{order.material_code}</span>
                      </div>
                    </TableCell>
                    <TableCell>{order.quantity}</TableCell>
                    <TableCell>
                      <Badge variant="secondary" className={sc.color}>
                        {sc.label}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        {Array.from({ length: Math.min(order.priority + 1, 5) }).map((_, i) => (
                          <span key={i} className="text-yellow-500">*</span>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      {order.start_date ? new Date(order.start_date).toLocaleDateString() : "-"}
                    </TableCell>
                    <TableCell>
                      {new Date(order.due_date).toLocaleDateString()}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          {!orders || orders.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Workflow className="h-12 w-12 mx-auto mb-3 text-muted-foreground/30" />
              <p>暂无生产订单</p>
              <p className="text-sm mt-1">点击右上角按钮创建新订单</p>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {showOrderForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-full max-w-lg mx-4">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base font-semibold">新建生产订单</CardTitle>
              <Button variant="ghost" onClick={() => setShowOrderForm(false)}>
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleOrderSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="order-no">订单号 *</Label>
                  <Input
                    id="order-no"
                    value={orderForm.order_no}
                    onChange={(e) => setOrderForm({ ...orderForm, order_no: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="order-material">物料编码 *</Label>
                  <select
                    id="order-material"
                    value={orderForm.material_code}
                    onChange={(e) => setOrderForm({ ...orderForm, material_code: e.target.value })}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    required
                  >
                    <option value="">选择物料</option>
                    {materials?.map((m: any) => (
                      <option key={m.code} value={m.code}>{m.code} - {m.name}</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="order-quantity">数量 *</Label>
                    <Input
                      id="order-quantity"
                      type="number"
                      value={orderForm.quantity}
                      onChange={(e) => setOrderForm({ ...orderForm, quantity: parseFloat(e.target.value) || 1 })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="order-priority">优先级</Label>
                    <Input
                      id="order-priority"
                      type="number"
                      min="0"
                      max="5"
                      value={orderForm.priority}
                      onChange={(e) => setOrderForm({ ...orderForm, priority: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="order-start">计划开始日期</Label>
                    <Input
                      id="order-start"
                      type="date"
                      value={orderForm.start_date}
                      onChange={(e) => setOrderForm({ ...orderForm, start_date: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="order-due">截止日期 *</Label>
                    <Input
                      id="order-due"
                      type="date"
                      value={orderForm.due_date}
                      onChange={(e) => setOrderForm({ ...orderForm, due_date: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="flex gap-3 pt-4">
                  <Button type="submit" disabled={createOrder.isPending} className="flex-1">
                    {createOrder.isPending ? "提交中..." : "创建订单"}
                  </Button>
                  <Button variant="secondary" onClick={() => setShowOrderForm(false)}>
                    取消
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
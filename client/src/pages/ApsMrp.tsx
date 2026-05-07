import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apsApi } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  TrendingUp,
  Play,
  RefreshCw,
  Package,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";

export default function ApsMrp() {
  const queryClient = useQueryClient();
  const [mrpResult, setMrpResult] = useState<any>(null);

  const { data: orders } = useQuery({
    queryKey: ["aps-orders"],
    queryFn: apsApi.productionOrders.list,
  });

  const { data: materials } = useQuery({
    queryKey: ["aps-materials"],
    queryFn: apsApi.materials.list,
  });

  const { data: inventories } = useQuery({
    queryKey: ["aps-inventories"],
    queryFn: apsApi.inventories.list,
  });

  const runMrp = useMutation({
    mutationFn: apsApi.mrp.run,
    onSuccess: (data) => {
      setMrpResult(data);
    },
  });

  const materialMap = new Map<string, any>();
  materials?.forEach((m: any) => {
    materialMap.set(m.code, m);
  });

  const netRequirements = mrpResult?.net_requirements || {};
  const plannedOrders = mrpResult?.planned_orders || [];

  const hasShortage = Object.values(netRequirements).some((req: any) => req.net_requirement > 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">物料需求计划 (MRP)</h1>
          <p className="text-sm text-muted-foreground mt-1">根据生产订单和BOM计算物料需求</p>
        </div>
        <Button
          onClick={() => runMrp.mutate()}
          disabled={runMrp.isPending}
          className="gap-2"
        >
          {runMrp.isPending ? (
            <RefreshCw className="h-4 w-4 animate-spin" />
          ) : (
            <Play className="h-4 w-4" />
          )}
          {runMrp.isPending ? "运算中..." : "运行MRP"}
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="glass-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                <Package className="h-5 w-5 text-blue-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">物料种类</p>
                <p className="text-xl font-bold">{materials?.length ?? 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-purple-500/10 flex items-center justify-center">
                <TrendingUp className="h-5 w-5 text-purple-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">生产订单</p>
                <p className="text-xl font-bold">{orders?.length ?? 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                <CheckCircle2 className="h-5 w-5 text-emerald-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">库存记录</p>
                <p className="text-xl font-bold">{inventories?.length ?? 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className={`glass-card ${hasShortage ? 'border-red-500/50' : ''}`}>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${hasShortage ? 'bg-red-500/10' : 'bg-yellow-500/10'}`}>
                <AlertTriangle className={`h-5 w-5 ${hasShortage ? 'text-red-400' : 'text-yellow-400'}`} />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">物料短缺</p>
                <p className={`text-xl font-bold ${hasShortage ? 'text-red-500' : ''}`}>
                  {Object.keys(netRequirements).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="text-base font-semibold">物料需求计算</CardTitle>
        </CardHeader>
        <CardContent>
          {mrpResult ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>物料编码</TableHead>
                  <TableHead>物料名称</TableHead>
                  <TableHead>毛需求</TableHead>
                  <TableHead>现有库存</TableHead>
                  <TableHead>安全库存</TableHead>
                  <TableHead>净需求</TableHead>
                  <TableHead>提前期(天)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {Object.entries(netRequirements).map(([code, req]) => {
                  const material = materialMap.get(code);
                  return (
                    <TableRow key={code}>
                      <TableCell className="font-medium">{code}</TableCell>
                      <TableCell>{material?.name || "-"}</TableCell>
                      <TableCell>{req.gross_requirement}</TableCell>
                      <TableCell>{req.on_hand}</TableCell>
                      <TableCell>{req.safety_stock}</TableCell>
                      <TableCell className={req.net_requirement > 0 ? "text-red-500 font-medium" : ""}>
                        {req.net_requirement}
                      </TableCell>
                      <TableCell>{req.lead_time}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-12">
              <TrendingUp className="h-16 w-16 mx-auto mb-4 text-muted-foreground/30" />
              <p className="text-muted-foreground">点击上方按钮运行MRP运算</p>
              <p className="text-sm text-muted-foreground/60 mt-2">
                MRP将根据生产订单和BOM清单计算物料净需求
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {plannedOrders.length > 0 && (
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="text-base font-semibold">计划订单建议</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>物料编码</TableHead>
                  <TableHead>物料名称</TableHead>
                  <TableHead>建议数量
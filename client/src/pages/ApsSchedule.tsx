import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apsApi } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Calendar,
  Play,
  RefreshCw,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export default function ApsSchedule() {
  const queryClient = useQueryClient();
  const [viewStart, setViewStart] = useState(new Date());
  const [viewEnd, setViewEnd] = useState(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));
  const [scale, setScale] = useState(24);
  const containerRef = useRef<HTMLDivElement>(null);

  const { data: ganttData } = useQuery({
    queryKey: ["aps-gantt"],
    queryFn: apsApi.schedule.ganttData,
  });

  const { data: orders } = useQuery({
    queryKey: ["aps-orders"],
    queryFn: apsApi.productionOrders.list,
  });

  const { data: resources } = useQuery({
    queryKey: ["aps-resources"],
    queryFn: apsApi.resources.list,
  });

  const runSchedule = useMutation({
    mutationFn: apsApi.schedule.run,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["aps-gantt"] });
      queryClient.invalidateQueries({ queryKey: ["aps-operation-plans"] });
    },
  });

  const resourcesList = resources || [];
  const resourceMap = new Map<string, { name: string; code: string }>();
  resourcesList.forEach((r: any) => {
    resourceMap.set(r.code, { name: r.name, code: r.code });
  });

  const uniqueResources = [...resourceMap.values()];

  const orderMap = new Map<number, any>();
  orders?.forEach((o: any) => {
    orderMap.set(o.id, o);
  });

  const getRelativePosition = (dateStr: string | null) => {
    if (!dateStr) return 0;
    const date = new Date(dateStr);
    const totalMs = viewEnd.getTime() - viewStart.getTime();
    const offsetMs = date.getTime() - viewStart.getTime();
    return Math.max(0, Math.min(100, (offsetMs / totalMs) * 100));
  };

  const getBarWidth = (startStr: string | null, endStr: string | null) => {
    if (!startStr || !endStr) return 0;
    const start = new Date(startStr);
    const end = new Date(endStr);
    const totalMs = viewEnd.getTime() - viewStart.getTime();
    const durationMs = end.getTime() - start.getTime();
    return Math.min(100, (durationMs / totalMs) * 100);
  };

  const formatTime = (dateStr: string | null) => {
    if (!dateStr) return "-";
    const date = new Date(dateStr);
    return date.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" });
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("zh-CN", { month: "short", day: "numeric" });
  };

  const handlePrevWeek = () => {
    const newStart = new Date(viewStart.getTime() - 7 * 24 * 60 * 60 * 1000);
    const newEnd = new Date(viewEnd.getTime() - 7 * 24 * 60 * 60 * 1000);
    setViewStart(newStart);
    setViewEnd(newEnd);
  };

  const handleNextWeek = () => {
    const newStart = new Date(viewStart.getTime() + 7 * 24 * 60 * 60 * 1000);
    const newEnd = new Date(viewEnd.getTime() + 7 * 24 * 60 * 60 * 1000);
    setViewStart(newStart);
    setViewEnd(newEnd);
  };

  const handleZoomIn = () => {
    setScale(Math.max(6, scale - 6));
  };

  const handleZoomOut = () => {
    setScale(Math.min(96, scale + 6));
  };

  const generateTimeHeaders = () => {
    const headers = [];
    const start = new Date(viewStart);
    start.setHours(0, 0, 0, 0);
    const end = new Date(viewEnd);
    
    while (start <= end) {
      headers.push(new Date(start));
      start.setHours(start.getHours() + scale);
    }
    return headers;
  };

  const generateDayHeaders = () => {
    const headers = [];
    const start = new Date(viewStart);
    start.setHours(0, 0, 0, 0);
    
    while (start <= viewEnd) {
      headers.push(new Date(start));
      start.setDate(start.getDate() + 1);
    }
    return headers;
  };

  const operationData = ganttData?.data || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">车间排程</h1>
          <p className="text-sm text-muted-foreground mt-1">甘特图可视化排程结果</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={runSchedule.mutate}
            disabled={runSchedule.isPending}
            className="gap-2"
          >
            {runSchedule.isPending ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <Play className="h-4 w-4" />
            )}
            {runSchedule.isPending ? "排程中..." : "运行排程"}
          </Button>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={handlePrevWeek}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" onClick={handleNextWeek}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <span className="mx-2 text-sm font-medium">
            {formatDate(viewStart)} - {formatDate(viewEnd)}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={handleZoomIn}>
            <ZoomIn className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" onClick={handleZoomOut}>
            <ZoomOut className="h-4 w-4" />
          </Button>
          <span className="text-xs text-muted-foreground">{scale}小时/格</span>
        </div>
      </div>

      <Card className="glass-card overflow-hidden">
        <CardContent className="p-0">
          <div className="flex">
            <div className="w-48 flex-shrink-0 border-r border-border bg-muted/30">
              <div className="h-16 flex items-center justify-center font-medium border-b border-border">
                资源
              </div>
              {uniqueResources.map((resource) => (
                <div
                  key={resource.code}
                  className="h-16 flex items-center px-4 border-b border-border/50"
                >
                  <div className="truncate">
                    <div className="font-medium text-sm">{resource.name}</div>
                    <div className="text-xs text-muted-foreground">{resource.code}</div>
                  </div>
                </div>
              ))}
            </div>

            <div ref={containerRef} className="flex-1 overflow-x-auto">
              <div
                className="min-w-[1200px]"
                style={{ width: `${((viewEnd.getTime() - viewStart.getTime()) / (scale * 60 * 60 * 1000)) * 120}px` }}
              >
                <div className="h-8 bg-muted/20 border-b border-border">
                  <div className="flex">
                    {generateDayHeaders().map((date, idx) => (
                      <div
                        key={idx}
                        className="border-r border-border/50 text-center text-xs"
                        style={{ width: `${(100 / generateDayHeaders().length) * ((viewEnd.getTime() - viewStart.getTime()) / (scale * 60 * 60 * 1000)) * 12}px` }}
                      >
                        {date.getDay() === 0 || date.getDay() === 6 ? (
                          <span className="text-red-400">{formatDate(date)}</span>
                        ) : (
                          <span>{formatDate(date)}</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="h-8 bg-muted/10 border-b border-border">
                  <div className="flex">
                    {generateTimeHeaders().map((time, idx) => (
                      <div
                        key={idx}
                        className="border-r border-border/30 text-center text-xs"
                        style={{ width: "120px" }}
                      >
                        {time.getHours() === 0 ? time.getDate() : time.getHours()}
                      </div>
                    ))}
                  </div>
                </div>

                {uniqueResources.map((resource) => {
                  const resourceOps = operationData.filter(
                    (op: any) => op.resource_code === resource.code
                  );

                  return (
                    <div
                      key={resource.code}
                      className="h-16 border-b border-border/30 relative"
                    >
                      <div className="absolute inset-0 flex">
                        {generateTimeHeaders().map((_, idx) => (
                          <div
                            key={idx}
                            className="border-r border-border/10"
                            style={{ width: "120px" }}
                          />
                        ))}
                      </div>

                      {resourceOps.map((op: any) => {
                        const left = getRelativePosition(op.start);
                        const width = getBarWidth(op.start, op.end);
                        const order = orderMap.get(op.order_id);

                        return (
                          <div
                            key={op.id}
                            className="absolute top-2 bottom-2 rounded-md cursor-pointer hover:opacity-80 transition-opacity"
                            style={{
                              left: `${left}%`,
                              width: `${width}%`,
                              minWidth: "40px",
                            }}
                            title={`订单: ${op.order_no}\n物料: ${op.material_code}\n工序: ${op.operation_seq}\n开始: ${formatTime(op.start)}\n结束: ${formatTime(op.end)}`}
                          >
                            <div className="h-full bg-primary/80 rounded-md p-1 overflow-hidden">
                              <div className="text-[10px] font-medium text-white truncate">
                                {op.order_no}
                              </div>
                              <div className="text-[9px] text-white/70 truncate">
                                {op.material_code} - OP{op.operation_seq}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="text-base font-semibold">排程统计</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 bg-muted/30 rounded-lg">
              <p className="text-xs text-muted-foreground">已排程订单</p>
              <p className="text-2xl font-bold">{operationData.length > 0 ? new Set(operationData.map((o: any) => o.order_id)).size : 0}</p>
            </div>
            <div className="p-4 bg-muted/30 rounded-lg">
              <p className="text-xs text-muted-foreground">已排程工序</p>
              <p className="text-2xl font-bold">{operationData.length}</p>
            </div>
            <div className="p-4 bg-muted/30 rounded-lg">
              <p className="text-xs text-muted-foreground">使用资源</p>
              <p className="text-2xl font-bold">{uniqueResources.length}</p>
            </div>
            <div className="p-4 bg-muted/30 rounded-lg">
              <p className="text-xs text-muted-foreground">视图范围</p>
              <p className="text-sm font-medium">{Math.round((viewEnd.getTime() - viewStart.getTime()) / (1000 * 60 * 60 * 24))} 天</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
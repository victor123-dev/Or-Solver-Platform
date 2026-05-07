import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { presetApi, solverApi } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Save, Trash2, RotateCcw, SlidersHorizontal } from "lucide-react";

interface SolverParams {
  timeLimit: number;
  mipGap: number;
  maxIterations: number;
  threads: number;
  presolve: boolean;
  scaling: boolean;
}

const defaultParams: SolverParams = {
  timeLimit: 300,
  mipGap: 0.0001,
  maxIterations: 1000000,
  threads: 1,
  presolve: true,
  scaling: true,
};

export default function Parameters() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [presetName, setPresetName] = useState("");
  const [solver, setSolver] = useState("highs");
  const [params, setParams] = useState<SolverParams>({ ...defaultParams });
  const [editingId, setEditingId] = useState<number | null>(null);

  const { data: presets, isLoading } = useQuery({
    queryKey: ["presets"],
    queryFn: presetApi.list,
    enabled: !!user,
  });

  const { data: solvers } = useQuery({
    queryKey: ["solvers"],
    queryFn: solverApi.list,
  });

  const createMutation = useMutation({
    mutationFn: presetApi.create,
    onSuccess: () => {
      toast.success("参数预设已保存");
      queryClient.invalidateQueries({ queryKey: ["presets"] });
      resetForm();
    },
    onError: (err: any) => toast.error(`保存失败: ${err.response?.data?.detail || err.message}`),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, ...data }: { id: number; name: string; solver: string; parameters: string }) => {
      return presetApi.update(id, data);
    },
    onSuccess: () => {
      toast.success("参数预设已更新");
      queryClient.invalidateQueries({ queryKey: ["presets"] });
      resetForm();
    },
    onError: (err: any) => toast.error(`更新失败: ${err.response?.data?.detail || err.message}`),
  });

  const deleteMutation = useMutation({
    mutationFn: presetApi.delete,
    onSuccess: () => {
      toast.success("参数预设已删除");
      queryClient.invalidateQueries({ queryKey: ["presets"] });
    },
    onError: (err: any) => toast.error(`删除失败: ${err.response?.data?.detail || err.message}`),
  });

  function resetForm() {
    setPresetName("");
    setSolver("highs");
    setParams({ ...defaultParams });
    setEditingId(null);
  }

  function loadPreset(preset: any) {
    setPresetName(preset.name);
    setSolver(preset.solver);
    try {
      setParams({ ...defaultParams, ...JSON.parse(preset.parameters) });
    } catch {
      setParams({ ...defaultParams });
    }
    setEditingId(preset.id);
  }

  function handleSave() {
    if (!presetName.trim()) {
      toast.error("请输入预设名称");
      return;
    }
    const payload = {
      name: presetName,
      solver,
      parameters: JSON.stringify(params),
    };
    if (editingId) {
      updateMutation.mutate({ id: editingId, ...payload });
    } else {
      createMutation.mutate(payload);
    }
  }

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">参数调优</h1>
          <p className="text-sm text-muted-foreground mt-1">
            配置求解器参数并保存为预设，在提交求解时快速应用
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={resetForm} className="gap-1.5">
            <RotateCcw className="h-3.5 w-3.5" />
            重置
          </Button>
          <Button onClick={handleSave} disabled={isSaving} className="gap-1.5">
            <Save className="h-3.5 w-3.5" />
            {editingId ? "更新预设" : "保存预设"}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <Card className="glass-card border-border/50">
            <CardContent className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">预设名称</Label>
                  <Input
                    value={presetName}
                    onChange={(e) => setPresetName(e.target.value)}
                    placeholder="例如：快速求解配置"
                    className="bg-background/50"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">目标求解器</Label>
                  <Select value={solver} onValueChange={setSolver}>
                    <SelectTrigger className="bg-background/50">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(solvers ?? []).map((s: any) => (
                        <SelectItem key={s.name} value={s.name}>
                          <div className="flex items-center gap-2">
                            {s.display_name}
                            {!s.available && (
                              <Badge variant="outline" className="text-[10px] px-1 py-0 text-muted-foreground">
                                未激活
                              </Badge>
                            )}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card border-border/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">求解器参数</CardTitle>
              <CardDescription className="text-xs">
                调整求解器运行参数以优化求解性能
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium">时间限制</Label>
                  <span className="text-sm text-muted-foreground font-mono">{params.timeLimit}s</span>
                </div>
                <Slider
                  value={[params.timeLimit]}
                  onValueChange={([v]) => setParams((p) => ({ ...p, timeLimit: v }))}
                  min={1}
                  max={3600}
                  step={1}
                  className="w-full"
                />
                <p className="text-xs text-muted-foreground">求解器最大运行时间（秒），超时后返回当前最优解</p>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium">MIP间隙（MIP Gap）</Label>
                  <span className="text-sm text-muted-foreground font-mono">{(params.mipGap * 100).toFixed(2)}%</span>
                </div>
                <Slider
                  value={[params.mipGap * 10000]}
                  onValueChange={([v]) => setParams((p) => ({ ...p, mipGap: v / 10000 }))}
                  min={0}
                  max={100}
                  step={1}
                  className="w-full"
                />
                <p className="text-xs text-muted-foreground">相对MIP间隙容差，达到此间隙后停止求解</p>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium">最大迭代次数</Label>
                  <span className="text-sm text-muted-foreground font-mono">{params.maxIterations.toLocaleString()}</span>
                </div>
                <Slider
                  value={[Math.log10(params.maxIterations)]}
                  onValueChange={([v]) => setParams((p) => ({ ...p, maxIterations: Math.round(Math.pow(10, v)) }))}
                  min={2}
                  max={8}
                  step={0.1}
                  className="w-full"
                />
                <p className="text-xs text-muted-foreground">单纯形法最大迭代次数限制</p>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium">线程数</Label>
                  <span className="text-sm text-muted-foreground font-mono">{params.threads}</span>
                </div>
                <Slider
                  value={[params.threads]}
                  onValueChange={([v]) => setParams((p) => ({ ...p, threads: v }))}
                  min={1}
                  max={16}
                  step={1}
                  className="w-full"
                />
                <p className="text-xs text-muted-foreground">并行求解使用的线程数</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex items-center justify-between p-4 rounded-lg bg-background/50 border border-border/50">
                  <div>
                    <Label className="text-sm font-medium">预处理（Presolve）</Label>
                    <p className="text-xs text-muted-foreground mt-0.5">求解前简化模型</p>
                  </div>
                  <Switch
                    checked={params.presolve}
                    onCheckedChange={(v) => setParams((p) => ({ ...p, presolve: v }))}
                  />
                </div>
                <div className="flex items-center justify-between p-4 rounded-lg bg-background/50 border border-border/50">
                  <div>
                    <Label className="text-sm font-medium">缩放（Scaling）</Label>
                    <p className="text-xs text-muted-foreground mt-0.5">数值缩放优化</p>
                  </div>
                  <Switch
                    checked={params.scaling}
                    onCheckedChange={(v) => setParams((p) => ({ ...p, scaling: v }))}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="glass-card border-border/50">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-semibold">参数预设</CardTitle>
                <Badge variant="secondary" className="text-xs">{presets?.length ?? 0}</Badge>
              </div>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-16 rounded-lg bg-muted/30 animate-pulse" />
                  ))}
                </div>
              ) : !presets || presets.length === 0 ? (
                <div className="flex flex-col items-center py-6 text-center">
                  <SlidersHorizontal className="h-8 w-8 text-muted-foreground/30 mb-2" />
                  <p className="text-sm text-muted-foreground">暂无参数预设</p>
                  <p className="text-xs text-muted-foreground/60 mt-1">配置参数后保存为预设</p>
                </div>
              ) : (
                <div className="space-y-2 max-h-[600px] overflow-y-auto">
                  {presets.map((preset: any) => (
                    <div
                      key={preset.id}
                      className={`p-3 rounded-lg border transition-colors cursor-pointer group ${
                        editingId === preset.id
                          ? "border-primary/50 bg-primary/5"
                          : "border-transparent hover:bg-accent/50"
                      }`}
                      onClick={() => loadPreset(preset)}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium truncate">{preset.name}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                              {preset.solver.toUpperCase()}
                            </Badge>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteMutation.mutate(preset.id);
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                      <p className="text-[10px] text-muted-foreground/60 mt-1.5">
                        {new Date(preset.updated_at).toLocaleDateString("zh-CN")}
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

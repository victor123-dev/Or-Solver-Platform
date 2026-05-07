import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apsApi } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Package,
  GitBranch,
  ArrowRightLeft,
  Plus,
  X,
  Check,
} from "lucide-react";

export default function ApsDataManagement() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("materials");
  const [showMaterialForm, setShowMaterialForm] = useState(false);
  const [showBomForm, setShowBomForm] = useState(false);
  const [showRoutingForm, setShowRoutingForm] = useState(false);

  const [materialForm, setMaterialForm] = useState({
    code: "",
    name: "",
    description: "",
    unit: "个",
    safety_stock: 0,
    lead_time: 0,
  });

  const [bomForm, setBomForm] = useState({
    parent_code: "",
    component_code: "",
    quantity: 1,
    scrap: 0,
    offset_days: 0,
  });

  const [routingForm, setRoutingForm] = useState({
    material_code: "",
    operation_seq: 1,
    operation_name: "",
    resource_code: "",
    setup_time: 0,
    run_time: 1,
    queue_time: 0,
    wait_time: 0,
    move_time: 0,
  });

  const { data: materials } = useQuery({
    queryKey: ["aps-materials"],
    queryFn: apsApi.materials.list,
  });

  const { data: boms } = useQuery({
    queryKey: ["aps-boms"],
    queryFn: apsApi.boms.list,
  });

  const { data: routings } = useQuery({
    queryKey: ["aps-routings"],
    queryFn: apsApi.routings.list,
  });

  const createMaterial = useMutation({
    mutationFn: apsApi.materials.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["aps-materials"] });
      setShowMaterialForm(false);
      setMaterialForm({ code: "", name: "", description: "", unit: "个", safety_stock: 0, lead_time: 0 });
    },
  });

  const createBom = useMutation({
    mutationFn: apsApi.boms.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["aps-boms"] });
      setShowBomForm(false);
      setBomForm({ parent_code: "", component_code: "", quantity: 1, scrap: 0, offset_days: 0 });
    },
  });

  const createRouting = useMutation({
    mutationFn: apsApi.routings.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["aps-routings"] });
      setShowRoutingForm(false);
      setRoutingForm({ material_code: "", operation_seq: 1, operation_name: "", resource_code: "", setup_time: 0, run_time: 1, queue_time: 0, wait_time: 0, move_time: 0 });
    },
  });

  const handleMaterialSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMaterial.mutate(materialForm);
  };

  const handleBomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createBom.mutate(bomForm);
  };

  const handleRoutingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createRouting.mutate(routingForm);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">生产数据管理</h1>
          <p className="text-sm text-muted-foreground mt-1">管理物料、BOM、工艺路线等生产基础数据</p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-[400px] grid-cols-3">
          <TabsTrigger value="materials" className="gap-2">
            <Package className="h-4 w-4" />
            物料管理
          </TabsTrigger>
          <TabsTrigger value="boms" className="gap-2">
            <GitBranch className="h-4 w-4" />
            BOM管理
          </TabsTrigger>
          <TabsTrigger value="routings" className="gap-2">
            <ArrowRightLeft className="h-4 w-4" />
            工艺路线
          </TabsTrigger>
        </TabsList>

        <TabsContent value="materials" className="mt-4 space-y-4">
          <Card className="glass-card">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base font-semibold">物料列表</CardTitle>
              <Button onClick={() => setShowMaterialForm(true)} className="gap-2">
                <Plus className="h-4 w-4" />
                新增物料
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>物料编码</TableHead>
                    <TableHead>物料名称</TableHead>
                    <TableHead>单位</TableHead>
                    <TableHead>安全库存</TableHead>
                    <TableHead>提前期(天)</TableHead>
                    <TableHead>描述</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {materials?.map((material: any) => (
                    <TableRow key={material.id}>
                      <TableCell className="font-medium">{material.code}</TableCell>
                      <TableCell>{material.name}</TableCell>
                      <TableCell>{material.unit}</TableCell>
                      <TableCell>{material.safety_stock}</TableCell>
                      <TableCell>{material.lead_time}</TableCell>
                      <TableCell className="max-w-[200px] truncate">{material.description}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {!materials || materials.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">暂无物料数据</div>
              ) : null}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="boms" className="mt-4 space-y-4">
          <Card className="glass-card">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base font-semibold">BOM清单</CardTitle>
              <Button onClick={() => setShowBomForm(true)} className="gap-2">
                <Plus className="h-4 w-4" />
                新增BOM
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>父项编码</TableHead>
                    <TableHead>子项编码</TableHead>
                    <TableHead>数量</TableHead>
                    <TableHead>损耗率(%)</TableHead>
                    <TableHead>偏置天数</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {boms?.map((bom: any) => (
                    <TableRow key={bom.id}>
                      <TableCell className="font-medium">{bom.parent_code}</TableCell>
                      <TableCell>{bom.component_code}</TableCell>
                      <TableCell>{bom.quantity}</TableCell>
                      <TableCell>{(bom.scrap * 100).toFixed(1)}</TableCell>
                      <TableCell>{bom.offset_days}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {!boms || boms.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">暂无BOM数据</div>
              ) : null}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="routings" className="mt-4 space-y-4">
          <Card className="glass-card">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base font-semibold">工艺路线</CardTitle>
              <Button onClick={() => setShowRoutingForm(true)} className="gap-2">
                <Plus className="h-4 w-4" />
                新增工序
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>物料编码</TableHead>
                    <TableHead>工序序号</TableHead>
                    <TableHead>工序名称</TableHead>
                    <TableHead>资源</TableHead>
                    <TableHead>准备时间(h)</TableHead>
                    <TableHead>加工时间(h)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {routings?.map((routing: any) => (
                    <TableRow key={routing.id}>
                      <TableCell className="font-medium">{routing.material_code}</TableCell>
                      <TableCell>{routing.operation_seq}</TableCell>
                      <TableCell>{routing.operation_name}</TableCell>
                      <TableCell>{routing.resource_code || "-"}</TableCell>
                      <TableCell>{routing.setup_time}</TableCell>
                      <TableCell>{routing.run_time}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {!routings || routings.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">暂无工艺路线数据</div>
              ) : null}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {showMaterialForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md mx-4">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base font-semibold">新增物料</CardTitle>
              <Button variant="ghost" onClick={() => setShowMaterialForm(false)}>
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleMaterialSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="material-code">物料编码 *</Label>
                  <Input
                    id="material-code"
                    value={materialForm.code}
                    onChange={(e) => setMaterialForm({ ...materialForm, code: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="material-name">物料名称 *</Label>
                  <Input
                    id="material-name"
                    value={materialForm.name}
                    onChange={(e) => setMaterialForm({ ...materialForm, name: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="material-desc">描述</Label>
                  <Input
                    id="material-desc"
                    value={materialForm.description}
                    onChange={(e) => setMaterialForm({ ...materialForm, description: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="material-unit">单位</Label>
                    <Input
                      id="material-unit"
                      value={materialForm.unit}
                      onChange={(e) => setMaterialForm({ ...materialForm, unit: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="material-safety">安全库存</Label>
                    <Input
                      id="material-safety"
                      type="number"
                      value={materialForm.safety_stock}
                      onChange={(e) => setMaterialForm({ ...materialForm, safety_stock: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="material-lead">提前期(天)</Label>
                    <Input
                      id="material-lead"
                      type="number"
                      value={materialForm.lead_time}
                      onChange={(e) => setMaterialForm({ ...materialForm, lead_time: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                </div>
                <div className="flex gap-3 pt-4">
                  <Button type="submit" disabled={createMaterial.isPending} className="flex-1">
                    {createMaterial.isPending ? "提交中..." : "保存"}
                  </Button>
                  <Button variant="secondary" onClick={() => setShowMaterialForm(false)}>
                    取消
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {showBomForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md mx-4">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base font-semibold">新增BOM</CardTitle>
              <Button variant="ghost" onClick={() => setShowBomForm(false)}>
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleBomSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="bom-parent">父项编码 *</Label>
                  <Input
                    id="bom-parent"
                    value={bomForm.parent_code}
                    onChange={(e) => setBomForm({ ...bomForm, parent_code: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="bom-component">子项编码 *</Label>
                  <Input
                    id="bom-component"
                    value={bomForm.component_code}
                    onChange={(e) => setBomForm({ ...bomForm, component_code: e.target.value })}
                    required
                  />
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="bom-quantity">数量 *</Label>
                    <Input
                      id="bom-quantity"
                      type="number"
                      value={bomForm.quantity}
                      onChange={(e) => setBomForm({ ...bomForm, quantity: parseFloat(e.target.value) || 1 })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="bom-scrap">损耗率(%)</Label>
                    <Input
                      id="bom-scrap"
                      type="number"
                      value={bomForm.scrap * 100}
                      onChange={(e) => setBomForm({ ...bomForm, scrap: parseFloat(e.target.value) / 100 || 0 })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="bom-offset">偏置天数</Label>
                    <Input
                      id="bom-offset"
                      type="number"
                      value={bomForm.offset_days}
                      onChange={(e) => setBomForm({ ...bomForm, offset_days: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                </div>
                <div className="flex gap-3 pt-4">
                  <Button type="submit" disabled={createBom.isPending} className="flex-1">
                    {createBom.isPending ? "提交中..." : "保存"}
                  </Button>
                  <Button variant="secondary" onClick={() => setShowBomForm(false)}>
                    取消
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {showRoutingForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-full max-w-lg mx-4">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base font-semibold">新增工序</CardTitle>
              <Button variant="ghost" onClick={() => setShowRoutingForm(false)}>
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleRoutingSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="routing-material">物料编码 *</Label>
                  <Input
                    id="routing-material"
                    value={routingForm.material_code}
                    onChange={(e) => setRoutingForm({ ...routingForm, material_code: e.target.value })}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="routing-seq">工序序号 *</Label>
                    <Input
                      id="routing-seq"
                      type="number"
                      value={routingForm.operation_seq}
                      onChange={(e) => setRoutingForm({ ...routingForm, operation_seq: parseInt(e.target.value) || 1 })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="routing-name">工序名称 *</Label>
                    <Input
                      id="routing-name"
                      value={routingForm.operation_name}
                      onChange={(e) => setRoutingForm({ ...routingForm, operation_name: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="routing-resource">资源编码</Label>
                  <Input
                    id="routing-resource"
                    value={routingForm.resource_code}
                    onChange={(e) => setRoutingForm({ ...routingForm, resource_code: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-5 gap-2">
                  <div className="space-y-2">
                    <Label htmlFor="routing-setup">准备(h)</Label>
                    <Input
                      id="routing-setup"
                      type="number"
                      step="0.1"
                      value={routingForm.setup_time}
                      onChange={(e) => setRoutingForm({ ...routingForm, setup_time: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="routing-run">加工(h)</Label>
                    <Input
                      id="routing-run"
                      type="number"
                      step="0.1"
                      value={routingForm.run_time}
                      onChange={(e) => setRoutingForm({ ...routingForm, run_time: parseFloat(e.target.value) || 1 })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="routing-queue">排队(h)</Label>
                    <Input
                      id="routing-queue"
                      type="number"
                      step="0.1"
                      value={routingForm.queue_time}
                      onChange={(e) => setRoutingForm({ ...routingForm, queue_time: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="routing-wait">等待(h)</Label>
                    <Input
                      id="routing-wait"
                      type="number"
                      step="0.1"
                      value={routingForm.wait_time}
                      onChange={(e) => setRoutingForm({ ...routingForm, wait_time: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="routing-move">移动(h)</Label>
                    <Input
                      id="routing-move"
                      type="number"
                      step="0.1"
                      value={routingForm.move_time}
                      onChange={(e) => setRoutingForm({ ...routingForm, move_time: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                </div>
                <div className="flex gap-3 pt-4">
                  <Button type="submit" disabled={createRouting.isPending} className="flex-1">
                    {createRouting.isPending ? "提交中..." : "保存"}
                  </Button>
                  <Button variant="secondary" onClick={() => setShowRoutingForm(false)}>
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
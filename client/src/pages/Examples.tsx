import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { solverApi } from "@/lib/api";
import {
  BookOpen,
  Play,
  Truck,
  Package,
  CalendarClock,
  ArrowRight,
  Cpu,
} from "lucide-react";

const categoryIcons: Record<string, any> = {
  "运输问题": Truck,
  "背包问题": Package,
  "生产计划问题": Package,
  "投资组合问题": Package,
  "调度问题": CalendarClock,
  "设施选址问题": CalendarClock,
  "芯片封测案例": Cpu,
};

const categoryColors: Record<string, string> = {
  "运输问题": "bg-blue-500/10 text-blue-400",
  "背包问题": "bg-emerald-500/10 text-emerald-400",
  "生产计划问题": "bg-green-500/10 text-green-400",
  "投资组合问题": "bg-orange-500/10 text-orange-400",
  "调度问题": "bg-purple-500/10 text-purple-400",
  "设施选址问题": "bg-pink-500/10 text-pink-400",
  "芯片封测案例": "bg-cyan-500/10 text-cyan-400",
};

export default function Examples() {
  const [, setLocation] = useLocation();
  const { data: examples } = useQuery({
    queryKey: ["solver", "examples"],
    queryFn: solverApi.examples,
  });

  function loadExample(example: any) {
    sessionStorage.setItem("or_example_model", JSON.stringify({
      name: example.name,
      problemType: example.problem_type,
      inputFormat: example.input_format,
      modelData: example.model_data,
    }));
    toast.success(`已加载示例：${example.name}`);
    setLocation("/solve");
  }

  

  const grouped = (examples ?? []).reduce((acc, ex) => {
    if (!acc[ex.category]) acc[ex.category] = [];
    acc[ex.category]!.push(ex);
    return acc;
  }, {} as Record<string, NonNullable<typeof examples>>);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">经典示例</h1>
        <p className="text-sm text-muted-foreground mt-1">
          内置经典OR示例问题，一键加载快速体验求解流程
        </p>
      </div>

      {Object.entries(grouped).map(([category, items]) => {
        const Icon = categoryIcons[category] || BookOpen;
        const colorClass = categoryColors[category] || "bg-primary/10 text-primary";

        return (
          <div key={category} className="space-y-3">
            <div className="flex items-center gap-2">
              <div className={`h-7 w-7 rounded-md flex items-center justify-center ${colorClass}`}>
                <Icon className="h-3.5 w-3.5" />
              </div>
              <h2 className="text-lg font-semibold">{category}</h2>
              <Badge variant="secondary" className="text-xs">{items!.length}</Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {items!.map((example) => (
                <Card key={example.id} className="glass-card border-border/50 hover:border-primary/30 transition-colors group">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-base font-semibold">{example.name}</CardTitle>
                        <div className="flex items-center gap-2 mt-1.5">
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0">{example.problem_type}</Badge>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {example.description}
                    </p>
                    <Button
                      size="sm"
                      onClick={() => loadExample(example)}
                      className="gap-1.5 w-full"
                    >
                      <Play className="h-3.5 w-3.5" />
                      一键加载求解
                      <ArrowRight className="h-3.5 w-3.5 ml-auto" />
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        );
      })}

      {(!examples || examples.length === 0) && (
        <div className="flex flex-col items-center justify-center py-16">
          <BookOpen className="h-12 w-12 text-muted-foreground/20 mb-4" />
          <p className="text-sm text-muted-foreground">加载示例中...</p>
        </div>
      )}
    </div>
  );
}

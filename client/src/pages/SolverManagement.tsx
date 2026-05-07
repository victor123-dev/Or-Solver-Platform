import { solverApi } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import {
  Cpu,
  CheckCircle2,
  Lock,
  ExternalLink,
} from "lucide-react";

const solverDetails: Record<string, { description: string; website: string; license: string; features: string[] }> = {
  highs: {
    description: "HiGHS是一个高性能的开源线性规划和混合整数规划求解器，由爱丁堡大学开发。支持LP、MIP和QP问题。",
    website: "https://highs.dev",
    license: "MIT License（开源免费）",
    features: ["线性规划 (LP)", "混合整数规划 (MIP)", "二次规划 (QP)", "高性能并行求解", "WebAssembly支持"],
  },
  cbc: {
    description: "CBC (Coin-or Branch and Cut) 是COIN-OR项目下的开源混合整数规划求解器，广泛用于学术研究和工业应用。",
    website: "https://github.com/coin-or/Cbc",
    license: "Eclipse Public License（开源免费）",
    features: ["混合整数规划 (MIP)", "分支定界法", "割平面法", "启发式算法", "多种预处理技术"],
  },
  ortools: {
    description: "Google OR-Tools 是 Google 开发的开源优化工具套件，其 CP-SAT 求解器是世界领先的约束规划求解器，特别擅长调度、排班、路径优化等组合优化问题。本平台通过 WebAssembly 技术集成了 CP-SAT 求解器。",
    website: "https://developers.google.com/optimization",
    license: "Apache 2.0 License（开源免费）",
    features: ["约束规划 (CP)", "整数规划 (IP)", "混合整数规划 (MIP)", "调度优化", "路径优化", "组合优化", "WebAssembly支持"],
  },
  gurobi: {
    description: "Gurobi是世界领先的商业数学优化求解器，提供最先进的LP、MIP、QP、MIQP等问题求解能力。",
    website: "https://www.gurobi.com",
    license: "商业许可证（需购买）",
    features: ["线性规划 (LP)", "混合整数规划 (MIP)", "二次规划 (QP/MIQP)", "多目标优化", "并发算法", "云端部署"],
  },
  copt: {
    description: "COPT (Cardinal Optimizer) 是杉数科技开发的高性能商业优化求解器，在多项国际基准测试中表现优异。",
    website: "https://www.shanshu.ai/copt",
    license: "商业许可证（需购买）",
    features: ["线性规划 (LP)", "混合整数规划 (MIP)", "二次规划 (QP)", "半定规划 (SDP)", "高性能并行", "国产自主可控"],
  },
};

export default function SolverManagement() {
  const { data: solvers } = useQuery({
    queryKey: ["solvers"],
    queryFn: solverApi.list,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">求解器管理</h1>
        <p className="text-sm text-muted-foreground mt-1">
          查看和管理可用的优化求解器，支持一键切换
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {(solvers ?? []).map((solver: any) => (
          <Card
            key={solver.name}
            className={`glass-card border-border/50 ${solver.available ? "ring-1 ring-primary/20" : ""}`}
          >
            <CardContent className="p-3 text-center">
              <div className={`h-10 w-10 rounded-lg mx-auto mb-2 flex items-center justify-center ${
                solver.available ? "bg-primary/10" : "bg-muted"
              }`}>
                <Cpu className={`h-5 w-5 ${solver.available ? "text-primary" : "text-muted-foreground"}`} />
              </div>
              <p className="font-semibold text-sm">{solver.display_name}</p>
              <Badge
                variant="secondary"
                className={`text-[10px] mt-1.5 ${
                  solver.available
                    ? "bg-emerald-500/10 text-emerald-400"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {solver.available ? "可用" : "未激活"}
              </Badge>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="space-y-4">
        {(solvers ?? []).map((solver: any) => {
          const details = solverDetails[solver.name];
          if (!details) return null;

          return (
            <Card key={solver.name} className="glass-card border-border/50">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${
                      solver.available ? "bg-primary/10" : "bg-muted"
                    }`}>
                      <Cpu className={`h-5 w-5 ${solver.available ? "text-primary" : "text-muted-foreground"}`} />
                    </div>
                    <div>
                      <CardTitle className="text-base font-semibold flex items-center gap-2">
                        {solver.display_name}
                        {solver.available ? (
                          <Badge className="text-[10px] bg-emerald-500/10 text-emerald-400 border-0">
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            已激活
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-[10px] text-muted-foreground">
                            <Lock className="h-3 w-3 mr-1" />
                            未激活
                          </Badge>
                        )}
                      </CardTitle>
                      <CardDescription className="text-xs mt-0.5">{details.license}</CardDescription>
                    </div>
                  </div>
                  <a
                    href={details.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-muted-foreground hover:text-primary transition-colors flex items-center gap-1"
                  >
                    官网
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {details.description}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {details.features.map((feature) => (
                    <Badge key={feature} variant="secondary" className="text-[11px] font-normal">
                      {feature}
                    </Badge>
                  ))}
                </div>
                {!solver.available && (
                  <div className="p-3 rounded-lg bg-muted/30 border border-border/50">
                    <p className="text-xs text-muted-foreground">
                      {solver.name === "gurobi" || solver.name === "copt"
                        ? "需要配置商业许可证后方可使用。请在环境变量中设置对应的LICENSE_KEY。"
                        : "此求解器当前不可用。"}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

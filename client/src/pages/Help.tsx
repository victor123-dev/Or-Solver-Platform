import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  HelpCircle,
  BookOpen,
  Cpu,
  FileCode2,
  Play,
  SlidersHorizontal,
  ListTodo,
  ArrowRight,
  CheckCircle2,
  Lightbulb,
  Rocket,
  Target,
  Zap,
  Info,
  AlertTriangle,
} from "lucide-react";
import { useLocation } from "wouter";

export default function Help() {
  const [, setLocation] = useLocation();

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight flex items-center gap-2">
          <HelpCircle className="h-6 w-6 text-primary" />
          帮助中心
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          全面了解OR求解器平台的功能和使用方法，快速上手优化求解
        </p>
      </div>

      {/* Quick Start Guide */}
      <Card className="glass-card border-border/50 border-primary/20">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Rocket className="h-5 w-5 text-primary" />
            快速入门指南
          </CardTitle>
          <CardDescription>
            只需四步，即可完成您的第一次优化求解
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[
              {
                step: 1,
                icon: FileCode2,
                title: "输入模型",
                desc: "在「模型输入」页面创建您的优化模型，支持JSON和LP两种格式",
                path: "/model",
              },
              {
                step: 2,
                icon: SlidersHorizontal,
                title: "配置参数",
                desc: "在「参数调优」页面设置求解参数，如时间限制、MIP间隙等",
                path: "/parameters",
              },
              {
                step: 3,
                icon: Play,
                title: "提交求解",
                desc: "在「提交求解」页面选择求解器并提交任务，等待求解完成",
                path: "/solve",
              },
              {
                step: 4,
                icon: ListTodo,
                title: "查看结果",
                desc: "在「任务管理」页面查看求解结果，支持导出CSV和JSON",
                path: "/tasks",
              },
            ].map((item) => (
              <button
                key={item.step}
                onClick={() => setLocation(item.path)}
                className="p-4 rounded-lg border border-border/50 hover:border-primary/30 hover:bg-primary/5 transition-all text-left group"
              >
                <div className="flex items-center gap-2 mb-2">
                  <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                    {item.step}
                  </div>
                  <item.icon className="h-4 w-4 text-primary" />
                </div>
                <p className="text-sm font-medium">{item.title}</p>
                <p className="text-xs text-muted-foreground mt-1">{item.desc}</p>
                <div className="flex items-center gap-1 text-xs text-primary mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  前往操作 <ArrowRight className="h-3 w-3" />
                </div>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Main Help Content */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="grid grid-cols-5 w-full">
          <TabsTrigger value="overview">平台概述</TabsTrigger>
          <TabsTrigger value="model">模型输入</TabsTrigger>
          <TabsTrigger value="solver">求解器</TabsTrigger>
          <TabsTrigger value="workflow">工作流程</TabsTrigger>
          <TabsTrigger value="faq">常见问题</TabsTrigger>
        </TabsList>

        {/* Platform Overview */}
        <TabsContent value="overview" className="space-y-4">
          <Card className="glass-card border-border/50">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Target className="h-4 w-4 text-primary" />
                什么是OR求解器平台？
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground leading-relaxed">
                OR求解器平台是一个统一的运筹优化求解平台，集成了多款业界领先的数学优化求解器。
                用户可以通过统一的界面输入优化模型、选择求解器、配置参数并提交求解任务，
                无需关心底层求解器的差异和复杂配置。
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-3 rounded-lg bg-primary/5 border border-primary/10">
                  <p className="text-sm font-medium flex items-center gap-1.5">
                    <Zap className="h-3.5 w-3.5 text-primary" />
                    多求解器支持
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    内置HiGHS、CBC、Google OR-Tools三款开源求解器，另支持Gurobi、COPT商业求解器
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-primary/5 border border-primary/10">
                  <p className="text-sm font-medium flex items-center gap-1.5">
                    <Zap className="h-3.5 w-3.5 text-primary" />
                    多格式输入
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    支持JSON结构化格式和LP标准格式两种模型输入方式
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-primary/5 border border-primary/10">
                  <p className="text-sm font-medium flex items-center gap-1.5">
                    <Zap className="h-3.5 w-3.5 text-primary" />
                    完整工作流
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    从建模、参数配置、求解到结果导出的一站式优化体验
                  </p>
                </div>
              </div>

              <div className="mt-4">
                <p className="text-sm font-medium mb-2">支持的问题类型</p>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="secondary">LP（线性规划）</Badge>
                  <Badge variant="secondary">MIP（混合整数规划）</Badge>
                  <Badge variant="secondary">IP（整数规划）</Badge>
                  <Badge variant="secondary">CP（约束规划）</Badge>
                  <Badge variant="secondary">调度优化</Badge>
                  <Badge variant="secondary">路径优化</Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card border-border/50">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-primary" />
                核心概念
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[
                  {
                    term: "目标函数（Objective）",
                    desc: "需要最大化或最小化的数学表达式，例如最大化利润、最小化成本。",
                  },
                  {
                    term: "决策变量（Variables）",
                    desc: "模型中需要求解的未知量，可以是连续型、整数型或二值型（0/1）。",
                  },
                  {
                    term: "约束条件（Constraints）",
                    desc: "对决策变量的限制条件，如资源限制、产能约束、需求约束等。",
                  },
                  {
                    term: "求解器（Solver）",
                    desc: "用于求解优化模型的算法引擎，不同求解器适合不同类型的问题。",
                  },
                  {
                    term: "可行解与最优解",
                    desc: "满足所有约束条件的解称为可行解；在所有可行解中使目标函数最优的解称为最优解。",
                  },
                  {
                    term: "MIP Gap",
                    desc: "混合整数规划中，当前最优解与理论最优下界之间的相对差距，用于衡量解的质量。",
                  },
                ].map((item) => (
                  <div key={item.term} className="p-3 rounded-lg border border-border/50">
                    <p className="text-sm font-medium">{item.term}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{item.desc}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Model Input Help */}
        <TabsContent value="model" className="space-y-4">
          <Card className="glass-card border-border/50">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <FileCode2 className="h-4 w-4 text-primary" />
                JSON格式模型
              </CardTitle>
              <CardDescription>推荐新手使用，结构清晰易懂</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground leading-relaxed">
                JSON格式将优化模型分为三个部分：目标函数（objective）、决策变量（variables）和约束条件（constraints）。
              </p>
              <div className="rounded-lg bg-muted/30 p-4 font-mono text-xs leading-relaxed overflow-x-auto">
                <pre>{`{
  "objective": {
    "sense": "maximize",        // "maximize" 或 "minimize"
    "coefficients": {
      "x1": 5,                  // 变量名: 系数
      "x2": 4
    }
  },
  "variables": [
    {
      "name": "x1",             // 变量名称
      "type": "continuous",     // "continuous"(连续), "integer"(整数), "binary"(0/1)
      "lowerBound": 0,          // 下界（可选，默认0）
      "upperBound": 100         // 上界（可选）
    },
    {
      "name": "x2",
      "type": "continuous",
      "lowerBound": 0
    }
  ],
  "constraints": [
    {
      "name": "资源约束1",       // 约束名称（可选）
      "coefficients": {
        "x1": 6,
        "x2": 4
      },
      "sense": "<=",            // "<="(小于等于), ">="(大于等于), "="(等于)
      "rhs": 24                 // 右端值
    }
  ]
}`}</pre>
              </div>

              <div className="p-3 rounded-lg bg-blue-500/5 border border-blue-500/20">
                <p className="text-xs text-blue-400 flex items-center gap-1.5">
                  <Lightbulb className="h-3.5 w-3.5" />
                  提示：可以在「经典示例」页面查看更多JSON格式的模型示例，并一键加载到求解页面。
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card border-border/50">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <FileCode2 className="h-4 w-4 text-primary" />
                LP格式模型
              </CardTitle>
              <CardDescription>标准数学规划格式，适合有经验的用户</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground leading-relaxed">
                LP格式是业界标准的数学规划模型描述格式，由多个段落组成。
              </p>
              <div className="rounded-lg bg-muted/30 p-4 font-mono text-xs leading-relaxed overflow-x-auto">
                <pre>{`\\ 这是注释行
Maximize
  obj: 5 x1 + 4 x2

Subject To
  c1: 6 x1 + 4 x2 <= 24
  c2: 1 x1 + 2 x2 <= 6

Bounds
  0 <= x1 <= 100
  0 <= x2 <= 100

General
  x1 x2

End`}</pre>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium">LP格式段落说明</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {[
                    { section: "Maximize / Minimize", desc: "目标函数方向和表达式" },
                    { section: "Subject To", desc: "约束条件列表" },
                    { section: "Bounds", desc: "变量的上下界" },
                    { section: "General", desc: "整数变量声明" },
                    { section: "Binary", desc: "二值变量声明" },
                    { section: "End", desc: "模型结束标记" },
                  ].map((item) => (
                    <div key={item.section} className="p-2 rounded border border-border/50 flex items-start gap-2">
                      <code className="text-xs text-primary font-mono bg-primary/5 px-1.5 py-0.5 rounded shrink-0">
                        {item.section}
                      </code>
                      <span className="text-xs text-muted-foreground">{item.desc}</span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card border-border/50">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Info className="h-4 w-4 text-primary" />
                变量类型说明
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border/50">
                      <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">类型</th>
                      <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">JSON值</th>
                      <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">取值范围</th>
                      <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">典型应用</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-border/30">
                      <td className="py-2 px-3 font-medium">连续型</td>
                      <td className="py-2 px-3"><code className="text-xs bg-muted px-1 rounded">continuous</code></td>
                      <td className="py-2 px-3 text-muted-foreground">任意实数</td>
                      <td className="py-2 px-3 text-muted-foreground">产量、运输量、投资比例</td>
                    </tr>
                    <tr className="border-b border-border/30">
                      <td className="py-2 px-3 font-medium">整数型</td>
                      <td className="py-2 px-3"><code className="text-xs bg-muted px-1 rounded">integer</code></td>
                      <td className="py-2 px-3 text-muted-foreground">整数</td>
                      <td className="py-2 px-3 text-muted-foreground">设备数量、人员数量、批次数</td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-medium">二值型</td>
                      <td className="py-2 px-3"><code className="text-xs bg-muted px-1 rounded">binary</code></td>
                      <td className="py-2 px-3 text-muted-foreground">0 或 1</td>
                      <td className="py-2 px-3 text-muted-foreground">选址决策、开关决策、任务分配</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Solver Help */}
        <TabsContent value="solver" className="space-y-4">
          <Card className="glass-card border-border/50">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Cpu className="h-4 w-4 text-primary" />
                求解器对比
              </CardTitle>
              <CardDescription>了解各求解器的特点，选择最适合您问题的求解器</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border/50">
                      <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">求解器</th>
                      <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">类型</th>
                      <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">擅长问题</th>
                      <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">许可证</th>
                      <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-border/30">
                      <td className="py-2 px-3 font-medium">HiGHS</td>
                      <td className="py-2 px-3 text-muted-foreground">LP/MIP求解器</td>
                      <td className="py-2 px-3 text-muted-foreground">线性规划、混合整数规划</td>
                      <td className="py-2 px-3"><Badge variant="secondary" className="text-[10px]">MIT开源</Badge></td>
                      <td className="py-2 px-3"><Badge className="text-[10px] bg-emerald-500/10 text-emerald-400 border-0">可用</Badge></td>
                    </tr>
                    <tr className="border-b border-border/30">
                      <td className="py-2 px-3 font-medium">CBC</td>
                      <td className="py-2 px-3 text-muted-foreground">MIP求解器</td>
                      <td className="py-2 px-3 text-muted-foreground">混合整数规划、分支定界</td>
                      <td className="py-2 px-3"><Badge variant="secondary" className="text-[10px]">EPL开源</Badge></td>
                      <td className="py-2 px-3"><Badge className="text-[10px] bg-emerald-500/10 text-emerald-400 border-0">可用</Badge></td>
                    </tr>
                    <tr className="border-b border-border/30">
                      <td className="py-2 px-3 font-medium">Google OR-Tools</td>
                      <td className="py-2 px-3 text-muted-foreground">CP-SAT求解器</td>
                      <td className="py-2 px-3 text-muted-foreground">约束规划、调度、路径优化</td>
                      <td className="py-2 px-3"><Badge variant="secondary" className="text-[10px]">Apache 2.0</Badge></td>
                      <td className="py-2 px-3"><Badge className="text-[10px] bg-emerald-500/10 text-emerald-400 border-0">可用</Badge></td>
                    </tr>
                    <tr className="border-b border-border/30">
                      <td className="py-2 px-3 font-medium">Gurobi</td>
                      <td className="py-2 px-3 text-muted-foreground">综合求解器</td>
                      <td className="py-2 px-3 text-muted-foreground">LP/MIP/QP/MIQP</td>
                      <td className="py-2 px-3"><Badge variant="outline" className="text-[10px]">商业许可</Badge></td>
                      <td className="py-2 px-3"><Badge variant="outline" className="text-[10px] text-muted-foreground">需许可证</Badge></td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-medium">COPT</td>
                      <td className="py-2 px-3 text-muted-foreground">综合求解器</td>
                      <td className="py-2 px-3 text-muted-foreground">LP/MIP/QP/SDP</td>
                      <td className="py-2 px-3"><Badge variant="outline" className="text-[10px]">商业许可</Badge></td>
                      <td className="py-2 px-3"><Badge variant="outline" className="text-[10px] text-muted-foreground">需许可证</Badge></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card border-border/50">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Lightbulb className="h-4 w-4 text-primary" />
                如何选择求解器？
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                {
                  scenario: "标准线性规划（LP）问题",
                  recommendation: "推荐使用 HiGHS",
                  reason: "HiGHS 的单纯形法和内点法针对LP问题高度优化，求解速度快。",
                },
                {
                  scenario: "混合整数规划（MIP）问题",
                  recommendation: "推荐使用 HiGHS 或 CBC",
                  reason: "两者都有成熟的分支定界算法，HiGHS通常更快，CBC在某些结构化问题上表现更好。",
                },
                {
                  scenario: "调度排班、资源分配等组合优化问题",
                  recommendation: "推荐使用 Google OR-Tools",
                  reason: "CP-SAT求解器擅长处理复杂的约束关系和组合优化问题，特别适合调度、排班、路径规划等场景。",
                },
                {
                  scenario: "纯整数规划（IP）问题",
                  recommendation: "推荐使用 Google OR-Tools",
                  reason: "CP-SAT原生支持整数变量，无需额外的连续松弛处理，在纯整数问题上效率很高。",
                },
                {
                  scenario: "大规模工业级优化问题",
                  recommendation: "推荐使用 Gurobi 或 COPT",
                  reason: "商业求解器在大规模问题上有更好的性能和技术支持（需要购买许可证）。",
                },
              ].map((item) => (
                <div key={item.scenario} className="p-3 rounded-lg border border-border/50">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm font-medium">{item.scenario}</p>
                      <p className="text-xs text-primary mt-0.5">{item.recommendation}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{item.reason}</p>
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="glass-card border-border/50">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-primary" />
                求解参数说明
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border/50">
                      <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">参数</th>
                      <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">说明</th>
                      <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">默认值</th>
                      <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">建议</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-border/30">
                      <td className="py-2 px-3 font-medium">时间限制</td>
                      <td className="py-2 px-3 text-muted-foreground">求解最大允许时间（秒）</td>
                      <td className="py-2 px-3 text-muted-foreground">300s</td>
                      <td className="py-2 px-3 text-muted-foreground">小问题10-60s，大问题300-3600s</td>
                    </tr>
                    <tr className="border-b border-border/30">
                      <td className="py-2 px-3 font-medium">MIP Gap</td>
                      <td className="py-2 px-3 text-muted-foreground">可接受的最优性间隙</td>
                      <td className="py-2 px-3 text-muted-foreground">0.01 (1%)</td>
                      <td className="py-2 px-3 text-muted-foreground">精度要求高用0.001，一般用0.01</td>
                    </tr>
                    <tr className="border-b border-border/30">
                      <td className="py-2 px-3 font-medium">最大迭代</td>
                      <td className="py-2 px-3 text-muted-foreground">单纯形法最大迭代次数</td>
                      <td className="py-2 px-3 text-muted-foreground">无限制</td>
                      <td className="py-2 px-3 text-muted-foreground">通常无需设置</td>
                    </tr>
                    <tr className="border-b border-border/30">
                      <td className="py-2 px-3 font-medium">线程数</td>
                      <td className="py-2 px-3 text-muted-foreground">并行求解使用的线程数</td>
                      <td className="py-2 px-3 text-muted-foreground">自动</td>
                      <td className="py-2 px-3 text-muted-foreground">一般使用默认值即可</td>
                    </tr>
                    <tr className="border-b border-border/30">
                      <td className="py-2 px-3 font-medium">预求解</td>
                      <td className="py-2 px-3 text-muted-foreground">是否启用模型预处理</td>
                      <td className="py-2 px-3 text-muted-foreground">开启</td>
                      <td className="py-2 px-3 text-muted-foreground">建议保持开启</td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-medium">缩放</td>
                      <td className="py-2 px-3 text-muted-foreground">是否启用数值缩放</td>
                      <td className="py-2 px-3 text-muted-foreground">开启</td>
                      <td className="py-2 px-3 text-muted-foreground">数值范围差异大时建议开启</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Workflow Help */}
        <TabsContent value="workflow" className="space-y-4">
          <Card className="glass-card border-border/50">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Rocket className="h-4 w-4 text-primary" />
                详细操作流程
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {[
                {
                  step: "第一步：创建优化模型",
                  details: [
                    "进入「模型输入」页面",
                    "输入模型名称和描述",
                    "选择问题类型：LP（线性规划）、MIP（混合整数规划）或 IP（整数规划）",
                    "选择输入格式：JSON格式（推荐新手）或 LP格式",
                    "在编辑区输入模型数据，或参考页面内置的模板",
                    "点击「保存模型」按钮保存",
                  ],
                },
                {
                  step: "第二步：配置求解参数（可选）",
                  details: [
                    "进入「参数调优」页面",
                    "选择目标求解器",
                    "根据需要调整时间限制、MIP Gap等参数",
                    "点击「保存预设」将参数配置保存为预设，方便复用",
                  ],
                },
                {
                  step: "第三步：提交求解任务",
                  details: [
                    "进入「提交求解」页面",
                    "输入任务名称",
                    "选择问题类型和输入格式",
                    "选择求解器（HiGHS / CBC / Google OR-Tools）",
                    "从已保存模型加载，或直接输入模型数据",
                    "选择参数预设（可选）",
                    "点击右上角「提交求解」按钮",
                  ],
                },
                {
                  step: "第四步：查看和导出结果",
                  details: [
                    "提交后自动跳转到任务详情页",
                    "等待求解完成（页面会自动刷新状态）",
                    "查看求解状态、目标函数值、求解耗时等信息",
                    "查看各决策变量的最优取值",
                    "使用「导出CSV」或「导出JSON」按钮下载结果",
                  ],
                },
              ].map((item, idx) => (
                <div key={idx} className="space-y-2">
                  <p className="text-sm font-medium flex items-center gap-2">
                    <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                      {idx + 1}
                    </div>
                    {item.step}
                  </p>
                  <div className="ml-8 space-y-1">
                    {item.details.map((detail, i) => (
                      <p key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                        <ArrowRight className="h-3 w-3 mt-0.5 shrink-0 text-primary/50" />
                        {detail}
                      </p>
                    ))}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="glass-card border-border/50">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-primary" />
                使用经典示例快速体验
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground leading-relaxed">
                平台内置了多个经典优化问题示例，包括运输问题、背包问题、排班问题等。
                您可以通过以下步骤快速体验：
              </p>
              <div className="space-y-2">
                {[
                  "进入「经典示例」页面",
                  "浏览各类别下的示例问题",
                  "点击「加载求解」按钮，示例数据将自动填入求解页面",
                  "在求解页面选择求解器后点击「提交求解」",
                  "查看求解结果",
                ].map((step, i) => (
                  <p key={i} className="text-xs text-muted-foreground flex items-start gap-2">
                    <span className="h-4 w-4 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary shrink-0">
                      {i + 1}
                    </span>
                    {step}
                  </p>
                ))}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setLocation("/examples")}
                className="mt-2 gap-1.5"
              >
                <BookOpen className="h-3.5 w-3.5" />
                前往经典示例
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* FAQ */}
        <TabsContent value="faq" className="space-y-4">
          <Card className="glass-card border-border/50">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <HelpCircle className="h-4 w-4 text-primary" />
                常见问题
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="q1">
                  <AccordionTrigger className="text-sm">
                    求解结果显示"infeasible"（不可行）是什么意思？
                  </AccordionTrigger>
                  <AccordionContent className="text-sm text-muted-foreground">
                    不可行意味着您的模型中不存在同时满足所有约束条件的解。
                    常见原因包括：约束条件相互矛盾、变量范围设置过窄、
                    或者模型本身就没有可行解。建议检查约束条件是否合理，
                    尝试放宽部分约束后重新求解。
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="q2">
                  <AccordionTrigger className="text-sm">
                    求解结果显示"unbounded"（无界）是什么意思？
                  </AccordionTrigger>
                  <AccordionContent className="text-sm text-muted-foreground">
                    无界意味着目标函数可以无限增大（最大化问题）或无限减小（最小化问题），
                    通常是因为缺少必要的约束条件。建议检查是否遗漏了重要的约束条件，
                    或者变量的上下界是否设置正确。
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="q3">
                  <AccordionTrigger className="text-sm">
                    HiGHS、CBC和Google OR-Tools有什么区别？
                  </AccordionTrigger>
                  <AccordionContent className="text-sm text-muted-foreground">
                    <strong>HiGHS</strong> 是一个高性能的LP/MIP求解器，
                    使用单纯形法和内点法，适合标准的线性规划和混合整数规划问题。
                    <br /><br />
                    <strong>CBC</strong> 是COIN-OR项目的MIP求解器，
                    使用分支定界和割平面方法，在某些结构化的整数规划问题上表现出色。
                    <br /><br />
                    <strong>Google OR-Tools (CP-SAT)</strong> 是Google开发的约束规划求解器，
                    特别擅长调度、排班、路径优化等组合优化问题。它原生支持整数变量，
                    对于纯整数规划问题效率很高。对于连续变量的LP问题，
                    会通过缩放转换为整数问题近似求解。
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="q4">
                  <AccordionTrigger className="text-sm">
                    为什么Google OR-Tools对LP问题的结果可能有微小误差？
                  </AccordionTrigger>
                  <AccordionContent className="text-sm text-muted-foreground">
                    Google OR-Tools的CP-SAT求解器原生只支持整数变量。
                    当处理包含连续变量的LP问题时，平台会自动将连续变量乘以缩放因子
                    转换为整数变量，求解后再除以缩放因子还原。这个过程可能引入微小的
                    数值误差。如果您需要精确的LP求解结果，建议使用HiGHS求解器。
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="q5">
                  <AccordionTrigger className="text-sm">
                    如何提高求解速度？
                  </AccordionTrigger>
                  <AccordionContent className="text-sm text-muted-foreground">
                    <ul className="list-disc pl-4 space-y-1">
                      <li>确保模型规模合理，避免不必要的变量和约束</li>
                      <li>开启预求解（Presolve）功能</li>
                      <li>适当放宽MIP Gap容忍度（如从0.01%调整为1%）</li>
                      <li>设置合理的时间限制，避免无限等待</li>
                      <li>对于MIP问题，尝试提供初始可行解</li>
                      <li>选择最适合问题类型的求解器</li>
                    </ul>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="q6">
                  <AccordionTrigger className="text-sm">
                    JSON格式和LP格式应该选哪个？
                  </AccordionTrigger>
                  <AccordionContent className="text-sm text-muted-foreground">
                    <strong>JSON格式</strong>更适合新手和程序化生成模型的场景，
                    结构清晰，易于理解和调试。
                    <br /><br />
                    <strong>LP格式</strong>是业界标准格式，适合有运筹学背景的用户，
                    也方便与其他优化工具互通。如果您从其他工具导出了LP文件，
                    可以直接粘贴使用。
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="q7">
                  <AccordionTrigger className="text-sm">
                    Gurobi和COPT为什么显示"未激活"？
                  </AccordionTrigger>
                  <AccordionContent className="text-sm text-muted-foreground">
                    Gurobi和COPT是商业求解器，需要购买许可证后才能使用。
                    如果您已有许可证，请在环境变量中配置对应的LICENSE_KEY即可激活。
                    对于大多数优化问题，平台内置的三款开源求解器（HiGHS、CBC、Google OR-Tools）
                    已经能够满足需求。
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="q8">
                  <AccordionTrigger className="text-sm">
                    求解任务可以取消吗？
                  </AccordionTrigger>
                  <AccordionContent className="text-sm text-muted-foreground">
                    当前版本暂不支持手动取消正在运行的求解任务。
                    建议在提交前设置合理的时间限制参数，当达到时间限制后，
                    求解器会自动停止并返回当前找到的最优解（如果有的话）。
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </CardContent>
          </Card>

          <Card className="glass-card border-border/50">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-400" />
                常见错误及解决方法
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[
                  {
                    error: "JSON格式无效",
                    solution: "请检查JSON语法是否正确，特别注意括号匹配、逗号位置和引号使用。可以使用在线JSON验证工具检查。",
                  },
                  {
                    error: "Solver not found or not available",
                    solution: "选择的求解器不可用。请切换到HiGHS、CBC或Google OR-Tools等已激活的求解器。",
                  },
                  {
                    error: "求解超时（time_limit）",
                    solution: "问题规模过大或过于复杂。尝试增加时间限制、放宽MIP Gap、或简化模型。",
                  },
                  {
                    error: "变量未定义",
                    solution: "约束条件或目标函数中使用了未在variables中声明的变量名。请确保所有变量名一致。",
                  },
                ].map((item) => (
                  <div key={item.error} className="p-3 rounded-lg border border-border/50">
                    <p className="text-sm font-medium text-amber-400">{item.error}</p>
                    <p className="text-xs text-muted-foreground mt-1">{item.solution}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

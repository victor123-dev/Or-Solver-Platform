/**
 * Solver Adapter Layer
 * Provides a unified interface for multiple OR solvers.
 * Currently supports: HiGHS (built-in), CBC (stub), Gurobi (reserved), COPT (reserved)
 */

import type { SolverParameters, SolveResult, JsonModelData, ProblemType, SolverType } from "@shared/types";

// ============ Abstract Solver Interface ============

export interface SolverAdapter {
  name: SolverType;
  displayName: string;
  isAvailable(): boolean;
  solve(
    modelData: string,
    inputFormat: "lp" | "json",
    problemType: ProblemType,
    parameters?: SolverParameters
  ): Promise<SolveResult>;
}

// ============ Solver Registry ============

const solverRegistry = new Map<SolverType, SolverAdapter>();

export function registerSolver(solver: SolverAdapter) {
  solverRegistry.set(solver.name, solver);
}

export function getSolver(name: SolverType): SolverAdapter | undefined {
  return solverRegistry.get(name);
}

export function getAvailableSolvers(): { name: SolverType; displayName: string; available: boolean }[] {
  const all: { name: SolverType; displayName: string; available: boolean }[] = [
    { name: "highs", displayName: "HiGHS", available: false },
    { name: "cbc", displayName: "CBC", available: false },
    { name: "ortools", displayName: "Google OR-Tools", available: false },
    { name: "gurobi", displayName: "Gurobi", available: false },
    { name: "copt", displayName: "COPT", available: false },
  ];
  for (const item of all) {
    const solver = solverRegistry.get(item.name);
    if (solver) {
      item.available = solver.isAvailable();
    }
  }
  return all;
}

// ============ JSON to LP Format Converter ============

export function jsonToLpFormat(data: JsonModelData): string {
  const lines: string[] = [];

  // Objective
  const sense = data.objective.sense === "minimize" ? "Minimize" : "Maximize";
  lines.push(sense);
  lines.push("  obj: " + formatLinearExpression(data.objective.coefficients));

  // Constraints
  lines.push("Subject To");
  data.constraints.forEach((c, i) => {
    const name = c.name || `c${i + 1}`;
    const expr = formatLinearExpression(c.coefficients);
    lines.push(`  ${name}: ${expr} ${c.sense} ${c.rhs}`);
  });

  // Bounds
  const hasBounds = data.variables.some(v => v.lowerBound !== undefined || v.upperBound !== undefined);
  if (hasBounds) {
    lines.push("Bounds");
    for (const v of data.variables) {
      const lb = v.lowerBound ?? 0;
      const ub = v.upperBound ?? "+inf";
      if (lb === 0 && ub === "+inf") continue;
      lines.push(`  ${lb} <= ${v.name} <= ${ub}`);
    }
  }

  // Integer / Binary variables
  const intVars = data.variables.filter(v => v.type === "integer").map(v => v.name);
  const binVars = data.variables.filter(v => v.type === "binary").map(v => v.name);

  if (intVars.length > 0) {
    lines.push("General");
    lines.push("  " + intVars.join(" "));
  }
  if (binVars.length > 0) {
    lines.push("Binary");
    lines.push("  " + binVars.join(" "));
  }

  lines.push("End");
  return lines.join("\n");
}

function formatLinearExpression(coefficients: Record<string, number>): string {
  const terms: string[] = [];
  for (const [varName, coeff] of Object.entries(coefficients)) {
    if (coeff === 0) continue;
    if (terms.length === 0) {
      if (coeff === 1) terms.push(varName);
      else if (coeff === -1) terms.push(`- ${varName}`);
      else if (coeff < 0) terms.push(`- ${Math.abs(coeff)} ${varName}`);
      else terms.push(`${coeff} ${varName}`);
    } else {
      if (coeff === 1) terms.push(`+ ${varName}`);
      else if (coeff === -1) terms.push(`- ${varName}`);
      else if (coeff < 0) terms.push(`- ${Math.abs(coeff)} ${varName}`);
      else terms.push(`+ ${coeff} ${varName}`);
    }
  }
  return terms.join(" ") || "0";
}

// ============ Initialize Solvers ============

import { HighsSolver } from "./highs-adapter";
import { CbcSolver } from "./cbc-adapter";
import { OrToolsSolver } from "./ortools-adapter";
import { GurobiSolver } from "./gurobi-adapter";
import { CoptSolver } from "./copt-adapter";

registerSolver(new HighsSolver());
registerSolver(new CbcSolver());
registerSolver(new OrToolsSolver());
registerSolver(new GurobiSolver());
registerSolver(new CoptSolver());

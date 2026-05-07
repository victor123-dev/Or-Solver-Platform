/**
 * Unified type exports
 * Import shared types from this single entry point.
 */

export type * from "../drizzle/schema";
export * from "./_core/errors";

// ============ OR Solver Platform Types ============

export type ProblemType = "LP" | "MIP" | "IP";
export type InputFormat = "lp" | "json";
export type SolverType = "highs" | "cbc" | "ortools" | "gurobi" | "copt";
export type TaskStatus = "queued" | "solving" | "completed" | "failed";

export interface SolverParameters {
  timeLimit?: number;       // seconds
  mipGap?: number;          // relative MIP gap tolerance
  maxIterations?: number;   // max simplex iterations
  threads?: number;         // number of threads
  presolve?: boolean;       // enable presolve
  scaling?: boolean;        // enable scaling
  [key: string]: unknown;
}

export interface JsonModelVariable {
  name: string;
  type: "continuous" | "integer" | "binary";
  lowerBound?: number;
  upperBound?: number;
}

export interface JsonModelConstraint {
  name?: string;
  coefficients: Record<string, number>;
  sense: "<=" | ">=" | "=";
  rhs: number;
}

export interface JsonModelData {
  objective: {
    sense: "minimize" | "maximize";
    coefficients: Record<string, number>;
  };
  variables: JsonModelVariable[];
  constraints: JsonModelConstraint[];
}

export interface SolveResult {
  status: "optimal" | "infeasible" | "unbounded" | "time_limit" | "error";
  objectiveValue?: number;
  variables?: Record<string, number>;
  solveTimeMs?: number;
  iterations?: number;
  nodes?: number;
  gap?: number;
  message?: string;
}

export interface ExampleProblem {
  id: string;
  name: string;
  category: string;
  description: string;
  problemType: ProblemType;
  inputFormat: InputFormat;
  modelData: string;
}

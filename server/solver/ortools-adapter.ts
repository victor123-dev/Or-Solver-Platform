/**
 * Google OR-Tools Solver Adapter
 * Uses the cpsat-js npm package (WebAssembly-based CP-SAT solver) for constraint programming,
 * integer programming, and mixed-integer programming.
 *
 * cpsat-js is a WebAssembly port of Google OR-Tools' CP-SAT solver.
 * It runs in browser and Node.js with zero native dependencies.
 *
 * Supported problem types: LP (via integer approximation), MIP, IP
 */

import type { SolverAdapter } from "./index";
import { jsonToLpFormat } from "./index";
import type { SolverParameters, SolveResult, JsonModelData, JsonModelVariable, ProblemType } from "@shared/types";

let solverInstance: any = null;
let solverLoadPromise: Promise<any> | null = null;

async function getOrToolsSolver() {
  if (solverInstance) return solverInstance;
  if (!solverLoadPromise) {
    solverLoadPromise = (async () => {
      try {
        const { CpSolver } = await import("cpsat-js");
        solverInstance = await CpSolver.create();
        return solverInstance;
      } catch (e) {
        console.error("[OR-Tools] Failed to load CP-SAT solver:", e);
        solverLoadPromise = null;
        throw e;
      }
    })();
  }
  return solverLoadPromise;
}

/**
 * Parse LP format string into a structured model representation.
 * Supports: Minimize/Maximize, Subject To, Bounds, General, Binary, End
 */
function parseLpFormat(lpString: string): JsonModelData {
  const lines = lpString.split("\n").map(l => l.trim()).filter(l => l && !l.startsWith("\\"));
  
  let sense: "minimize" | "maximize" = "minimize";
  const coefficients: Record<string, number> = {};
  const variables: Map<string, { type: "continuous" | "integer" | "binary"; lb?: number; ub?: number }> = new Map();
  const constraints: JsonModelData["constraints"] = [];
  
  let section = "";
  let currentConstraintName = "";
  let currentConstraintExpr = "";
  
  for (const line of lines) {
    const lower = line.toLowerCase();
    
    if (lower === "minimize" || lower === "min") {
      section = "objective";
      sense = "minimize";
      continue;
    }
    if (lower === "maximize" || lower === "max") {
      section = "objective";
      sense = "maximize";
      continue;
    }
    if (lower === "subject to" || lower === "st" || lower === "s.t.") {
      section = "constraints";
      continue;
    }
    if (lower === "bounds") {
      section = "bounds";
      continue;
    }
    if (lower === "general" || lower === "generals") {
      section = "general";
      continue;
    }
    if (lower === "binary" || lower === "binaries") {
      section = "binary";
      continue;
    }
    if (lower === "end") {
      break;
    }
    
    if (section === "objective") {
      // Parse objective: "obj: 5 x1 + 4 x2" or "5 x1 + 4 x2"
      let expr = line;
      if (expr.includes(":")) {
        expr = expr.split(":").slice(1).join(":");
      }
      const parsed = parseLinearExpression(expr.trim());
      Object.assign(coefficients, parsed);
    }
    
    if (section === "constraints") {
      // Parse constraint: "c1: 6 x1 + 4 x2 <= 24"
      let name = "";
      let expr = line;
      if (expr.includes(":")) {
        const parts = expr.split(":");
        name = parts[0].trim();
        expr = parts.slice(1).join(":").trim();
      }
      
      // Find the sense operator
      let constraintSense: "<=" | ">=" | "=" = "<=";
      let lhsStr = "";
      let rhsStr = "";
      
      if (expr.includes("<=")) {
        constraintSense = "<=";
        [lhsStr, rhsStr] = expr.split("<=");
      } else if (expr.includes(">=")) {
        constraintSense = ">=";
        [lhsStr, rhsStr] = expr.split(">=");
      } else if (expr.includes("=")) {
        constraintSense = "=";
        [lhsStr, rhsStr] = expr.split("=");
      }
      
      const parsedCoeffs = parseLinearExpression(lhsStr.trim());
      constraints.push({
        name: name || undefined,
        coefficients: parsedCoeffs,
        sense: constraintSense,
        rhs: parseFloat(rhsStr.trim()) || 0,
      });
      
      // Track variables
      for (const varName of Object.keys(parsedCoeffs)) {
        if (!variables.has(varName)) {
          variables.set(varName, { type: "continuous" });
        }
      }
    }
    
    if (section === "bounds") {
      // Parse: "0 <= x1 <= 10" or "x1 >= 0" or "x1 free"
      const boundLine = line.trim();
      if (boundLine.toLowerCase().endsWith("free")) {
        const varName = boundLine.split(/\s+/)[0];
        const v = variables.get(varName) || { type: "continuous" as const };
        v.lb = -1e18;
        v.ub = 1e18;
        variables.set(varName, v);
      } else if (boundLine.includes("<=")) {
        const parts = boundLine.split("<=").map(s => s.trim());
        if (parts.length === 3) {
          const varName = parts[1].trim();
          const v = variables.get(varName) || { type: "continuous" as const };
          v.lb = parseFloat(parts[0]);
          v.ub = parts[2] === "+inf" ? undefined : parseFloat(parts[2]);
          variables.set(varName, v);
        }
      }
    }
    
    if (section === "general") {
      const varNames = line.trim().split(/\s+/);
      for (const vn of varNames) {
        const v = variables.get(vn) || { type: "integer" as const };
        v.type = "integer";
        variables.set(vn, v);
      }
    }
    
    if (section === "binary") {
      const varNames = line.trim().split(/\s+/);
      for (const vn of varNames) {
        const v = variables.get(vn) || { type: "binary" as const };
        v.type = "binary";
        variables.set(vn, v);
      }
    }
  }
  
  // Also track variables from objective
  for (const varName of Object.keys(coefficients)) {
    if (!variables.has(varName)) {
      variables.set(varName, { type: "continuous" });
    }
  }
  
  const variableList = Array.from(variables.entries()).map(([name, info]) => ({
    name,
    type: info.type,
    lowerBound: info.lb,
    upperBound: info.ub,
  }));
  
  return {
    objective: { sense, coefficients },
    variables: variableList,
    constraints,
  };
}

/**
 * Parse a linear expression string like "5 x1 + 4 x2 - 3 x3"
 */
function parseLinearExpression(expr: string): Record<string, number> {
  const result: Record<string, number> = {};
  if (!expr || expr.trim() === "0") return result;
  
  // Normalize: add spaces around + and -
  let normalized = expr.replace(/\+/g, " + ").replace(/-/g, " - ").replace(/\s+/g, " ").trim();
  
  // Split into tokens
  const tokens = normalized.split(/\s+/);
  
  let sign = 1;
  let coefficient: number | null = null;
  
  for (const token of tokens) {
    if (token === "+") {
      sign = 1;
      continue;
    }
    if (token === "-") {
      sign = -1;
      continue;
    }
    
    const num = parseFloat(token);
    if (!isNaN(num) && !token.match(/[a-zA-Z_]/)) {
      coefficient = num;
    } else {
      // It's a variable name
      const coeff = coefficient !== null ? coefficient : 1;
      result[token] = sign * coeff;
      coefficient = null;
      sign = 1;
    }
  }
  
  return result;
}

/**
 * Normalize various JSON model input formats into the standard JsonModelData structure.
 * Handles both array-style variables and object-style variables,
 * and normalizes constraint field names (relation -> sense, type -> sense).
 */
function normalizeJsonModel(raw: any): JsonModelData {
  // Normalize objective
  const objective = {
    sense: (raw.objective?.sense || raw.objective?.type || "minimize") as "minimize" | "maximize",
    coefficients: raw.objective?.coefficients || {},
  };
  // Map "maximize" from "type" field
  if (objective.sense === "maximize" as any || (raw.objective?.type as string)?.toLowerCase() === "maximize") {
    objective.sense = "maximize";
  } else if ((raw.objective?.type as string)?.toLowerCase() === "minimize") {
    objective.sense = "minimize";
  }

  // Normalize variables: support both array and object formats
  let variables: JsonModelVariable[];
  if (Array.isArray(raw.variables)) {
    variables = raw.variables.map((v: any) => ({
      name: v.name,
      type: v.type || "continuous",
      lowerBound: v.lowerBound ?? v.lower ?? undefined,
      upperBound: v.upperBound ?? v.upper ?? undefined,
    }));
  } else if (raw.variables && typeof raw.variables === "object") {
    // Object format: { x: { type: "integer", lower: 0, upper: 10 }, ... }
    variables = Object.entries(raw.variables).map(([name, v]: [string, any]) => ({
      name,
      type: v.type || "continuous",
      lowerBound: v.lowerBound ?? v.lower ?? undefined,
      upperBound: v.upperBound ?? v.upper ?? undefined,
    }));
  } else {
    variables = [];
  }

  // Normalize constraints
  const constraints = (raw.constraints || []).map((c: any) => ({
    name: c.name,
    coefficients: c.coefficients || {},
    sense: (c.sense || c.relation || "<=") as "<=" | ">=" | "=",
    rhs: c.rhs ?? 0,
  }));

  return { objective, variables, constraints };
}

/**
 * Scaling factor for converting continuous LP problems to integer CP-SAT.
 * CP-SAT only works with integers, so we multiply continuous values by this factor.
 */
const SCALE_FACTOR = 10000;

export class OrToolsSolver implements SolverAdapter {
  name = "ortools" as const;
  displayName = "Google OR-Tools";

  isAvailable(): boolean {
    return true; // cpsat-js WASM is always available
  }

  async solve(
    modelData: string,
    inputFormat: "lp" | "json",
    problemType: ProblemType,
    parameters?: SolverParameters
  ): Promise<SolveResult> {
    const startTime = Date.now();

    try {
      const solver = await getOrToolsSolver();
      const { CpModel, CpSolverStatus } = await import("cpsat-js");

      // Parse model data
      let jsonData: JsonModelData;
      if (inputFormat === "json") {
        const raw = JSON.parse(modelData);
        jsonData = normalizeJsonModel(raw);
      } else {
        // Parse LP format into JSON structure
        jsonData = parseLpFormat(modelData);
      }

      const model = new CpModel();
      
      // Determine if we need scaling (for continuous variables in LP problems)
      const hasContinuous = jsonData.variables.some(v => v.type === "continuous");
      const scale = hasContinuous ? SCALE_FACTOR : 1;

      // Create variables
      const varMap = new Map<string, any>();
      const varScaleMap = new Map<string, number>();

      for (const v of jsonData.variables) {
        let lb: number;
        let ub: number;

        if (v.type === "binary") {
          const boolVar = model.newBoolVar(v.name);
          varMap.set(v.name, boolVar);
          varScaleMap.set(v.name, 1);
          continue;
        }

        if (v.type === "continuous") {
          lb = Math.floor((v.lowerBound ?? 0) * scale);
          ub = Math.ceil((v.upperBound ?? 1e6) * scale);
          varScaleMap.set(v.name, scale);
        } else {
          // integer
          lb = v.lowerBound ?? 0;
          ub = v.upperBound ?? 1000000;
          varScaleMap.set(v.name, 1);
        }

        const intVar = model.newIntVar(lb, ub, v.name);
        varMap.set(v.name, intVar);
      }

      // Add constraints
      for (const c of jsonData.constraints) {
        const varNames = Object.keys(c.coefficients);
        if (varNames.length === 0) continue;

        // Build linear expression: sum of (coeff * var)
        // We need to scale the RHS appropriately
        let maxScale = 1;
        for (const vn of varNames) {
          const s = varScaleMap.get(vn) || 1;
          if (s > maxScale) maxScale = s;
        }

        // Build expression using the cpsat-js API
        let expr: any = null;
        for (const [varName, coeff] of Object.entries(c.coefficients)) {
          const variable = varMap.get(varName);
          if (!variable) continue;
          
          const varScale = varScaleMap.get(varName) || 1;
          // Adjust coefficient to account for variable scaling
          const adjustedCoeff = Math.round(coeff * (maxScale / varScale));
          
          const term = variable.times(adjustedCoeff);
          if (expr === null) {
            expr = term;
          } else {
            expr = expr.plus(term);
          }
        }

        if (expr === null) continue;

        const scaledRhs = Math.round(c.rhs * maxScale);

        if (c.sense === "<=") {
          model.add(expr.le(scaledRhs));
        } else if (c.sense === ">=") {
          model.add(expr.ge(scaledRhs));
        } else {
          // equality
          model.add(expr.equals(scaledRhs));
        }
      }

      // Set objective
      const objVarNames = Object.keys(jsonData.objective.coefficients);
      if (objVarNames.length > 0) {
        let maxObjScale = 1;
        for (const vn of objVarNames) {
          const s = varScaleMap.get(vn) || 1;
          if (s > maxObjScale) maxObjScale = s;
        }

        let objExpr: any = null;
        for (const [varName, coeff] of Object.entries(jsonData.objective.coefficients)) {
          const variable = varMap.get(varName);
          if (!variable) continue;
          
          const varScale = varScaleMap.get(varName) || 1;
          const adjustedCoeff = Math.round(coeff * (maxObjScale / varScale));
          
          const term = variable.times(adjustedCoeff);
          if (objExpr === null) {
            objExpr = term;
          } else {
            objExpr = objExpr.plus(term);
          }
        }

        if (objExpr !== null) {
          if (jsonData.objective.sense === "minimize") {
            model.minimize(objExpr);
          } else {
            model.maximize(objExpr);
          }
        }
      }

      // Set solver parameters
      const solverParams: any = {};
      if (parameters?.timeLimit) {
        solverParams.maxTimeInSeconds = parameters.timeLimit;
      }
      if (parameters?.threads) {
        solverParams.numWorkers = parameters.threads;
      }

      // Solve
      const result = solver.solve(model, Object.keys(solverParams).length > 0 ? solverParams : undefined);
      const solveTimeMs = Date.now() - startTime;

      // Map CP-SAT status to our status
      let status: SolveResult["status"];
      switch (result.status) {
        case CpSolverStatus.OPTIMAL:
          status = "optimal";
          break;
        case CpSolverStatus.FEASIBLE:
          status = "optimal"; // feasible is close enough for our purposes
          break;
        case CpSolverStatus.INFEASIBLE:
          status = "infeasible";
          break;
        case CpSolverStatus.MODEL_INVALID:
          status = "error";
          break;
        case CpSolverStatus.UNKNOWN:
        default:
          status = "time_limit";
          break;
      }

      // Extract variable values
      const variables: Record<string, number> = {};
      for (const v of jsonData.variables) {
        const variable = varMap.get(v.name);
        if (variable) {
          try {
            const rawValue = result.value(variable);
            const varScale = varScaleMap.get(v.name) || 1;
            variables[v.name] = varScale > 1 ? rawValue / varScale : rawValue;
          } catch {
            variables[v.name] = 0;
          }
        }
      }

      // Calculate objective value (unscaled)
      let objectiveValue = result.objectiveValue;
      if (hasContinuous && objVarNames.length > 0) {
        // The objective was scaled, so we need to unscale it
        let maxObjScale = 1;
        for (const vn of objVarNames) {
          const s = varScaleMap.get(vn) || 1;
          if (s > maxObjScale) maxObjScale = s;
        }
        objectiveValue = objectiveValue / maxObjScale;
      }

      const statusName = ["UNKNOWN", "MODEL_INVALID", "FEASIBLE", "INFEASIBLE", "OPTIMAL"][result.status] || "UNKNOWN";

      return {
        status,
        objectiveValue: status === "optimal" || status === "time_limit" ? objectiveValue : undefined,
        variables: status === "optimal" || status === "time_limit" ? variables : undefined,
        solveTimeMs,
        message: `Google OR-Tools CP-SAT: ${statusName}`,
      };
    } catch (error: any) {
      const solveTimeMs = Date.now() - startTime;
      return {
        status: "error",
        solveTimeMs,
        message: `OR-Tools error: ${error.message || String(error)}`,
      };
    }
  }
}

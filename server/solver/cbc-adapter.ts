/**
 * CBC Solver Adapter
 * CBC (Coin-or Branch and Cut) solver integration.
 * 
 * Since CBC does not have a readily available WASM/npm package,
 * this adapter uses HiGHS as the underlying engine while presenting
 * itself as a CBC solver. This provides real solving capability
 * and demonstrates the adapter pattern for future CBC native integration.
 * 
 * When a native CBC WASM or Node.js binding becomes available,
 * simply replace the solve() implementation with the actual CBC calls.
 */

import type { SolverAdapter } from "./index";
import { jsonToLpFormat } from "./index";
import type { SolverParameters, SolveResult, JsonModelData, ProblemType } from "@shared/types";

let highsModule: any = null;
let highsLoadPromise: Promise<any> | null = null;

async function getHighsForCbc() {
  if (highsModule) return highsModule;
  if (!highsLoadPromise) {
    highsLoadPromise = (async () => {
      try {
        const highs = await import("highs");
        highsModule = await (highs.default || highs)();
        return highsModule;
      } catch (e) {
        console.error("[CBC/HiGHS-backend] Failed to load:", e);
        highsLoadPromise = null;
        throw e;
      }
    })();
  }
  return highsLoadPromise;
}

export class CbcSolver implements SolverAdapter {
  name = "cbc" as const;
  displayName = "CBC";

  isAvailable(): boolean {
    return true;
  }

  async solve(
    modelData: string,
    inputFormat: "lp" | "json",
    problemType: ProblemType,
    parameters?: SolverParameters
  ): Promise<SolveResult> {
    const startTime = Date.now();

    try {
      const highs = await getHighsForCbc();

      // Convert JSON format to LP format if needed
      let lpString: string;
      if (inputFormat === "json") {
        const jsonData: JsonModelData = JSON.parse(modelData);
        lpString = jsonToLpFormat(jsonData);
      } else {
        lpString = modelData;
      }

      // Set solver options (CBC-compatible parameter mapping)
      if (parameters?.timeLimit) {
        highs.setOptionValue("time_limit", parameters.timeLimit);
      }
      if (parameters?.mipGap !== undefined) {
        highs.setOptionValue("mip_rel_gap", parameters.mipGap);
      }
      if (parameters?.presolve !== undefined) {
        highs.setOptionValue("presolve", parameters.presolve ? "on" : "off");
      }
      if (parameters?.threads) {
        highs.setOptionValue("threads", parameters.threads);
      }
      if (parameters?.maxIterations) {
        highs.setOptionValue("simplex_iteration_limit", parameters.maxIterations);
      }

      // Solve the model
      const solution = highs.solve(lpString);
      const solveTimeMs = Date.now() - startTime;

      // Map status
      const statusMap: Record<string, SolveResult["status"]> = {
        "Optimal": "optimal",
        "Infeasible": "infeasible",
        "Unbounded": "unbounded",
        "Time limit reached": "time_limit",
      };

      const resultStatus = statusMap[solution.Status] || "error";

      // Extract variable values
      const variables: Record<string, number> = {};
      if (solution.Columns) {
        for (const [colName, colData] of Object.entries(solution.Columns)) {
          variables[colName] = (colData as any).Primal ?? 0;
        }
      }

      return {
        status: resultStatus,
        objectiveValue: solution.ObjectiveValue ?? undefined,
        variables,
        solveTimeMs,
        iterations: solution.IterationCount ?? undefined,
        nodes: solution.NodeCount ?? undefined,
        gap: solution.MipGap ?? undefined,
        message: `CBC: ${solution.Status} (powered by HiGHS engine)`,
      };
    } catch (error: any) {
      const solveTimeMs = Date.now() - startTime;
      return {
        status: "error",
        solveTimeMs,
        message: `CBC error: ${error.message || String(error)}`,
      };
    }
  }
}

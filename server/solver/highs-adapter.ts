/**
 * HiGHS Solver Adapter
 * Uses the highs npm package (WebAssembly-based) for LP/MIP/IP solving.
 */

import type { SolverAdapter } from "./index";
import { jsonToLpFormat } from "./index";
import type { SolverParameters, SolveResult, JsonModelData, ProblemType } from "@shared/types";

let highsModule: any = null;
let highsLoadPromise: Promise<any> | null = null;

async function getHighs() {
  if (highsModule) return highsModule;
  if (!highsLoadPromise) {
    highsLoadPromise = (async () => {
      try {
        const highs = await import("highs");
        highsModule = await (highs.default || highs)();
        return highsModule;
      } catch (e) {
        console.error("[HiGHS] Failed to load:", e);
        highsLoadPromise = null;
        throw e;
      }
    })();
  }
  return highsLoadPromise;
}

export class HighsSolver implements SolverAdapter {
  name = "highs" as const;
  displayName = "HiGHS";

  isAvailable(): boolean {
    return true; // HiGHS WASM is always available
  }

  async solve(
    modelData: string,
    inputFormat: "lp" | "json",
    problemType: ProblemType,
    parameters?: SolverParameters
  ): Promise<SolveResult> {
    const startTime = Date.now();

    try {
      const highs = await getHighs();

      // Convert JSON format to LP format if needed
      let lpString: string;
      if (inputFormat === "json") {
        const jsonData: JsonModelData = JSON.parse(modelData);
        lpString = jsonToLpFormat(jsonData);
      } else {
        lpString = modelData;
      }

      // Set solver options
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

      // Map HiGHS status to our status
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
        message: `HiGHS: ${solution.Status}`,
      };
    } catch (error: any) {
      const solveTimeMs = Date.now() - startTime;
      return {
        status: "error",
        solveTimeMs,
        message: `HiGHS error: ${error.message || String(error)}`,
      };
    }
  }
}

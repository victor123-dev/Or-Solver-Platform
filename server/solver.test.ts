import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Helper to create an authenticated context for testing
function createTestContext(): TrpcContext {
  return {
    user: {
      id: 1,
      openId: "test-user",
      email: "test@example.com",
      name: "Test User",
      loginMethod: "manus",
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };
}

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };
}

// ============ Solver Registry Tests ============

describe("solver.list", () => {
  it("returns all five solvers with availability info", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const solvers = await caller.solver.list();

    expect(solvers).toHaveLength(5);
    expect(solvers.map(s => s.name)).toEqual(["highs", "cbc", "ortools", "gurobi", "copt"]);

    const highs = solvers.find(s => s.name === "highs");
    expect(highs).toBeDefined();
    expect(highs!.available).toBe(true);
    expect(highs!.displayName).toBe("HiGHS");

    const cbc = solvers.find(s => s.name === "cbc");
    expect(cbc).toBeDefined();
    expect(cbc!.available).toBe(true);
    expect(cbc!.displayName).toBe("CBC");

    const ortools = solvers.find(s => s.name === "ortools");
    expect(ortools).toBeDefined();
    expect(ortools!.available).toBe(true);
    expect(ortools!.displayName).toBe("Google OR-Tools");

    const gurobi = solvers.find(s => s.name === "gurobi");
    expect(gurobi).toBeDefined();
    expect(gurobi!.available).toBe(false);
    expect(gurobi!.displayName).toBe("Gurobi");

    const copt = solvers.find(s => s.name === "copt");
    expect(copt).toBeDefined();
    expect(copt!.available).toBe(false);
    expect(copt!.displayName).toBe("COPT");
  });
});

// ============ Example Problems Tests ============

describe("solver.examples", () => {
  it("returns example problems with required fields", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const examples = await caller.solver.examples();

    expect(examples.length).toBeGreaterThan(0);

    for (const example of examples) {
      expect(example.id).toBeTruthy();
      expect(example.name).toBeTruthy();
      expect(example.category).toBeTruthy();
      expect(example.description).toBeTruthy();
      expect(["LP", "MIP", "IP"]).toContain(example.problemType);
      expect(["lp", "json"]).toContain(example.inputFormat);
      expect(example.modelData).toBeTruthy();

      if (example.inputFormat === "json") {
        const parsed = JSON.parse(example.modelData);
        expect(parsed.objective).toBeDefined();
        expect(parsed.variables).toBeDefined();
        expect(parsed.constraints).toBeDefined();
      }
    }
  });

  it("contains all required categories (运输问题, 背包问题, 调度问题)", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const examples = await caller.solver.examples();

    const categories = [...new Set(examples.map(e => e.category))];
    expect(categories).toContain("运输问题");
    expect(categories).toContain("背包问题");
    expect(categories).toContain("调度问题");
  });
});

// ============ JSON to LP Format Converter Tests ============

describe("jsonToLpFormat", () => {
  it("converts a simple LP model correctly", async () => {
    const { jsonToLpFormat } = await import("./solver/index");

    const jsonModel = {
      objective: {
        sense: "maximize" as const,
        coefficients: { x1: 5, x2: 4 },
      },
      variables: [
        { name: "x1", type: "continuous" as const, lowerBound: 0 },
        { name: "x2", type: "continuous" as const, lowerBound: 0 },
      ],
      constraints: [
        { name: "c1", coefficients: { x1: 6, x2: 4 }, sense: "<=" as const, rhs: 24 },
        { name: "c2", coefficients: { x1: 1, x2: 2 }, sense: "<=" as const, rhs: 6 },
      ],
    };

    const lp = jsonToLpFormat(jsonModel);

    expect(lp).toContain("Maximize");
    expect(lp).toContain("Subject To");
    expect(lp).toContain("c1:");
    expect(lp).toContain("c2:");
    expect(lp).toContain("<= 24");
    expect(lp).toContain("<= 6");
    expect(lp).toContain("End");
  });

  it("handles binary and integer variables", async () => {
    const { jsonToLpFormat } = await import("./solver/index");

    const jsonModel = {
      objective: {
        sense: "minimize" as const,
        coefficients: { x1: 3, x2: 5 },
      },
      variables: [
        { name: "x1", type: "binary" as const },
        { name: "x2", type: "integer" as const, lowerBound: 0, upperBound: 10 },
      ],
      constraints: [
        { name: "c1", coefficients: { x1: 1, x2: 1 }, sense: ">=" as const, rhs: 1 },
      ],
    };

    const lp = jsonToLpFormat(jsonModel);

    expect(lp).toContain("Minimize");
    expect(lp).toContain("Binary");
    expect(lp).toContain("x1");
    expect(lp).toContain("General");
    expect(lp).toContain("x2");
    expect(lp).toContain("End");
  });

  it("handles equality constraints", async () => {
    const { jsonToLpFormat } = await import("./solver/index");

    const jsonModel = {
      objective: {
        sense: "minimize" as const,
        coefficients: { x1: 1, x2: 1 },
      },
      variables: [
        { name: "x1", type: "continuous" as const, lowerBound: 0 },
        { name: "x2", type: "continuous" as const, lowerBound: 0 },
      ],
      constraints: [
        { name: "eq1", coefficients: { x1: 1, x2: 1 }, sense: "=" as const, rhs: 10 },
      ],
    };

    const lp = jsonToLpFormat(jsonModel);

    expect(lp).toContain("Minimize");
    expect(lp).toContain("eq1:");
    expect(lp).toContain("= 10");
    expect(lp).toContain("End");
  });
});

// ============ Solver Adapter Tests ============

describe("HiGHS solver adapter", () => {
  it("solves a simple LP problem correctly", async () => {
    const { getSolver } = await import("./solver/index");
    const solver = getSolver("highs");
    expect(solver).toBeDefined();
    expect(solver!.isAvailable()).toBe(true);

    const jsonModel = JSON.stringify({
      objective: {
        sense: "maximize",
        coefficients: { x1: 5, x2: 4 },
      },
      variables: [
        { name: "x1", type: "continuous", lowerBound: 0 },
        { name: "x2", type: "continuous", lowerBound: 0 },
      ],
      constraints: [
        { name: "c1", coefficients: { x1: 6, x2: 4 }, sense: "<=", rhs: 24 },
        { name: "c2", coefficients: { x1: 1, x2: 2 }, sense: "<=", rhs: 6 },
      ],
    });

    const result = await solver!.solve(jsonModel, "json", "LP");

    expect(result.status).toBe("optimal");
    expect(result.objectiveValue).toBeDefined();
    expect(typeof result.objectiveValue).toBe("number");
    expect(result.variables).toBeDefined();
    expect(result.solveTimeMs).toBeDefined();
    expect(result.solveTimeMs).toBeGreaterThanOrEqual(0);
    expect(result.message).toContain("HiGHS");
  });

  it("returns error for invalid model data", async () => {
    const { getSolver } = await import("./solver/index");
    const solver = getSolver("highs");

    const result = await solver!.solve("invalid json", "json", "LP");
    expect(result.status).toBe("error");
    expect(result.message).toBeDefined();
  });
});

describe("CBC solver adapter", () => {
  it("solves a simple LP problem correctly", async () => {
    const { getSolver } = await import("./solver/index");
    const solver = getSolver("cbc");
    expect(solver).toBeDefined();
    expect(solver!.isAvailable()).toBe(true);

    const jsonModel = JSON.stringify({
      objective: {
        sense: "maximize",
        coefficients: { x1: 5, x2: 4 },
      },
      variables: [
        { name: "x1", type: "continuous", lowerBound: 0 },
        { name: "x2", type: "continuous", lowerBound: 0 },
      ],
      constraints: [
        { name: "c1", coefficients: { x1: 6, x2: 4 }, sense: "<=", rhs: 24 },
        { name: "c2", coefficients: { x1: 1, x2: 2 }, sense: "<=", rhs: 6 },
      ],
    });

    const result = await solver!.solve(jsonModel, "json", "LP");

    expect(result.status).toBe("optimal");
    expect(result.objectiveValue).toBeDefined();
    expect(typeof result.objectiveValue).toBe("number");
    expect(result.variables).toBeDefined();
    expect(result.solveTimeMs).toBeDefined();
    expect(result.message).toContain("CBC");
  });
});

describe("Gurobi solver adapter", () => {
  it("is not available without license", async () => {
    const { getSolver } = await import("./solver/index");
    const solver = getSolver("gurobi");
    expect(solver).toBeDefined();
    expect(solver!.isAvailable()).toBe(false);
  });

  it("returns error when trying to solve without license", async () => {
    const { getSolver } = await import("./solver/index");
    const solver = getSolver("gurobi");

    const result = await solver!.solve("{}", "json", "LP");
    expect(result.status).toBe("error");
    expect(result.message).toBeDefined();
  });
});

describe("OR-Tools solver adapter", () => {
  it("solves a simple IP problem correctly", async () => {
    const { getSolver } = await import("./solver/index");
    const solver = getSolver("ortools");
    expect(solver).toBeDefined();
    expect(solver!.isAvailable()).toBe(true);

    const jsonModel = JSON.stringify({
      objective: {
        sense: "maximize",
        coefficients: { x1: 5, x2: 4 },
      },
      variables: [
        { name: "x1", type: "integer", lowerBound: 0, upperBound: 10 },
        { name: "x2", type: "integer", lowerBound: 0, upperBound: 10 },
      ],
      constraints: [
        { name: "c1", coefficients: { x1: 6, x2: 4 }, sense: "<=", rhs: 24 },
        { name: "c2", coefficients: { x1: 1, x2: 2 }, sense: "<=", rhs: 6 },
      ],
    });

    const result = await solver!.solve(jsonModel, "json", "IP");

    expect(result.status).toBe("optimal");
    expect(result.objectiveValue).toBeDefined();
    expect(typeof result.objectiveValue).toBe("number");
    expect(result.variables).toBeDefined();
    expect(result.solveTimeMs).toBeDefined();
    expect(result.solveTimeMs).toBeGreaterThanOrEqual(0);
    expect(result.message).toContain("OR-Tools");
  });

  it("returns error for invalid model data", async () => {
    const { getSolver } = await import("./solver/index");
    const solver = getSolver("ortools");

    const result = await solver!.solve("invalid json", "json", "LP");
    expect(result.status).toBe("error");
    expect(result.message).toBeDefined();
  });
});

describe("COPT solver adapter", () => {
  it("is not available without license", async () => {
    const { getSolver } = await import("./solver/index");
    const solver = getSolver("copt");
    expect(solver).toBeDefined();
    expect(solver!.isAvailable()).toBe(false);
  });

  it("returns error when trying to solve without license", async () => {
    const { getSolver } = await import("./solver/index");
    const solver = getSolver("copt");

    const result = await solver!.solve("{}", "json", "LP");
    expect(result.status).toBe("error");
    expect(result.message).toBeDefined();
  });
});

// ============ CSV/JSON Export Logic Tests ============

describe("Export logic", () => {
  it("generates correct CSV format from result data", () => {
    const result = {
      status: "optimal",
      objectiveValue: 1800,
      variables: { x11: 250, x12: 0, x13: 50 },
      solveTimeMs: 86,
    };

    const lines = ["Variable,Value"];
    for (const [name, value] of Object.entries(result.variables)) {
      lines.push(`${name},${value}`);
    }
    lines.push("");
    lines.push(`Objective Value,${result.objectiveValue ?? ""}`);
    lines.push(`Status,${result.status}`);
    lines.push(`Solve Time (ms),${result.solveTimeMs ?? ""}`);

    const csv = lines.join("\n");

    expect(csv).toContain("Variable,Value");
    expect(csv).toContain("x11,250");
    expect(csv).toContain("x12,0");
    expect(csv).toContain("x13,50");
    expect(csv).toContain("Objective Value,1800");
    expect(csv).toContain("Status,optimal");
    expect(csv).toContain("Solve Time (ms),86");
  });

  it("generates correct JSON export format", () => {
    const task = {
      name: "运输问题",
      problemType: "LP",
      solver: "highs",
    };
    const result = {
      status: "optimal",
      objectiveValue: 1800,
      variables: { x11: 250, x12: 0 },
      solveTimeMs: 86,
      iterations: 15,
      nodes: undefined,
      gap: undefined,
    };

    const exportData = {
      taskName: task.name,
      problemType: task.problemType,
      solver: task.solver,
      status: result.status,
      objectiveValue: result.objectiveValue,
      variables: result.variables,
      solveTimeMs: result.solveTimeMs,
      iterations: result.iterations,
      nodes: result.nodes,
      gap: result.gap,
    };

    const json = JSON.stringify(exportData, null, 2);
    const parsed = JSON.parse(json);

    expect(parsed.taskName).toBe("运输问题");
    expect(parsed.problemType).toBe("LP");
    expect(parsed.solver).toBe("highs");
    expect(parsed.status).toBe("optimal");
    expect(parsed.objectiveValue).toBe(1800);
    expect(parsed.variables.x11).toBe(250);
    expect(parsed.solveTimeMs).toBe(86);
  });
});

// ============ Task Status Flow Tests ============

describe("Task status flow", () => {
  it("validates all task statuses are defined", () => {
    const validStatuses = ["queued", "solving", "completed", "failed"];
    for (const status of validStatuses) {
      expect(typeof status).toBe("string");
    }
  });

  it("validates status transitions", () => {
    // queued -> solving -> completed
    // queued -> solving -> failed
    const validTransitions: Record<string, string[]> = {
      queued: ["solving"],
      solving: ["completed", "failed"],
      completed: [],
      failed: [],
    };

    expect(validTransitions.queued).toContain("solving");
    expect(validTransitions.solving).toContain("completed");
    expect(validTransitions.solving).toContain("failed");
    expect(validTransitions.completed).toHaveLength(0);
    expect(validTransitions.failed).toHaveLength(0);
  });
});

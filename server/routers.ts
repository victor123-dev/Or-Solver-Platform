import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import {
  createModel, getUserModels, getModelById, updateModel, deleteModel,
  createSolveTask, getUserTasks, getTaskById, updateTask,
  createPreset, getUserPresets, getPresetById, updatePreset, deletePreset,
} from "./db";
import { getSolver, getAvailableSolvers, jsonToLpFormat } from "./solver/index";
import { exampleProblems } from "./solver/examples";
import type { SolverParameters, SolveResult, SolverType } from "@shared/types";

export const appRouter = router({
  system: systemRouter,

  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // ============ Solver Info ============
  solver: router({
    list: publicProcedure.query(() => {
      return getAvailableSolvers();
    }),
    examples: publicProcedure.query(() => {
      return exampleProblems;
    }),
  }),

  // ============ Models ============
  model: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return getUserModels(ctx.user.id);
    }),

    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ ctx, input }) => {
        return getModelById(input.id, ctx.user.id);
      }),

    create: protectedProcedure
      .input(z.object({
        name: z.string().min(1).max(255),
        description: z.string().optional(),
        problemType: z.enum(["LP", "MIP", "IP"]),
        inputFormat: z.enum(["lp", "json"]),
        modelData: z.string().min(1),
      }))
      .mutation(async ({ ctx, input }) => {
        return createModel({
          userId: ctx.user.id,
          name: input.name,
          description: input.description ?? null,
          problemType: input.problemType,
          inputFormat: input.inputFormat,
          modelData: input.modelData,
        });
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().min(1).max(255).optional(),
        description: z.string().optional(),
        problemType: z.enum(["LP", "MIP", "IP"]).optional(),
        inputFormat: z.enum(["lp", "json"]).optional(),
        modelData: z.string().min(1).optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const { id, ...data } = input;
        await updateModel(id, ctx.user.id, data as any);
        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        await deleteModel(input.id, ctx.user.id);
        return { success: true };
      }),
  }),

  // ============ Solve Tasks ============
  task: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return getUserTasks(ctx.user.id);
    }),

    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ ctx, input }) => {
        return getTaskById(input.id, ctx.user.id);
      }),

    submit: protectedProcedure
      .input(z.object({
        name: z.string().min(1).max(255),
        problemType: z.enum(["LP", "MIP", "IP"]),
        solver: z.string().min(1),
        modelData: z.string().min(1),
        inputFormat: z.enum(["lp", "json"]),
        parameters: z.string().optional(),
        modelId: z.number().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        // Create task record
        const task = await createSolveTask({
          userId: ctx.user.id,
          modelId: input.modelId ?? null,
          name: input.name,
          problemType: input.problemType,
          solver: input.solver,
          status: "queued",
          modelData: input.modelData,
          parameters: input.parameters ?? null,
        });

        // Start solving asynchronously
        const taskId = task.id;
        setImmediate(async () => {
          try {
            await updateTask(taskId, { status: "solving" });

            const solver = getSolver(input.solver as SolverType);
            if (!solver) {
              await updateTask(taskId, {
                status: "failed",
                errorMessage: `Solver "${input.solver}" not found or not available.`,
                completedAt: new Date(),
              });
              return;
            }

            if (!solver.isAvailable()) {
              await updateTask(taskId, {
                status: "failed",
                errorMessage: `Solver "${solver.displayName}" is not available. Please check license configuration.`,
                completedAt: new Date(),
              });
              return;
            }

            const params: SolverParameters = input.parameters ? JSON.parse(input.parameters) : {};
            const result: SolveResult = await solver.solve(
              input.modelData,
              input.inputFormat,
              input.problemType,
              params
            );

            const isSuccess = result.status === "optimal" || result.status === "time_limit";
            await updateTask(taskId, {
              status: isSuccess ? "completed" : "failed",
              result: JSON.stringify(result),
              objectiveValue: result.objectiveValue !== undefined ? String(result.objectiveValue) : null,
              solveTime: result.solveTimeMs ?? null,
              errorMessage: !isSuccess ? (result.message ?? "Solve failed") : null,
              completedAt: new Date(),
            });
          } catch (error: any) {
            await updateTask(taskId, {
              status: "failed",
              errorMessage: error.message || "Unknown error during solving",
              completedAt: new Date(),
            });
          }
        });

        return { id: taskId, status: "queued" as const };
      }),
  }),

  // ============ Parameter Presets ============
  preset: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return getUserPresets(ctx.user.id);
    }),

    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ ctx, input }) => {
        return getPresetById(input.id, ctx.user.id);
      }),

    create: protectedProcedure
      .input(z.object({
        name: z.string().min(1).max(255),
        solver: z.string().min(1),
        parameters: z.string().min(1),
      }))
      .mutation(async ({ ctx, input }) => {
        return createPreset({
          userId: ctx.user.id,
          name: input.name,
          solver: input.solver,
          parameters: input.parameters,
        });
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().min(1).max(255).optional(),
        solver: z.string().optional(),
        parameters: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const { id, ...data } = input;
        await updatePreset(id, ctx.user.id, data as any);
        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        await deletePreset(input.id, ctx.user.id);
        return { success: true };
      }),
  }),
});

export type AppRouter = typeof appRouter;

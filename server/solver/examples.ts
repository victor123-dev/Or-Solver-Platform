/**
 * Built-in classic OR example problems.
 */

import type { ExampleProblem } from "@shared/types";

export const exampleProblems: ExampleProblem[] = [
  // ============ 运输问题 ============
  {
    id: "transport-basic",
    name: "运输问题",
    category: "运输问题",
    description: "经典运输问题：将货物从3个仓库运送到4个客户，最小化总运输成本。每个仓库有供给量限制，每个客户有需求量要求。",
    problemType: "LP",
    inputFormat: "json",
    modelData: JSON.stringify({
      objective: {
        sense: "minimize",
        coefficients: {
          x11: 2, x12: 3, x13: 1, x14: 4,
          x21: 5, x22: 1, x23: 3, x24: 2,
          x31: 3, x32: 4, x33: 2, x34: 5
        }
      },
      variables: [
        { name: "x11", type: "continuous", lowerBound: 0 },
        { name: "x12", type: "continuous", lowerBound: 0 },
        { name: "x13", type: "continuous", lowerBound: 0 },
        { name: "x14", type: "continuous", lowerBound: 0 },
        { name: "x21", type: "continuous", lowerBound: 0 },
        { name: "x22", type: "continuous", lowerBound: 0 },
        { name: "x23", type: "continuous", lowerBound: 0 },
        { name: "x24", type: "continuous", lowerBound: 0 },
        { name: "x31", type: "continuous", lowerBound: 0 },
        { name: "x32", type: "continuous", lowerBound: 0 },
        { name: "x33", type: "continuous", lowerBound: 0 },
        { name: "x34", type: "continuous", lowerBound: 0 }
      ],
      constraints: [
        { name: "supply_1", coefficients: { x11: 1, x12: 1, x13: 1, x14: 1 }, sense: "<=", rhs: 300 },
        { name: "supply_2", coefficients: { x21: 1, x22: 1, x23: 1, x24: 1 }, sense: "<=", rhs: 400 },
        { name: "supply_3", coefficients: { x31: 1, x32: 1, x33: 1, x34: 1 }, sense: "<=", rhs: 500 },
        { name: "demand_1", coefficients: { x11: 1, x21: 1, x31: 1 }, sense: ">=", rhs: 250 },
        { name: "demand_2", coefficients: { x12: 1, x22: 1, x32: 1 }, sense: ">=", rhs: 350 },
        { name: "demand_3", coefficients: { x13: 1, x23: 1, x33: 1 }, sense: ">=", rhs: 200 },
        { name: "demand_4", coefficients: { x14: 1, x24: 1, x34: 1 }, sense: ">=", rhs: 150 }
      ]
    }, null, 2)
  },

  // ============ 背包问题 ============
  {
    id: "knapsack-01",
    name: "背包问题",
    category: "背包问题",
    description: "经典0-1背包问题：有6件物品，每件有重量和价值，背包容量为50kg，选择物品使总价值最大化。",
    problemType: "IP",
    inputFormat: "json",
    modelData: JSON.stringify({
      objective: {
        sense: "maximize",
        coefficients: {
          x1: 60, x2: 100, x3: 120, x4: 80, x5: 90, x6: 70
        }
      },
      variables: [
        { name: "x1", type: "binary" },
        { name: "x2", type: "binary" },
        { name: "x3", type: "binary" },
        { name: "x4", type: "binary" },
        { name: "x5", type: "binary" },
        { name: "x6", type: "binary" }
      ],
      constraints: [
        { name: "capacity", coefficients: { x1: 10, x2: 20, x3: 30, x4: 15, x5: 25, x6: 12 }, sense: "<=", rhs: 50 }
      ]
    }, null, 2)
  },

  // ============ 调度问题 ============
  {
    id: "scheduling-basic",
    name: "调度问题",
    category: "调度问题",
    description: "工人排班调度问题：安排5名工人在3个班次（早班、中班、晚班）工作，满足各班次最低人数要求，最小化总人力成本。",
    problemType: "MIP",
    inputFormat: "json",
    modelData: JSON.stringify({
      objective: {
        sense: "minimize",
        coefficients: {
          w1s1: 100, w1s2: 120, w1s3: 150,
          w2s1: 100, w2s2: 120, w2s3: 150,
          w3s1: 100, w3s2: 120, w3s3: 150,
          w4s1: 100, w4s2: 120, w4s3: 150,
          w5s1: 100, w5s2: 120, w5s3: 150
        }
      },
      variables: [
        { name: "w1s1", type: "binary" }, { name: "w1s2", type: "binary" }, { name: "w1s3", type: "binary" },
        { name: "w2s1", type: "binary" }, { name: "w2s2", type: "binary" }, { name: "w2s3", type: "binary" },
        { name: "w3s1", type: "binary" }, { name: "w3s2", type: "binary" }, { name: "w3s3", type: "binary" },
        { name: "w4s1", type: "binary" }, { name: "w4s2", type: "binary" }, { name: "w4s3", type: "binary" },
        { name: "w5s1", type: "binary" }, { name: "w5s2", type: "binary" }, { name: "w5s3", type: "binary" }
      ],
      constraints: [
        { name: "worker1_max", coefficients: { w1s1: 1, w1s2: 1, w1s3: 1 }, sense: "<=", rhs: 1 },
        { name: "worker2_max", coefficients: { w2s1: 1, w2s2: 1, w2s3: 1 }, sense: "<=", rhs: 1 },
        { name: "worker3_max", coefficients: { w3s1: 1, w3s2: 1, w3s3: 1 }, sense: "<=", rhs: 1 },
        { name: "worker4_max", coefficients: { w4s1: 1, w4s2: 1, w4s3: 1 }, sense: "<=", rhs: 1 },
        { name: "worker5_max", coefficients: { w5s1: 1, w5s2: 1, w5s3: 1 }, sense: "<=", rhs: 1 },
        { name: "shift1_min", coefficients: { w1s1: 1, w2s1: 1, w3s1: 1, w4s1: 1, w5s1: 1 }, sense: ">=", rhs: 2 },
        { name: "shift2_min", coefficients: { w1s2: 1, w2s2: 1, w3s2: 1, w4s2: 1, w5s2: 1 }, sense: ">=", rhs: 2 },
        { name: "shift3_min", coefficients: { w1s3: 1, w2s3: 1, w3s3: 1, w4s3: 1, w5s3: 1 }, sense: ">=", rhs: 1 }
      ]
    }, null, 2)
  },

  // ============ 生产计划问题 ============
  {
    id: "production-planning",
    name: "生产计划问题",
    category: "运输问题",
    description: "工厂生产计划：两种产品使用三种原材料，在资源约束下最大化利润。产品A利润40元/件，产品B利润30元/件。",
    problemType: "LP",
    inputFormat: "json",
    modelData: JSON.stringify({
      objective: {
        sense: "maximize",
        coefficients: { productA: 40, productB: 30 }
      },
      variables: [
        { name: "productA", type: "continuous", lowerBound: 0 },
        { name: "productB", type: "continuous", lowerBound: 0 }
      ],
      constraints: [
        { name: "material_1", coefficients: { productA: 2, productB: 1 }, sense: "<=", rhs: 100 },
        { name: "material_2", coefficients: { productA: 1, productB: 1 }, sense: "<=", rhs: 80 },
        { name: "material_3", coefficients: { productA: 1, productB: 3 }, sense: "<=", rhs: 120 }
      ]
    }, null, 2)
  },

  // ============ 投资组合问题 ============
  {
    id: "portfolio-selection",
    name: "投资组合问题",
    category: "背包问题",
    description: "投资组合选择：从5个投资项目中选择，在预算约束和风险限制下最大化预期收益。每个项目有不同的投资额、预期收益和风险评分。",
    problemType: "MIP",
    inputFormat: "json",
    modelData: JSON.stringify({
      objective: {
        sense: "maximize",
        coefficients: { proj1: 12, proj2: 8, proj3: 15, proj4: 10, proj5: 20 }
      },
      variables: [
        { name: "proj1", type: "binary" },
        { name: "proj2", type: "binary" },
        { name: "proj3", type: "binary" },
        { name: "proj4", type: "binary" },
        { name: "proj5", type: "binary" }
      ],
      constraints: [
        { name: "budget", coefficients: { proj1: 30, proj2: 20, proj3: 40, proj4: 25, proj5: 50 }, sense: "<=", rhs: 100 },
        { name: "risk_limit", coefficients: { proj1: 3, proj2: 1, proj3: 4, proj4: 2, proj5: 5 }, sense: "<=", rhs: 10 },
        { name: "min_projects", coefficients: { proj1: 1, proj2: 1, proj3: 1, proj4: 1, proj5: 1 }, sense: ">=", rhs: 2 }
      ]
    }, null, 2)
  },

  // ============ 设施选址问题 ============
  {
    id: "facility-location",
    name: "设施选址问题",
    category: "调度问题",
    description: "设施选址问题：从4个候选位置中选择开设仓库，服务3个客户区域，最小化建设成本和运输成本之和。",
    problemType: "MIP",
    inputFormat: "json",
    modelData: JSON.stringify({
      objective: {
        sense: "minimize",
        coefficients: {
          y1: 500, y2: 600, y3: 450, y4: 550,
          x11: 4, x12: 6, x13: 8,
          x21: 6, x22: 3, x23: 5,
          x31: 5, x32: 7, x33: 3,
          x41: 8, x42: 4, x43: 6
        }
      },
      variables: [
        { name: "y1", type: "binary" },
        { name: "y2", type: "binary" },
        { name: "y3", type: "binary" },
        { name: "y4", type: "binary" },
        { name: "x11", type: "continuous", lowerBound: 0 },
        { name: "x12", type: "continuous", lowerBound: 0 },
        { name: "x13", type: "continuous", lowerBound: 0 },
        { name: "x21", type: "continuous", lowerBound: 0 },
        { name: "x22", type: "continuous", lowerBound: 0 },
        { name: "x23", type: "continuous", lowerBound: 0 },
        { name: "x31", type: "continuous", lowerBound: 0 },
        { name: "x32", type: "continuous", lowerBound: 0 },
        { name: "x33", type: "continuous", lowerBound: 0 },
        { name: "x41", type: "continuous", lowerBound: 0 },
        { name: "x42", type: "continuous", lowerBound: 0 },
        { name: "x43", type: "continuous", lowerBound: 0 }
      ],
      constraints: [
        { name: "demand_1", coefficients: { x11: 1, x21: 1, x31: 1, x41: 1 }, sense: ">=", rhs: 80 },
        { name: "demand_2", coefficients: { x12: 1, x22: 1, x32: 1, x42: 1 }, sense: ">=", rhs: 70 },
        { name: "demand_3", coefficients: { x13: 1, x23: 1, x33: 1, x43: 1 }, sense: ">=", rhs: 60 },
        { name: "cap_1", coefficients: { x11: 1, x12: 1, x13: 1, y1: -200 }, sense: "<=", rhs: 0 },
        { name: "cap_2", coefficients: { x21: 1, x22: 1, x23: 1, y2: -200 }, sense: "<=", rhs: 0 },
        { name: "cap_3", coefficients: { x31: 1, x32: 1, x33: 1, y3: -200 }, sense: "<=", rhs: 0 },
        { name: "cap_4", coefficients: { x41: 1, x42: 1, x43: 1, y4: -200 }, sense: "<=", rhs: 0 }
      ]
    }, null, 2)
  }
];

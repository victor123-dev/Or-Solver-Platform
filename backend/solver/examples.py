import json
from schemas import ExampleProblem

example_problems = [
    ExampleProblem(
        id="transportation-1",
        name="运输问题",
        category="运输问题",
        description="经典运输问题：将货物从3个仓库运送到4个客户，最小化总运输成本。每个仓库有供给量限制，每个客户有需求量要求。",
        problem_type="LP",
        input_format="json",
        model_data=json.dumps({
            "objective": {
                "sense": "minimize",
                "coefficients": {"x11": 2, "x12": 3, "x13": 1, "x14": 4, "x21": 3, "x22": 2, "x23": 4, "x24": 1, "x31": 1, "x32": 4, "x33": 2, "x34": 3}
            },
            "variables": [
                {"name": "x11", "type": "continuous", "lower_bound": 0},
                {"name": "x12", "type": "continuous", "lower_bound": 0},
                {"name": "x13", "type": "continuous", "lower_bound": 0},
                {"name": "x14", "type": "continuous", "lower_bound": 0},
                {"name": "x21", "type": "continuous", "lower_bound": 0},
                {"name": "x22", "type": "continuous", "lower_bound": 0},
                {"name": "x23", "type": "continuous", "lower_bound": 0},
                {"name": "x24", "type": "continuous", "lower_bound": 0},
                {"name": "x31", "type": "continuous", "lower_bound": 0},
                {"name": "x32", "type": "continuous", "lower_bound": 0},
                {"name": "x33", "type": "continuous", "lower_bound": 0},
                {"name": "x34", "type": "continuous", "lower_bound": 0}
            ],
            "constraints": [
                {"name": "supply1", "coefficients": {"x11": 1, "x12": 1, "x13": 1, "x14": 1}, "sense": "<=", "rhs": 100},
                {"name": "supply2", "coefficients": {"x21": 1, "x22": 1, "x23": 1, "x24": 1}, "sense": "<=", "rhs": 150},
                {"name": "supply3", "coefficients": {"x31": 1, "x32": 1, "x33": 1, "x34": 1}, "sense": "<=", "rhs": 120},
                {"name": "demand1", "coefficients": {"x11": 1, "x21": 1, "x31": 1}, "sense": ">=", "rhs": 80},
                {"name": "demand2", "coefficients": {"x12": 1, "x22": 1, "x32": 1}, "sense": ">=", "rhs": 60},
                {"name": "demand3", "coefficients": {"x13": 1, "x23": 1, "x33": 1}, "sense": ">=", "rhs": 100},
                {"name": "demand4", "coefficients": {"x14": 1, "x24": 1, "x34": 1}, "sense": ">=", "rhs": 130}
            ]
        })
    ),
    ExampleProblem(
        id="transportation-2",
        name="运输问题（简化版）",
        category="运输问题",
        description="简化版运输问题：2个工厂供应3个市场，最小化运输成本。",
        problem_type="LP",
        input_format="json",
        model_data=json.dumps({
            "objective": {
                "sense": "minimize",
                "coefficients": {"x11": 5, "x12": 3, "x13": 4, "x21": 6, "x22": 4, "x23": 2}
            },
            "variables": [
                {"name": "x11", "type": "continuous", "lower_bound": 0},
                {"name": "x12", "type": "continuous", "lower_bound": 0},
                {"name": "x13", "type": "continuous", "lower_bound": 0},
                {"name": "x21", "type": "continuous", "lower_bound": 0},
                {"name": "x22", "type": "continuous", "lower_bound": 0},
                {"name": "x23", "type": "continuous", "lower_bound": 0}
            ],
            "constraints": [
                {"name": "plant1", "coefficients": {"x11": 1, "x12": 1, "x13": 1}, "sense": "<=", "rhs": 200},
                {"name": "plant2", "coefficients": {"x21": 1, "x22": 1, "x23": 1}, "sense": "<=", "rhs": 300},
                {"name": "market1", "coefficients": {"x11": 1, "x21": 1}, "sense": ">=", "rhs": 150},
                {"name": "market2", "coefficients": {"x12": 1, "x22": 1}, "sense": ">=", "rhs": 180},
                {"name": "market3", "coefficients": {"x13": 1, "x23": 1}, "sense": ">=", "rhs": 170}
            ]
        })
    ),
    ExampleProblem(
        id="knapsack-01",
        name="0-1背包问题",
        category="背包问题",
        description="经典0-1背包问题：有6件物品，每件有重量和价值，背包容量为50kg，选择物品使总价值最大化。",
        problem_type="IP",
        input_format="json",
        model_data=json.dumps({
            "objective": {
                "sense": "maximize",
                "coefficients": {"item1": 100, "item2": 60, "item3": 120, "item4": 80, "item5": 150, "item6": 70}
            },
            "variables": [
                {"name": "item1", "type": "binary"},
                {"name": "item2", "type": "binary"},
                {"name": "item3", "type": "binary"},
                {"name": "item4", "type": "binary"},
                {"name": "item5", "type": "binary"},
                {"name": "item6", "type": "binary"}
            ],
            "constraints": [
                {"name": "weight", "coefficients": {"item1": 20, "item2": 10, "item3": 30, "item4": 15, "item5": 25, "item6": 12}, "sense": "<=", "rhs": 50}
            ]
        })
    ),
    ExampleProblem(
        id="knapsack-bounded",
        name="有界背包问题",
        category="背包问题",
        description="有界背包问题：每种物品有数量限制，背包容量80kg，最大化总价值。",
        problem_type="IP",
        input_format="json",
        model_data=json.dumps({
            "objective": {
                "sense": "maximize",
                "coefficients": {"item1": 50, "item2": 30, "item3": 40}
            },
            "variables": [
                {"name": "item1", "type": "integer", "lower_bound": 0, "upper_bound": 3},
                {"name": "item2", "type": "integer", "lower_bound": 0, "upper_bound": 5},
                {"name": "item3", "type": "integer", "lower_bound": 0, "upper_bound": 2}
            ],
            "constraints": [
                {"name": "weight", "coefficients": {"item1": 15, "item2": 10, "item3": 20}, "sense": "<=", "rhs": 80}
            ]
        })
    ),
    ExampleProblem(
        id="production",
        name="生产计划问题",
        category="生产计划问题",
        description="工厂生产计划：两种产品使用三种原材料，在资源约束约束下最大化利润。产品A利润40元/件，产品B利润30元/件。",
        problem_type="LP",
        input_format="json",
        model_data=json.dumps({
            "objective": {
                "sense": "maximize",
                "coefficients": {"productA": 40, "productB": 30}
            },
            "variables": [
                {"name": "productA", "type": "continuous", "lower_bound": 0},
                {"name": "productB", "type": "continuous", "lower_bound": 0}
            ],
            "constraints": [
                {"name": "material1", "coefficients": {"productA": 2, "productB": 1}, "sense": "<=", "rhs": 100},
                {"name": "material2", "coefficients": {"productA": 1, "productB": 2}, "sense": "<=", "rhs": 80},
                {"name": "material3", "coefficients": {"productA": 1, "productB": 1}, "sense": "<=", "rhs": 60}
            ]
        })
    ),
    ExampleProblem(
        id="investment",
        name="投资组合问题",
        category="投资组合问题",
        description="投资组合选择：从5个投资项目中选择，在预算约束和风险限制下最大化预期收益。每个项目有不同的投资额、预期收益和风险评分。",
        problem_type="IP",
        input_format="json",
        model_data=json.dumps({
            "objective": {
                "sense": "maximize",
                "coefficients": {"proj1": 20, "proj2": 15, "proj3": 25, "proj4": 18, "proj5": 30}
            },
            "variables": [
                {"name": "proj1", "type": "binary"},
                {"name": "proj2", "type": "binary"},
                {"name": "proj3", "type": "binary"},
                {"name": "proj4", "type": "binary"},
                {"name": "proj5", "type": "binary"}
            ],
            "constraints": [
                {"name": "budget", "coefficients": {"proj1": 50, "proj2": 30, "proj3": 70, "proj4": 40, "proj5": 60}, "sense": "<=", "rhs": 150},
                {"name": "risk", "coefficients": {"proj1": 3, "proj2": 2, "proj3": 4, "proj4": 2, "proj5": 3}, "sense": "<=", "rhs": 10}
            ]
        })
    ),
    ExampleProblem(
        id="scheduling",
        name="人员排班问题",
        category="调度问题",
        description="工人排班调度问题：安排5名工人在3个班次（早班、中班、晚班）工作，满足各班次最低人数要求，最小化总人力成本。",
        problem_type="IP",
        input_format="json",
        model_data=json.dumps({
            "objective": {
                "sense": "minimize",
                "coefficients": {"w1_morning": 100, "w1_afternoon": 120, "w1_evening": 150, "w2_morning": 100, "w2_afternoon": 120, "w2_evening": 150, "w3_morning": 100, "w3_afternoon": 120, "w3_evening": 150, "w4_morning": 100, "w4_afternoon": 120, "w4_evening": 150, "w5_morning": 100, "w5_afternoon": 120, "w5_evening": 150}
            },
            "variables": [
                {"name": "w1_morning", "type": "binary"},
                {"name": "w1_afternoon", "type": "binary"},
                {"name": "w1_evening", "type": "binary"},
                {"name": "w2_morning", "type": "binary"},
                {"name": "w2_afternoon", "type": "binary"},
                {"name": "w2_evening", "type": "binary"},
                {"name": "w3_morning", "type": "binary"},
                {"name": "w3_afternoon", "type": "binary"},
                {"name": "w3_evening", "type": "binary"},
                {"name": "w4_morning", "type": "binary"},
                {"name": "w4_afternoon", "type": "binary"},
                {"name": "w4_evening", "type": "binary"},
                {"name": "w5_morning", "type": "binary"},
                {"name": "w5_afternoon", "type": "binary"},
                {"name": "w5_evening", "type": "binary"}
            ],
            "constraints": [
                {"name": "w1_shift", "coefficients": {"w1_morning": 1, "w1_afternoon": 1, "w1_evening": 1}, "sense": "<=", "rhs": 1},
                {"name": "w2_shift", "coefficients": {"w2_morning": 1, "w2_afternoon": 1, "w2_evening": 1}, "sense": "<=", "rhs": 1},
                {"name": "w3_shift", "coefficients": {"w3_morning": 1, "w3_afternoon": 1, "w3_evening": 1}, "sense": "<=", "rhs": 1},
                {"name": "w4_shift", "coefficients": {"w4_morning": 1, "w4_afternoon": 1, "w4_evening": 1}, "sense": "<=", "rhs": 1},
                {"name": "w5_shift", "coefficients": {"w5_morning": 1, "w5_afternoon": 1, "w5_evening": 1}, "sense": "<=", "rhs": 1},
                {"name": "morning_min", "coefficients": {"w1_morning": 1, "w2_morning": 1, "w3_morning": 1, "w4_morning": 1, "w5_morning": 1}, "sense": ">=", "rhs": 2},
                {"name": "afternoon_min", "coefficients": {"w1_afternoon": 1, "w2_afternoon": 1, "w3_afternoon": 1, "w4_afternoon": 1, "w5_afternoon": 1}, "sense": ">=", "rhs": 3},
                {"name": "evening_min", "coefficients": {"w1_evening": 1, "w2_evening": 1, "w3_evening": 1, "w4_evening": 1, "w5_evening": 1}, "sense": ">=", "rhs": 2}
            ]
        })
    ),
    ExampleProblem(
        id="scheduling-machine",
        name="机器调度问题",
        category="调度问题",
        description="机器调度问题：3台机器加工5个工件，每个工件需要在不同机器上加工，最小化最大完工时间。",
        problem_type="IP",
        input_format="json",
        model_data=json.dumps({
            "objective": {
                "sense": "minimize",
                "coefficients": {"makespan": 1}
            },
            "variables": [
                {"name": "makespan", "type": "continuous", "lower_bound": 0},
                {"name": "x11", "type": "binary"},
                {"name": "x12", "type": "binary"},
                {"name": "x13", "type": "binary"},
                {"name": "x21", "type": "binary"},
                {"name": "x22", "type": "binary"},
                {"name": "x23", "type": "binary"},
                {"name": "x31", "type": "binary"},
                {"name": "x32", "type": "binary"},
                {"name": "x33", "type": "binary"},
                {"name": "x41", "type": "binary"},
                {"name": "x42", "type": "binary"},
                {"name": "x43", "type": "binary"},
                {"name": "x51", "type": "binary"},
                {"name": "x52", "type": "binary"},
                {"name": "x53", "type": "binary"}
            ],
            "constraints": [
                {"name": "job1", "coefficients": {"x11": 1, "x12": 1, "x13": 1}, "sense": "==", "rhs": 1},
                {"name": "job2", "coefficients": {"x21": 1, "x22": 1, "x23": 1}, "sense": "==", "rhs": 1},
                {"name": "job3", "coefficients": {"x31": 1, "x32": 1, "x33": 1}, "sense": "==", "rhs": 1},
                {"name": "job4", "coefficients": {"x41": 1, "x42": 1, "x43": 1}, "sense": "==", "rhs": 1},
                {"name": "job5", "coefficients": {"x51": 1, "x52": 1, "x53": 1}, "sense": "==", "rhs": 1},
                {"name": "machine1", "coefficients": {"x11": 2, "x21": 3, "x31": 1, "x41": 4, "x51": 2}, "sense": "<=", "rhs": 10},
                {"name": "machine2", "coefficients": {"x12": 3, "x22": 2, "x32": 4, "x42": 1, "x52": 3}, "sense": "<=", "rhs": 10},
                {"name": "machine3", "coefficients": {"x13": 1, "x23": 4, "x33": 2, "x43": 3, "x53": 1}, "sense": "<=", "rhs": 10}
            ]
        })
    ),
    ExampleProblem(
        id="facility-location",
        name="设施选址问题",
        category="设施选址问题",
        description="设施选址问题：从4个候选位置中选择开设仓库，服务3个客户区域，最小化建设成本和运输成本之和。",
        problem_type="IP",
        input_format="json",
        model_data=json.dumps({
            "objective": {
                "sense": "minimize",
                "coefficients": {"open1": 1000, "open2": 800, "open3": 1200, "open4": 900, "serve11": 5, "serve12": 8, "serve13": 6, "serve14": 10, "serve21": 7, "serve22": 4, "serve23": 9, "serve24": 6, "serve31": 8, "serve32": 6, "serve33": 5, "serve34": 7}
            },
            "variables": [
                {"name": "open1", "type": "binary"},
                {"name": "open2", "type": "binary"},
                {"name": "open3", "type": "binary"},
                {"name": "open4", "type": "binary"},
                {"name": "serve11", "type": "continuous", "lower_bound": 0},
                {"name": "serve12", "type": "continuous", "lower_bound": 0},
                {"name": "serve13", "type": "continuous", "lower_bound": 0},
                {"name": "serve14", "type": "continuous", "lower_bound": 0},
                {"name": "serve21", "type": "continuous", "lower_bound": 0},
                {"name": "serve22", "type": "continuous", "lower_bound": 0},
                {"name": "serve23", "type": "continuous", "lower_bound": 0},
                {"name": "serve24", "type": "continuous", "lower_bound": 0},
                {"name": "serve31", "type": "continuous", "lower_bound": 0},
                {"name": "serve32", "type": "continuous", "lower_bound": 0},
                {"name": "serve33", "type": "continuous", "lower_bound": 0},
                {"name": "serve34", "type": "continuous", "lower_bound": 0}
            ],
            "constraints": [
                {"name": "demand1", "coefficients": {"serve11": 1, "serve12": 1, "serve13": 1, "serve14": 1}, "sense": ">=", "rhs": 50},
                {"name": "demand2", "coefficients": {"serve21": 1, "serve22": 1, "serve23": 1, "serve24": 1}, "sense": ">=", "rhs": 60},
                {"name": "demand3", "coefficients": {"serve31": 1, "serve32": 1, "serve33": 1, "serve34": 1}, "sense": ">=", "rhs": 40},
                {"name": "cap1", "coefficients": {"serve11": 1, "serve21": 1, "serve31": 1}, "sense": "<=", "rhs": 100},
                {"name": "cap2", "coefficients": {"serve12": 1, "serve22": 1, "serve32": 1}, "sense": "<=", "rhs": 100},
                {"name": "cap3", "coefficients": {"serve13": 1, "serve23": 1, "serve33": 1}, "sense": "<=", "rhs": 100},
                {"name": "cap4", "coefficients": {"serve14": 1, "serve24": 1, "serve34": 1}, "sense": "<=", "rhs": 100}
            ]
        })
    ),
    ExampleProblem(
        id="chip-test-scheduling",
        name="芯片测试设备调度",
        category="芯片封测案例",
        description="【通富微电场景】芯片封测工厂有4台测试设备，需要测试6批不同型号的芯片。每批芯片在不同设备上的测试时间和成本不同，需要找到最优的设备分配方案，最小化总测试成本。",
        problem_type="IP",
        input_format="json",
        model_data=json.dumps({
            "objective": {
                "sense": "minimize",
                "coefficients": {"d1_c1": 120, "d1_c2": 150, "d1_c3": 100, "d1_c4": 180, "d2_c1": 90, "d2_c2": 110, "d2_c3": 80, "d2_c4": 130, "d3_c1": 130, "d3_c2": 140, "d3_c3": 120, "d3_c4": 160, "d4_c1": 85, "d4_c2": 95, "d4_c3": 75, "d4_c4": 115, "d5_c1": 140, "d5_c2": 160, "d5_c3": 130, "d5_c4": 190, "d6_c1": 100, "d6_c2": 120, "d6_c3": 90, "d6_c4": 145}
            },
            "variables": [
                {"name": "d1_c1", "type": "binary"},
                {"name": "d1_c2", "type": "binary"},
                {"name": "d1_c3", "type": "binary"},
                {"name": "d1_c4", "type": "binary"},
                {"name": "d2_c1", "type": "binary"},
                {"name": "d2_c2", "type": "binary"},
                {"name": "d2_c3", "type": "binary"},
                {"name": "d2_c4", "type": "binary"},
                {"name": "d3_c1", "type": "binary"},
                {"name": "d3_c2", "type": "binary"},
                {"name": "d3_c3", "type": "binary"},
                {"name": "d3_c4", "type": "binary"},
                {"name": "d4_c1", "type": "binary"},
                {"name": "d4_c2", "type": "binary"},
                {"name": "d4_c3", "type": "binary"},
                {"name": "d4_c4", "type": "binary"},
                {"name": "d5_c1", "type": "binary"},
                {"name": "d5_c2", "type": "binary"},
                {"name": "d5_c3", "type": "binary"},
                {"name": "d5_c4", "type": "binary"},
                {"name": "d6_c1", "type": "binary"},
                {"name": "d6_c2", "type": "binary"},
                {"name": "d6_c3", "type": "binary"},
                {"name": "d6_c4", "type": "binary"}
            ],
            "constraints": [
                {"name": "die1", "coefficients": {"d1_c1": 1, "d1_c2": 1, "d1_c3": 1, "d1_c4": 1}, "sense": "==", "rhs": 1},
                {"name": "die2", "coefficients": {"d2_c1": 1, "d2_c2": 1, "d2_c3": 1, "d2_c4": 1}, "sense": "==", "rhs": 1},
                {"name": "die3", "coefficients": {"d3_c1": 1, "d3_c2": 1, "d3_c3": 1, "d3_c4": 1}, "sense": "==", "rhs": 1},
                {"name": "die4", "coefficients": {"d4_c1": 1, "d4_c2": 1, "d4_c3": 1, "d4_c4": 1}, "sense": "==", "rhs": 1},
                {"name": "die5", "coefficients": {"d5_c1": 1, "d5_c2": 1, "d5_c3": 1, "d5_c4": 1}, "sense": "==", "rhs": 1},
                {"name": "die6", "coefficients": {"d6_c1": 1, "d6_c2": 1, "d6_c3": 1, "d6_c4": 1}, "sense": "==", "rhs": 1},
                {"name": "cap1", "coefficients": {"d1_c1": 1, "d2_c1": 1, "d3_c1": 1, "d4_c1": 1, "d5_c1": 1, "d6_c1": 1}, "sense": "<=", "rhs": 2},
                {"name": "cap2", "coefficients": {"d1_c2": 1, "d2_c2": 1, "d3_c2": 1, "d4_c2": 1, "d5_c2": 1, "d6_c2": 1}, "sense": "<=", "rhs": 2},
                {"name": "cap3", "coefficients": {"d1_c3": 1, "d2_c3": 1, "d3_c3": 1, "d4_c3": 1, "d5_c3": 1, "d6_c3": 1}, "sense": "<=", "rhs": 1},
                {"name": "cap4", "coefficients": {"d1_c4": 1, "d2_c4": 1, "d3_c4": 1, "d4_c4": 1, "d5_c4": 1, "d6_c4": 1}, "sense": "<=", "rhs": 1}
            ]
        })
    ),
    ExampleProblem(
        id="chip-capacity-allocation",
        name="芯片产能分配优化",
        category="芯片封测案例",
        description="【通富微电场景】封测工厂有3条生产线，接到了5家客户的订单。每条生产线的产能和成本不同，每个客户订单有最低和最高数量要求。需要找到最优的产能分配方案，最大化总利润。",
        problem_type="LP",
        input_format="json",
        model_data=json.dumps({
            "objective": {
                "sense": "maximize",
                "coefficients": {"line1_cust1": 8, "line1_cust2": 12, "line1_cust3": 10, "line1_cust4": 15, "line1_cust5": 9, "line2_cust1": 7, "line2_cust2": 10, "line2_cust3": 8, "line2_cust4": 13, "line2_cust5": 7, "line3_cust1": 9, "line3_cust2": 14, "line3_cust3": 11, "line3_cust4": 16, "line3_cust5": 10}
            },
            "variables": [
                {"name": "line1_cust1", "type": "continuous", "lower_bound": 0},
                {"name": "line1_cust2", "type": "continuous", "lower_bound": 0},
                {"name": "line1_cust3", "type": "continuous", "lower_bound": 0},
                {"name": "line1_cust4", "type": "continuous", "lower_bound": 0},
                {"name": "line1_cust5", "type": "continuous", "lower_bound": 0},
                {"name": "line2_cust1", "type": "continuous", "lower_bound": 0},
                {"name": "line2_cust2", "type": "continuous", "lower_bound": 0},
                {"name": "line2_cust3", "type": "continuous", "lower_bound": 0},
                {"name": "line2_cust4", "type": "continuous", "lower_bound": 0},
                {"name": "line2_cust5", "type": "continuous", "lower_bound": 0},
                {"name": "line3_cust1", "type": "continuous", "lower_bound": 0},
                {"name": "line3_cust2", "type": "continuous", "lower_bound": 0},
                {"name": "line3_cust3", "type": "continuous", "lower_bound": 0},
                {"name": "line3_cust4", "type": "continuous", "lower_bound": 0},
                {"name": "line3_cust5", "type": "continuous", "lower_bound": 0}
            ],
            "constraints": [
                {"name": "line1_cap", "coefficients": {"line1_cust1": 1, "line1_cust2": 1, "line1_cust3": 1, "line1_cust4": 1, "line1_cust5": 1}, "sense": "<=", "rhs": 500},
                {"name": "line2_cap", "coefficients": {"line2_cust1": 1, "line2_cust2": 1, "line2_cust3": 1, "line2_cust4": 1, "line2_cust5": 1}, "sense": "<=", "rhs": 800},
                {"name": "line3_cap", "coefficients": {"line3_cust1": 1, "line3_cust2": 1, "line3_cust3": 1, "line3_cust4": 1, "line3_cust5": 1}, "sense": "<=", "rhs": 600},
                {"name": "cust1_min", "coefficients": {"line1_cust1": 1, "line2_cust1": 1, "line3_cust1": 1}, "sense": ">=", "rhs": 200},
                {"name": "cust1_max", "coefficients": {"line1_cust1": 1, "line2_cust1": 1, "line3_cust1": 1}, "sense": "<=", "rhs": 400},
                {"name": "cust2_min", "coefficients": {"line1_cust2": 1, "line2_cust2": 1, "line3_cust2": 1}, "sense": ">=", "rhs": 150},
                {"name": "cust2_max", "coefficients": {"line1_cust2": 1, "line2_cust2": 1, "line3_cust2": 1}, "sense": "<=", "rhs": 300},
                {"name": "cust3_min", "coefficients": {"line1_cust3": 1, "line2_cust3": 1, "line3_cust3": 1}, "sense": ">=", "rhs": 100},
                {"name": "cust3_max", "coefficients": {"line1_cust3": 1, "line2_cust3": 1, "line3_cust3": 1}, "sense": "<=", "rhs": 250},
                {"name": "cust4_min", "coefficients": {"line1_cust4": 1, "line2_cust4": 1, "line3_cust4": 1}, "sense": ">=", "rhs": 180},
                {"name": "cust4_max", "coefficients": {"line1_cust4": 1, "line2_cust4": 1, "line3_cust4": 1}, "sense": "<=", "rhs": 350},
                {"name": "cust5_min", "coefficients": {"line1_cust5": 1, "line2_cust5": 1, "line3_cust5": 1}, "sense": ">=", "rhs": 120},
                {"name": "cust5_max", "coefficients": {"line1_cust5": 1, "line2_cust5": 1, "line3_cust5": 1}, "sense": "<=", "rhs": 200}
            ]
        })
    ),
    ExampleProblem(
        id="chip-material-purchase",
        name="芯片原材料采购优化",
        category="芯片封测案例",
        description="【通富微电场景】芯片封测需要采购5种关键原材料，每种原材料有3个供应商可选。供应商的价格、交货时间和质量等级不同。需要在满足质量要求的前提下，最小化采购成本。",
        problem_type="IP",
        input_format="json",
        model_data=json.dumps({
            "objective": {
                "sense": "minimize",
                "coefficients": {"mat1_sup1": 150, "mat1_sup2": 140, "mat1_sup3": 160, "mat2_sup1": 200, "mat2_sup2": 185, "mat2_sup3": 210, "mat3_sup1": 80, "mat3_sup2": 75, "mat3_sup3": 85, "mat4_sup1": 120, "mat4_sup2": 110, "mat4_sup3": 130, "mat5_sup1": 90, "mat5_sup2": 85, "mat5_sup3": 95}
            },
            "variables": [
                {"name": "mat1_sup1", "type": "continuous", "lower_bound": 0},
                {"name": "mat1_sup2", "type": "continuous", "lower_bound": 0},
                {"name": "mat1_sup3", "type": "continuous", "lower_bound": 0},
                {"name": "mat2_sup1", "type": "continuous", "lower_bound": 0},
                {"name": "mat2_sup2", "type": "continuous", "lower_bound": 0},
                {"name": "mat2_sup3", "type": "continuous", "lower_bound": 0},
                {"name": "mat3_sup1", "type": "continuous", "lower_bound": 0},
                {"name": "mat3_sup2", "type": "continuous", "lower_bound": 0},
                {"name": "mat3_sup3", "type": "continuous", "lower_bound": 0},
                {"name": "mat4_sup1", "type": "continuous", "lower_bound": 0},
                {"name": "mat4_sup2", "type": "continuous", "lower_bound": 0},
                {"name": "mat4_sup3", "type": "continuous", "lower_bound": 0},
                {"name": "mat5_sup1", "type": "continuous", "lower_bound": 0},
                {"name": "mat5_sup2", "type": "continuous", "lower_bound": 0},
                {"name": "mat5_sup3", "type": "continuous", "lower_bound": 0}
            ],
            "constraints": [
                {"name": "mat1_demand", "coefficients": {"mat1_sup1": 1, "mat1_sup2": 1, "mat1_sup3": 1}, "sense": ">=", "rhs": 500},
                {"name": "mat2_demand", "coefficients": {"mat2_sup1": 1, "mat2_sup2": 1, "mat2_sup3": 1}, "sense": ">=", "rhs": 300},
                {"name": "mat3_demand", "coefficients": {"mat3_sup1": 1, "mat3_sup2": 1, "mat3_sup3": 1}, "sense": ">=", "rhs": 800},
                {"name": "mat4_demand", "coefficients": {"mat4_sup1": 1, "mat4_sup2": 1, "mat4_sup3": 1}, "sense": ">=", "rhs": 400},
                {"name": "mat5_demand", "coefficients": {"mat5_sup1": 1, "mat5_sup2": 1, "mat5_sup3": 1}, "sense": ">=", "rhs": 600},
                {"name": "sup1_cap", "coefficients": {"mat1_sup1": 1, "mat2_sup1": 1, "mat3_sup1": 1, "mat4_sup1": 1, "mat5_sup1": 1}, "sense": "<=", "rhs": 1000},
                {"name": "sup2_cap", "coefficients": {"mat1_sup2": 1, "mat2_sup2": 1, "mat3_sup2": 1, "mat4_sup2": 1, "mat5_sup2": 1}, "sense": "<=", "rhs": 800},
                {"name": "sup3_cap", "coefficients": {"mat1_sup3": 1, "mat2_sup3": 1, "mat3_sup3": 1, "mat4_sup3": 1, "mat5_sup3": 1}, "sense": "<=", "rhs": 1200}
            ]
        })
    ),
    ExampleProblem(
        id="chip-quality-inspection",
        name="芯片质检人员调度",
        category="芯片封测案例",
        description="【通富微电场景】芯片封测完成后需要进行质量检测。工厂有8名质检人员，需要分配到3个检测岗位。每个岗位有不同的技能要求和工作量，需要合理分配人员以最大化检测效率。",
        problem_type="IP",
        input_format="json",
        model_data=json.dumps({
            "objective": {
                "sense": "maximize",
                "coefficients": {"p1_station1": 95, "p1_station2": 85, "p1_station3": 70, "p2_station1": 88, "p2_station2": 92, "p2_station3": 75, "p3_station1": 90, "p3_station2": 88, "p3_station3": 82, "p4_station1": 82, "p4_station2": 90, "p4_station3": 88, "p5_station1": 93, "p5_station2": 80, "p5_station3": 78, "p6_station1": 85, "p6_station2": 86, "p6_station3": 90, "p7_station1": 88, "p7_station2": 91, "p7_station3": 85, "p8_station1": 91, "p8_station2": 84, "p8_station3": 80}
            },
            "variables": [
                {"name": "p1_station1", "type": "binary"},
                {"name": "p1_station2", "type": "binary"},
                {"name": "p1_station3", "type": "binary"},
                {"name": "p2_station1", "type": "binary"},
                {"name": "p2_station2", "type": "binary"},
                {"name": "p2_station3", "type": "binary"},
                {"name": "p3_station1", "type": "binary"},
                {"name": "p3_station2", "type": "binary"},
                {"name": "p3_station3", "type": "binary"},
                {"name": "p4_station1", "type": "binary"},
                {"name": "p4_station2", "type": "binary"},
                {"name": "p4_station3", "type": "binary"},
                {"name": "p5_station1", "type": "binary"},
                {"name": "p5_station2", "type": "binary"},
                {"name": "p5_station3", "type": "binary"},
                {"name": "p6_station1", "type": "binary"},
                {"name": "p6_station2", "type": "binary"},
                {"name": "p6_station3", "type": "binary"},
                {"name": "p7_station1", "type": "binary"},
                {"name": "p7_station2", "type": "binary"},
                {"name": "p7_station3", "type": "binary"},
                {"name": "p8_station1", "type": "binary"},
                {"name": "p8_station2", "type": "binary"},
                {"name": "p8_station3", "type": "binary"}
            ],
            "constraints": [
                {"name": "p1_assign", "coefficients": {"p1_station1": 1, "p1_station2": 1, "p1_station3": 1}, "sense": "==", "rhs": 1},
                {"name": "p2_assign", "coefficients": {"p2_station1": 1, "p2_station2": 1, "p2_station3": 1}, "sense": "==", "rhs": 1},
                {"name": "p3_assign", "coefficients": {"p3_station1": 1, "p3_station2": 1, "p3_station3": 1}, "sense": "==", "rhs": 1},
                {"name": "p4_assign", "coefficients": {"p4_station1": 1, "p4_station2": 1, "p4_station3": 1}, "sense": "==", "rhs": 1},
                {"name": "p5_assign", "coefficients": {"p5_station1": 1, "p5_station2": 1, "p5_station3": 1}, "sense": "==", "rhs": 1},
                {"name": "p6_assign", "coefficients": {"p6_station1": 1, "p6_station2": 1, "p6_station3": 1}, "sense": "==", "rhs": 1},
                {"name": "p7_assign", "coefficients": {"p7_station1": 1, "p7_station2": 1, "p7_station3": 1}, "sense": "==", "rhs": 1},
                {"name": "p8_assign", "coefficients": {"p8_station1": 1, "p8_station2": 1, "p8_station3": 1}, "sense": "==", "rhs": 1},
                {"name": "station1_min", "coefficients": {"p1_station1": 1, "p2_station1": 1, "p3_station1": 1, "p4_station1": 1, "p5_station1": 1, "p6_station1": 1, "p7_station1": 1, "p8_station1": 1}, "sense": ">=", "rhs": 3},
                {"name": "station2_min", "coefficients": {"p1_station2": 1, "p2_station2": 1, "p3_station2": 1, "p4_station2": 1, "p5_station2": 1, "p6_station2": 1, "p7_station2": 1, "p8_station2": 1}, "sense": ">=", "rhs": 3},
                {"name": "station3_min", "coefficients": {"p1_station3": 1, "p2_station3": 1, "p3_station3": 1, "p4_station3": 1, "p5_station3": 1, "p6_station3": 1, "p7_station3": 1, "p8_station3": 1}, "sense": ">=", "rhs": 2}
            ]
        })
    )
]

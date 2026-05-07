from ortools.linear_solver.python import model_builder

def run_solver():
    # --- 1. 配置路径 --- 
    MPS_FILE_PATH = "aps_example001_standard.mps" 

    # --- 2. 初始化与加载 --- 
    model = model_builder.Model() 

    # 直接解析 MPS 文件 
    if not model.import_from_mps_file(MPS_FILE_PATH): 
        print(f"❌ 解析文件 {MPS_FILE_PATH} 失败，请检查文件路径或格式。") 
        return 

    # 获取基础信息 
    num_vars = model.num_variables 
    num_constraints = model.num_constraints 

    # --- 3. 设置求解器并执行 --- 
    # 使用 SCIP 求解器处理整数规划
    solver = model_builder.Solver('scip') 
    status = solver.solve(model) 

    # --- 4. 打印结果 (按照你要求的格式) --- 
    if status == model_builder.SolveStatus.OPTIMAL: 
        print("=" * 60) 
        print(f"📄 读取的MPS文件: {MPS_FILE_PATH}") 
        print(f"✅ 模型求解状态: Optimal (最优解)") 
        print(f"🔢 模型变量总数: {num_vars} 个") 
        print("-" * 60) 
        print("📊 最优变量取值：") 

        # 自动循环遍历所有变量 
        for var in model.get_variables(): 
            var_value = solver.value(var) 
            # 打印变量名称和对应的值 
            print(f"   变量 {var.name} = {var_value}") 

        print("-" * 60) 
        print(f"🎯 最优目标函数值 = {solver.objective_value}") 
        print("=" * 60) 
    else: 
        print(f"❌ 求解失败或未找到最优解。状态码: {status}") 


if __name__ == "__main__": 
    run_solver()
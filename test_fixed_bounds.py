# Test fixed bounds parsing
def parse_bounds(line):
    parts = [p for p in line.split() if p]
    print(f"Parsing: {line}")
    print(f"Parts: {parts}")
    
    if len(parts) >= 2:
        var_name = ""
        lb = None
        ub = None
        
        if "<=" in parts:
            idx = parts.index("<=")
            if idx == 1:
                # Format: VAR <= VALUE
                var_name = parts[0]
                ub = float(parts[2])
                print(f"  -> VAR <= VALUE: {var_name} <= {ub}")
            elif idx == 2:
                # Format: LB <= VAR <= UB
                lb = float(parts[0])
                var_name = parts[1]
                ub = float(parts[3])
                print(f"  -> LB <= VAR <= UB: {lb} <= {var_name} <= {ub}")
        elif ">=" in parts:
            idx = parts.index(">=")
            if idx == 1:
                # Format: VAR >= VALUE  
                var_name = parts[0]
                lb = float(parts[2])
                print(f"  -> VAR >= VALUE: {var_name} >= {lb}")
            elif idx == 0:
                # Format: VALUE >= VAR (unusual but possible)
                lb = float(parts[1])
                var_name = parts[2]
                print(f"  -> VALUE >= VAR: {lb} >= {var_name}")
        
        if var_name:
            print(f"  Result: {var_name} [lb={lb}, ub={ub}]")
            return var_name, lb, ub
    
    return None, None, None

# Test cases from your LP file
test_lines = [
    "Z121 <= 1",
    "Z122 <= 1"
]

for line in test_lines:
    parse_bounds(line)
    print()
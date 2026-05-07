# Test LP parsing logic in Python to verify the fix
def parse_bounds(line):
    parts = [p for p in line.split() if p]
    print(f"Parsing bounds line: {line}")
    print(f"Parts: {parts}")
    
    if len(parts) >= 2:
        var_name = ""
        lb = None
        ub = None
        
        if "<=" in parts:
            idx = parts.index("<=")
            if idx == 1:
                lb = float(parts[0])
                var_name = parts[2]
                if len(parts) > 3 and parts[3] == "<=":
                    ub = float(parts[4])
            elif idx == 0:
                var_name = parts[1]
                ub = float(parts[2])
        elif ">=" in parts:
            idx = parts.index(">=")
            if idx == 1:
                var_name = parts[0]
                lb = float(parts[2])
            elif idx == 0:
                var_name = parts[1]
                lb = float(parts[2])
        else:
            var_name = parts[0]
        
        print(f"Result: var_name={var_name}, lb={lb}, ub={ub}")
        return var_name, lb, ub
    
    return None, None, None

# Test cases
test_lines = [
    "0 <= Z121 <= 1",
    "CMAX >= 0",
    "X11 >= 0",
    "X12 >= 0"
]

for line in test_lines:
    parse_bounds(line)
    print()
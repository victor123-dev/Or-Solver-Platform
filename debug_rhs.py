# Debug RHS parsing
mps_content = """ RHS 
     RHS1      PREC1     -3.0 
     RHS1      PREC2     -4.0 
     RHS1      MKSP1     -2.0 
     RHS1      MKSP2     -1.0 
     RHS1      DISJ1A    97.0 
     RHS1      DISJ1B    -1.0 
     RHS1      DISJ2A    98.0 
     RHS1      DISJ2B    -4.0 """

lines = [line.strip() for line in mps_content.split('\n') if line.strip() and not line.strip().startswith('*')]
print("Lines:")
for i, line in enumerate(lines):
    print(f"{i}: '{line}'")
    parts = [p for p in line.split() if p]
    print(f"  parts: {parts}")
    if len(parts) >= 3:
        print(f"  constraint: {parts[1]}, value: {parts[2]}")
    elif len(parts) >= 2:
        print(f"  constraint: {parts[0]}, value: {parts[1]}")
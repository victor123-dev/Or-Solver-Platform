# Debug full parsing
mps_content = """NAME        APS_Example 
 OBJSENSE 
   MIN 
 ROWS 
  N  OBJ 
  L  PREC1 
  L  PREC2 
  L  MKSP1 
  L  MKSP2 
  L  DISJ1A 
  L  DISJ1B 
  L  DISJ2A 
  L  DISJ2B 
 COLUMNS 
     MARK0000  'MARKER'                 'INTORG' 
     Z121      DISJ1A    100.0 
     Z121      DISJ1B    -100.0 
     Z122      DISJ2A    100.0 
     Z122      DISJ2B    -100.0 
     MARK0001  'MARKER'                 'INTEND' 
     CMAX      OBJ       1.0 
     CMAX      MKSP1     -1.0 
     CMAX      MKSP2     -1.0 
     X11       PREC1     1.0 
     X11       DISJ1A    1.0 
     X11       DISJ1B    -1.0 
     X12       PREC1     -1.0 
     X12       MKSP1     1.0 
     X12       DISJ2A    1.0 
     X12       DISJ2B    -1.0 
     X21       PREC2     -1.0 
     X21       MKSP2     1.0 
     X21       DISJ1A    -1.0 
     X21       DISJ1B    1.0 
     X22       PREC2     1.0 
     X22       DISJ2A    -1.0 
     X22       DISJ2B    1.0 
 RHS 
     RHS1      PREC1     -3.0 
     RHS1      PREC2     -4.0 
     RHS1      MKSP1     -2.0 
     RHS1      MKSP2     -1.0 
     RHS1      DISJ1A    97.0 
     RHS1      DISJ1B    -1.0 
     RHS1      DISJ2A    98.0 
     RHS1      DISJ2B    -4.0 
 BOUNDS 
  BV BND1      Z121 
  BV BND1      Z122 
 ENDATA"""

lines = [line.strip() for line in mps_content.split('\n') if line.strip() and not line.strip().startswith('*')]

sense = 'minimize'
objective = {}
constraints = {}
variable_bounds = {}

section = ''
objective_row_name = None

print("Parsing...")
for i, line in enumerate(lines):
    print(f"Line {i}: {line}")
    if line.startswith('NAME'):
        continue
    elif line.startswith('OBJSENSE'):
        section = 'objsense'
        print(f"  -> Section: {section}")
    elif line.startswith('ROWS'):
        section = 'rows'
        print(f"  -> Section: {section}")
    elif line.startswith('COLUMNS'):
        section = 'columns'
        print(f"  -> Section: {section}")
    elif line.startswith('RHS'):
        section = 'rhs'
        print(f"  -> Section: {section}")
    elif line.startswith('BOUNDS'):
        section = 'bounds'
        print(f"  -> Section: {section}")
    elif line.startswith('ENDATA'):
        break
    elif section == 'objsense':
        parts = [p for p in line.split() if p]
        print(f"  -> OBJSENSE parts: {parts}")
        if parts:
            if parts[0].upper() in ['MAX', 'MAXIMIZE']:
                sense = 'maximize'
            elif parts[0].upper() in ['MIN', 'MINIMIZE']:
                sense = 'minimize'
    elif section == 'rows':
        parts = [p for p in line.split() if p]
        print(f"  -> ROWS parts: {parts}")
        if len(parts) >= 2:
            row_type = parts[0]
            row_name = parts[1]
            if row_type == 'N':
                sense = 'minimize'
                objective_row_name = row_name
            elif row_type == 'MAX':
                sense = 'maximize'
                objective_row_name = row_name
            elif row_type == 'E':
                constraints[row_name] = {'coefficients': {}, 'sense': '==', 'rhs': 0}
            elif row_type == 'L':
                constraints[row_name] = {'coefficients': {}, 'sense': '<=', 'rhs': 0}
            elif row_type == 'G':
                constraints[row_name] = {'coefficients': {}, 'sense': '>=', 'rhs': 0}
        print(f"  -> Constraints after ROWS: {list(constraints.keys())}")
    elif section == 'columns':
        parts = [p for p in line.split() if p]
        print(f"  -> COLUMNS parts: {parts}")
        if len(parts) >= 3:
            var_name = parts[0]
            if var_name.startswith('MARK') or var_name.startswith('MARKER'):
                continue
            for j in range(1, len(parts), 2):
                row_name = parts[j]
                if row_name == "'MARKER'" or row_name.startswith('MARK'):
                    continue
                value = float(parts[j + 1])
                if row_name == objective_row_name or row_name == 'OBJ':
                    objective[var_name] = objective.get(var_name, 0) + value
                elif row_name in constraints:
                    constraints[row_name]['coefficients'][var_name] = constraints[row_name]['coefficients'].get(var_name, 0) + value
    elif section == 'rhs':
        parts = [p for p in line.split() if p]
        print(f"  -> RHS parts: {parts}")
        if len(parts) >= 3:
            constraint_name = parts[1]
            rhs_value = float(parts[2])
            print(f"    -> Trying to set RHS for {constraint_name} = {rhs_value}")
            if constraint_name in constraints:
                constraints[constraint_name]['rhs'] = rhs_value
                print(f"    -> Successfully set RHS for {constraint_name}")
            else:
                print(f"    -> Constraint {constraint_name} not found in constraints!")
        elif len(parts) >= 2:
            constraint_name = parts[0]
            rhs_value = float(parts[1])
            if constraint_name in constraints:
                constraints[constraint_name]['rhs'] = rhs_value
    elif section == 'bounds':
        parts = [p for p in line.split() if p]
        print(f"  -> BOUNDS parts: {parts}")

print(f"\nFinal constraints:")
for name, c in constraints.items():
    print(f"  {name}: rhs={c['rhs']}, coefficients={c['coefficients']}")
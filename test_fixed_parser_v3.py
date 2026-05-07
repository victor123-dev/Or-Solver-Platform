import json

# Fixed MPS parser with proper RHS handling
def parse_mps_to_json(mps_content):
    lines = [line.strip() for line in mps_content.split('\n') if line.strip() and not line.strip().startswith('*')]
    
    sense = 'minimize'
    objective = {}
    constraints = {}
    variable_bounds = {}
    
    section = ''
    objective_row_name = None
    
    for line in lines:
        if line.startswith('NAME'):
            continue
        elif line.startswith('OBJSENSE'):
            section = 'objsense'
        elif line.startswith('ROWS'):
            section = 'rows'
        elif line.startswith('COLUMNS'):
            section = 'columns'
        elif line.startswith('RHS'):
            section = 'rhs'
        elif line.startswith('BOUNDS'):
            section = 'bounds'
        elif line.startswith('ENDATA'):
            break
        elif section == 'objsense':
            parts = [p for p in line.split() if p]
            if parts:
                if parts[0].upper() in ['MAX', 'MAXIMIZE']:
                    sense = 'maximize'
                elif parts[0].upper() in ['MIN', 'MINIMIZE']:
                    sense = 'minimize'
        elif section == 'rows':
            parts = [p for p in line.split() if p]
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
        elif section == 'columns':
            parts = [p for p in line.split() if p]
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
            # RHS can have multiple formats:
            # Format 1: RHS_NAME CONSTRAINT_NAME VALUE (most common)
            # Format 2: CONSTRAINT_NAME VALUE (simplified)
            if len(parts) >= 3:
                # Check if parts[1] is a constraint name (exists in constraints dict)
                if parts[1] in constraints:
                    # Format 2: CONSTRAINT_NAME VALUE (parts[0] might be value or constraint)
                    try:
                        # Try to parse parts[1] as float - if it works, then parts[0] is constraint
                        float(parts[1])
                        constraint_name = parts[0]
                        rhs_value = float(parts[1])
                        if constraint_name in constraints:
                            constraints[constraint_name]['rhs'] = rhs_value
                    except ValueError:
                        # parts[1] is not a number, so it's a constraint name
                        # This means we have Format 1 but missing the value for parts[2]
                        # Actually, let's assume Format 1: RHS_NAME, CONSTRAINT_NAME, VALUE
                        constraint_name = parts[1]
                        rhs_value = float(parts[2])
                        if constraint_name in constraints:
                            constraints[constraint_name]['rhs'] = rhs_value
                else:
                    # Format 1: RHS_NAME, CONSTRAINT_NAME, VALUE
                    constraint_name = parts[1]
                    rhs_value = float(parts[2])
                    if constraint_name in constraints:
                        constraints[constraint_name]['rhs'] = rhs_value
            elif len(parts) >= 2:
                # Format 2: CONSTRAINT_NAME VALUE
                constraint_name = parts[0]
                try:
                    rhs_value = float(parts[1])
                    if constraint_name in constraints:
                        constraints[constraint_name]['rhs'] = rhs_value
                except ValueError:
                    # Skip invalid lines
                    pass
        elif section == 'bounds':
            parts = [p for p in line.split() if p]
            if len(parts) >= 2:
                bound_type = parts[0]
                # For BV and LI types, the variable name is at index 2
                # For LO, UP, FX types, the variable name is at index 1 and value at index 2
                var_name = None
                value = None
                
                if bound_type in ["BV", "LI"]:
                    # BV BND1 VARNAME or LI BND1 VARNAME
                    if len(parts) >= 3:
                        var_name = parts[2]
                    else:
                        continue
                else:
                    # LO BND1 VARNAME VALUE or UP BND1 VARNAME VALUE or FX BND1 VARNAME VALUE
                    if len(parts) >= 4:
                        var_name = parts[2]
                        value = float(parts[3])
                    elif len(parts) >= 3:
                        var_name = parts[1]
                        value = float(parts[2])
                    else:
                        continue
                
                if var_name not in variable_bounds:
                    variable_bounds[var_name] = {'lb': 0, 'ub': None, 'type': 'continuous'}
                
                if bound_type == "LO":
                    variable_bounds[var_name]['lb'] = value
                elif bound_type == "UP":
                    variable_bounds[var_name]['ub'] = value
                elif bound_type == "FX":
                    variable_bounds[var_name]['lb'] = value
                    variable_bounds[var_name]['ub'] = value
                elif bound_type == "FR":
                    variable_bounds[var_name]['lb'] = None
                    variable_bounds[var_name]['ub'] = None
                elif bound_type == "MI":
                    variable_bounds[var_name]['lb'] = None
                elif bound_type == "PL":
                    variable_bounds[var_name]['ub'] = None
                elif bound_type == "BV":
                    variable_bounds[var_name]['lb'] = 0
                    variable_bounds[var_name]['ub'] = 1
                    variable_bounds[var_name]['type'] = 'binary'
                elif bound_type == "LI":
                    variable_bounds[var_name]['type'] = 'integer'
    
    all_vars = set()
    all_vars.update(objective.keys())
    for c in constraints.values():
        all_vars.update(c['coefficients'].keys())
    
    variables = []
    for name in sorted(all_vars):
        bounds = variable_bounds.get(name, {'lb': 0, 'ub': None, 'type': 'continuous'})
        variables.append({
            'name': name,
            'type': bounds['type'],
            'lower_bound': bounds['lb'],
            'upper_bound': bounds['ub']
        })
    
    constraints_array = []
    for name, c in constraints.items():
        constraints_array.append({
            'name': name,
            'coefficients': c['coefficients'],
            'sense': c['sense'],
            'rhs': c['rhs']
        })
    
    return {
        'objective': {'sense': sense, 'coefficients': objective},
        'variables': variables,
        'constraints': constraints_array
    }

# Test with your MPS file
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

json_model = parse_mps_to_json(mps_content)
print("Generated JSON model:")
print(json.dumps(json_model, indent=2))

# Check if binary variables are correctly identified
has_binary = any(v['type'] == 'binary' for v in json_model['variables'])
print(f"\nHas binary variables: {has_binary}")

# Print RHS values to verify
print("\nRHS values:")
for constraint in json_model['constraints']:
    print(f"  {constraint['name']}: {constraint['rhs']}")
# Test complete LP parsing and solving
import json

def parse_lp_to_json(lp_content):
    lines = [line.strip() for line in lp_content.split('\n') if line.strip() and not line.strip().startswith('#')]
    
    sense = 'maximize'
    objective = {}
    constraints = []
    variables = []
    variable_bounds = {}
    integer_vars = set()
    binary_vars = set()
    
    section = ''
    current_constraint = None
    
    def parse_expression(expr):
        terms = {}
        parts = expr.replace('+', ' +').replace('-', ' -').split()
        current_sign = 1
        
        i = 0
        while i < len(parts):
            part = parts[i]
            if part == '+':
                current_sign = 1
                i += 1
            elif part == '-':
                current_sign = -1
                i += 1
            else:
                # Parse coefficient and variable
                if '*' in part:
                    coeff_str, var_name = part.split('*')
                    coeff = float(coeff_str) if coeff_str else 1.0
                else:
                    # Check if it's a number followed by variable name
                    match = None
                    for j in range(len(part)):
                        if part[j].isalpha() or part[j] == '_':
                            if j == 0:
                                # Pure variable
                                coeff = 1.0
                                var_name = part
                            else:
                                # Coefficient + variable
                                coeff = float(part[:j]) if part[:j] else 1.0
                                var_name = part[j:]
                            break
                    else:
                        # All numeric - should not happen in objective/constraints
                        coeff = float(part)
                        var_name = None
                
                if var_name:
                    terms[var_name] = terms.get(var_name, 0) + current_sign * coeff
                i += 1
        
        return terms
    
    def parse_constraint_part(part, constraint):
        if '<=' in part:
            lhs, rhs = part.split('<=', 1)
            constraint['sense'] = '<='
            constraint['rhs'] = float(rhs.strip())
            expr = lhs.strip()
        elif '>=' in part:
            lhs, rhs = part.split('>=', 1)
            constraint['sense'] = '>='
            constraint['rhs'] = float(rhs.strip())
            expr = lhs.strip()
        elif '=' in part:
            lhs, rhs = part.split('=', 1)
            constraint['sense'] = '=='
            constraint['rhs'] = float(rhs.strip())
            expr = lhs.strip()
        else:
            expr = part
        
        terms = parse_expression(expr)
        constraint['coefficients'].update(terms)
    
    def parse_bounds(line, variable_bounds):
        parts = [p for p in line.split() if p]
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
            
            if var_name:
                if var_name not in variable_bounds:
                    variable_bounds[var_name] = {'lb': None, 'ub': None}
                if lb is not None:
                    variable_bounds[var_name]['lb'] = lb
                if ub is not None:
                    variable_bounds[var_name]['ub'] = ub
    
    for line in lines:
        if line.startswith('Maximize') or line.startswith('maximize'):
            sense = 'maximize'
            section = 'objective'
        elif line.startswith('Minimize') or line.startswith('minimize'):
            sense = 'minimize'
            section = 'objective'
        elif line.startswith('Subject To') or line.startswith('subject to'):
            section = 'constraints'
        elif line.startswith('Bounds') or line.startswith('bounds'):
            section = 'bounds'
        elif line.startswith('Generals') or line.startswith('generals'):
            section = 'generals'
        elif line.startswith('Binaries') or line.startswith('binaries'):
            section = 'binaries'
        elif line.startswith('End') or line.startswith('end'):
            break
        elif section == 'objective':
            # Parse objective: "obj: CMAX" or just "CMAX"
            if ':' in line:
                obj_name, expr = line.split(':', 1)
                terms = parse_expression(expr.strip())
                objective.update(terms)
            else:
                terms = parse_expression(line)
                objective.update(terms)
        elif section == 'constraints':
            if ':' in line and '<=' not in line and '>=' not in line and '=' not in line:
                if current_constraint:
                    constraints.append(current_constraint)
                name, rest = line.split(':', 1)
                current_constraint = {
                    'name': name.strip(),
                    'coefficients': {},
                    'sense': '<=',
                    'rhs': 0
                }
                if rest.strip():
                    parse_constraint_part(rest.strip(), current_constraint)
            elif current_constraint:
                parse_constraint_part(line, current_constraint)
        elif section == 'bounds':
            parse_bounds(line, variable_bounds)
        elif section == 'generals':
            vars_list = line.split()
            integer_vars.update(vars_list)
        elif section == 'binaries':
            vars_list = line.split()
            binary_vars.update(vars_list)
    
    if current_constraint:
        constraints.append(current_constraint)
    
    all_vars = set()
    all_vars.update(objective.keys())
    for c in constraints:
        all_vars.update(c['coefficients'].keys())
    
    for var_name in all_vars:
        bounds = variable_bounds.get(var_name, {'lb': None, 'ub': None})
        var_type = 'continuous'
        if var_name in binary_vars:
            var_type = 'binary'
        elif var_name in integer_vars:
            var_type = 'integer'
        
        variables.append({
            'name': var_name,
            'type': var_type,
            'lower_bound': bounds['lb'],
            'upper_bound': bounds['ub']
        })
    
    return {
        'objective': {'sense': sense, 'coefficients': objective},
        'variables': variables,
        'constraints': constraints
    }

# Test with LP content
lp_content = """Minimize
  obj: CMAX
Subject To
  PREC1: X11 - X12 <= -3.0
  PREC2: - X21 + X22 <= -4.0
  MKSP1: - CMAX + X12 <= -2.0
  MKSP2: - CMAX + X21 <= -1.0
  DISJ1A: X11 - X21 + 100.0 Z121 <= 97.0
  DISJ1B: - X11 + X21 - 100.0 Z121 <= -1.0
  DISJ2A: X12 - X22 + 100.0 Z122 <= 98.0
  DISJ2B: - X12 + X22 - 100.0 Z122 <= -4.0
Bounds
  0 <= Z121 <= 1
  0 <= Z122 <= 1
  CMAX >= 0
  X11 >= 0
  X12 >= 0
  X21 >= 0
  X22 >= 0
Binaries
  Z121 Z122
End"""

try:
    json_model = parse_lp_to_json(lp_content)
    print("LP parsing successful!")
    print(json.dumps(json_model, indent=2))
    
    # Check binary variables
    has_binary = any(v['type'] == 'binary' for v in json_model['variables'])
    print(f"\nHas binary variables: {has_binary}")
    
except Exception as e:
    print(f"Error parsing LP: {e}")
    import traceback
    traceback.print_exc()
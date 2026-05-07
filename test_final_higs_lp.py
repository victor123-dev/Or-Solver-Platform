# Final test for HiGHS LP parsing with fixed constraints
import json

def parse_higs_lp(lp_content):
    # Remove comment lines starting with \
    lines = [line.strip() for line in lp_content.split('\n') if line.strip() and not line.strip().startswith('\\')]
    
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
        # Handle HiGHS format: "+1 CMAX -1 X12 +100 Z121"
        import re
        tokens = re.findall(r'(?:[+\-]\d+(?:\.\d*)?|\d+(?:\.\d*)?|[a-zA-Z_]\w*)', expr)
        
        i = 0
        while i < len(tokens):
            token = tokens[i].strip()
            
            # Check if this is a coefficient (starts with + or - followed by digits)
            if re.match(r'^[+\-]\d', token):
                coeff = float(token)
                # Look for variable name in next token
                if i + 1 < len(tokens) and re.match(r'^[a-zA-Z_]\w*$', tokens[i + 1]):
                    var_name = tokens[i + 1]
                    terms[var_name] = terms.get(var_name, 0) + coeff
                    i += 2
                else:
                    i += 1
            # Check if this is a variable name (starts with letter or underscore)
            elif re.match(r'^[a-zA-Z_]\w*$', token):
                # Variable with implicit coefficient +1
                terms[token] = terms.get(token, 0) + 1
                i += 1
            # Check if this is a number without sign (implicit +)
            elif re.match(r'^\d', token):
                coeff = float(token)
                if i + 1 < len(tokens) and re.match(r'^[a-zA-Z_]\w*$', tokens[i + 1]):
                    var_name = tokens[i + 1]
                    terms[var_name] = terms.get(var_name, 0) + coeff
                    i += 2
                else:
                    i += 1
            else:
                i += 1
        
        return terms
    
    def parse_constraint_part(part, constraint):
        if '<=' in part:
            lhs, rhs = part.split('<=', 1)
            constraint['sense'] = '<='
            rhs = rhs.strip()
            if rhs.startswith('+'):
                rhs = rhs[1:]
            constraint['rhs'] = float(rhs)
            expr = lhs.strip()
        elif '>=' in part:
            lhs, rhs = part.split('>=', 1)
            constraint['sense'] = '>='
            rhs = rhs.strip()
            if rhs.startswith('+'):
                rhs = rhs[1:]
            constraint['rhs'] = float(rhs)
            expr = lhs.strip()
        elif '=' in part:
            lhs, rhs = part.split('=', 1)
            constraint['sense'] = '=='
            rhs = rhs.strip()
            if rhs.startswith('+'):
                rhs = rhs[1:]
            constraint['rhs'] = float(rhs)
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
                    # Format: VAR <= VALUE
                    var_name = parts[0]
                    ub = float(parts[2])
                elif idx == 2:
                    # Format: LB <= VAR <= UB
                    lb = float(parts[0])
                    var_name = parts[1]
                    ub = float(parts[3])
            elif ">=" in parts:
                idx = parts.index(">=")
                if idx == 1:
                    # Format: VAR >= VALUE  
                    var_name = parts[0]
                    lb = float(parts[2])
                elif idx == 0:
                    # Format: VALUE >= VAR (unusual but possible)
                    lb = float(parts[1])
                    var_name = parts[2]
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
        if line.startswith('Maximize') or line.startswith('maximize') or line == 'max':
            sense = 'maximize'
            section = 'objective'
        elif line.startswith('Minimize') or line.startswith('minimize') or line == 'min':
            sense = 'minimize'
            section = 'objective'
        elif line.startswith('Subject To') or line.startswith('subject to') or line == 'st':
            section = 'constraints'
        elif line.startswith('Bounds') or line.startswith('bounds'):
            section = 'bounds'
        elif line.startswith('Generals') or line.startswith('generals') or line == 'gen':
            section = 'generals'
        elif line.startswith('Binaries') or line.startswith('binaries') or line == 'bin':
            section = 'binaries'
        elif line.startswith('End') or line.startswith('end'):
            break
        elif section == 'objective':
            # Parse objective: "obj: +1 CMAX"
            if ':' in line:
                obj_name, expr = line.split(':', 1)
                terms = parse_expression(expr.strip())
                objective.update(terms)
            else:
                terms = parse_expression(line)
                objective.update(terms)
        elif section == 'constraints':
            if ':' in line:
                if current_constraint:
                    constraints.append(current_constraint)
                name, rest = line.split(':', 1)
                current_constraint = {
                    'name': name.strip(),
                    'coefficients': {},
                    'sense': '<=',
                    'rhs': 0
                }
                if rest and rest.strip():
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
            # For binary variables, ensure bounds are [0, 1]
            if bounds['lb'] is None:
                bounds['lb'] = 0
            if bounds['ub'] is None:
                bounds['ub'] = 1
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

# Test with your HiGHS LP content
lp_content = r"""\ File written by HiGHS .lp file handler 
 min 
  obj: +1 CMAX 
 st 
  PREC1: +1 X11 -1 X12 <= -3 
  PREC2: -1 X21 +1 X22 <= -4 
  MKSP1: -1 CMAX +1 X12 <= -2 
  MKSP2: -1 CMAX +1 X21 <= -1 
  DISJ1A: +100 Z121 +1 X11 -1 X21 <= +97 
  DISJ1B: -100 Z121 -1 X11 +1 X21 <= -1 
  DISJ2A: +100 Z122 +1 X12 -1 X22 <= +98 
  DISJ2B: -100 Z122 -1 X12 +1 X22 <= -4 
 bounds 
  Z121 <= 1 
  Z122 <= 1 
 bin 
  Z121 
  Z122 
 gen 
 semi 
 end"""

try:
    json_model = parse_higs_lp(lp_content)
    print("✅ HiGHS LP parsing successful!")
    print(json.dumps(json_model, indent=2))
    
    # Verify key elements
    has_binary = any(v['type'] == 'binary' for v in json_model['variables'])
    print(f"\n✅ Binary variables detected: {has_binary}")
    
    # Check objective
    obj_coeff = json_model['objective']['coefficients']
    print(f"✅ Objective: CMAX coefficient = {obj_coeff.get('CMAX', 'NOT FOUND')}")
    
    # Check constraints count
    print(f"✅ Constraints count: {len(json_model['constraints'])}")
    
    # Check specific constraint RHS
    prec1_rhs = next((c['rhs'] for c in json_model['constraints'] if c['name'] == 'PREC1'), None)
    disj1a_rhs = next((c['rhs'] for c in json_model['constraints'] if c['name'] == 'DISJ1A'), None)
    print(f"✅ PREC1 RHS: {prec1_rhs} (should be -3)")
    print(f"✅ DISJ1A RHS: {disj1a_rhs} (should be 97)")
    
    # Check binary variables bounds
    z121_bounds = next((v for v in json_model['variables'] if v['name'] == 'Z121'), None)
    if z121_bounds:
        print(f"✅ Z121 bounds: lb={z121_bounds['lower_bound']}, ub={z121_bounds['upper_bound']} (should be 0, 1)")
    
    # Check constraint coefficients
    prec1_coeffs = next((c['coefficients'] for c in json_model['constraints'] if c['name'] == 'PREC1'), {})
    print(f"✅ PREC1 coefficients: {prec1_coeffs}")
    
except Exception as e:
    print(f"❌ Error parsing LP: {e}")
    import traceback
    traceback.print_exc()
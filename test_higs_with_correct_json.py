import json
from solver.highs_adapter import HighsSolver

# Use the correct JSON from our test
json_model = {
  'objective': {
    'sense': 'minimize',
    'coefficients': {
      'CMAX': 1.0
    }
  },
  'variables': [
    {
      'name': 'CMAX',
      'type': 'continuous',
      'lower_bound': 0,
      'upper_bound': None
    },
    {
      'name': 'X11',
      'type': 'continuous',
      'lower_bound': 0,
      'upper_bound': None
    },
    {
      'name': 'X12',
      'type': 'continuous',
      'lower_bound': 0,
      'upper_bound': None
    },
    {
      'name': 'X21',
      'type': 'continuous',
      'lower_bound': 0,
      'upper_bound': None
    },
    {
      'name': 'X22',
      'type': 'continuous',
      'lower_bound': 0,
      'upper_bound': None
    },
    {
      'name': 'Z121',
      'type': 'binary',
      'lower_bound': 0,
      'upper_bound': 1
    },
    {
      'name': 'Z122',
      'type': 'binary',
      'lower_bound': 0,
      'upper_bound': 1
    }
  ],
  'constraints': [
    {
      'name': 'PREC1',
      'coefficients': {
        'X11': 1.0,
        'X12': -1.0
      },
      'sense': '<=',
      'rhs': -3.0
    },
    {
      'name': 'PREC2',
      'coefficients': {
        'X21': -1.0,
        'X22': 1.0
      },
      'sense': '<=',
      'rhs': -4.0
    },
    {
      'name': 'MKSP1',
      'coefficients': {
        'CMAX': -1.0,
        'X12': 1.0
      },
      'sense': '<=',
      'rhs': -2.0
    },
    {
      'name': 'MKSP2',
      'coefficients': {
        'CMAX': -1.0,
        'X21': 1.0
      },
      'sense': '<=',
      'rhs': -1.0
    },
    {
      'name': 'DISJ1A',
      'coefficients': {
        'Z121': 100.0,
        'X11': 1.0,
        'X21': -1.0
      },
      'sense': '<=',
      'rhs': 97.0
    },
    {
      'name': 'DISJ1B',
      'coefficients': {
        'Z121': -100.0,
        'X11': -1.0,
        'X21': 1.0
      },
      'sense': '<=',
      'rhs': -1.0
    },
    {
      'name': 'DISJ2A',
      'coefficients': {
        'Z122': 100.0,
        'X12': 1.0,
        'X22': -1.0
      },
      'sense': '<=',
      'rhs': 98.0
    },
    {
      'name': 'DISJ2B',
      'coefficients': {
        'Z122': -100.0,
        'X12': -1.0,
        'X22': 1.0
      },
      'sense': '<=',
      'rhs': -4.0
    }
  ]
}

solver = HighsSolver()
result = solver.solve(json.dumps(json_model), 'json', 'MIP')
print('Solve result:')
print(f'Status: {result.status}')
print(f'Objective: {result.objective_value}')
if result.variables:
    print('Variables:')
    for name, value in sorted(result.variables.items()):
        print(f'  {name} = {value}')
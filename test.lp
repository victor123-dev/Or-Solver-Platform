Minimize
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
End
export function formatJson(jsonString: string): string {
  try {
    const parsed = JSON.parse(jsonString);
    return JSON.stringify(parsed, null, 2);
  } catch (error) {
    throw new Error('Invalid JSON format');
  }
}

// 简单的LP格式化函数（基础版本）
export function formatLp(lpString: string): string {
  if (!lpString.trim()) {
    return lpString;
  }

  const lines = lpString.split('\n').map(line => line.trim());
  const formattedLines: string[] = [];
  
  let inObjective = false;
  let inConstraints = false;
  let inBounds = false;
  let inGenerals = false;
  let inBinaries = false;
  let inEnd = false;

  for (const line of lines) {
    if (!line) continue;

    // 检查段落开始
    if (line.toLowerCase().startsWith('maximize') || line.toLowerCase().startsWith('minimize')) {
      formattedLines.push(line);
      inObjective = true;
      inConstraints = false;
      inBounds = false;
      inGenerals = false;
      inBinaries = false;
      inEnd = false;
      continue;
    }

    if (line.toLowerCase() === 'subject to' || line.toLowerCase() === 'st' || line.toLowerCase() === 's.t.') {
      formattedLines.push('Subject To');
      inObjective = false;
      inConstraints = true;
      inBounds = false;
      inGenerals = false;
      inBinaries = false;
      inEnd = false;
      continue;
    }

    if (line.toLowerCase() === 'bounds') {
      formattedLines.push('Bounds');
      inObjective = false;
      inConstraints = false;
      inBounds = true;
      inGenerals = false;
      inBinaries = false;
      inEnd = false;
      continue;
    }

    if (line.toLowerCase() === 'generals' || line.toLowerCase() === 'general') {
      formattedLines.push('Generals');
      inObjective = false;
      inConstraints = false;
      inBounds = false;
      inGenerals = true;
      inBinaries = false;
      inEnd = false;
      continue;
    }

    if (line.toLowerCase() === 'binaries' || line.toLowerCase() === 'binary') {
      formattedLines.push('Binaries');
      inObjective = false;
      inConstraints = false;
      inBounds = false;
      inGenerals = false;
      inBinaries = true;
      inEnd = false;
      continue;
    }

    if (line.toLowerCase() === 'end') {
      formattedLines.push('End');
      inObjective = false;
      inConstraints = false;
      inBounds = false;
      inGenerals = false;
      inBinaries = false;
      inEnd = true;
      continue;
    }

    // 格式化行内容
    let formattedLine = line;

    // 如果是约束或目标函数行，确保操作符周围有空格
    if (inObjective || inConstraints) {
      // 处理 <=, >=, =
      formattedLine = formattedLine
        .replace(/([^\s])<=([^\s])/g, '$1 <= $2')
        .replace(/([^\s])>=([^\s])/g, '$1 >= $2')
        .replace(/([^\s])=([^\s])/g, '$1 = $2')
        .replace(/\s+/g, ' ')
        .trim();
    } else if (inBounds) {
      // Bounds 行格式化
      formattedLine = formattedLine
        .replace(/([^\s])<=([^\s])/g, '$1 <= $2')
        .replace(/([^\s])>=([^\s])/g, '$1 >= $2')
        .replace(/([^\s])=([^\s])/g, '$1 = $2')
        .replace(/\s+/g, ' ')
        .trim();
    }

    formattedLines.push(formattedLine);
  }

  return formattedLines.join('\n');
}

export function formatModelData(data: string, format: 'json' | 'lp'): string {
  if (format === 'json') {
    return formatJson(data);
  } else {
    return formatLp(data);
  }
}
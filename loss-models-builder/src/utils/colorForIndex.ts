export function colorForIndex(i: any) {
  const colors = ['108,99,255','56,189,248','52,211,153','251,191,36','248,113,113','167,139,250','251,146,60','232,121,249'];
  return colors[i % colors.length];
}
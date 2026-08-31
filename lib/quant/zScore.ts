export function mean(values: number[]) {
  return values.reduce((sum, value) => sum + value, 0) / Math.max(values.length, 1);
}

export function standardDeviation(values: number[]) {
  if (values.length < 2) return 0;
  const avg = mean(values);
  return Math.sqrt(values.reduce((sum, value) => sum + (value - avg) ** 2, 0) / values.length);
}

export function zScore(value: number, history: number[]) {
  const deviation = standardDeviation(history);
  return deviation === 0 ? 0 : (value - mean(history)) / deviation;
}

export function rollingZScore(values: number[], rollingDays = 60) {
  return values.map((value, index) => {
    const pastOnly = values.slice(Math.max(0, index - rollingDays), index);
    return pastOnly.length < 5 ? 0 : zScore(value, pastOnly);
  });
}

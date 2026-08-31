import type { DailyRecord } from "@/lib/types";

const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / Math.max(values.length, 1);

export function calculatePerformance(records: DailyRecord[]) {
  const trades = records.filter((row) => row.signal.grade !== "NEUTRAL");
  const returns = trades.map((row) => row.return);
  const wins = returns.filter((value) => value > 0);
  const losses = returns.filter((value) => value < 0);
  let equity = 1;
  let peak = 1;
  let maxDrawdown = 0;
  returns.forEach((value) => {
    equity *= 1 + value / 100;
    peak = Math.max(peak, equity);
    maxDrawdown = Math.min(maxDrawdown, ((equity - peak) / peak) * 100);
  });
  const avg = average(returns);
  const std = Math.sqrt(average(returns.map((value) => (value - avg) ** 2)));
  const sorted = [...returns].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[middle] : average(sorted.slice(Math.max(0, middle - 1), middle + 1));
  return {
    totalTrades: trades.length,
    winRate: trades.length ? (wins.length / trades.length) * 100 : 0,
    longWinRate: winRateFor(trades.filter((row) => row.signal.score > 0)),
    inverseWinRate: winRateFor(trades.filter((row) => row.signal.score < 0)),
    averageReturn: avg,
    medianReturn: median || 0,
    cumulativeReturn: (equity - 1) * 100,
    maximumDrawdown: maxDrawdown,
    profitFactor: Math.abs(losses.reduce((sum, value) => sum + value, 0))
      ? wins.reduce((sum, value) => sum + value, 0) / Math.abs(losses.reduce((sum, value) => sum + value, 0))
      : 0,
    sharpe: std ? (avg / std) * Math.sqrt(252) : 0,
  };
}

function winRateFor(records: DailyRecord[]) {
  return records.length ? (records.filter((row) => row.win).length / records.length) * 100 : 0;
}

export function modelComparison(records: DailyRecord[]) {
  const names = ["개인 역지표", "외국인", "외국인 − 개인", "현물 + 선물 − 개인", "Full Model"];
  const keys = ["model1", "model2", "model3", "model4", "model5"] as const;
  return keys.map((key, index) => {
    const pairs = records.slice(60).map((row) => ({ score: row.signal.modelScores[key], target: row.snapshot.exitReturn ?? 0 }));
    const correlation = pearson(pairs.map((p) => p.score), pairs.map((p) => p.target));
    const directionAccuracy = pairs.filter((p) => Math.sign(p.score) === Math.sign(p.target)).length / Math.max(pairs.length, 1);
    const ranked = [...pairs].sort((a, b) => a.score - b.score);
    const band = Math.max(1, Math.floor(ranked.length * 0.2));
    const bottom = average(ranked.slice(0, band).map((p) => p.target));
    const top = average(ranked.slice(-band).map((p) => p.target));
    return { name: names[index], correlation, directionAccuracy: directionAccuracy * 100, topReturn: top, bottomReturn: bottom, spread: top - bottom };
  });
}

function pearson(a: number[], b: number[]) {
  const avgA = average(a);
  const avgB = average(b);
  const numerator = a.reduce((sum, value, index) => sum + (value - avgA) * (b[index] - avgB), 0);
  const denominator = Math.sqrt(a.reduce((sum, value) => sum + (value - avgA) ** 2, 0) * b.reduce((sum, value) => sum + (value - avgB) ** 2, 0));
  return denominator ? numerator / denominator : 0;
}

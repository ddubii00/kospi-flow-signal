import { subBusinessDays, format } from "date-fns";
import { calculateSignal } from "@/lib/quant/calculateSignal";
import { rollingZScore } from "@/lib/quant/zScore";
import type { DailyRecord, MarketSnapshot } from "@/lib/types";

function random(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

function gaussian(rng: () => number) {
  const u = Math.max(rng(), 1e-9);
  const v = Math.max(rng(), 1e-9);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function generateSyntheticHistory(days = 200): DailyRecord[] {
  const rng = random(520910);
  const raw: MarketSnapshot[] = [];
  let kospi = 2680;
  for (let index = days - 1; index >= 0; index--) {
    const factor = gaussian(rng);
    const foreign = factor * 4100 + gaussian(rng) * 1900;
    const personal = -factor * 3600 + gaussian(rng) * 1800;
    const institution = factor * 900 + gaussian(rng) * 1400;
    const futures = factor * 2700 + gaussian(rng) * 2200;
    const program = factor * 1750 + gaussian(rng) * 1200;
    const open = kospi * (1 + gaussian(rng) * 0.0024);
    const morningPct = factor * 0.34 + gaussian(rng) * 0.24;
    const current = open * (1 + morningPct / 100);
    const exitReturn = factor * 0.38 + gaussian(rng) * 0.44;
    kospi = current * (1 + exitReturn / 100);
    const date = format(subBusinessDays(new Date("2026-08-31T10:00:00+09:00"), index), "yyyy-MM-dd");
    raw.push({
      tradeDate: date,
      capturedAt: `${date}T10:00:00+09:00`,
      kospiPrevClose: open * (1 - gaussian(rng) * 0.001),
      kospiOpen: open,
      kospiCurrent: current,
      kospiTurnover: 5_800_000 + rng() * 2_500_000,
      personalSpotNet: personal,
      foreignSpotNet: foreign,
      institutionSpotNet: institution,
      foreignFuturesNet: futures,
      programNet: program,
      usdkrwOpen: 1382 + gaussian(rng) * 8,
      usdkrwCurrent: 1382 + gaussian(rng) * 8 - factor * 1.5,
      advancers: Math.round(430 + factor * 115 + gaussian(rng) * 45),
      decliners: Math.round(430 - factor * 115 + gaussian(rng) * 45),
      samsungOpen: 118000,
      samsungCurrent: 118000 * (1 + (factor * 0.45 + gaussian(rng) * 0.25) / 100),
      hynixOpen: 284000,
      hynixCurrent: 284000 * (1 + (factor * 0.62 + gaussian(rng) * 0.34) / 100),
      dataSource: "SYNTHETIC",
      exitReturn,
    });
  }

  const series = {
    foreign: rollingZScore(raw.map((row) => row.foreignSpotNet)),
    personal: rollingZScore(raw.map((row) => row.personalSpotNet)),
    institution: rollingZScore(raw.map((row) => row.institutionSpotNet)),
    futures: rollingZScore(raw.map((row) => row.foreignFuturesNet)),
    program: rollingZScore(raw.map((row) => row.programNet)),
  };

  return raw.map((snapshot, index) => {
    const enriched = {
      ...snapshot,
      zForeignSpot: series.foreign[index],
      zPersonal: series.personal[index],
      zInstitution: series.institution[index],
      zForeignFutures: series.futures[index],
      zProgram: series.program[index],
    };
    const signal = calculateSignal(enriched);
    const exitReturn = snapshot.exitReturn ?? 0;
    const strategyReturn = signal.score < 0 ? -exitReturn : signal.score > 0 ? exitReturn : 0;
    return { snapshot: enriched, signal, return: strategyReturn, win: strategyReturn > 0 };
  });
}

export function createTodaySnapshot(history = generateSyntheticHistory()) {
  return history[history.length - 1];
}

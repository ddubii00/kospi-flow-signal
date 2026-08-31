import {
  defaultSettings,
  type MarketSnapshot,
  type SignalGrade,
  type SignalResult,
  type SignalSettings,
} from "@/lib/types";

const pct = (current: number, base: number) => (base === 0 ? 0 : ((current - base) / base) * 100);
const ratio = (value: number, turnover: number) => (turnover === 0 ? 0 : value / turnover);
const round = (value: number, digits = 2) => Number(value.toFixed(digits));

function gradeScore(score: number, settings: SignalSettings): SignalGrade {
  if (score >= settings.strongThreshold) return "STRONG LONG";
  if (score >= settings.signalThreshold) return "LONG";
  if (score <= -settings.strongThreshold) return "STRONG INVERSE";
  if (score <= -settings.signalThreshold) return "INVERSE";
  return "NEUTRAL";
}

export function calculateSignal(
  snapshot: MarketSnapshot,
  overrides: Partial<SignalSettings> = {},
): SignalResult {
  const settings = { ...defaultSettings, ...overrides };
  const zForeign = snapshot.zForeignSpot ?? 0;
  const zPersonal = snapshot.zPersonal ?? 0;
  const zInstitution = snapshot.zInstitution ?? 0;
  const zFutures = snapshot.zForeignFutures ?? 0;
  const zProgram = snapshot.zProgram ?? 0;
  const morningReturn = pct(snapshot.kospiCurrent, snapshot.kospiOpen);
  const usdkrwReturn = pct(snapshot.usdkrwCurrent, snapshot.usdkrwOpen);
  const breadthDenominator = snapshot.advancers + snapshot.decliners;
  const breadth = breadthDenominator ? (snapshot.advancers - snapshot.decliners) / breadthDenominator : 0;
  const samsungReturn = pct(snapshot.samsungCurrent, snapshot.samsungOpen);
  const hynixReturn = pct(snapshot.hynixCurrent, snapshot.hynixOpen);
  const flowStrength = {
    foreign: ratio(snapshot.foreignSpotNet, snapshot.kospiTurnover),
    personal: ratio(snapshot.personalSpotNet, snapshot.kospiTurnover),
    institution: ratio(snapshot.institutionSpotNet, snapshot.kospiTurnover),
    program: ratio(snapshot.programNet, snapshot.kospiTurnover),
    spread: ratio(snapshot.foreignSpotNet - snapshot.personalSpotNet, snapshot.kospiTurnover),
  };

  let score = 0;
  const reasons: string[] = [];
  const threshold = settings.zThreshold;

  if (zForeign >= threshold) { score += 2; reasons.push("외국인 현물 강한 순매수"); }
  if (zForeign <= -threshold) { score -= 2; reasons.push("외국인 현물 강한 순매도"); }
  if (zPersonal <= -threshold) { score += 2; reasons.push("개인 순매도 역지표"); }
  if (zPersonal >= threshold) { score -= 2; reasons.push("개인 순매수 역지표"); }
  if (zFutures >= threshold) { score += 2; reasons.push("외국인 선물 순매수"); }
  if (zFutures <= -threshold) { score -= 2; reasons.push("외국인 선물 순매도"); }
  if (morningReturn >= settings.morningReturnThreshold) { score += 1; reasons.push("KOSPI 오전 추세 상승"); }
  if (morningReturn <= -settings.morningReturnThreshold) { score -= 1; reasons.push("KOSPI 오전 추세 하락"); }
  if (usdkrwReturn <= 0) score += 1;
  else score -= 1;
  if (snapshot.programNet > 0) score += 1;
  else if (snapshot.programNet < 0) score -= 1;
  if (snapshot.institutionSpotNet > 0) score += 0.5;
  else if (snapshot.institutionSpotNet < 0) score -= 0.5;

  const spotDirection = Math.sign(zForeign);
  const futuresDirection = Math.sign(zFutures);
  const directionsConflict = spotDirection !== 0 && futuresDirection !== 0 && spotDirection !== futuresDirection;
  let confidence: SignalResult["confidence"] = Math.abs(score) >= settings.strongThreshold ? "HIGH" : "MEDIUM";
  if (directionsConflict) {
    score *= 0.72;
    confidence = "LOW";
    reasons.push("외국인 현물·선물 방향 불일치로 신뢰도 하향");
  }

  score = round(score, 1);
  const grade = gradeScore(score, settings);
  if (grade === "NEUTRAL") confidence = "LOW";
  const divergence =
    morningReturn >= 1.2 && zForeign <= -0.75
      ? "BEARISH DIVERGENCE"
      : morningReturn <= -1.2 && zForeign >= 0.75
        ? "BULLISH DIVERGENCE"
        : null;

  const fullModel =
    zForeign - zPersonal + zFutures + zProgram * 0.55 + zInstitution * 0.35 +
    morningReturn * 0.7 - usdkrwReturn * 0.45 + breadth * 0.8 +
    samsungReturn * 0.12 + hynixReturn * 0.12;

  return {
    score,
    grade,
    action: grade.includes("LONG") ? "BUY LONG ETF" : grade.includes("INVERSE") ? "BUY INVERSE ETF" : "NO TRADE",
    confidence,
    confirmationStatus: "WAITING",
    divergence,
    reasons: reasons.slice(0, 5),
    flowStrength: Object.fromEntries(Object.entries(flowStrength).map(([key, value]) => [key, round(value, 5)])) as SignalResult["flowStrength"],
    features: {
      morningReturn: round(morningReturn),
      usdkrwReturn: round(usdkrwReturn),
      breadth: round(breadth, 3),
      samsungReturn: round(samsungReturn),
      hynixReturn: round(hynixReturn),
    },
    modelScores: {
      model1: round(-zPersonal),
      model2: round(zForeign),
      model3: round(zForeign - zPersonal),
      model4: round(zForeign + zFutures - zPersonal),
      model5: round(fullModel),
    },
  };
}

export function calculateConfirmation(preliminary: SignalResult, next: SignalResult): SignalResult["confirmationStatus"] {
  if (preliminary.grade === "NEUTRAL" || next.grade === "NEUTRAL") return "NEUTRALIZED";
  const prelimLong = preliminary.score > 0;
  const nextLong = next.score > 0;
  if (prelimLong !== nextLong || Math.abs(next.score - preliminary.score) >= 5) return "CANCELLED";
  return "CONFIRMED";
}

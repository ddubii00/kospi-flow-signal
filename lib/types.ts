export type SignalGrade =
  | "STRONG LONG"
  | "LONG"
  | "NEUTRAL"
  | "INVERSE"
  | "STRONG INVERSE";

export type ConfirmationStatus = "WAITING" | "CONFIRMED" | "CANCELLED" | "NEUTRALIZED";
export type Confidence = "HIGH" | "MEDIUM" | "LOW";

export interface MarketSnapshot {
  id?: string;
  tradeDate: string;
  capturedAt: string;
  kospiPrevClose: number;
  kospiOpen: number;
  kospiCurrent: number;
  kospiTurnover: number;
  personalSpotNet: number;
  foreignSpotNet: number;
  institutionSpotNet: number;
  foreignFuturesNet: number;
  programNet: number;
  usdkrwOpen: number;
  usdkrwCurrent: number;
  advancers: number;
  decliners: number;
  samsungOpen: number;
  samsungCurrent: number;
  hynixOpen: number;
  hynixCurrent: number;
  dataSource: "SYNTHETIC" | "MANUAL" | "COLLECTOR";
  zForeignSpot?: number;
  zPersonal?: number;
  zInstitution?: number;
  zForeignFutures?: number;
  zProgram?: number;
  exitReturn?: number;
}

export interface SignalSettings {
  rollingDays: number;
  zThreshold: number;
  morningReturnThreshold: number;
  strongThreshold: number;
  signalThreshold: number;
  confirmationEnabled: boolean;
  confirmationDelayMinutes: number;
  signalTime: "09:30" | "10:00" | "10:30" | "11:00";
  exitTime: "15:00" | "15:10" | "15:20" | "Close";
  longEtfCode: string;
  longEtfName: string;
  inverseEtfCode: string;
  inverseEtfName: string;
}

export interface SignalResult {
  score: number;
  grade: SignalGrade;
  action: "BUY LONG ETF" | "BUY INVERSE ETF" | "NO TRADE";
  confidence: Confidence;
  confirmationStatus: ConfirmationStatus;
  divergence: "BEARISH DIVERGENCE" | "BULLISH DIVERGENCE" | null;
  reasons: string[];
  flowStrength: {
    foreign: number;
    personal: number;
    institution: number;
    program: number;
    spread: number;
  };
  features: {
    morningReturn: number;
    usdkrwReturn: number;
    breadth: number;
    samsungReturn: number;
    hynixReturn: number;
  };
  modelScores: Record<"model1" | "model2" | "model3" | "model4" | "model5", number>;
}

export interface DailyRecord {
  snapshot: MarketSnapshot;
  signal: SignalResult;
  return: number;
  win: boolean;
}

export const defaultSettings: SignalSettings = {
  rollingDays: 60,
  zThreshold: 0.75,
  morningReturnThreshold: 0.15,
  strongThreshold: 7,
  signalThreshold: 5,
  confirmationEnabled: true,
  confirmationDelayMinutes: 10,
  signalTime: "10:00",
  exitTime: "15:10",
  longEtfCode: "069500",
  longEtfName: "KODEX 200",
  inverseEtfCode: "114800",
  inverseEtfName: "KODEX 인버스",
};

import type { MarketSnapshot } from "@/lib/types";

export interface MarketDataProvider {
  getKospiSnapshot(): Promise<Pick<MarketSnapshot, "kospiPrevClose" | "kospiOpen" | "kospiCurrent" | "kospiTurnover">>;
  getInvestorFlows(): Promise<Pick<MarketSnapshot, "personalSpotNet" | "foreignSpotNet" | "institutionSpotNet">>;
  getForeignFuturesFlow(): Promise<number>;
  getProgramFlow(): Promise<number>;
  getUsdKrw(): Promise<Pick<MarketSnapshot, "usdkrwOpen" | "usdkrwCurrent">>;
  getBreadth(): Promise<Pick<MarketSnapshot, "advancers" | "decliners">>;
}

// KiwoomMarketDataProvider is intentionally not implemented until official TR/schema documentation is supplied.
export type KiwoomMarketDataProvider = MarketDataProvider;

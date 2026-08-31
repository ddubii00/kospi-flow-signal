import type { MarketSnapshot, SignalResult } from "@/lib/types";

export interface SignalNotificationPayload {
  snapshot: MarketSnapshot;
  signal: SignalResult;
  idempotencyKey: string;
}

export interface NotificationResult {
  status: "SENT" | "DRY_RUN" | "DISABLED" | "DUPLICATE" | "FAILED";
  provider: string;
  message?: string;
}

export interface NotificationProvider {
  sendPreliminarySignal(payload: SignalNotificationPayload): Promise<NotificationResult>;
  sendConfirmedSignal(payload: SignalNotificationPayload): Promise<NotificationResult>;
  sendCancelledSignal(payload: SignalNotificationPayload): Promise<NotificationResult>;
  sendExitSignal(payload: SignalNotificationPayload): Promise<NotificationResult>;
  sendDailySummary(payload: SignalNotificationPayload): Promise<NotificationResult>;
  sendErrorAlert(message: string, idempotencyKey: string): Promise<NotificationResult>;
}

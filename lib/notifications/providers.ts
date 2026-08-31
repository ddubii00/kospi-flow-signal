import type { NotificationProvider, NotificationResult, SignalNotificationPayload } from "./NotificationProvider";
import { formatCancelled, formatConfirmed, formatPreliminary } from "./telegramFormatter";

const successfulKeys = new Set<string>();

export class DisabledNotificationProvider implements NotificationProvider {
  private result(): Promise<NotificationResult> { return Promise.resolve({ status: "DISABLED", provider: "disabled" }); }
  sendPreliminarySignal() { return this.result(); }
  sendConfirmedSignal() { return this.result(); }
  sendCancelledSignal() { return this.result(); }
  sendExitSignal() { return this.result(); }
  sendDailySummary() { return this.result(); }
  sendErrorAlert() { return this.result(); }
}

export class ConsoleNotificationProvider implements NotificationProvider {
  private send(payload: SignalNotificationPayload, formatter = formatPreliminary): Promise<NotificationResult> {
    return Promise.resolve({ status: "DRY_RUN", provider: "console", message: formatter(payload) });
  }
  sendPreliminarySignal(payload: SignalNotificationPayload) { return this.send(payload); }
  sendConfirmedSignal(payload: SignalNotificationPayload) { return this.send(payload, formatConfirmed); }
  sendCancelledSignal(payload: SignalNotificationPayload) { return this.send(payload, formatCancelled); }
  sendExitSignal(payload: SignalNotificationPayload) { return this.send(payload); }
  sendDailySummary(payload: SignalNotificationPayload) { return this.send(payload); }
  sendErrorAlert(message: string) { return Promise.resolve({ status: "DRY_RUN", provider: "console", message } as NotificationResult); }
}

export class TelegramNotificationProvider implements NotificationProvider {
  constructor(private token: string, private chatId: string) {}

  private async send(text: string, idempotencyKey: string): Promise<NotificationResult> {
    if (successfulKeys.has(idempotencyKey)) return { status: "DUPLICATE", provider: "telegram" };
    let lastError = "Unknown Telegram error";
    for (let retry = 0; retry < 3; retry++) {
      try {
        const response = await fetch(`https://api.telegram.org/bot${this.token}/sendMessage`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ chat_id: this.chatId, text }),
        });
        if (!response.ok) throw new Error(`Telegram HTTP ${response.status}`);
        successfulKeys.add(idempotencyKey);
        return { status: "SENT", provider: "telegram" };
      } catch (error) {
        lastError = error instanceof Error ? error.message : String(error);
        if (retry < 2) await new Promise((resolve) => setTimeout(resolve, 250 * 2 ** retry));
      }
    }
    return { status: "FAILED", provider: "telegram", message: lastError };
  }

  sendPreliminarySignal(payload: SignalNotificationPayload) { return this.send(formatPreliminary(payload), payload.idempotencyKey); }
  sendConfirmedSignal(payload: SignalNotificationPayload) { return this.send(formatConfirmed(payload), payload.idempotencyKey); }
  sendCancelledSignal(payload: SignalNotificationPayload) { return this.send(formatCancelled(payload), payload.idempotencyKey); }
  sendExitSignal(payload: SignalNotificationPayload) { return this.send(formatPreliminary(payload), payload.idempotencyKey); }
  sendDailySummary(payload: SignalNotificationPayload) { return this.send(formatConfirmed(payload), payload.idempotencyKey); }
  sendErrorAlert(message: string, idempotencyKey: string) { return this.send(`[KOSPI FLOW ERROR]\n${message}`, idempotencyKey); }
}

export function getNotificationProvider(env = process.env): NotificationProvider {
  if (env.TELEGRAM_ENABLED !== "true") return new DisabledNotificationProvider();
  if (env.TELEGRAM_DRY_RUN === "true") return new ConsoleNotificationProvider();
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) throw new Error("Telegram 환경변수가 설정되지 않았습니다.");
  return new TelegramNotificationProvider(env.TELEGRAM_BOT_TOKEN, env.TELEGRAM_CHAT_ID);
}

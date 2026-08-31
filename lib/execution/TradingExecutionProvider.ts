export interface TradingExecutionProvider {
  execute(signalId: string): Promise<{ status: "DISABLED" | "PAPER"; reference?: string }>;
}

export class DisabledTradingExecutionProvider implements TradingExecutionProvider {
  async execute() { return { status: "DISABLED" as const }; }
}

export class PaperTradingExecutionProvider implements TradingExecutionProvider {
  async execute(signalId: string) { return { status: "PAPER" as const, reference: `paper-${signalId}` }; }
}

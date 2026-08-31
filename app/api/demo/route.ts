import { NextResponse } from "next/server";
import { calculatePerformance, modelComparison } from "@/lib/quant/performance";
import { generateSyntheticHistory } from "@/lib/quant/synthetic";

export const dynamic = "force-dynamic";

export async function GET() {
  const records = generateSyntheticHistory(200);
  return NextResponse.json({
    source: "SYNTHETIC",
    generatedAt: new Date().toISOString(),
    records,
    performance: calculatePerformance(records),
    models: modelComparison(records),
  });
}

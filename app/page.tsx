import { Dashboard } from "@/components/Dashboard";
import { generateSyntheticHistory } from "@/lib/quant/synthetic";
import { calculatePerformance, modelComparison } from "@/lib/quant/performance";

export default function Home() {
  const records = generateSyntheticHistory(200);
  return <Dashboard initialRecords={records} initialPerformance={calculatePerformance(records)} initialModels={modelComparison(records)} />;
}

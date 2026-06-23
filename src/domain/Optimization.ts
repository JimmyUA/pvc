import { LayoutMetrics } from "./Layout";
import { Plank } from "./Plank";

export interface OffsetIteration {
  offset: number;            // offset in mm
  wastePercentage: number;   // waste % for this offset
  cutPlanksCount: number;    // number of cut planks
  fullPlanksCount: number;   // number of full planks
  totalPlanksCount: number;  // total planks
  requiredPacks: number;     // number of packs
}

export interface OptimizationResult {
  bestOffset: number;
  bestMetrics: LayoutMetrics;
  bestPlanks: Plank[];
  savingsPercentage: number; // savings in waste % compared to the worst offset
  savingsArea: number;       // savings in m² compared to the worst offset
  iterations: OffsetIteration[];
}

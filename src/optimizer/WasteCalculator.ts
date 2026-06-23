import { Plank } from "../domain/Plank";
import { LayoutMetrics } from "../domain/Layout";

interface CalculatorInput {
  planks: Plank[];
  roomAreaMm2: number;
  plankLength: number;
  plankWidth: number;
  packSizeM2: number;
}

/**
 * Calculates standard material and waste metrics for a layout.
 */
export function calculateWaste(input: CalculatorInput): LayoutMetrics {
  const { planks, roomAreaMm2, plankLength: L, plankWidth: W, packSizeM2 } = input;

  const roomArea = roomAreaMm2 / 1_000_000; // mm² to m²
  const totalPlanksCount = planks.length;
  
  // Total material area we must purchase (since we assume we cut from full planks)
  const totalPlankArea = (totalPlanksCount * L * W) / 1_000_000; // m²

  const wasteArea = Math.max(0, totalPlankArea - roomArea);
  const wastePercentage = totalPlankArea > 0 ? (wasteArea / totalPlankArea) * 100 : 0;

  let fullPlanksCount = 0;
  let cutPlanksCount = 0;

  for (const plank of planks) {
    if (plank.isCut) {
      cutPlanksCount++;
    } else {
      fullPlanksCount++;
    }
  }

  const requiredPacks = Math.ceil(totalPlankArea / packSizeM2);

  return {
    roomArea: Math.round(roomArea * 100) / 100,
    totalPlankArea: Math.round(totalPlankArea * 100) / 100,
    wasteArea: Math.round(wasteArea * 100) / 100,
    wastePercentage: Math.round(wastePercentage * 10) / 10,
    fullPlanksCount,
    cutPlanksCount,
    totalPlanksCount,
    requiredPacks,
  };
}

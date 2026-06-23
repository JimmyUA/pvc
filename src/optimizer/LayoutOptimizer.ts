import { Point, calculatePolygonArea } from "../domain/Room";
import { Plank } from "../domain/Plank";
import { LayoutMetrics } from "../domain/Layout";
import { OptimizationResult, OffsetIteration } from "../domain/Optimization";
import { generateHerringbonePattern } from "../geometry/PatternGenerator";
import { clipPlanksToRoom } from "../geometry/PolygonClipper";
import { calculateWaste } from "./WasteCalculator";

interface OptimizerInput {
  roomPolygon: Point[];
  plankLength: number;
  plankWidth: number;
  angle: number;
  packSizeM2: number;
}

/**
 * Optimizes the layout by sweeping offsets and selecting the one with the lowest waste.
 */
export function optimizeLayout(input: OptimizerInput): OptimizationResult {
  const { roomPolygon, plankLength: L, plankWidth: W, angle, packSizeM2 } = input;

  const roomAreaMm2 = calculatePolygonArea(roomPolygon);

  // Offset sweep: from 0 up to W in steps of 25mm
  const iterations: OffsetIteration[] = [];
  const layouts: { offset: number; planks: Plank[]; metrics: LayoutMetrics }[] = [];

  for (let offset = 0; offset <= W; offset += 25) {
    // Generate full pattern
    const candidatePlanks = generateHerringbonePattern({
      roomPolygon,
      plankLength: L,
      plankWidth: W,
      angle,
      offset,
    });

    // Clip to room boundaries
    const clippedPlanks = clipPlanksToRoom(candidatePlanks, roomPolygon);

    // Calculate metrics
    const metrics = calculateWaste({
      planks: clippedPlanks,
      roomAreaMm2,
      plankLength: L,
      plankWidth: W,
      packSizeM2,
    });

    iterations.push({
      offset,
      wastePercentage: metrics.wastePercentage,
      cutPlanksCount: metrics.cutPlanksCount,
      fullPlanksCount: metrics.fullPlanksCount,
      totalPlanksCount: metrics.totalPlanksCount,
      requiredPacks: metrics.requiredPacks,
    });

    layouts.push({
      offset,
      planks: clippedPlanks,
      metrics,
    });
  }

  // Find the layout with the minimum waste percentage
  let bestIndex = 0;
  let worstIndex = 0;

  for (let i = 1; i < layouts.length; i++) {
    if (layouts[i].metrics.wastePercentage < layouts[bestIndex].metrics.wastePercentage) {
      bestIndex = i;
    }
    if (layouts[i].metrics.wastePercentage > layouts[worstIndex].metrics.wastePercentage) {
      worstIndex = i;
    }
  }

  const bestLayout = layouts[bestIndex];
  const worstLayout = layouts[worstIndex];

  // Calculate savings compared to the worst layout
  const savingsPercentage = Math.max(
    0,
    Math.round((worstLayout.metrics.wastePercentage - bestLayout.metrics.wastePercentage) * 10) / 10
  );
  
  const savingsArea = Math.max(
    0,
    Math.round((worstLayout.metrics.wasteArea - bestLayout.metrics.wasteArea) * 100) / 100
  );

  return {
    bestOffset: bestLayout.offset,
    bestMetrics: bestLayout.metrics,
    bestPlanks: bestLayout.planks,
    savingsPercentage,
    savingsArea,
    iterations,
  };
}

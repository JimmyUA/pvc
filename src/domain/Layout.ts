import { Plank, PlankDimensions } from "./Plank";

export interface LayoutConfig {
  plankDimensions: PlankDimensions;
  installationAngle: number; // in degrees (typically 45)
  offset: number;            // offset in mm (sweep parameter)
  wasteAllowance: number;    // user-specified buffer percentage (e.g. 10)
  packSize: number;          // pack size in m² (default 4.05)
}

export interface LayoutMetrics {
  roomArea: number;        // Room area (m²)
  totalPlankArea: number;  // Total area of laid planks (m²)
  wasteArea: number;       // Waste area (m²)
  wastePercentage: number; // Waste percentage (%)
  fullPlanksCount: number;
  cutPlanksCount: number;
  totalPlanksCount: number;
  requiredPacks: number;
}

export interface Layout {
  planks: Plank[];
  metrics: LayoutMetrics;
  config: LayoutConfig;
}

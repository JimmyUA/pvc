import { Point } from "./Room";

export interface PlankDimensions {
  length: number; // in mm
  width: number;  // in mm
}

export interface PlankCutDetails {
  bottomLength: number; // Remaining length of bottom edge (mm)
  rightLength: number;  // Remaining length of right edge (mm)
  topLength: number;    // Remaining length of top edge (mm)
  leftLength: number;   // Remaining length of left edge (mm)
}

export interface Plank {
  id: string;
  x: number;          // Bottom-left corner x (mm)
  y: number;          // Bottom-left corner y (mm)
  rotation: number;   // Angle in degrees (0 to 360)
  length: number;     // Original length (mm)
  width: number;      // Original width (mm)
  
  // Cut parameters
  isCut: boolean;     // True if the plank is cut by boundaries
  cutLength: number;  // Bounding box cut length required (mm)
  cutWidth: number;   // Bounding box cut width required (mm)
  cutDetails?: PlankCutDetails; // Specific remaining edge lengths (mm)
  
  // Geometry
  vertices: Point[];  // Four corners [c1, c2, c3, c4, c1] (closed)
  clippedPolygon: Point[][] | null; // Intersected polygon rings (multi-polygon ring format)
}

/**
 * Calculates the four corners of a plank based on its bottom-left position, rotation, length, and width.
 */
export function calculatePlankVertices(
  x: number,
  y: number,
  rotationDeg: number,
  length: number,
  width: number
): Point[] {
  const rad = (rotationDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  // Bottom-left (Origin)
  const c1: Point = [x, y];
  
  // Bottom-right (Extend along length direction)
  const c2: Point = [
    x + length * cos,
    y + length * sin
  ];
  
  // Top-right (Extend along length and width directions)
  const c3: Point = [
    x + length * cos - width * sin,
    y + length * sin + width * cos
  ];
  
  // Top-left (Extend along width direction)
  const c4: Point = [
    x - width * sin,
    y + width * cos
  ];

  return [c1, c2, c3, c4, c1]; // Closed loop
}

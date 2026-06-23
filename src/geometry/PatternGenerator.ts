import { Point, getBoundingBox } from "../domain/Room";
import { Plank, calculatePlankVertices } from "../domain/Plank";

interface HerringboneInput {
  roomPolygon: Point[];
  plankLength: number;
  plankWidth: number;
  angle: number;  // Installation angle in degrees (relative to room)
  offset: number; // Offset in mm
}

/**
 * Transforms a point from pattern space to room space by applying rotation and translation.
 */
export function transformPoint(
  x: number,
  y: number,
  angleDeg: number,
  cx: number,
  cy: number
): Point {
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  // Rotate around pattern origin, then translate to room center
  const rx = x * cos - y * sin;
  const ry = x * sin + y * cos;

  return [rx + cx, ry + cy];
}

/**
 * Generates a full Herringbone layout covering the room bounding box.
 */
export function generateHerringbonePattern(input: HerringboneInput): Plank[] {
  const { roomPolygon, plankLength: L, plankWidth: W, angle, offset } = input;

  const roomBbox = getBoundingBox(roomPolygon);
  const cx = roomBbox.minX + roomBbox.width / 2;
  const cy = roomBbox.minY + roomBbox.height / 2;

  // Rotation angle in room space relative to pattern axes
  const alpha = angle - 45;

  // Spacing vectors in pattern space (axis-aligned frame)
  const v1: Point = [-(L + W), -(L - W)];
  const v2: Point = [-W, W];
  const s: Point = [-L / 2 + W / 2, -L / 2 + W / 2];

  // Maximum radius to cover
  const radius = Math.sqrt(roomBbox.width * roomBbox.width + roomBbox.height * roomBbox.height);
  const maxRadius = radius * 1.5;

  // Lengths of spacing vectors
  const d1 = Math.sqrt(v1[0] * v1[0] + v1[1] * v1[1]);
  const d2 = Math.sqrt(v2[0] * v2[0] + v2[1] * v2[1]);

  const Mc = Math.ceil(maxRadius / d1) + 3;
  const Mr = Math.ceil(maxRadius / d2) + 3;

  const candidatePlanks: Plank[] = [];
  let plankCounter = 0;

  // We sweep c and r to tile the plane
  for (let c = -Mc; c <= Mc; c++) {
    for (let r = -Mr; r <= Mr; r++) {
      // 1. Horizontal tile (rotation 0 in pattern space)
      // Apply offset along the pattern's X direction
      const px_H = c * v1[0] + r * v2[0] + offset;
      const py_H = c * v1[1] + r * v2[1];

      const roomPos_H = transformPoint(px_H, py_H, alpha, cx, cy);
      const rot_H = (0 + alpha + 360) % 360;
      const vertices_H = calculatePlankVertices(roomPos_H[0], roomPos_H[1], rot_H, L, W);

      // Check bounding box intersection with room
      if (isPlankNearRoom(vertices_H, roomBbox)) {
        plankCounter++;
        candidatePlanks.push({
          id: `plank-h-${c}-${r}-${plankCounter}`,
          x: roomPos_H[0],
          y: roomPos_H[1],
          rotation: rot_H,
          length: L,
          width: W,
          isCut: false,
          cutLength: L,
          cutWidth: W,
          vertices: vertices_H,
          clippedPolygon: null,
        });
      }

      // 2. Vertical tile (rotation 90 in pattern space)
      const px_V = px_H + s[0];
      const py_V = py_H + s[1];

      const roomPos_V = transformPoint(px_V, py_V, alpha, cx, cy);
      const rot_V = (90 + alpha + 360) % 360;
      const vertices_V = calculatePlankVertices(roomPos_V[0], roomPos_V[1], rot_V, L, W);

      if (isPlankNearRoom(vertices_V, roomBbox)) {
        plankCounter++;
        candidatePlanks.push({
          id: `plank-v-${c}-${r}-${plankCounter}`,
          x: roomPos_V[0],
          y: roomPos_V[1],
          rotation: rot_V,
          length: L,
          width: W,
          isCut: false,
          cutLength: L,
          cutWidth: W,
          vertices: vertices_V,
          clippedPolygon: null,
        });
      }
    }
  }

  return candidatePlanks;
}

/**
 * Quick bounding box overlap check to filter out candidate planks far from the room.
 */
function isPlankNearRoom(
  plankVertices: Point[],
  roomBbox: { minX: number; minY: number; maxX: number; maxY: number }
): boolean {
  let minX = plankVertices[0][0];
  let maxX = plankVertices[0][0];
  let minY = plankVertices[0][1];
  let maxY = plankVertices[0][1];

  for (let i = 1; i < plankVertices.length; i++) {
    const [x, y] = plankVertices[i];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }

  // Check if bounding boxes overlap (adding 10mm padding to avoid any boundary issues)
  const pad = 10;
  return !(
    maxX + pad < roomBbox.minX ||
    minX - pad > roomBbox.maxX ||
    maxY + pad < roomBbox.minY ||
    minY - pad > roomBbox.maxY
  );
}

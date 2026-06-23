import polygonClipping from "polygon-clipping";
import { Point } from "../domain/Room";
import { Plank, PlankCutDetails } from "../domain/Plank";

/**
 * Calculates the area of a single ring (closed list of points) using Shoelace formula
 */
export function calculateRingArea(ring: Point[]): number {
  if (ring.length < 3) return 0;
  
  // Ensure we don't count duplicate points if the ring is closed
  const points = [...ring];
  if (
    points.length > 1 &&
    points[0][0] === points[points.length - 1][0] &&
    points[0][1] === points[points.length - 1][1]
  ) {
    points.pop();
  }

  let area = 0;
  for (let i = 0; i < points.length; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[(i + 1) % points.length];
    area += x1 * y2 - x2 * y1;
  }

  return Math.abs(area) / 2;
}

/**
 * Projects a point in room space into a plank's local space (where bottom-left of plank is [0,0])
 */
export function projectToLocalSpace(
  p: Point,
  origin: Point,
  rotationDeg: number
): Point {
  const [x, y] = p;
  const [x0, y0] = origin;
  
  // Use negative angle to rotate back to local frame
  const rad = (-rotationDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const dx = x - x0;
  const dy = y - y0;

  const u = dx * cos - dy * sin;
  const v = dx * sin + dy * cos;

  return [u, v];
}

/**
 * Cleans a coordinate ring by rounding coordinates to 3 decimal places to avoid floating-point
 * precision issues, removing consecutive duplicates, and ensuring it is open (no duplicate start/end).
 */
export function cleanAndOpenRing(ring: Point[]): Point[] {
  if (ring.length === 0) return [];

  const cleaned: Point[] = [];
  for (const pt of ring) {
    const rx = Math.round(pt[0] * 1000) / 1000;
    const ry = Math.round(pt[1] * 1000) / 1000;

    // Skip consecutive duplicates
    if (cleaned.length > 0) {
      const prev = cleaned[cleaned.length - 1];
      if (Math.abs(prev[0] - rx) < 1e-4 && Math.abs(prev[1] - ry) < 1e-4) {
        continue;
      }
    }
    cleaned.push([rx, ry]);
  }

  // Remove duplicate end point if it matches the start point (polygon-clipping auto-closes)
  if (cleaned.length > 1) {
    const first = cleaned[0];
    const last = cleaned[cleaned.length - 1];
    if (Math.abs(first[0] - last[0]) < 1e-4 && Math.abs(first[1] - last[1]) < 1e-4) {
      cleaned.pop();
    }
  }

  return cleaned;
}

/**
 * Clips a list of candidate planks against the room polygon, calculating intersection geometry and cut metrics.
 */
export function clipPlanksToRoom(
  candidatePlanks: Plank[],
  roomVertices: Point[]
): Plank[] {
  const clippedPlanks: Plank[] = [];

  const cleanedRoom = cleanAndOpenRing(roomVertices);
  if (cleanedRoom.length < 3) {
    return [];
  }

  // Structure the room polygon for polygon-clipping: [ [ [x1,y1], [x2,y2], ... ] ]
  const roomPolyGeo: polygonClipping.Polygon = [cleanedRoom];

  for (const plank of candidatePlanks) {
    const cleanedPlank = cleanAndOpenRing(plank.vertices);
    if (cleanedPlank.length < 3) {
      continue;
    }

    const plankPolyGeo: polygonClipping.Polygon = [cleanedPlank];

    // Compute intersection
    const intersection = polygonClipping.intersection(plankPolyGeo, roomPolyGeo);

    if (intersection.length === 0) {
      // The plank is completely outside the room, discard it
      continue;
    }

    // Calculate the total area of the intersection
    let intersectionArea = 0;
    for (const poly of intersection) {
      for (let i = 0; i < poly.length; i++) {
        const area = calculateRingArea(poly[i] as Point[]);
        if (i === 0) {
          intersectionArea += area;
        } else {
          intersectionArea -= area; // Subtract holes
        }
      }
    }

    const originalArea = plank.length * plank.width;
    
    // Check if the plank is fully inside the room (with 1% threshold to be safe from floating-point errors)
    const isFull = intersectionArea >= 0.99 * originalArea;

    if (isFull) {
      clippedPlanks.push({
        ...plank,
        isCut: false,
        cutLength: plank.length,
        cutWidth: plank.width,
        clippedPolygon: intersection.map(poly => poly[0] as Point[]),
        cutDetails: {
          bottomLength: plank.length,
          rightLength: plank.width,
          topLength: plank.length,
          leftLength: plank.width,
        },
      });
    } else {
      // It's a cut plank. We collect all vertices in the intersection to find the local bounding box.
      const localOrigin: Point = [plank.x, plank.y];
      let minU = plank.length;
      let maxU = 0.0;
      let minV = plank.width;
      let maxV = 0.0;
      let hasLocalPoints = false;

      const clippedRings: Point[][] = [];

      for (const poly of intersection) {
        for (const ring of poly) {
          const ringPoints: Point[] = ring as Point[];
          clippedRings.push(ringPoints);

          for (const pt of ringPoints) {
            const [u, v] = projectToLocalSpace(pt, localOrigin, plank.rotation);
            hasLocalPoints = true;
            if (u < minU) minU = u;
            if (u > maxU) maxU = u;
            if (v < minV) minV = v;
            if (v > maxV) maxV = v;
          }
        }
      }

      // If we found local points, clamp them to the original dimensions of the plank
      let cutL = plank.length;
      let cutW = plank.width;

      if (hasLocalPoints) {
        minU = Math.max(0, minU);
        maxU = Math.min(plank.length, maxU);
        minV = Math.max(0, minV);
        maxV = Math.min(plank.width, maxV);

        cutL = Math.max(1, Math.round(maxU - minU));
        cutW = Math.max(1, Math.round(maxV - minV));
      }

      // Only add the cut plank if it actually has area inside the room (greater than 1 mm²)
      if (intersectionArea > 1.0) {
        const cutDetails = calculateCutDetails(clippedRings, plank);
        clippedPlanks.push({
          ...plank,
          isCut: true,
          cutLength: cutL,
          cutWidth: cutW,
          clippedPolygon: clippedRings,
          cutDetails,
        });
      }
    }
  }

  return clippedPlanks;
}

/**
 * Calculates the exact remaining length of the four original edges of a cut plank.
 */
export function calculateCutDetails(
  clippedPolygon: Point[][] | null,
  plank: { x: number; y: number; rotation: number; length: number; width: number }
): PlankCutDetails {
  const L = plank.length;
  const W = plank.width;
  
  if (!clippedPolygon) {
    return { bottomLength: L, rightLength: W, topLength: L, leftLength: W };
  }

  let bottomLength = 0;
  let rightLength = 0;
  let topLength = 0;
  let leftLength = 0;

  const localOrigin: Point = [plank.x, plank.y];

  for (const ring of clippedPolygon) {
    const localRing = ring.map(pt => projectToLocalSpace(pt, localOrigin, plank.rotation));
    
    for (let i = 0; i < localRing.length; i++) {
      const p1 = localRing[i];
      const p2 = localRing[(i + 1) % localRing.length];
      
      const u1 = p1[0];
      const v1 = p1[1];
      const u2 = p2[0];
      const v2 = p2[1];
      
      const eps = 1.0; // 1 mm tolerance
      
      // Bottom edge (v = 0)
      if (Math.abs(v1) < eps && Math.abs(v2) < eps) {
        bottomLength += Math.abs(u2 - u1);
      }
      // Right edge (u = L)
      else if (Math.abs(u1 - L) < eps && Math.abs(u2 - L) < eps) {
        rightLength += Math.abs(v2 - v1);
      }
      // Top edge (v = W)
      else if (Math.abs(v1 - W) < eps && Math.abs(v2 - W) < eps) {
        topLength += Math.abs(u2 - u1);
      }
      // Left edge (u = 0)
      else if (Math.abs(u1) < eps && Math.abs(u2) < eps) {
        leftLength += Math.abs(v2 - v1);
      }
    }
  }

  return {
    bottomLength: Math.min(L, Math.round(bottomLength)),
    rightLength: Math.min(W, Math.round(rightLength)),
    topLength: Math.min(L, Math.round(topLength)),
    leftLength: Math.min(W, Math.round(leftLength)),
  };
}

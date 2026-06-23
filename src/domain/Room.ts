export type Point = [number, number]; // [x, y] in millimeters

export interface Room {
  vertices: Point[]; // Closed polygon (first and last points are identical)
  width: number;     // Bounding box width (mm)
  height: number;    // Bounding box height (mm)
  area: number;      // Total area (mm²)
}

/**
 * Calculates the bounding box width and height for a set of vertices
 */
export function getBoundingBox(vertices: Point[]): { width: number; height: number; minX: number; minY: number; maxX: number; maxY: number } {
  if (vertices.length === 0) {
    return { width: 0, height: 0, minX: 0, minY: 0, maxX: 0, maxY: 0 };
  }

  let minX = vertices[0][0];
  let maxX = vertices[0][0];
  let minY = vertices[0][1];
  let maxY = vertices[0][1];

  for (let i = 1; i < vertices.length; i++) {
    const [x, y] = vertices[i];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }

  return {
    width: maxX - minX,
    height: maxY - minY,
    minX,
    minY,
    maxX,
    maxY,
  };
}

/**
 * Calculates the area of a polygon using the Shoelace formula (in mm²)
 */
export function calculatePolygonArea(vertices: Point[]): number {
  if (vertices.length < 3) return 0;
  
  // Ensure we don't count duplicate points if the polygon is closed
  const points = [...vertices];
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
 * Creates a Room object from a set of vertices
 */
export function createRoom(vertices: Point[]): Room {
  const bbox = getBoundingBox(vertices);
  const area = calculatePolygonArea(vertices);

  return {
    vertices,
    width: bbox.width,
    height: bbox.height,
    area,
  };
}

/**
 * Helper to create a rectangular room
 */
export function createRectangularRoom(widthMm: number, heightMm: number): Room {
  const vertices: Point[] = [
    [0, 0],
    [widthMm, 0],
    [widthMm, heightMm],
    [0, heightMm],
    [0, 0], // Closed polygon
  ];
  return createRoom(vertices);
}

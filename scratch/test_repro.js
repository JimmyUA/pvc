const polygonClipping = require("polygon-clipping");

// Default L-shaped room
const roomVertices = [
  [0, 0],
  [5000, 0],
  [5000, 3000],
  [3000, 3000],
  [3000, 4500],
  [0, 4500],
  [0, 0]
];

// Plank dimensions
const L = 730;
const W = 146;
const angle = 45;

function transformPoint(x, y, angleDeg, cx, cy) {
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const rx = x * cos - y * sin;
  const ry = x * sin + y * cos;
  return [rx + cx, ry + cy];
}

function calculatePlankVertices(x, y, rotationDeg, length, width) {
  const rad = (rotationDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const c1 = [x, y];
  const c2 = [x + length * cos, y + length * sin];
  const c3 = [x + length * cos - width * sin, y + length * sin + width * cos];
  const c4 = [x - width * sin, y + width * cos];
  return [c1, c2, c3, c4, c1];
}

function getBoundingBox(vertices) {
  let minX = vertices[0][0], maxX = vertices[0][0];
  let minY = vertices[0][1], maxY = vertices[0][1];
  for (let i = 1; i < vertices.length; i++) {
    const [x, y] = vertices[i];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return { width: maxX - minX, height: maxY - minY, minX, minY, maxX, maxY };
}

const roomBbox = getBoundingBox(roomVertices);
const cx = roomBbox.minX + roomBbox.width / 2;
const cy = roomBbox.minY + roomBbox.height / 2;
const alpha = angle - 45;

const v1 = [-(L + W), -(L - W)];
const v2 = [-W, W];
const s = [-L, 0];

const radius = Math.sqrt(roomBbox.width * roomBbox.width + roomBbox.height * roomBbox.height);
const maxRadius = radius * 1.5;
const d1 = Math.sqrt(v1[0] * v1[0] + v1[1] * v1[1]);
const d2 = Math.sqrt(v2[0] * v2[0] + v2[1] * v2[1]);
const Mc = Math.ceil(maxRadius / d1) + 3;
const Mr = Math.ceil(maxRadius / d2) + 3;

function isPlankNearRoom(plankVertices, roomBbox) {
  let minX = plankVertices[0][0], maxX = plankVertices[0][0];
  let minY = plankVertices[0][1], maxY = plankVertices[0][1];
  for (let i = 1; i < plankVertices.length; i++) {
    const [x, y] = plankVertices[i];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const pad = 10;
  return !(maxX + pad < roomBbox.minX || minX - pad > roomBbox.maxX || maxY + pad < roomBbox.minY || minY - pad > roomBbox.maxY);
}

const roomPolyGeo = [roomVertices];

// Sweep offsets
for (let offset = 0; offset <= W; offset += 25) {
  console.log(`Running for offset = ${offset}...`);
  const candidatePlanks = [];
  for (let c = -Mc; c <= Mc; c++) {
    for (let r = -Mr; r <= Mr; r++) {
      const px_H = c * v1[0] + r * v2[0] + offset;
      const py_H = c * v1[1] + r * v2[1];
      const roomPos_H = transformPoint(px_H, py_H, alpha, cx, cy);
      const rot_H = (0 + alpha + 360) % 360;
      const vertices_H = calculatePlankVertices(roomPos_H[0], roomPos_H[1], rot_H, L, W);

      if (isPlankNearRoom(vertices_H, roomBbox)) {
        candidatePlanks.push({ id: `h-${c}-${r}`, vertices: vertices_H });
      }

      const px_V = px_H + s[0];
      const py_V = py_H + s[1];
      const roomPos_V = transformPoint(px_V, py_V, alpha, cx, cy);
      const rot_V = (90 + alpha + 360) % 360;
      const vertices_V = calculatePlankVertices(roomPos_V[0], roomPos_V[1], rot_V, L, W);

      if (isPlankNearRoom(vertices_V, roomBbox)) {
        candidatePlanks.push({ id: `v-${c}-${r}`, vertices: vertices_V });
      }
    }
  }

  let successCount = 0;
  let failCount = 0;

  for (const plank of candidatePlanks) {
    try {
      const plankPolyGeo = [plank.vertices];
      const intersection = polygonClipping.intersection(plankPolyGeo, roomPolyGeo);
      successCount++;
    } catch (err) {
      failCount++;
      console.error(`FAILED for offset ${offset}, plank ${plank.id}: ${err.message}`);
      console.log("Plank vertices:", JSON.stringify(plank.vertices));
      process.exit(1);
    }
  }
  console.log(`Offset ${offset} done. Success: ${successCount}`);
}

console.log("All offsets succeeded!");

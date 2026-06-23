import math

L = 730
W = 146
angle = 45
alpha = angle - 45 # 0

# Spacing vectors
v1 = (-(L + W), -(L - W))
v2 = (-W, W)
s = (-L/2 + W/2, -L/2 + W/2)

# Calculate vertices function exactly as in TypeScript
def calculate_plank_vertices(x, y, rotation_deg):
    rad = (rotation_deg * math.pi) / 180
    cos = math.cos(rad)
    sin = math.sin(rad)
    c1 = (x, y)
    c2 = (x + L * cos, y + L * sin)
    c3 = (x + L * cos - W * sin, y + L * sin + W * cos)
    c4 = (x - W * sin, y + W * cos)
    return [c1, c2, c3, c4, c1]

# Polygon intersection using SAT (Separating Axis Theorem)
def get_axes(poly):
    axes = []
    for i in range(len(poly) - 1):
        p1 = poly[i]
        p2 = poly[i+1]
        edge = (p2[0] - p1[0], p2[1] - p1[1])
        normal = (-edge[1], edge[0])
        length = math.sqrt(normal[0]**2 + normal[1]**2)
        if length > 0:
            axes.append((normal[0] / length, normal[1] / length))
    return axes

def project(poly, axis):
    dots = [p[0] * axis[0] + p[1] * axis[1] for p in poly]
    return min(dots), max(dots)

def overlap_axis(proj1, proj2):
    return not (proj1[1] <= proj2[0] + 1e-3 or proj2[1] <= proj1[0] + 1e-3)

def polys_overlap(poly1, poly2):
    axes = get_axes(poly1) + get_axes(poly2)
    for axis in axes:
        proj1 = project(poly1, axis)
        proj2 = project(poly2, axis)
        if not overlap_axis(proj1, proj2):
            return False
    return True

# Generate planks in a small grid
planks = []
for c in range(-3, 4):
    for r in range(-3, 4):
        # Horizontal plank
        px_H = c * v1[0] + r * v2[0]
        py_H = c * v1[1] + r * v2[1]
        planks.append({
            "type": "H",
            "c": c,
            "r": r,
            "vertices": calculate_plank_vertices(px_H, py_H, 0)
        })

        # Vertical plank
        px_V = px_H + s[0]
        py_V = py_H + s[1]
        planks.append({
            "type": "V",
            "c": c,
            "r": r,
            "vertices": calculate_plank_vertices(px_V, py_V, 90)
        })

# Check overlaps
overlaps = []
for i in range(len(planks)):
    for j in range(i + 1, len(planks)):
        p1 = planks[i]
        p2 = planks[j]
        if polys_overlap(p1["vertices"], p2["vertices"]):
            overlaps.append((p1, p2))

print(f"Total planks checked: {len(planks)}")
print(f"Total overlaps found: {len(overlaps)}")
if overlaps:
    print("Example overlap:")
    p1, p2 = overlaps[0]
    print(f"Plank 1: {p1['type']}(c={p1['c']}, r={p1['r']}) at vertices {p1['vertices']}")
    print(f"Plank 2: {p2['type']}(c={p2['c']}, r={p2['r']}) at vertices {p2['vertices']}")

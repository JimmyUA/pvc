import math

L = 730
W = 146

v1 = (-(L + W), -(L - W))
v2 = (-W, W)
s = (-L/2 + W/2, -L/2 + W/2)

def calculate_plank_vertices(x, y, rotation_deg):
    rad = (rotation_deg * math.pi) / 180
    cos = math.cos(rad)
    sin = math.sin(rad)
    c1 = (x, y)
    c2 = (x + L * cos, y + L * sin)
    c3 = (x + L * cos - W * sin, y + L * sin + W * cos)
    c4 = (x - W * sin, y + W * cos)
    return [c1, c2, c3, c4, c1]

# Generate planks in a large grid
planks = []
for c in range(-25, 25):
    for r in range(-25, 25):
        px_H = c * v1[0] + r * v2[0]
        py_H = c * v1[1] + r * v2[1]
        planks.append(calculate_plank_vertices(px_H, py_H, 0))

        px_V = px_H + s[0]
        py_V = py_H + s[1]
        planks.append(calculate_plank_vertices(px_V, py_V, 90))

# Sample a central region of 2000x2000 mm
# Let's sample x in [-1000, 1000] and y in [-1000, 1000]
xmin, xmax = -1000, 1000
ymin, ymax = -1000, 1000
steps = 200
dx = (xmax - xmin) / steps
dy = (ymax - ymin) / steps

inside_count = 0
total_count = steps * steps

for i in range(steps):
    x = xmin + i * dx + dx/2
    for j in range(steps):
        y = ymin + j * dy + dy/2
        
        # Check if point is inside any plank
        # For axis-aligned rects:
        # H is: px_H <= x <= px_H + L and py_H <= y <= py_H + W
        # V is: px_V - W <= x <= px_V and py_V <= y <= py_V + L
        inside = False
        for c in range(-15, 15):
            for r in range(-15, 15):
                px_H = c * v1[0] + r * v2[0]
                py_H = c * v1[1] + r * v2[1]
                
                # Check H
                if px_H <= x <= px_H + L and py_H <= y <= py_H + W:
                    inside = True
                    break
                
                # Check V
                px_V = px_H + s[0]
                py_V = py_H + s[1]
                if px_V - W <= x <= px_V and py_V <= y <= py_V + L:
                    inside = True
                    break
            if inside:
                break
        
        if inside:
            inside_count += 1

coverage = inside_count / total_count
print(f"Sampling Coverage: {coverage * 100:.6f}%")

import React, { useState, useRef, useEffect } from "react";
import { Stage, Layer, Line, Circle, Group, Text } from "react-konva";
import { Room, Point, getBoundingBox } from "../domain/Room";
import { Plank } from "../domain/Plank";
import { ZoomIn, ZoomOut, Maximize2 } from "lucide-react";

interface FloorCanvasProps {
  room: Room;
  roomType: "rectangular" | "custom";
  planks: Plank[];
  selectedPlank: Plank | null;
  onSelectPlank: (plank: Plank | null) => void;
  onVertexDrag?: (index: number, x: number, y: number) => void;
  selectedVertexIndex: number | null;
  setSelectedVertexIndex: (idx: number | null) => void;
  selectedWallIndex: number | null;
  setSelectedWallIndex: (idx: number | null) => void;
  stageRef?: React.RefObject<any>;
}

export const FloorCanvas: React.FC<FloorCanvasProps> = ({
  room,
  roomType,
  planks,
  selectedPlank,
  onSelectPlank,
  onVertexDrag,
  selectedVertexIndex,
  setSelectedVertexIndex,
  selectedWallIndex,
  setSelectedWallIndex,
  stageRef,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState({ width: 600, height: 450 });
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [hoveredPlankId, setHoveredPlankId] = useState<string | null>(null);
  const [hoveredWallIndex, setHoveredWallIndex] = useState<number | null>(null);

  // Auto-resize stage to container
  useEffect(() => {
    if (containerRef.current) {
      setStageSize({
        width: containerRef.current.offsetWidth,
        height: containerRef.current.offsetHeight || 450,
      });
    }
    
    const handleResize = () => {
      if (containerRef.current) {
        setStageSize({
          width: containerRef.current.offsetWidth,
          height: containerRef.current.offsetHeight || 450,
        });
      }
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Auto-fit room to stage on startup or room size changes
  const fitToScreen = () => {
    const bbox = getBoundingBox(room.vertices);
    const padding = 60; // pixels padding
    
    // Fit dimension
    const scaleX = (stageSize.width - padding * 2) / bbox.width;
    const scaleY = (stageSize.height - padding * 2) / bbox.height;
    const newScale = Math.min(scaleX, scaleY, 20); // cap scale at 20x zoom

    setScale(newScale);

    // Center the bounding box in the stage
    const centerX = stageSize.width / 2;
    const centerY = stageSize.height / 2;
    const bboxCenterX = bbox.minX + bbox.width / 2;
    const bboxCenterY = bbox.minY + bbox.height / 2;

    setPosition({
      x: centerX - bboxCenterX * newScale,
      y: centerY - bboxCenterY * newScale,
    });
  };

  useEffect(() => {
    fitToScreen();
  }, [roomType, stageSize.width, stageSize.height]);

  const handleZoomIn = () => setScale((s) => Math.min(s * 1.2, 50));
  const handleZoomOut = () => setScale((s) => Math.max(s / 1.2, 0.01));

  // Handle stage mouse wheel zoom
  const handleWheel = (e: any) => {
    e.evt.preventDefault();
    const stage = e.target.getStage();
    const oldScale = scale;
    
    const zoomFactor = 1.1;
    const newScale = e.evt.deltaY < 0 ? oldScale * zoomFactor : oldScale / zoomFactor;
    
    // Clamp zoom scale
    const clampedScale = Math.max(0.01, Math.min(newScale, 50));
    setScale(clampedScale);

    const pointer = stage.getPointerPosition();
    if (pointer) {
      const mousePointTo = {
        x: (pointer.x - position.x) / oldScale,
        y: (pointer.y - position.y) / oldScale,
      };

      setPosition({
        x: pointer.x - mousePointTo.x * clampedScale,
        y: pointer.y - mousePointTo.y * clampedScale,
      });
    }
  };

  // Convert Point list to flat array of numbers for Konva
  const getFlatPoints = (pts: Point[]): number[] => {
    return pts.reduce((acc, val) => acc.concat(val), [] as number[]);
  };

  return (
    <div className="relative flex-1 bg-slate-50/70 border border-slate-100 rounded-2xl overflow-hidden h-[450px]" ref={containerRef}>
      {/* Zoom Controls */}
      <div className="absolute right-4 top-4 z-10 flex flex-col gap-1.5 bg-white/90 backdrop-blur-md border border-slate-100 p-1.5 rounded-xl shadow-sm">
        <button
          onClick={handleZoomIn}
          className="p-2 rounded-lg text-slate-600 hover:text-slate-800 hover:bg-slate-50 transition-all"
          title="Inzoomen"
        >
          <ZoomIn size={16} />
        </button>
        <button
          onClick={handleZoomOut}
          className="p-2 rounded-lg text-slate-600 hover:text-slate-800 hover:bg-slate-50 transition-all"
          title="Uitzoomen"
        >
          <ZoomOut size={16} />
        </button>
        <button
          onClick={fitToScreen}
          className="p-2 rounded-lg text-slate-600 hover:text-slate-800 hover:bg-slate-50 transition-all"
          title="Aanpassen aan scherm"
        >
          <Maximize2 size={16} />
        </button>
      </div>

      <Stage
        ref={stageRef}
        width={stageSize.width}
        height={stageSize.height}
        scaleX={scale}
        scaleY={scale}
        x={position.x}
        y={position.y}
        draggable
        onDragEnd={(e) => {
          if (e.target === e.target.getStage()) {
            setPosition({ x: e.target.x(), y: e.target.y() });
          }
        }}
        onWheel={handleWheel}
        className="cursor-grab active:cursor-grabbing"
      >
        <Layer>
          {/* Render Planks */}
          {planks.map((plank) => {
            const isHovered = hoveredPlankId === plank.id;
            const isSelected = selectedPlank?.id === plank.id;

            // Highlight border styles
            let strokeColor = "rgba(100, 116, 139, 0.4)"; // Default light slate
            let strokeWidth = 1;
            let fillColor = plank.isCut ? "rgba(253, 230, 138, 0.65)" : "rgba(241, 245, 249, 0.9)"; // Cut: amber, Full: slate

            if (isSelected) {
              strokeColor = "#059669"; // Emerald 600
              strokeWidth = 2.5;
              fillColor = "rgba(16, 185, 129, 0.2)"; // Emerald 500/20
            } else if (isHovered) {
              strokeColor = "#047857"; // Emerald 700
              strokeWidth = 1.5;
            }

            // If cut, we draw the clipped polygon shape
            if (plank.isCut && plank.clippedPolygon) {
              return (
                <Group key={plank.id}>
                  {plank.clippedPolygon.map((ring, rIdx) => (
                    <Line
                      key={`${plank.id}-ring-${rIdx}`}
                      points={getFlatPoints(ring)}
                      closed
                      fill={fillColor}
                      stroke={strokeColor}
                      strokeWidth={strokeWidth / scale}
                      onMouseEnter={() => setHoveredPlankId(plank.id)}
                      onMouseLeave={() => setHoveredPlankId(null)}
                      onClick={(e) => {
                        e.cancelBubble = true;
                        onSelectPlank(plank);
                      }}
                      onTouchEnd={(e) => {
                        e.cancelBubble = true;
                        onSelectPlank(plank);
                      }}
                    />
                  ))}
                </Group>
              );
            }

            // If full plank, draw its original corners
            return (
              <Line
                key={plank.id}
                points={getFlatPoints(plank.vertices)}
                closed
                fill={fillColor}
                stroke={strokeColor}
                strokeWidth={strokeWidth / scale}
                onMouseEnter={() => setHoveredPlankId(plank.id)}
                onMouseLeave={() => setHoveredPlankId(null)}
                onClick={(e) => {
                  e.cancelBubble = true;
                  onSelectPlank(plank);
                }}
                onTouchEnd={(e) => {
                  e.cancelBubble = true;
                  onSelectPlank(plank);
                }}
              />
            );
          })}

          {/* Render Room Wall Segments */}
          {room.vertices.slice(0, -1).map((vertex, idx) => {
            const nextVertex = room.vertices[idx + 1];
            if (!nextVertex) return null;
            const isSelected = selectedWallIndex === idx;
            const isHovered = hoveredWallIndex === idx;

            let strokeColor = "#10b981"; // Emerald-500
            let strokeWidth = 3 / scale;

            if (isSelected) {
              strokeColor = "#3b82f6"; // Blue-500 (highlight)
              strokeWidth = 6 / scale;
            } else if (isHovered) {
              strokeColor = "#2563eb"; // Blue-600
              strokeWidth = 4.5 / scale;
            }

            return (
              <Line
                key={`wall-${idx}`}
                points={[vertex[0], vertex[1], nextVertex[0], nextVertex[1]]}
                stroke={strokeColor}
                strokeWidth={strokeWidth}
                hitStrokeWidth={Math.max(15 / scale, 15)} // large click zone
                onMouseEnter={(e) => {
                  setHoveredWallIndex(idx);
                  const stage = e.target.getStage();
                  if (stage) stage.container().style.cursor = "pointer";
                }}
                onMouseLeave={(e) => {
                  setHoveredWallIndex(null);
                  const stage = e.target.getStage();
                  if (stage) stage.container().style.cursor = "grab";
                }}
                onClick={(e) => {
                  e.cancelBubble = true;
                  setSelectedWallIndex(idx);
                }}
                onTap={(e) => {
                  e.cancelBubble = true;
                  setSelectedWallIndex(idx);
                }}
              />
            );
          })}

          {/* Render Room Handles (Draggable circles in custom mode) */}
          {roomType === "custom" && (
            <Group>
              {room.vertices.slice(0, -1).map((vertex, idx) => {
                const isSelected = selectedVertexIndex === idx;
                
                let radius = 10 / scale;
                let fill = "#ffffff";
                let strokeColor = "#10b981"; // Emerald-500
                let strokeWidth = 3 / scale;

                if (isSelected) {
                  radius = 14 / scale;
                  fill = "#3b82f6"; // Blue-500
                  strokeColor = "#ffffff";
                  strokeWidth = 3 / scale;
                }

                return (
                  <Circle
                    key={`handle-${idx}`}
                    x={vertex[0]}
                    y={vertex[1]}
                    radius={radius}
                    fill={fill}
                    stroke={strokeColor}
                    strokeWidth={strokeWidth}
                    draggable
                    onDragStart={(e) => {
                      setSelectedVertexIndex(idx);
                    }}
                    onDragMove={(e) => {
                      e.cancelBubble = true;
                      const node = e.target;
                      onVertexDrag?.(idx, node.x(), node.y());
                    }}
                    onDragEnd={(e) => {
                      e.cancelBubble = true;
                    }}
                    onClick={(e) => {
                      e.cancelBubble = true;
                      setSelectedVertexIndex(idx);
                    }}
                    onTap={(e) => {
                      e.cancelBubble = true;
                      setSelectedVertexIndex(idx);
                    }}
                    onMouseEnter={(e) => {
                      const stage = e.target.getStage();
                      if (stage) stage.container().style.cursor = "pointer";
                    }}
                    onMouseLeave={(e) => {
                      const stage = e.target.getStage();
                      if (stage) stage.container().style.cursor = "grab";
                    }}
                  />
                );
              })}
            </Group>
          )}
        </Layer>
      </Stage>
    </div>
  );
};
export default FloorCanvas;

import React, { useState } from "react";
import { Point, Room, createRectangularRoom, createRoom } from "../domain/Room";
import { Trash2, Plus, LayoutGrid, Milestone } from "lucide-react";

interface RoomEditorProps {
  room: Room;
  roomType: "rectangular" | "custom";
  setRoomType: (type: "rectangular" | "custom") => void;
  onRoomChange: (room: Room) => void;
  rectWidth: number;
  setRectWidth: (w: number) => void;
  rectHeight: number;
  setRectHeight: (h: number) => void;
}

export const RoomEditor: React.FC<RoomEditorProps> = ({
  room,
  roomType,
  setRoomType,
  onRoomChange,
  rectWidth,
  setRectWidth,
  rectHeight,
  setRectHeight,
}) => {
  const [customEditMode, setCustomEditMode] = useState<"walls" | "vertices">("walls");

  const handleRectWidthChange = (val: number) => {
    setRectWidth(val);
    const newRoom = createRectangularRoom(val, rectHeight);
    onRoomChange(newRoom);
  };

  const handleRectHeightChange = (val: number) => {
    setRectHeight(val);
    const newRoom = createRectangularRoom(rectWidth, val);
    onRoomChange(newRoom);
  };

  const handleVertexChange = (index: number, x: number, y: number) => {
    const newVertices = [...room.vertices];
    newVertices[index] = [x, y];
    
    // If we modify the first vertex, make sure the last vertex matches to keep the polygon closed
    if (index === 0) {
      newVertices[newVertices.length - 1] = [x, y];
    } else if (index === newVertices.length - 1) {
      newVertices[0] = [x, y];
    }

    onRoomChange(createRoom(newVertices));
  };

  const handleWallLengthChange = (wallIdx: number, newLength: number) => {
    if (newLength <= 0) return;
    
    const newVertices = [...room.vertices];
    const N = newVertices.length;
    
    const pCurrent = newVertices[wallIdx];
    const pNext = newVertices[wallIdx + 1];
    
    const dx = pNext[0] - pCurrent[0];
    const dy = pNext[1] - pCurrent[1];
    const len = Math.sqrt(dx * dx + dy * dy);
    
    if (len < 1e-3) return;
    
    const ux = dx / len;
    const uy = dy / len;
    
    const deltaLen = newLength - len;
    const shiftX = deltaLen * ux;
    const shiftY = deltaLen * uy;
    
    const lastMovableIdx = N - 2;
    
    if (wallIdx < N - 2) {
      for (let i = wallIdx + 1; i <= lastMovableIdx; i++) {
        newVertices[i] = [
          Math.round(newVertices[i][0] + shiftX),
          Math.round(newVertices[i][1] + shiftY)
        ];
      }
      newVertices[N - 1] = [...newVertices[0]];
    } else {
      newVertices[wallIdx] = [
        Math.round(newVertices[wallIdx][0] - shiftX),
        Math.round(newVertices[wallIdx][1] - shiftY)
      ];
    }
    
    onRoomChange(createRoom(newVertices));
  };

  const addVertex = () => {
    const newVertices = [...room.vertices];
    // Duplicate the second to last vertex and shift it slightly
    const closedIndex = newVertices.length - 1;
    const basePoint = newVertices[closedIndex - 1];
    const newPoint: Point = [basePoint[0] + 500, basePoint[1] + 500];

    // Insert new point before the closing point
    newVertices.splice(closedIndex, 0, newPoint);
    onRoomChange(createRoom(newVertices));
  };

  const deleteVertex = (index: number) => {
    if (room.vertices.length <= 4) {
      alert("Een kamer moet minimaal 3 hoeken hebben (4 punten inclusief sluiting).");
      return;
    }
    const newVertices = [...room.vertices];
    newVertices.splice(index, 1);
    
    // If we delete the first point, make sure the new first point is copied to the end
    if (index === 0) {
      newVertices[newVertices.length - 1] = [...newVertices[0]];
    }

    onRoomChange(createRoom(newVertices));
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm hover:shadow-md transition-all">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-bold text-slate-800 tracking-tight">Kamer Editor (Ruimte)</h2>
        <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-100">
          <button
            onClick={() => {
              setRoomType("rectangular");
              onRoomChange(createRectangularRoom(rectWidth, rectHeight));
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              roomType === "rectangular"
                ? "bg-white text-emerald-600 shadow-sm"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <LayoutGrid size={14} />
            Rechthoek
          </button>
          <button
            onClick={() => setRoomType("custom")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              roomType === "custom"
                ? "bg-white text-emerald-600 shadow-sm"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <Milestone size={14} />
            Vrije Vorm
          </button>
        </div>
      </div>

      {roomType === "rectangular" ? (
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Breedte (mm)
            </label>
            <input
              type="number"
              value={rectWidth}
              onChange={(e) => handleRectWidthChange(Number(e.target.value))}
              min={100}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Lengte (mm)
            </label>
            <input
              type="number"
              value={rectHeight}
              onChange={(e) => handleRectHeightChange(Number(e.target.value))}
              min={100}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
            />
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {/* Sub-toggle for custom edit mode */}
          <div className="flex bg-slate-50 p-0.5 rounded-xl border border-slate-100">
            <button
              type="button"
              onClick={() => setCustomEditMode("walls")}
              className={`flex-1 text-center py-1.5 rounded-lg text-[10px] font-bold transition-all ${
                customEditMode === "walls"
                  ? "bg-white text-emerald-600 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Muur Lengtes
            </button>
            <button
              type="button"
              onClick={() => setCustomEditMode("vertices")}
              className={`flex-1 text-center py-1.5 rounded-lg text-[10px] font-bold transition-all ${
                customEditMode === "vertices"
                  ? "bg-white text-emerald-600 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Hoekpunten (Coords)
            </button>
          </div>

          {customEditMode === "walls" ? (
            <div className="max-h-64 overflow-y-auto pr-1 flex flex-col gap-2.5 scrollbar-thin">
              {room.vertices.slice(0, -1).map((vertex, idx) => {
                const nextVertex = room.vertices[idx + 1];
                const dx = nextVertex[0] - vertex[0];
                const dy = nextVertex[1] - vertex[1];
                const length = Math.round(Math.sqrt(dx * dx + dy * dy));

                return (
                  <div key={idx} className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <span className="text-[11px] font-bold text-slate-500 w-16 text-left">
                      Muur {idx + 1}
                    </span>
                    <div className="relative flex-1">
                      <input
                        type="number"
                        value={length}
                        onChange={(e) => handleWallLengthChange(idx, Number(e.target.value))}
                        className="w-full pl-3 pr-10 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
                      />
                      <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">mm</span>
                    </div>
                    <span className="text-[9px] font-medium text-slate-400 w-12 text-right">
                      ({idx + 1} → {idx + 2 === room.vertices.length ? 1 : idx + 2})
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="max-h-64 overflow-y-auto pr-1 flex flex-col gap-2.5 scrollbar-thin">
              {room.vertices.slice(0, -1).map((vertex, idx) => (
                <div key={idx} className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  <span className="text-xs font-bold text-slate-400 w-6 text-center">
                    #{idx + 1}
                  </span>
                  <div className="grid grid-cols-2 gap-2 flex-1">
                    <div className="relative">
                      <input
                        type="number"
                        value={Math.round(vertex[0])}
                        onChange={(e) => handleVertexChange(idx, Number(e.target.value), vertex[1])}
                        className="w-full pl-6 pr-2 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
                      />
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">X:</span>
                    </div>
                    <div className="relative">
                      <input
                        type="number"
                        value={Math.round(vertex[1])}
                        onChange={(e) => handleVertexChange(idx, vertex[0], Number(e.target.value))}
                        className="w-full pl-6 pr-2 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
                      />
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">Y:</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteVertex(idx)}
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 hover:text-rose-600 transition-all"
                    title="Verwijder hoekpunt"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={addVertex}
            className="flex items-center justify-center gap-1.5 w-full py-2.5 rounded-xl border border-dashed border-slate-200 text-xs font-bold text-slate-500 hover:text-slate-800 hover:border-slate-400 hover:bg-slate-50/50 transition-all"
          >
            <Plus size={14} />
            Hoekpunt toevoegen
          </button>
          
          <div className="bg-emerald-50/50 border border-emerald-100 rounded-xl p-3 text-[11px] text-emerald-800 leading-relaxed font-medium">
            💡 <strong>Tip:</strong> In vrije vorm modus kun je de hoekpunten ook direct verslepen op het canvas om de kamer aan te passen!
          </div>
        </div>
      )}

      {/* Real-time stats */}
      <div className="grid grid-cols-3 gap-2 mt-6 pt-6 border-t border-slate-50 text-center">
        <div className="flex flex-col bg-slate-50/50 p-2.5 rounded-xl border border-slate-100/50">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Breedte</span>
          <span className="text-sm font-extrabold text-slate-700 mt-0.5">{(room.width / 1000).toFixed(2)} m</span>
        </div>
        <div className="flex flex-col bg-slate-50/50 p-2.5 rounded-xl border border-slate-100/50">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Lengte</span>
          <span className="text-sm font-extrabold text-slate-700 mt-0.5">{(room.height / 1000).toFixed(2)} m</span>
        </div>
        <div className="flex flex-col bg-slate-50/50 p-2.5 rounded-xl border border-slate-100/50">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Oppervlakte</span>
          <span className="text-sm font-extrabold text-emerald-600 mt-0.5">{(room.area / 1_000_000).toFixed(2)} m²</span>
        </div>
      </div>
    </div>
  );
};

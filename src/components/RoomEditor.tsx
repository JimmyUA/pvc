import React, { useRef, useEffect } from "react";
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

  // New Selection Props
  selectedVertexIndex: number | null;
  setSelectedVertexIndex: (idx: number | null) => void;
  selectedWallIndex: number | null;
  setSelectedWallIndex: (idx: number | null) => void;

  // New Mode Props
  customEditMode: "walls" | "vertices";
  setCustomEditMode: (mode: "walls" | "vertices") => void;

  // New Handlers (lifted from RoomEditor)
  handleVertexChange: (index: number, x: number, y: number) => void;
  handleWallLengthChange: (wallIdx: number, newLength: number) => void;
  addVertex: () => void;
  deleteVertex: (index: number) => void;
  handleRectWidthChange: (val: number) => void;
  handleRectHeightChange: (val: number) => void;
  setSelectedPlank: (plank: any | null) => void;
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
  selectedVertexIndex,
  setSelectedVertexIndex,
  selectedWallIndex,
  setSelectedWallIndex,
  customEditMode,
  setCustomEditMode,
  handleVertexChange,
  handleWallLengthChange,
  addVertex,
  deleteVertex,
  handleRectWidthChange,
  handleRectHeightChange,
  setSelectedPlank,
}) => {
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (listRef.current) {
      const activeEl = listRef.current.querySelector(".active-highlight");
      if (activeEl) {
        activeEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }
  }, [selectedWallIndex, selectedVertexIndex, customEditMode]);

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
          <div 
            onClick={() => {
              setSelectedWallIndex(0); // Highlight top wall (Breedte)
              setSelectedVertexIndex(null);
              setSelectedPlank(null);
            }}
            className={`flex flex-col gap-1.5 p-1 rounded-xl transition-all cursor-pointer ${
              (selectedWallIndex === 0 || selectedWallIndex === 2)
                ? "ring-2 ring-blue-500/20 border border-blue-200 bg-blue-50/10 p-2 -m-2"
                : ""
            }`}
          >
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Breedte (mm)
            </label>
            <input
              type="number"
              value={rectWidth}
              onChange={(e) => handleRectWidthChange(Number(e.target.value))}
              min={100}
              className={`w-full px-4 py-2.5 rounded-xl border text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all ${
                (selectedWallIndex === 0 || selectedWallIndex === 2)
                  ? "border-blue-300 ring-2 ring-blue-500/10"
                  : "border-slate-200"
              }`}
            />
          </div>
          <div 
            onClick={() => {
              setSelectedWallIndex(1); // Highlight right wall (Lengte)
              setSelectedVertexIndex(null);
              setSelectedPlank(null);
            }}
            className={`flex flex-col gap-1.5 p-1 rounded-xl transition-all cursor-pointer ${
              (selectedWallIndex === 1 || selectedWallIndex === 3)
                ? "ring-2 ring-blue-500/20 border border-blue-200 bg-blue-50/10 p-2 -m-2"
                : ""
            }`}
          >
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Lengte (mm)
            </label>
            <input
              type="number"
              value={rectHeight}
              onChange={(e) => handleRectHeightChange(Number(e.target.value))}
              min={100}
              className={`w-full px-4 py-2.5 rounded-xl border text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all ${
                (selectedWallIndex === 1 || selectedWallIndex === 3)
                  ? "border-blue-300 ring-2 ring-blue-500/10"
                  : "border-slate-200"
              }`}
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
            <div ref={listRef} className="max-h-64 overflow-y-auto pr-1 flex flex-col gap-2.5 scrollbar-thin">
              {room.vertices.slice(0, -1).map((vertex, idx) => {
                const nextVertex = room.vertices[idx + 1];
                const dx = nextVertex[0] - vertex[0];
                const dy = nextVertex[1] - vertex[1];
                const length = Math.round(Math.sqrt(dx * dx + dy * dy));
                const isSelected = selectedWallIndex === idx;

                return (
                  <div 
                    key={idx} 
                    onClick={() => {
                      setSelectedWallIndex(idx);
                      setSelectedVertexIndex(null);
                      setSelectedPlank(null);
                    }}
                    className={`flex items-center gap-2 p-2.5 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? "bg-blue-50/60 border-blue-200 ring-2 ring-blue-500/20 active-highlight"
                        : "bg-slate-50 border-slate-100 hover:border-slate-200"
                    }`}
                  >
                    <span className={`text-[11px] font-bold w-16 text-left ${isSelected ? "text-blue-600" : "text-slate-500"}`}>
                      Muur {idx + 1}
                    </span>
                    <div className="relative flex-1" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="number"
                        value={length}
                        onChange={(e) => handleWallLengthChange(idx, Number(e.target.value))}
                        onFocus={() => {
                          setSelectedWallIndex(idx);
                          setSelectedVertexIndex(null);
                          setSelectedPlank(null);
                        }}
                        className={`w-full pl-3 pr-10 py-1.5 rounded-lg border text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/20 bg-white ${
                          isSelected 
                            ? "border-blue-300 text-blue-800 focus:border-blue-500" 
                            : "border-slate-200 text-slate-700 focus:border-emerald-500"
                        }`}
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
            <div ref={listRef} className="max-h-64 overflow-y-auto pr-1 flex flex-col gap-2.5 scrollbar-thin">
              {room.vertices.slice(0, -1).map((vertex, idx) => {
                const isSelected = selectedVertexIndex === idx;

                return (
                  <div 
                    key={idx} 
                    onClick={() => {
                      setSelectedVertexIndex(idx);
                      setSelectedWallIndex(null);
                      setSelectedPlank(null);
                    }}
                    className={`flex items-center gap-2 p-2.5 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? "bg-blue-50/60 border-blue-200 ring-2 ring-blue-500/20 active-highlight"
                        : "bg-slate-50 border-slate-100 hover:border-slate-200"
                    }`}
                  >
                    <span className={`text-xs font-bold w-6 text-center ${isSelected ? "text-blue-600" : "text-slate-400"}`}>
                      #{idx + 1}
                    </span>
                    <div className="grid grid-cols-2 gap-2 flex-1" onClick={(e) => e.stopPropagation()}>
                      <div className="relative">
                        <input
                          type="number"
                          value={Math.round(vertex[0])}
                          onChange={(e) => handleVertexChange(idx, Number(e.target.value), vertex[1])}
                          onFocus={() => {
                            setSelectedVertexIndex(idx);
                            setSelectedWallIndex(null);
                            setSelectedPlank(null);
                          }}
                          className={`w-full pl-6 pr-2 py-1.5 rounded-lg border text-xs font-medium focus:ring-2 focus:ring-blue-500/20 focus:outline-none ${
                            isSelected 
                              ? "border-blue-300 text-blue-800 focus:border-blue-500" 
                              : "border-slate-200 text-slate-700"
                          }`}
                        />
                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">X:</span>
                      </div>
                      <div className="relative">
                        <input
                          type="number"
                          value={Math.round(vertex[1])}
                          onChange={(e) => handleVertexChange(idx, vertex[0], Number(e.target.value))}
                          onFocus={() => {
                            setSelectedVertexIndex(idx);
                            setSelectedWallIndex(null);
                            setSelectedPlank(null);
                          }}
                          className={`w-full pl-6 pr-2 py-1.5 rounded-lg border text-xs font-medium focus:ring-2 focus:ring-blue-500/20 focus:outline-none ${
                            isSelected 
                              ? "border-blue-300 text-blue-800 focus:border-blue-500" 
                              : "border-slate-200 text-slate-700"
                          }`}
                        />
                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">Y:</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteVertex(idx);
                      }}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 hover:text-rose-600 transition-all"
                      title="Verwijder hoekpunt"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                );
              })}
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

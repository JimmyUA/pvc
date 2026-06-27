"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import dynamic from "next/dynamic";
import { Point, Room, createRoom, createRectangularRoom } from "../domain/Room";
import { Plank } from "../domain/Plank";
import { LayoutConfig } from "../domain/Layout";
import { optimizeLayout } from "../optimizer/LayoutOptimizer";
import { RoomEditor } from "../components/RoomEditor";
import { MaterialSummary } from "../components/MaterialSummary";
import { CutList } from "../components/CutList";
import { projectToLocalSpace } from "../geometry/PolygonClipper";
import { 
  FileText, 
  Settings, 
  Layers, 
  Grid, 
  Compass, 
  HelpCircle,
  FileDown
} from "lucide-react";

// Dynamically import FloorCanvas since Konva requires window object and cannot be SSR-ed
const FloorCanvas = dynamic(() => import("../components/FloorCanvas"), {
  ssr: false,
});

// Preloaded L-shaped room coordinates in mm
const DEFAULT_VERTICES: Point[] = [
  [0, 0],
  [5000, 0],
  [5000, 3000],
  [3000, 3000],
  [3000, 4500],
  [0, 4500],
  [0, 0], // Closed loop
];

export default function Home() {
  // 1. Room State
  const [room, setRoom] = useState<Room>(() => createRoom(DEFAULT_VERTICES));
  const [roomType, setRoomType] = useState<"rectangular" | "custom">("custom");
  const [rectWidth, setRectWidth] = useState(4000);
  const [rectHeight, setRectHeight] = useState(3000);

  // 2. Flooring Configuration State
  const [plankLength, setPlankLength] = useState(730);
  const [plankWidth, setPlankWidth] = useState(146);
  const [installationAngle, setInstallationAngle] = useState(45);
  const [packSize, setPackSize] = useState(4.05);
  const [wasteAllowance, setWasteAllowance] = useState(10);

  // 3. UI Interaction State
  const [selectedPlank, setSelectedPlank] = useState<Plank | null>(null);
  const [isExportingPDF, setIsExportingPDF] = useState(false);
  const [selectedVertexIndex, setSelectedVertexIndex] = useState<number | null>(null);
  const [selectedWallIndex, setSelectedWallIndex] = useState<number | null>(null);
  const [customEditMode, setCustomEditMode] = useState<"walls" | "vertices">("walls");

  // Stage Ref for PDF capture
  const stageRef = useRef<any>(null);

  // 4. Run Optimization and Layout Generation
  const optimization = useMemo(() => {
    return optimizeLayout({
      roomPolygon: room.vertices,
      plankLength,
      plankWidth,
      angle: installationAngle,
      packSizeM2: packSize,
    });
  }, [room.vertices, plankLength, plankWidth, installationAngle, packSize]);

  // Selected layout metrics and planks
  const planks = optimization.bestPlanks;
  const metrics = optimization.bestMetrics;
  const bestOffset = optimization.bestOffset;

  const svgDiagram = useMemo(() => {
    if (!selectedPlank) return null;
    const L = selectedPlank.length;
    const W = selectedPlank.width;

    const svgW = 260;
    const svgH = 80;
    const padX = 45;
    const padY = 20;
    const drawW = svgW - padX * 2; // 170px width

    const scale = drawW / L;
    const rectH = W * scale;

    let pointsStr = "";
    if (selectedPlank.clippedPolygon) {
      const localOrigin: Point = [selectedPlank.x, selectedPlank.y];
      const ring = selectedPlank.clippedPolygon[0];
      if (ring) {
        const localRing = ring.map((pt) =>
          projectToLocalSpace(pt, localOrigin, selectedPlank.rotation)
        );
        pointsStr = localRing
          .map(([u, v]) => {
            const sx = padX + u * scale;
            const sy = (svgH - padY) - v * scale;
            return `${sx.toFixed(1)},${sy.toFixed(1)}`;
          })
          .join(" ");
      }
    }

    return {
      svgW,
      svgH,
      padX,
      padY,
      drawW,
      rectH,
      pointsStr,
    };
  }, [selectedPlank]);

  // Clear selected plank if it is no longer in the generated planks list
  useEffect(() => {
    if (selectedPlank) {
      const exists = planks.some((p) => p.id === selectedPlank.id);
      if (!exists) {
        setSelectedPlank(null);
      } else {
        // Update selected plank cut info if it has changed
        const updated = planks.find((p) => p.id === selectedPlank.id);
        if (updated) setSelectedPlank(updated);
      }
    }
  }, [planks, selectedPlank]);

  // Handle room vertex change (manual inputs or drag)
  const handleVertexChange = (index: number, x: number, y: number) => {
    const newVertices = [...room.vertices];
    newVertices[index] = [Math.round(x), Math.round(y)];
    
    // If we modify the first vertex, make sure the last vertex matches to keep the polygon closed
    if (index === 0) {
      newVertices[newVertices.length - 1] = [Math.round(x), Math.round(y)];
    } else if (index === newVertices.length - 1) {
      newVertices[0] = [Math.round(x), Math.round(y)];
    }

    setRoom(createRoom(newVertices));
  };

  const handleVertexDrag = (index: number, x: number, y: number) => {
    handleVertexChange(index, x, y);
    setSelectedVertexIndex(index);
    setSelectedWallIndex(null);
    setSelectedPlank(null);
    setCustomEditMode("vertices");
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
    
    setRoom(createRoom(newVertices));
  };

  const addVertex = () => {
    const newVertices = [...room.vertices];
    const closedIndex = newVertices.length - 1;
    const basePoint = newVertices[closedIndex - 1];
    const newPoint: Point = [basePoint[0] + 500, basePoint[1] + 500];

    newVertices.splice(closedIndex, 0, newPoint);
    setRoom(createRoom(newVertices));
    
    // Select the newly added vertex
    setSelectedVertexIndex(closedIndex);
    setSelectedWallIndex(null);
    setSelectedPlank(null);
    setCustomEditMode("vertices");
  };

  const deleteVertex = (index: number) => {
    if (room.vertices.length <= 4) {
      alert("Een kamer moet minimaal 3 hoeken hebben (4 punten inclusief sluiting).");
      return;
    }
    const newVertices = [...room.vertices];
    newVertices.splice(index, 1);
    
    if (index === 0) {
      newVertices[newVertices.length - 1] = [...newVertices[0]];
    }

    setRoom(createRoom(newVertices));
    if (selectedVertexIndex === index) {
      setSelectedVertexIndex(null);
    } else if (selectedVertexIndex !== null && selectedVertexIndex > index) {
      setSelectedVertexIndex(selectedVertexIndex - 1);
    }
  };

  const handleRectWidthChange = (val: number) => {
    setRectWidth(val);
    const newRoom = createRectangularRoom(val, rectHeight);
    setRoom(newRoom);
    
    // Update active highlight if needed
    if (selectedWallIndex !== null) {
      // Re-trigger layout optimization
    }
  };

  const handleRectHeightChange = (val: number) => {
    setRectHeight(val);
    const newRoom = createRectangularRoom(rectWidth, val);
    setRoom(newRoom);
  };

  // PDF Generation Function
  const handleExportPDF = async () => {
    setIsExportingPDF(true);
    try {
      const { default: jsPDF } = await import("jspdf");
      
      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      // 1. Header design
      doc.setFillColor(5, 150, 105); // Emerald green primary color
      doc.rect(0, 0, 210, 40, "F");
      
      doc.setFont("helvetica", "bold");
      doc.setFontSize(22);
      doc.setTextColor(255, 255, 255);
      doc.text("PVC OPTIMIZER", 20, 20);
      
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(209, 250, 229); // Light green text
      doc.text("Projectrapportage - Visgraat Legplan", 20, 28);
      doc.text(`Gegenereerd op: ${new Date().toLocaleDateString("nl-NL")}`, 140, 20);

      let yPos = 55;

      // 2. Specifications
      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.setTextColor(30, 41, 59); // Slate-800
      doc.text("1. Specificaties", 20, yPos);
      
      yPos += 8;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(71, 85, 105); // Slate-600
      
      doc.text(`Kamer Afmetingen: ${(room.width / 1000).toFixed(2)} m x ${(room.height / 1000).toFixed(2)} m`, 20, yPos);
      doc.text(`Plank Afmetingen: ${plankLength} mm x ${plankWidth} mm`, 110, yPos);
      
      yPos += 6;
      doc.text(`Totaal Vloeroppervlak: ${(room.area / 1_000_000).toFixed(2)} m²`, 20, yPos);
      doc.text(`Legpatroon: Visgraat (Herringbone)`, 110, yPos);

      yPos += 6;
      doc.text(`Legschaal / Legrichting: ${installationAngle}°`, 20, yPos);
      doc.text(`Optimale Verschuiving: ${bestOffset} mm`, 110, yPos);

      yPos += 15;

      // 3. Layout Visual
      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.setTextColor(30, 41, 59);
      doc.text("2. Legplan Visualisatie", 20, yPos);

      yPos += 6;
      if (stageRef.current) {
        // Capture Konva stage as image data URL (PNG)
        const dataUrl = stageRef.current.toDataURL({ pixelRatio: 2 });
        // Embed the image in the PDF (adjust sizes to keep layout clean)
        doc.addImage(dataUrl, "PNG", 20, yPos, 170, 95);
      } else {
        doc.rect(20, yPos, 170, 90);
        doc.setFont("helvetica", "italic");
        doc.setFontSize(10);
        doc.text("Visualisatie niet beschikbaar", 80, yPos + 45);
      }

      yPos += 105;

      // 4. Material Summary
      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.setTextColor(30, 41, 59);
      doc.text("3. Materialen & Kostenschatting", 20, yPos);

      yPos += 8;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(71, 85, 105);

      doc.text(`Benodigde Pakken: ${metrics.requiredPacks} pakken (à ${packSize} m² per pak)`, 20, yPos);
      doc.text(`Totaal Planken: ${metrics.totalPlanksCount} stuks`, 110, yPos);

      yPos += 6;
      doc.text(`Bruto Materiaal Oppervlak: ${metrics.totalPlankArea} m²`, 20, yPos);
      doc.text(`Hele / Gesneden Planken: ${metrics.fullPlanksCount} / ${metrics.cutPlanksCount}`, 110, yPos);

      yPos += 6;
      doc.text(`Calculated Snijverlies: ${metrics.wastePercentage}% (${metrics.wasteArea} m²)`, 20, yPos);
      doc.text(`Aanbevolen verlies marge: ${wasteAllowance}%`, 110, yPos);

      // 5. Add Second Page for Cut List
      doc.addPage();
      
      // Header for Page 2
      doc.setFillColor(15, 23, 42); // Dark slate header
      doc.rect(0, 0, 210, 20, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.setTextColor(255, 255, 255);
      doc.text("PVC OPTIMIZER - GEDETAILLEERDE ZAAGLIJST", 20, 13);
      
      let p2Y = 35;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.setTextColor(30, 41, 59);
      doc.text("4. Snij- / Zaaglijst", 20, p2Y);

      p2Y += 10;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setFillColor(241, 245, 249);
      doc.rect(20, p2Y, 170, 7, "F");
      
      doc.setTextColor(71, 85, 105);
      doc.text("Plank ID", 25, p2Y + 5);
      doc.text("Originele Maat", 65, p2Y + 5);
      doc.text("Snijlengte", 115, p2Y + 5);
      doc.text("Snijbreedte", 155, p2Y + 5);

      p2Y += 7;

      doc.setFont("helvetica", "normal");
      doc.setTextColor(51, 65, 85);

      const cutPlanks = planks.filter(p => p.isCut);

      // Render table rows
      for (let i = 0; i < cutPlanks.length; i++) {
        const plank = cutPlanks[i];
        
        // Page break if we run out of vertical space
        if (p2Y > 270) {
          doc.addPage();
          p2Y = 25;
          
          // Reprint headers on new page
          doc.setFillColor(241, 245, 249);
          doc.rect(20, p2Y, 170, 7, "F");
          doc.setFont("helvetica", "bold");
          doc.text("Plank ID", 25, p2Y + 5);
          doc.text("Originele Maat", 65, p2Y + 5);
          doc.text("Snijlengte", 115, p2Y + 5);
          doc.text("Snijbreedte", 155, p2Y + 5);
          p2Y += 7;
          doc.setFont("helvetica", "normal");
        }

        // Alternate row colors
        if (i % 2 === 1) {
          doc.setFillColor(248, 250, 252);
          doc.rect(20, p2Y, 170, 6, "F");
        }

        doc.text(plank.id, 25, p2Y + 4.5);
        doc.text(`${plank.length} x ${plank.width} mm`, 65, p2Y + 4.5);
        doc.text(`${plank.cutLength} mm`, 115, p2Y + 4.5);
        doc.text(`${plank.cutWidth} mm`, 155, p2Y + 4.5);

        p2Y += 6;
      }

      doc.save(`visgraat_legplan_${new Date().toISOString().slice(0,10)}.pdf`);
    } catch (error) {
      console.error("Fout bij het genereren van PDF:", error);
      alert("Er is een fout opgetreden bij het genereren van de PDF. Controleer de console.");
    } finally {
      setIsExportingPDF(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans antialiased pb-16">
      {/* Premium Navbar */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-slate-100 px-6 py-4 shadow-sm">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-600 text-white p-2 rounded-xl shadow-md shadow-emerald-500/20">
              <Grid size={20} className="animate-spin-slow" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-800 tracking-tight leading-none">
                PVC Optimizer
              </h1>
              <p className="text-[10px] font-semibold text-slate-400 mt-1">Visgraat PVC Vloer Legplan Calculator</p>
            </div>
          </div>
          
          <button
            onClick={handleExportPDF}
            disabled={isExportingPDF}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white font-semibold text-sm transition-all shadow-md shadow-emerald-600/10 hover:shadow-emerald-600/20 hover:-translate-y-0.5 active:translate-y-0"
          >
            <FileDown size={16} />
            {isExportingPDF ? "PDF Genereren..." : "Rapport Exporteren (PDF)"}
          </button>
        </div>
      </header>

      {/* Main Grid Layout */}
      <main className="max-w-7xl mx-auto px-6 mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Side: Configuration Sidebar */}
        <section className="flex flex-col gap-6 lg:col-span-1">
          {/* Room Editor */}
          <RoomEditor
            room={room}
            roomType={roomType}
            setRoomType={setRoomType}
            onRoomChange={setRoom}
            rectWidth={rectWidth}
            setRectWidth={setRectWidth}
            rectHeight={rectHeight}
            setRectHeight={setRectHeight}
            selectedVertexIndex={selectedVertexIndex}
            setSelectedVertexIndex={setSelectedVertexIndex}
            selectedWallIndex={selectedWallIndex}
            setSelectedWallIndex={setSelectedWallIndex}
            customEditMode={customEditMode}
            setCustomEditMode={setCustomEditMode}
            handleVertexChange={handleVertexChange}
            handleWallLengthChange={handleWallLengthChange}
            addVertex={addVertex}
            deleteVertex={deleteVertex}
            handleRectWidthChange={handleRectWidthChange}
            handleRectHeightChange={handleRectHeightChange}
            setSelectedPlank={setSelectedPlank}
          />

          {/* Flooring configuration card */}
          <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm flex flex-col gap-6">
            <div className="flex items-center gap-2">
              <Settings className="text-emerald-600" size={18} />
              <h2 className="text-lg font-bold text-slate-800 tracking-tight">Vloer Instellingen</h2>
            </div>

            <div className="flex flex-col gap-4">
              {/* Plank Dimensions */}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Plank Lengte (mm)
                  </label>
                  <input
                    type="number"
                    value={plankLength}
                    onChange={(e) => setPlankLength(Number(e.target.value))}
                    min={50}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all text-sm"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Plank Breedte (mm)
                  </label>
                  <input
                    type="number"
                    value={plankWidth}
                    onChange={(e) => setPlankWidth(Number(e.target.value))}
                    min={10}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all text-sm"
                  />
                </div>
              </div>

              {/* Angle & Pattern */}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                    Legrichting
                    <Compass size={12} className="text-slate-400" />
                  </label>
                  <select
                    value={installationAngle}
                    onChange={(e) => setInstallationAngle(Number(e.target.value))}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all text-sm bg-white"
                  >
                    <option value={45}>Diagonaal (45°)</option>
                    <option value={0}>Recht (0°)</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                    Patroon
                    <Layers size={12} className="text-slate-400" />
                  </label>
                  <select
                    disabled
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-slate-400 font-semibold bg-slate-50 cursor-not-allowed text-sm"
                  >
                    <option>Visgraat (Herringbone)</option>
                  </select>
                </div>
              </div>
            </div>
            
            <div className="flex items-start gap-2 text-[10px] text-slate-400 bg-slate-50 rounded-xl p-3 leading-relaxed border border-slate-100/50">
              <HelpCircle size={14} className="text-slate-400 flex-shrink-0 mt-0.5" />
              <span>
                Europese visgraatvloeren worden traditioneel onder een hoek van 45 graden gelegd om een klassiek, ruimtelijk effect te creëren.
              </span>
            </div>
          </div>
        </section>

        {/* Right Side: Interactive Layout Map & Summary */}
        <section className="flex flex-col gap-6 lg:col-span-2">
          {/* Canvas card */}
          <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-800 tracking-tight">Interactief Legplan</h2>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-100">
                Zoom & Sleep om te navigeren
              </span>
            </div>
            
            <FloorCanvas
              room={room}
              roomType={roomType}
              planks={planks}
              selectedPlank={selectedPlank}
              onSelectPlank={(p) => {
                setSelectedPlank(p);
                if (p) {
                  setSelectedWallIndex(null);
                  setSelectedVertexIndex(null);
                }
              }}
              onVertexDrag={roomType === "custom" ? handleVertexDrag : undefined}
              selectedVertexIndex={selectedVertexIndex}
              setSelectedVertexIndex={(idx) => {
                setSelectedVertexIndex(idx);
                if (idx !== null) {
                  setSelectedWallIndex(null);
                  setSelectedPlank(null);
                  setCustomEditMode("vertices");
                }
              }}
              selectedWallIndex={selectedWallIndex}
              setSelectedWallIndex={(idx) => {
                setSelectedWallIndex(idx);
                if (idx !== null) {
                  setSelectedVertexIndex(null);
                  setSelectedPlank(null);
                  setCustomEditMode("walls");
                }
              }}
              stageRef={stageRef}
            />

            {/* Selected Item Details Widget */}
            {selectedPlank ? (
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 flex flex-col md:flex-row items-center gap-6 animate-fade-in shadow-inner">
                {/* Metadata Column */}
                <div className="flex flex-col gap-2 flex-1 min-w-[200px]">
                  <div>
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">
                      Geselecteerde Plank
                    </span>
                    <span className="text-sm font-extrabold text-slate-800">
                      ID: <span className="font-mono text-emerald-600 font-extrabold">{selectedPlank.id}</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="flex flex-col bg-white p-2 rounded-xl border border-slate-100 shadow-sm">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Type</span>
                      <span className="font-bold text-slate-700 mt-0.5">{selectedPlank.isCut ? "Passtuk / Snede" : "Hele plank"}</span>
                    </div>
                    <div className="flex flex-col bg-white p-2 rounded-xl border border-slate-100 shadow-sm">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Richting</span>
                      <span className="font-bold text-slate-700 mt-0.5">{selectedPlank.rotation}°</span>
                    </div>
                    <div className="flex flex-col bg-white p-2 rounded-xl border border-slate-100 shadow-sm">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Origineel</span>
                      <span className="font-semibold text-slate-700 mt-0.5">{selectedPlank.length} × {selectedPlank.width} mm</span>
                    </div>
                    {selectedPlank.isCut && (
                      <div className="flex flex-col bg-white p-2 rounded-xl border border-slate-100 shadow-sm">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Min. Maat</span>
                        <span className="font-bold text-emerald-600 mt-0.5">{selectedPlank.cutLength} × {selectedPlank.cutWidth} mm</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Visual Cut Diagram Column */}
                {selectedPlank.isCut && svgDiagram && (
                  <div className="flex flex-col items-center bg-white p-3 rounded-2xl border border-slate-100 shadow-sm flex-2">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                      Zaagsjabloon (Local Space)
                    </span>
                    <svg width={svgDiagram.svgW} height={svgDiagram.svgH} className="overflow-visible">
                      {/* Original Plank border (dashed) */}
                      <rect
                        x={svgDiagram.padX}
                        y={svgDiagram.svgH - svgDiagram.padY - svgDiagram.rectH}
                        width={svgDiagram.drawW}
                        height={svgDiagram.rectH}
                        fill="none"
                        stroke="#cbd5e1"
                        strokeDasharray="3,3"
                        strokeWidth={1}
                      />
                      
                      {/* Remaining cut shape */}
                      {svgDiagram.pointsStr && (
                        <polygon
                          points={svgDiagram.pointsStr}
                          fill="rgba(16, 185, 129, 0.15)"
                          stroke="#059669"
                          strokeWidth={1.5}
                        />
                      )}
                      
                      {/* Edge labels */}
                      {selectedPlank.cutDetails && (
                        <>
                          {/* Bottom Edge */}
                          <text
                            x={svgDiagram.padX + svgDiagram.drawW / 2}
                            y={svgDiagram.svgH - svgDiagram.padY + 12}
                            textAnchor="middle"
                            className="text-[9px] font-extrabold fill-slate-500"
                          >
                            Onder: {selectedPlank.cutDetails.bottomLength} mm
                          </text>

                          {/* Top Edge */}
                          <text
                            x={svgDiagram.padX + svgDiagram.drawW / 2}
                            y={svgDiagram.svgH - svgDiagram.padY - svgDiagram.rectH - 4}
                            textAnchor="middle"
                            className="text-[9px] font-extrabold fill-slate-500"
                          >
                            Boven: {selectedPlank.cutDetails.topLength} mm
                          </text>

                          {/* Left Edge */}
                          <text
                            x={svgDiagram.padX - 4}
                            y={svgDiagram.svgH - svgDiagram.padY - svgDiagram.rectH / 2 + 3}
                            textAnchor="end"
                            className="text-[9px] font-extrabold fill-slate-500"
                          >
                            Links: {selectedPlank.cutDetails.leftLength} mm
                          </text>

                          {/* Right Edge */}
                          <text
                            x={svgDiagram.svgW - svgDiagram.padX + 4}
                            y={svgDiagram.svgH - svgDiagram.padY - svgDiagram.rectH / 2 + 3}
                            textAnchor="start"
                            className="text-[9px] font-extrabold fill-slate-500"
                          >
                            Rechts: {selectedPlank.cutDetails.rightLength} mm
                          </text>
                        </>
                      )}
                    </svg>
                    <span className="text-[8px] text-slate-400 mt-3 font-semibold text-center leading-tight max-w-[240px]">
                      💡 Het groen gemarkeerde vlak is het resterende deel. Zaag de plank langs de getekende lijn.
                    </span>
                  </div>
                )}

                {/* Close Button Column */}
                <div className="flex justify-end">
                  <button
                    onClick={() => setSelectedPlank(null)}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-800 text-xs font-bold transition-all shadow-sm"
                  >
                    Sluiten
                  </button>
                </div>
              </div>
            ) : selectedWallIndex !== null ? (
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 flex flex-col md:flex-row items-center gap-6 animate-fade-in shadow-inner w-full">
                <div className="flex flex-col gap-2 flex-1 min-w-[200px]">
                  <div>
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">
                      Geselecteerde Muur
                    </span>
                    <span className="text-sm font-extrabold text-slate-800">
                      Muur <span className="font-mono text-blue-600 font-extrabold">{selectedWallIndex + 1}</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="flex flex-col bg-white p-2 rounded-xl border border-slate-100 shadow-sm col-span-2">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Verbinding</span>
                      <span className="font-semibold text-slate-700 mt-0.5">
                        Hoek {selectedWallIndex + 1} → Hoek {selectedWallIndex + 2 === room.vertices.length ? 1 : selectedWallIndex + 2}
                      </span>
                    </div>
                    <div className="flex flex-col bg-white p-2 rounded-xl border border-slate-100 shadow-sm">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Van (X, Y)</span>
                      <span className="font-mono font-medium text-slate-700 mt-0.5">
                        {Math.round(room.vertices[selectedWallIndex][0])}, {Math.round(room.vertices[selectedWallIndex][1])} mm
                      </span>
                    </div>
                    <div className="flex flex-col bg-white p-2 rounded-xl border border-slate-100 shadow-sm">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Naar (X, Y)</span>
                      <span className="font-mono font-medium text-slate-700 mt-0.5">
                        {Math.round(room.vertices[selectedWallIndex + 1][0])}, {Math.round(room.vertices[selectedWallIndex + 1][1])} mm
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-2 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex-2 w-full md:w-auto">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    Muur Lengte Aanpassen (mm)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={Math.round(
                        (() => {
                          const p1 = room.vertices[selectedWallIndex];
                          const p2 = room.vertices[selectedWallIndex + 1];
                          if (!p1 || !p2) return 0;
                          const dx = p2[0] - p1[0];
                          const dy = p2[1] - p1[1];
                          return Math.sqrt(dx * dx + dy * dy);
                        })()
                      )}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (roomType === "rectangular") {
                          if (selectedWallIndex === 0 || selectedWallIndex === 2) {
                            handleRectWidthChange(val);
                          } else {
                            handleRectHeightChange(val);
                          }
                        } else {
                          handleWallLengthChange(selectedWallIndex, val);
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white w-32"
                    />
                    <span className="text-xs text-slate-400 font-semibold">mm</span>
                  </div>
                  <span className="text-[9px] text-slate-400 mt-1 leading-relaxed">
                    {roomType === "rectangular" 
                      ? "Pas de lengte of breedte van de rechthoek aan."
                      : "Wijzig de lengte van deze specifieke muur. De overige hoekpunten verschuiven mee."}
                  </span>
                </div>

                <div className="flex justify-end gap-2 self-start md:self-auto">
                  <button
                    onClick={() => setSelectedWallIndex(null)}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-800 text-xs font-bold transition-all shadow-sm"
                  >
                    Sluiten
                  </button>
                </div>
              </div>
            ) : selectedVertexIndex !== null ? (
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 flex flex-col md:flex-row items-center gap-6 animate-fade-in shadow-inner w-full">
                <div className="flex flex-col gap-2 flex-1 min-w-[200px]">
                  <div>
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">
                      Geselecteerd Hoekpunt
                    </span>
                    <span className="text-sm font-extrabold text-slate-800">
                      Hoekpunt <span className="font-mono text-blue-600 font-extrabold">#{selectedVertexIndex + 1}</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="flex flex-col bg-white p-2 rounded-xl border border-slate-100 shadow-sm">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">X-Coördinaat</span>
                      <span className="font-mono font-bold text-slate-700 mt-0.5">
                        {Math.round(room.vertices[selectedVertexIndex][0])} mm
                      </span>
                    </div>
                    <div className="flex flex-col bg-white p-2 rounded-xl border border-slate-100 shadow-sm">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Y-Coördinaat</span>
                      <span className="font-mono font-bold text-slate-700 mt-0.5">
                        {Math.round(room.vertices[selectedVertexIndex][1])} mm
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-2 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex-2 w-full md:w-auto">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    Positie Aanpassen (mm)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="relative">
                      <input
                        type="number"
                        value={Math.round(room.vertices[selectedVertexIndex][0])}
                        onChange={(e) => handleVertexChange(selectedVertexIndex, Number(e.target.value), room.vertices[selectedVertexIndex][1])}
                        className="w-full pl-6 pr-2 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none"
                      />
                      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[9px] font-bold text-slate-400">X:</span>
                    </div>
                    <div className="relative">
                      <input
                        type="number"
                        value={Math.round(room.vertices[selectedVertexIndex][1])}
                        onChange={(e) => handleVertexChange(selectedVertexIndex, room.vertices[selectedVertexIndex][0], Number(e.target.value))}
                        className="w-full pl-6 pr-2 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none"
                      />
                      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[9px] font-bold text-slate-400">Y:</span>
                    </div>
                  </div>
                  <span className="text-[9px] text-slate-400 mt-1 leading-relaxed">
                    Pas de coördinaten van dit hoekpunt direct aan of versleep het punt op het canvas.
                  </span>
                </div>

                <div className="flex justify-end gap-2 self-start md:self-auto">
                  {roomType === "custom" && (
                    <button
                      onClick={() => {
                        const idxToDelete = selectedVertexIndex;
                        setSelectedVertexIndex(null);
                        deleteVertex(idxToDelete);
                      }}
                      className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold transition-all shadow-sm"
                      title="Verwijder dit hoekpunt"
                    >
                      Verwijderen
                    </button>
                  )}
                  <button
                    onClick={() => setSelectedVertexIndex(null)}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-800 text-xs font-bold transition-all shadow-sm"
                  >
                    Sluiten
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-2 text-[11px] text-slate-400 leading-none">
                💡 Klik op een muur of hoekpunt om afmetingen te bekijken en direct aan te passen, of op een plank om snijdetails te zien.
              </div>
            )}
          </div>

          {/* Material estimation card */}
          <MaterialSummary
            metrics={metrics}
            optimization={optimization}
            packSize={packSize}
            setPackSize={setPackSize}
            wasteAllowance={wasteAllowance}
            setWasteAllowance={setWasteAllowance}
          />

          {/* Cut List card */}
          <CutList planks={planks} />
        </section>
      </main>
    </div>
  );
}

import React from "react";
import { LayoutMetrics } from "../domain/Layout";
import { OptimizationResult } from "../domain/Optimization";
import { Sparkles, ShoppingBag, Scale, Scissors, Trash } from "lucide-react";

interface MaterialSummaryProps {
  metrics: LayoutMetrics;
  optimization: OptimizationResult | null;
  packSize: number;
  setPackSize: (size: number) => void;
  wasteAllowance: number;
  setWasteAllowance: (allowance: number) => void;
}

export const MaterialSummary: React.FC<MaterialSummaryProps> = ({
  metrics,
  optimization,
  packSize,
  setPackSize,
  wasteAllowance,
  setWasteAllowance,
}) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm flex flex-col gap-6">
      <h2 className="text-lg font-bold text-slate-800 tracking-tight">Materialen & Optimalisatie</h2>

      {/* Inputs for config */}
      <div className="grid grid-cols-2 gap-4 pb-6 border-b border-slate-50">
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            Pak Grootte (m²)
          </label>
          <input
            type="number"
            step="0.01"
            value={packSize}
            onChange={(e) => setPackSize(Number(e.target.value))}
            min={0.1}
            className="w-full px-4 py-2 rounded-xl border border-slate-200 text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all text-sm"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            Snijverlies Marge (%)
          </label>
          <input
            type="number"
            value={wasteAllowance}
            onChange={(e) => setWasteAllowance(Number(e.target.value))}
            min={0}
            max={100}
            className="w-full px-4 py-2 rounded-xl border border-slate-200 text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all text-sm"
          />
        </div>
      </div>

      {/* Main metrics dashboard */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {/* Room Area */}
        <div className="flex items-start gap-3 bg-slate-50/50 border border-slate-100 p-4 rounded-2xl">
          <div className="p-2 bg-emerald-50 rounded-xl text-emerald-600">
            <Scale size={18} />
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Kamer Oppervlak</span>
            <span className="text-base font-extrabold text-slate-800 mt-0.5">{metrics.roomArea} m²</span>
          </div>
        </div>

        {/* Required packs */}
        <div className="flex items-start gap-3 bg-slate-50/50 border border-slate-100 p-4 rounded-2xl">
          <div className="p-2 bg-indigo-50 rounded-xl text-indigo-600">
            <ShoppingBag size={18} />
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Benodigde Pakken</span>
            <span className="text-base font-extrabold text-slate-800 mt-0.5">{metrics.requiredPacks} pakken</span>
            <span className="text-[9px] font-semibold text-slate-400 mt-0.5">({(metrics.requiredPacks * packSize).toFixed(2)} m²)</span>
          </div>
        </div>

        {/* Waste allowance vs calculated */}
        <div className="flex items-start gap-3 bg-slate-50/50 border border-slate-100 p-4 rounded-2xl col-span-2 sm:col-span-1">
          <div className="p-2 bg-amber-50 rounded-xl text-amber-600">
            <Trash size={18} />
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Berekend Snijverlies</span>
            <span className={`text-base font-extrabold mt-0.5 ${metrics.wastePercentage > wasteAllowance ? "text-amber-600" : "text-emerald-600"}`}>
              {metrics.wastePercentage}%
            </span>
            <span className="text-[9px] font-semibold text-slate-400 mt-0.5">({metrics.wasteArea} m² afval)</span>
          </div>
        </div>
      </div>

      {/* Counts dashboard */}
      <div className="grid grid-cols-3 gap-2 py-4 bg-slate-50/30 rounded-2xl border border-slate-100/50 text-center">
        <div className="flex flex-col">
          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Totaal Planken</span>
          <span className="text-sm font-extrabold text-slate-700 mt-0.5">{metrics.totalPlanksCount}</span>
        </div>
        <div className="flex flex-col border-x border-slate-100">
          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Hele Planken</span>
          <span className="text-sm font-extrabold text-slate-700 mt-0.5">{metrics.fullPlanksCount}</span>
        </div>
        <div className="flex flex-col">
          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Gesneden Planken</span>
          <span className="text-sm font-extrabold text-slate-700 mt-0.5">{metrics.cutPlanksCount}</span>
        </div>
      </div>

      {/* Optimization suggestions widget */}
      {optimization && (
        <div className="bg-emerald-50/30 border border-emerald-100 rounded-2xl p-5 flex flex-col gap-3">
          <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
            <Sparkles size={16} className="text-emerald-600 animate-pulse" />
            <span>Optimalisatie Suggestie</span>
          </div>
          
          <div className="grid grid-cols-2 gap-4 mt-1">
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Beste Verschuiving</span>
              <span className="text-sm font-extrabold text-emerald-700 mt-0.5">{optimization.bestOffset} mm</span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Besparing</span>
              <span className="text-sm font-extrabold text-emerald-700 mt-0.5">
                {optimization.savingsPercentage}% minder afval
              </span>
              {optimization.savingsArea > 0 && (
                <span className="text-[9px] font-semibold text-emerald-600 mt-0.5">
                  ({optimization.savingsArea} m² materiaal bespaard)
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default MaterialSummary;

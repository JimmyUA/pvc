import React from "react";
import { Plank } from "../domain/Plank";
import { Download, Table } from "lucide-react";

interface CutListProps {
  planks: Plank[];
}

export const CutList: React.FC<CutListProps> = ({ planks }) => {
  const cutPlanks = planks.filter((p) => p.isCut);

  // Handles export of the cut list to CSV
  const handleExportCSV = () => {
    if (cutPlanks.length === 0) {
      alert("Er zijn geen gesneden planken in de huidige lay-out om te exporteren.");
      return;
    }

    const headers = ["Plank ID", "Originele Lengte (mm)", "Originele Breedte (mm)", "Benodigde Snijlengte (mm)", "Benodigde Snijbreedte (mm)"];
    
    const rows = cutPlanks.map((plank) => [
      plank.id,
      plank.length,
      plank.width,
      plank.cutLength,
      plank.cutWidth,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `visgraat_snijlijst_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-emerald-50 rounded-xl text-emerald-600">
            <Table size={18} />
          </div>
          <h2 className="text-lg font-bold text-slate-800 tracking-tight">
            Zaaglijst / Snijlijst ({cutPlanks.length} delen)
          </h2>
        </div>
        
        <button
          onClick={handleExportCSV}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-100 text-slate-600 hover:text-slate-800 text-xs font-bold transition-all shadow-sm"
          title="Exporteer als CSV"
        >
          <Download size={14} />
          CSV Exporteren
        </button>
      </div>

      {cutPlanks.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 bg-slate-50/50 rounded-2xl border border-slate-100/50 text-center">
          <p className="text-sm font-semibold text-slate-400">Er zijn geen planken die gesneden moeten worden.</p>
          <p className="text-xs text-slate-400 mt-1">Alle planken liggen volledig binnen de kamergrenzen.</p>
        </div>
      ) : (
        <div className="overflow-x-auto border border-slate-100 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 font-bold uppercase tracking-wider">
                <th className="px-4 py-3 font-semibold">Plank ID</th>
                <th className="px-4 py-3 font-semibold">Originele Maat (mm)</th>
                <th className="px-4 py-3 font-semibold">Benodigde Snijlengte (mm)</th>
                <th className="px-4 py-3 font-semibold">Benodigde Snijbreedte (mm)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 text-slate-700 font-medium">
              {cutPlanks.map((plank) => (
                <tr key={plank.id} className="hover:bg-slate-50/50 transition-all">
                  <td className="px-4 py-3 font-mono text-slate-500 font-semibold">{plank.id}</td>
                  <td className="px-4 py-3">{plank.length} × {plank.width}</td>
                  <td className="px-4 py-3 text-emerald-600 font-bold">{plank.cutLength} mm</td>
                  <td className="px-4 py-3 text-emerald-600 font-bold">{plank.cutWidth} mm</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
export default CutList;

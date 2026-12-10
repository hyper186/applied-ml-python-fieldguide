"use client";

import React from "react";
import { AlertTriangle, Database, Download, FileCode2 } from "lucide-react";
import summaries from "@/data/datasetSummaries.json";

type DatasetKey = keyof typeof summaries;

interface DatasetExplorerProps {
  datasetKey: DatasetKey;
  scriptUrl: string;
  scriptName: string;
}

export function DatasetExplorer({ datasetKey, scriptUrl, scriptName }: DatasetExplorerProps) {
  const ds = summaries[datasetKey];

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/55 overflow-hidden">
      {/* Header */}
      <div className="p-4 sm:p-5 border-b border-slate-800/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-400 mb-1">
            <Database className="h-3.5 w-3.5" />
            Real Synthetic Dataset (Built-in Real-World Messiness)
          </div>
          <h3 className="text-base font-semibold text-slate-100 font-mono">{ds.filename}</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {ds.rowCount.toLocaleString()} rows &middot; {ds.columnCount} columns &middot; ready to run locally in Python
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={ds.downloadUrl}
            download={ds.filename}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 px-3 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 transition"
          >
            <Download className="h-3.5 w-3.5" />
            Download CSV
          </a>
          <a
            href={scriptUrl}
            download={scriptName}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-slate-500 transition"
          >
            <FileCode2 className="h-3.5 w-3.5 text-sky-400" />
            Download .py Script
          </a>
        </div>
      </div>

      {/* Intentional Real-World Anomalies baked into this CSV */}
      <div className="px-4 sm:px-5 py-3.5 bg-amber-500/5 border-b border-slate-800/80">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300 mb-2">
          <AlertTriangle className="h-3.5 w-3.5" />
          Landmines intentionally baked into this dataset:
        </div>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-xs text-slate-300">
          {ds.anomalies.map((a, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span className="text-amber-400 mt-0.5">•</span>
              <span>{a}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Scrollable Data Preview Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs font-mono">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-950/70 text-slate-400">
              {ds.columns.map((col) => {
                const isTrap = col.includes("leak") || col.includes("chargeback_review") || col.includes("bot_");
                const isHidden = col.includes("hidden");
                return (
                  <th key={col} className="px-3 py-2.5 whitespace-nowrap font-semibold">
                    <span className={isTrap ? "text-rose-400" : isHidden ? "text-violet-400" : "text-slate-300"}>
                      {col}
                    </span>
                    {isTrap && (
                      <span className="ml-1.5 rounded bg-rose-500/20 px-1 py-0.5 text-[9px] text-rose-300">
                        TRAP
                      </span>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {ds.previewRows.map((row, rIdx) => (
              <tr key={rIdx} className="hover:bg-slate-800/35 transition">
                {ds.columns.map((col) => {
                  const val = (row as Record<string, string | number>)[col];
                  const isMissing = val === "" || val === null || val === undefined;
                  return (
                    <td key={col} className="px-3 py-2 whitespace-nowrap text-slate-300">
                      {isMissing ? (
                        <span className="rounded bg-amber-500/20 border border-amber-500/30 px-1.5 py-0.5 text-[10px] text-amber-300">
                          NaN
                        </span>
                      ) : (
                        String(val)
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="px-4 py-2 bg-slate-950/60 border-t border-slate-800/80 text-[11px] text-slate-500 flex items-center justify-between">
        <span>Showing first {ds.previewRows.length} rows of {ds.rowCount.toLocaleString()}</span>
        <a href="/scripts/requirements.txt" download="requirements.txt" className="text-sky-400 hover:underline">
          Download requirements.txt
        </a>
      </div>
    </div>
  );
}

"use client";

import React, { useState } from "react";
import { Check, Copy, Terminal } from "lucide-react";

interface CodeBlockProps {
  code: string;
  filename?: string;
  badge?: string;
  tone?: "default" | "broken" | "fixed";
}

const PY_KEYWORDS = new Set([
  "import",
  "from",
  "as",
  "def",
  "return",
  "for",
  "in",
  "if",
  "elif",
  "else",
  "and",
  "or",
  "not",
  "assert",
  "lambda",
  "with",
  "try",
  "except",
  "True",
  "False",
  "None",
  "class",
  "pass",
]);

function highlightPythonLine(line: string): React.ReactNode[] {
  // Split comment first (naive outside-string check that works cleanly for readable course snippets)
  let commentIdx = -1;
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle) inDouble = !inDouble;
    else if (ch === "#" && !inSingle && !inDouble) {
      commentIdx = i;
      break;
    }
  }

  const codePart = commentIdx >= 0 ? line.slice(0, commentIdx) : line;
  const commentPart = commentIdx >= 0 ? line.slice(commentIdx) : "";

  const tokens = codePart.split(/(\s+|[()[\]{},.:=+\-*/<>]|"[^"]*"|'[^']*')/g).filter(Boolean);

  const nodes: React.ReactNode[] = tokens.map((tok, i) => {
    if ((tok.startsWith('"') && tok.endsWith('"')) || (tok.startsWith("'") && tok.endsWith("'"))) {
      return (
        <span key={i} className="text-amber-300">
          {tok}
        </span>
      );
    }
    if (PY_KEYWORDS.has(tok)) {
      return (
        <span key={i} className="text-sky-400 font-medium">
          {tok}
        </span>
      );
    }
    if (/^\d+(\.\d+)?(e[+-]?\d+)?$/i.test(tok)) {
      return (
        <span key={i} className="text-violet-300">
          {tok}
        </span>
      );
    }
    if (/^(np|pd|print|len|range|round|min|max|zip|float|int|set|list|dict|sum)$/.test(tok)) {
      return (
        <span key={i} className="text-emerald-300">
          {tok}
        </span>
      );
    }
    return <span key={i}>{tok}</span>;
  });

  if (commentPart) {
    nodes.push(
      <span key="comment" className="text-slate-500 italic">
        {commentPart}
      </span>
    );
  }
  return nodes;
}

export function CodeBlock({ code, filename, badge, tone = "default" }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  const borderTone =
    tone === "broken"
      ? "border-rose-500/40 bg-rose-950/15"
      : tone === "fixed"
        ? "border-emerald-500/40 bg-emerald-950/15"
        : "border-slate-800 bg-[#0B111D]";

  const lines = code.trimEnd().split("\n");

  return (
    <div className={`rounded-xl border overflow-hidden ${borderTone}`}>
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-slate-800/80 bg-slate-900/70">
        <div className="flex items-center gap-2 min-w-0">
          <Terminal className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          <span className="text-xs font-mono text-slate-300 truncate">{filename ?? "python"}</span>
          {badge && (
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                tone === "broken"
                  ? "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                  : tone === "fixed"
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                    : "bg-slate-800 text-slate-300"
              }`}
            >
              {badge}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              <span className="text-emerald-400">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      <div className="overflow-x-auto p-3.5 text-[12.5px] leading-6 font-mono text-slate-200">
        <pre className="m-0">
          {lines.map((line, idx) => (
            <div key={idx} className="flex">
              <span className="select-none w-8 shrink-0 pr-3 text-right text-slate-600 text-[11px]">
                {idx + 1}
              </span>
              <code className="whitespace-pre">{highlightPythonLine(line)}</code>
            </div>
          ))}
        </pre>
      </div>
    </div>
  );
}

"use client";

export function PrintButton() {
  return (
    <button onClick={() => window.print()} className="min-h-11 w-full rounded-lg bg-(--brand) font-semibold text-white print:hidden">
      Print / PDF
    </button>
  );
}

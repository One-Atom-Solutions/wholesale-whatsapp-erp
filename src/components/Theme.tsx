"use client";

import { useTheme } from "@/lib/theme";

export function Theme({ children }: { children: React.ReactNode }) {
  const { vars } = useTheme();
  return <div style={vars} className="min-h-dvh">{children}</div>;
}

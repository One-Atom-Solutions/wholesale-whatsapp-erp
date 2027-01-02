import type { Key } from "./i18n";

// Colour themes a shop can pick. The choice is saved with the shop, so customers see it too.
export const themes: { id: string; name: Key; brand: string; mine: string; wall: string; head?: string; headText?: string }[] = [
  { id: "green", name: "Green", brand: "#008069", mine: "#d9fdd3", wall: "#efeae2" },
  { id: "classic", name: "Classic (like a chat app)", brand: "#15803d", mine: "#d9fdd3", wall: "#f5f1eb", head: "#ffffff", headText: "#111b21" },
  { id: "blue", name: "Blue", brand: "#1565c0", mine: "#d6eaff", wall: "#eaf0f6" },
  { id: "purple", name: "Purple", brand: "#6a3fb5", mine: "#eaddff", wall: "#f0ecf6" },
  { id: "maroon", name: "Maroon", brand: "#9b2c3f", mine: "#ffe0e4", wall: "#f4ecec" },
  { id: "dark", name: "Black", brand: "#1f2c34", mine: "#dce7ec", wall: "#eceff1" },
];

export const themeVars = (id: string | null) => {
  const theme = themes.find((t) => t.id === id) ?? themes[0];
  return {
    "--brand": theme.brand,
    "--mine": theme.mine,
    "--wall": theme.wall,
    "--head": theme.head ?? theme.brand,
    "--head-text": theme.headText ?? "#ffffff",
  } as React.CSSProperties;
};

// Shared display helpers.
export type Message = { id: number; from: "customer" | "ai" | "staff"; text: string; time: string };

export const rs = (n: number) => `Rs ${n.toLocaleString("en-PK")}`;

export const clock = (d: Date) =>
  d.toLocaleTimeString("en-GB", { timeZone: "Asia/Karachi", hour: "2-digit", minute: "2-digit" });

export const dateTime = (d: Date) =>
  d.toLocaleString("en-GB", { timeZone: "Asia/Karachi", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

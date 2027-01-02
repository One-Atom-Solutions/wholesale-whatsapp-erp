// Shared display helpers.

export const rs = (n: number) => `Rs ${n.toLocaleString("en-PK")}`;

export const clock = (d: Date) =>
  d.toLocaleTimeString("en-GB", { timeZone: "Asia/Karachi", hour: "2-digit", minute: "2-digit" });

const day = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" });

// Whole days between a date and now in Pakistan: 0 is today, 1 is yesterday.
export const daysAgo = (d: Date) => Math.round((Date.parse(day(new Date())) - Date.parse(day(d))) / 86_400_000);

export const shortDate = (d: Date) => d.toLocaleDateString("en-GB", { timeZone: "Asia/Karachi", day: "numeric", month: "short", year: "numeric" });

export const dateTime = (d: Date) =>
  d.toLocaleString("en-GB", { timeZone: "Asia/Karachi", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

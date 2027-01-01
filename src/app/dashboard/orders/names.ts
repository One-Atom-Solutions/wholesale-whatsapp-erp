import type { Key } from "@/lib/i18n";
import type { Stage } from "@/lib/orders";

export const stageNames: Record<Stage, Key> = { new: "New order", confirmed: "Confirmed", packed: "Packed", delivered: "Delivered", paid: "Paid" };

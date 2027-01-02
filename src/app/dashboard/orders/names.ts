import type { IconName } from "@/components/Icon";
import type { Key } from "@/lib/i18n";
import type { Stage } from "@/lib/orders";

export const stageNames: Record<Stage, Key> = { new: "New order", confirmed: "Confirmed", packed: "Packed", delivered: "Delivered", paid: "Paid" };

export const stageLook: Record<Stage, { head: string; icon: IconName }> = {
  new: { head: "bg-sky-50 text-sky-900", icon: "spark" },
  confirmed: { head: "bg-violet-50 text-violet-900", icon: "check" },
  packed: { head: "bg-amber-50 text-amber-900", icon: "box" },
  delivered: { head: "bg-rose-50 text-rose-900", icon: "truck" },
  paid: { head: "bg-emerald-50 text-emerald-900", icon: "cash" },
};

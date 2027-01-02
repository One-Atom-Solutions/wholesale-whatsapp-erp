import type { Bill } from "@/lib/billing";
import { rs } from "@/lib/format";
import { getT } from "@/lib/lang";

export async function BillBadge({ bill }: { bill: Bill }) {
  const t = await getT();
  if (bill.cancelled_at) return <span className="badge bg-red-50 text-red-700">{t("Cancelled")}</span>;
  if (bill.due > 0) return <span className="badge bg-amber-50 text-amber-800">{t("Udhaar")}&nbsp;<bdi dir="ltr">{rs(bill.due)}</bdi></span>;
  return <span className="badge bg-emerald-50 text-emerald-700">{t("Paid")}</span>;
}

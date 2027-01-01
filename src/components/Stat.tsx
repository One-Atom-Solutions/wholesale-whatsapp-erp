import { Icon } from "./Icon";

export function Stat({ icon, tone, label, value, note }: { icon: React.ComponentProps<typeof Icon>["name"]; tone: string; label: string; value: string; note?: string }) {
  return (
    <div className="card flex items-center gap-3 p-4">
      <span className={`grid size-10 shrink-0 place-items-center rounded-lg ${tone}`}><Icon name={icon} className="size-5" /></span>
      <span className="min-w-0">
        <span className="block text-sm text-slate-500">{label}</span>
        <span className="block text-xl font-semibold tabular-nums"><bdi dir="ltr">{value}</bdi></span>
        {note && <span className="block text-xs text-slate-500">{note}</span>}
      </span>
    </div>
  );
}

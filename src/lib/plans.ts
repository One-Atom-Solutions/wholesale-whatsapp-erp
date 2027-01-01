// Plans from the business document. Money is whole rupees; a billing period is 30 days.
export const PERIOD_DAYS = 30;

export const planIds = ["trial", "starter", "growth", "pro", "custom"] as const;
export type PlanId = (typeof planIds)[number];
export const planNames = { trial: "Trial", starter: "Starter", growth: "Growth", pro: "Pro", custom: "Custom" } as const;
export type Limits = { price: number; replies: number; users: number; branches: number };

const fixed: Record<Exclude<PlanId, "custom">, Limits> = {
  trial: { price: 0, replies: 100, users: 2, branches: 1 }, // 14 days, set when a shop is created
  starter: { price: 10_000, replies: 5_000, users: 2, branches: 1 },
  growth: { price: 15_000, replies: 10_000, users: 5, branches: 2 },
  pro: { price: 25_000, replies: 30_000, users: 15, branches: 3 },
};

// Rs 5,000 base, then a cheaper rate for each higher band of AI replies.
function customPrice(replies: number) {
  const bands = [[5_000, 1], [10_000, 0.8], [30_000, 0.55], [Infinity, 0.5]];
  let price = 5_000;
  let from = 0;
  for (const [upTo, rate] of bands) {
    price += Math.max(0, Math.min(replies, upTo) - from) * rate;
    from = upTo;
  }
  return Math.round(price);
}

export function limitsOf(plan: string, customReplies = 0): Limits {
  if (plan !== "custom") return fixed[plan as keyof typeof fixed] ?? fixed.trial;
  return {
    price: customPrice(customReplies),
    replies: customReplies,
    users: Math.max(2, Math.floor(customReplies / 2_000)),
    branches: customReplies >= 30_000 ? 3 : customReplies >= 10_000 ? 2 : 1,
  };
}

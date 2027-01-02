// Orders drafted by the AI from chat, moved across a board by staff.
import type { PGlite } from "@electric-sql/pglite";
import { Problem } from "./i18n.ts";

export const stages = ["new", "confirmed", "packed", "delivered", "paid"] as const;
export type Stage = (typeof stages)[number];
export type OrderItem = { name: string; qty: number; price: number };
export type Order = {
  id: number; status: Stage; items: OrderItem[]; total: number; created_at: Date;
  customer: string | null; named: boolean; phone: string | null; last_message: string | null; conversation_id: number | null; bill_id: number | null;
};

// A conversation has one unconfirmed order: a newer draft replaces it.
export async function draftOrder(db: PGlite, tenant: number, conversation: number, items: OrderItem[]) {
  if (items.length === 0) return;
  const total = items.reduce((sum, i) => sum + i.qty * i.price, 0);
  const updated = await db.query(
    `update orders set items = $3, total = $4, created_at = now()
     where tenant_id = $1 and conversation_id = $2 and status = 'new' and bill_id is null returning id`,
    [tenant, conversation, JSON.stringify(items), total],
  );
  if (updated.rows.length) return;
  await db.query(`insert into orders (tenant_id, conversation_id, items, total) values ($1, $2, $3, $4)`, [tenant, conversation, JSON.stringify(items), total]);
}

const columns = `o.id, o.status, o.items, o.total, o.created_at, o.conversation_id, o.bill_id,
  coalesce(k.name, case when o.conversation_id is not null then 'Website visitor #' || o.conversation_id end) as customer, k.id is not null as named,
  k.phone, (select m.body from messages m where m.conversation_id = o.conversation_id and m.sender = 'customer' order by m.id desc limit 1) as last_message
  from orders o left join conversations c on c.id = o.conversation_id left join contacts k on k.id = c.contact_id`;

export const listOrders = async (db: PGlite, tenant: number) =>
  (await db.query<Order>(
    `select ${columns} where o.tenant_id = $1 and o.status <> 'cancelled'
       and (o.status <> 'paid' or o.created_at > now() - interval '7 days')
     order by o.created_at desc limit 200`,
    [tenant],
  )).rows;

export async function getOrder(db: PGlite, tenant: number, id: number) {
  if (!Number.isInteger(id) || id < 1 || id > 2_000_000_000) return null;
  return (await db.query<Order>(`select ${columns} where o.tenant_id = $1 and o.id = $2`, [tenant, id])).rows[0] ?? null;
}

// The newest open order of a chat, shown beside it in the inbox.
export const chatOrder = async (db: PGlite, tenant: number, conversation: number) =>
  (await db.query<Order>(`select ${columns} where o.tenant_id = $1 and o.conversation_id = $2 and o.status <> 'cancelled' order by o.id desc limit 1`, [tenant, conversation])).rows[0] ?? null;

export async function moveOrder(db: PGlite, tenant: number, id: number, to: string) {
  if (to !== "cancelled" && !stages.some((s) => s === to)) throw new Problem("Order not found.");
  const res = await db.query(`update orders set status = $3 where id = $1 and tenant_id = $2 and status <> 'cancelled' returning id`, [id, tenant, to]);
  if (res.rows.length === 0) throw new Problem("Order not found.");
}

export const attachBill = (db: PGlite, tenant: number, order: number, bill: number) =>
  db.query(`update orders set bill_id = $3 where id = $1 and tenant_id = $2 and bill_id is null`, [order, tenant, bill]);

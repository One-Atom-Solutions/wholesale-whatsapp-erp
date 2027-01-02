import { Problem } from "./i18n.ts";
import type { PGlite, Transaction } from "@electric-sql/pglite";

export type Line = { productId: number; qty: number };
export type Who = { id: number; tenant_id: number };
export type Bill = {
  id: number; number: number; total: number; paid: number; created_at: Date; customer: string | null;
  cancelled_at: Date | null; returned: number; udhaar_cut: number; due: number;
};
export type BillItem = { id: number; name: string; qty: number; price: number; returned: number };

const MAX = 1_000_000_000;

// Locks the shop row so bill numbers and balances cannot race.
const lockShop = (tx: Transaction, tenant: number) => tx.query(`select id from tenants where id = $1 for update`, [tenant]);

async function balanceOf(tx: Transaction | PGlite, tenant: number, customer: number) {
  const res = await tx.query<{ balance: number }>(
    `select (coalesce((select sum(total - paid) from bills where tenant_id = $1 and customer_id = $2), 0)
           - coalesce((select sum(amount) from khata_payments where tenant_id = $1 and customer_id = $2), 0)
           - coalesce((select sum(r.udhaar_cut) from returns r join bills b on b.id = r.bill_id
                       where r.tenant_id = $1 and b.customer_id = $2), 0))::int as balance`,
    [tenant, customer],
  );
  return res.rows[0].balance;
}

// Prices and totals always come from the database, never from the browser.
export async function createBill(
  db: PGlite,
  who: Who,
  input: { requestId: string; customer: string; lines: Line[]; paid: number | null },
) {
  const name = input.customer.trim();
  if (name.length > 80) throw new Problem("Keep the customer name within 80 characters.");
  const qtys = new Map<number, number>();
  for (const l of input.lines) {
    if (!Number.isInteger(l.qty) || l.qty <= 0 || l.qty > 100_000) throw new Problem("Enter a valid quantity.");
    qtys.set(l.productId, (qtys.get(l.productId) ?? 0) + l.qty);
  }
  if (qtys.size === 0) throw new Problem("The bill has no items.");
  if (!input.requestId) throw new Problem("Open the page again.");

  return db.transaction(async (tx) => {
    await lockShop(tx, who.tenant_id);
    // Same form sent twice returns the first bill.
    const done = await tx.query<{ id: number }>(`select id from bills where tenant_id = $1 and request_id = $2`, [who.tenant_id, input.requestId]);
    if (done.rows[0]) return done.rows[0].id;

    const items = [];
    for (const [productId, qty] of qtys) {
      const res = await tx.query<{ name: string; price: number }>(
        `update products set stock = stock - $3::int
         where id = $1 and tenant_id = $2 and stock >= $3::int returning name, price`,
        [productId, who.tenant_id, qty],
      );
      if (!res.rows[0]) {
        const p = await tx.query<{ name: string; stock: number }>(`select name, stock from products where id = $1 and tenant_id = $2`, [productId, who.tenant_id]);
        throw p.rows[0] ? new Problem("{name}: only {n} in stock.", { name: p.rows[0].name, n: p.rows[0].stock }) : new Problem("Product not found.");
      }
      items.push({ productId, qty, ...res.rows[0] });
    }

    const total = items.reduce((sum, i) => sum + i.qty * i.price, 0);
    if (total > MAX) throw new Problem("The bill is too large.");
    const paid = input.paid ?? total;
    if (!Number.isInteger(paid) || paid < 0 || paid > total) throw new Problem("Amount received cannot be more than the total.");
    if (paid < total && !name) throw new Problem("Enter the customer name for udhaar.");

    let customerId: number | null = null;
    if (name) {
      await tx.query(`insert into customers (tenant_id, name) values ($1, $2) on conflict do nothing`, [who.tenant_id, name]);
      const c = await tx.query<{ id: number }>(`select id from customers where tenant_id = $1 and lower(name) = lower($2)`, [who.tenant_id, name]);
      customerId = c.rows[0].id;
    }

    const bill = await tx.query<{ id: number }>(
      `insert into bills (tenant_id, number, request_id, customer_id, total, paid, created_by)
       select $1, coalesce(max(number), 0) + 1, $2, $3, $4, $5, $6 from bills where tenant_id = $1
       returning id`,
      [who.tenant_id, input.requestId, customerId, total, paid, who.id],
    );
    for (const i of items) {
      await tx.query(`insert into bill_items (bill_id, product_id, name, qty, price) values ($1, $2, $3, $4, $5)`, [bill.rows[0].id, i.productId, i.name, i.qty, i.price]);
      await tx.query(`insert into stock_moves (product_id, qty) values ($1, $2::int)`, [i.productId, -i.qty]);
    }
    return bill.rows[0].id;
  });
}

// "due" is what is still owed on a bill: khata payments clear the oldest bills first.
const billRows = `with d as (
    select b.id, b.number, b.total, b.paid, b.created_at, b.cancelled_at, b.customer_id, c.name as customer,
      coalesce((select sum(amount) from returns r where r.bill_id = b.id), 0)::int as returned,
      coalesce((select sum(udhaar_cut) from returns r where r.bill_id = b.id), 0)::int as udhaar_cut
    from bills b left join customers c on c.id = b.customer_id where b.tenant_id = $1
  ), rows as (
    select d.*, greatest(0, least(total - paid - udhaar_cut,
      sum(total - paid - udhaar_cut) over (partition by customer_id order by id)
      - coalesce((select sum(amount) from khata_payments k where k.customer_id = d.customer_id), 0)))::int as due
    from d
  ) select * from rows`;

export async function getBill(db: PGlite, tenant: number, id: number) {
  if (!Number.isInteger(id) || id < 1 || id > 2_000_000_000) return null;
  const bill = await db.query<Bill>(`${billRows} where id = $2`, [tenant, id]);
  if (!bill.rows[0]) return null;
  const items = await db.query<BillItem>(
    `select i.id, i.name, i.qty, i.price,
       coalesce((select sum(qty) from return_items x where x.bill_item_id = i.id), 0)::int as returned
     from bill_items i where i.bill_id = $1 order by i.id`,
    [id],
  );
  return { ...bill.rows[0], items: items.rows };
}

export const PAGE = 50;

// Newest first. The search matches a bill number or part of a customer name.
export async function listBills(db: PGlite, tenant: number, { q = "", show = "all", page = 1 }: { q?: string; show?: string; page?: number } = {}) {
  const res = await db.query<Bill>(
    `${billRows} where ($2 = '' or number::text = $2 or position(lower($2) in lower(coalesce(customer, ''))) > 0)
       and ($3 = 'all' or ($3 = 'due' and due > 0) or ($3 = 'cancelled' and cancelled_at is not null))
     order by id desc limit $4 offset $5`,
    [tenant, q.trim().replace(/^#/, ""), ["due", "cancelled"].includes(show) ? show : "all", PAGE + 1, (page - 1) * PAGE],
  );
  return { bills: res.rows.slice(0, PAGE), more: res.rows.length > PAGE };
}

// Sales of the last 7 days (Pakistan time), today last. Returns lower the day the bill was made.
export async function salesWeek(db: PGlite, tenant: number) {
  const res = await db.query<{ day: Date; total: number; count: number }>(
    `with today as (select (now() at time zone 'Asia/Karachi')::date as t)
     select d::date as day,
       coalesce(sum(b.total - coalesce((select sum(amount) from returns r where r.bill_id = b.id), 0)), 0)::int as total,
       count(b.id)::int as count
     from today, generate_series(t - 6, t, interval '1 day') d
     left join bills b on b.tenant_id = $1 and b.cancelled_at is null and (b.created_at at time zone 'Asia/Karachi')::date = d::date
     group by d order by d`,
    [tenant],
  );
  return res.rows;
}

export async function balances(db: PGlite, tenant: number) {
  const res = await db.query<{ id: number; name: string; balance: number }>(
    `select * from (
       select c.id, c.name,
         (coalesce((select sum(total - paid) from bills b where b.customer_id = c.id), 0)
        - coalesce((select sum(amount) from khata_payments k where k.customer_id = c.id), 0)
        - coalesce((select sum(r.udhaar_cut) from returns r join bills b on b.id = r.bill_id where b.customer_id = c.id), 0))::int as balance
       from customers c where c.tenant_id = $1
     ) x where balance > 0 order by balance desc`,
    [tenant],
  );
  return res.rows;
}

export async function receivePayment(db: PGlite, who: Who, customerId: number, amount: number) {
  if (!Number.isInteger(amount) || amount <= 0) throw new Problem("Enter an amount.");
  await db.transaction(async (tx) => {
    await lockShop(tx, who.tenant_id);
    const c = await tx.query(`select id from customers where id = $1 and tenant_id = $2`, [customerId, who.tenant_id]);
    if (!c.rows[0]) throw new Problem("Customer not found.");
    if (amount > (await balanceOf(tx, who.tenant_id, customerId))) throw new Problem("The amount is more than the balance.");
    await tx.query(`insert into khata_payments (tenant_id, customer_id, amount, created_by) values ($1, $2, $3, $4)`, [who.tenant_id, customerId, amount, who.id]);
  });
}

// Goods come back (or a wrong bill is cancelled): stock goes up, udhaar is reduced first,
// and whatever is left is cash to hand back. Owner only.
export async function returnItems(
  db: PGlite,
  who: Who & { role: string },
  input: { billId: number; requestId: string; lines: { itemId: number; qty: number }[] | "all" },
) {
  if (who.role !== "owner") throw new Problem("Only the shop owner can return goods or cancel.");
  if (!input.requestId) throw new Problem("Open the page again.");

  await db.transaction(async (tx) => {
    await lockShop(tx, who.tenant_id);
    const done = await tx.query(`select id from returns where tenant_id = $1 and request_id = $2`, [who.tenant_id, input.requestId]);
    if (done.rows[0]) return;

    const bill = await tx.query<{ total: number; paid: number; customer_id: number | null; cancelled_at: Date | null }>(
      `select total, paid, customer_id, cancelled_at from bills where id = $1 and tenant_id = $2`,
      [input.billId, who.tenant_id],
    );
    const b = bill.rows[0];
    if (!b) throw new Problem("Bill not found.");
    if (b.cancelled_at) throw new Problem("This bill is already cancelled.");

    const items = await tx.query<{ id: number; product_id: number; name: string; price: number; left: number }>(
      `select i.id, i.product_id, i.name, i.price,
         (i.qty - coalesce((select sum(qty) from return_items x where x.bill_item_id = i.id), 0))::int as left
       from bill_items i where i.bill_id = $1`,
      [input.billId],
    );
    const wanted =
      input.lines === "all"
        ? items.rows.filter((i) => i.left > 0).map((i) => ({ itemId: i.id, qty: i.left }))
        : input.lines.filter((l) => l.qty !== 0);
    if (wanted.length === 0 && input.lines !== "all") throw new Problem("Enter the quantity being returned.");

    const picked = wanted.map((l) => {
      const item = items.rows.find((i) => i.id === l.itemId);
      if (!item) throw new Problem("This item is not on the bill.");
      if (!Number.isInteger(l.qty) || l.qty < 0 || l.qty > item.left) throw new Problem("{name}: only {n} can be returned.", { name: item.name, n: item.left });
      return { ...item, qty: l.qty };
    });
    if (new Set(picked.map((p) => p.id)).size !== picked.length) throw new Problem("This return is not valid.");

    const amount = picked.reduce((sum, p) => sum + p.qty * p.price, 0);
    let cut = 0;
    if (b.customer_id) {
      const earlier = await tx.query<{ cut: number }>(`select coalesce(sum(udhaar_cut), 0)::int as cut from returns where bill_id = $1`, [input.billId]);
      cut = Math.max(0, Math.min(amount, b.total - b.paid - earlier.rows[0].cut, await balanceOf(tx, who.tenant_id, b.customer_id)));
    }

    const ret = await tx.query<{ id: number }>(
      `insert into returns (tenant_id, bill_id, request_id, amount, udhaar_cut, created_by) values ($1, $2, $3, $4, $5, $6) returning id`,
      [who.tenant_id, input.billId, input.requestId, amount, cut, who.id],
    );
    for (const p of picked) {
      await tx.query(`insert into return_items (return_id, bill_item_id, qty) values ($1, $2, $3)`, [ret.rows[0].id, p.id, p.qty]);
      await tx.query(`update products set stock = stock + $3::int where id = $1 and tenant_id = $2`, [p.product_id, who.tenant_id, p.qty]);
      await tx.query(`insert into stock_moves (product_id, qty) values ($1, $2::int)`, [p.product_id, p.qty]);
    }
    if (input.lines === "all") await tx.query(`update bills set cancelled_at = now() where id = $1`, [input.billId]);
  });
}

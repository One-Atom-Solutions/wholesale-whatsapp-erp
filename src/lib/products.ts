import type { PGlite } from "@electric-sql/pglite";

export type Product = { id: number; name: string; price: number; cost: number; stock: number; low_stock_at: number };
export type NewProduct = Omit<Product, "id">;

const MAX = 10_000_000;

export function wholeNumber(value: unknown, label: string) {
  const text = String(value ?? "").trim();
  const n = Number(text);
  if (!/^\d+$/.test(text) || n > MAX) throw new Error(`${label}: 0 ya us se bara poora number likhein.`);
  return n;
}

export async function listProducts(db: PGlite, tenant: number, search = "") {
  const res = await db.query<Product>(
    `select id, name, price, cost, stock, low_stock_at from products
     where tenant_id = $1 and position(lower($2) in lower(name)) > 0
     order by name`,
    [tenant, search.trim()],
  );
  return res.rows;
}

export async function addProduct(db: PGlite, tenant: number, p: NewProduct) {
  const name = p.name.trim();
  if (!name || name.length > 80) throw new Error("Naam likhein (80 harf tak).");
  try {
    await db.query(
      `with p as (
         insert into products (tenant_id, name, price, cost, stock, low_stock_at)
         values ($1, $2, $3, $4, $5, $6) returning id, stock
       )
       insert into stock_moves (product_id, qty) select id, stock from p where stock > 0`,
      [tenant, name, p.price, p.cost, p.stock, p.low_stock_at],
    );
  } catch (e) {
    if (String(e).includes("products_name")) throw new Error("Is naam ka product pehle se hai.");
    throw e;
  }
}

// qty is positive for stock in, negative for stock out. Never goes below zero.
export async function moveStock(db: PGlite, tenant: number, id: number, qty: number) {
  if (!Number.isInteger(qty) || qty === 0 || Math.abs(qty) > MAX) throw new Error("Tadaad likhein.");
  const res = await db.query(
    `with u as (
       update products set stock = stock + $3::int
       where id = $1 and tenant_id = $2 and stock + $3::int >= 0 returning id
     )
     insert into stock_moves (product_id, qty) select id, $3::int from u returning id`,
    [id, tenant, qty],
  );
  if (res.rows.length === 0) throw new Error("Itna stock mojood nahi.");
}

export async function setPrice(db: PGlite, tenant: number, id: number, price: number) {
  const res = await db.query(`update products set price = $3 where id = $1 and tenant_id = $2 returning id`, [id, tenant, price]);
  if (res.rows.length === 0) throw new Error("Product nahi mila.");
}

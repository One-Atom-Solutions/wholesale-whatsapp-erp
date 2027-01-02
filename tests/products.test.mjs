import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { schema } from "../src/lib/schema.ts";
import { addProduct, listProducts, moveStock, updateProduct, wholeNumber } from "../src/lib/products.ts";

test("products, stock and shop isolation", async () => {
  const db = new PGlite();
  await db.exec(schema);
  await db.exec("insert into tenants (id, name, slug) values (1, 'One', 'one'), (2, 'Other', 'other')");
  const item = { name: "Register 200 page", price: 180, cost: 150, stock: 5, low_stock_at: 2 };

  await addProduct(db, 1, item);
  await assert.rejects(addProduct(db, 1, { ...item, name: "register 200 PAGE" }), /already exists/);
  await addProduct(db, 2, item); // same name is fine in another shop

  const [p] = await listProducts(db, 1, "regis");
  await moveStock(db, 1, p.id, 10);
  await moveStock(db, 1, p.id, -15);
  await assert.rejects(moveStock(db, 1, p.id, -1), /stock available/);
  await assert.rejects(moveStock(db, 2, p.id, 1), /stock available/); // other shop cannot touch it
  const edit = { name: "Register 250 page", price: 190, cost: 160, low_stock_at: 3 };
  await assert.rejects(updateProduct(db, 2, p.id, edit), /not found/);
  await addProduct(db, 1, { ...item, name: "Pen" });
  await assert.rejects(updateProduct(db, 1, p.id, { ...edit, name: "PEN" }), /already exists/);
  await updateProduct(db, 1, p.id, edit);

  const [edited] = await listProducts(db, 1, "250");
  assert.deepEqual(edited, { id: p.id, ...edit, stock: 0 });
  assert.equal(wholeNumber("1,500", "Price"), 1500);
  const moves = await db.query("select qty from stock_moves where product_id = $1 order by id", [p.id]);
  assert.deepEqual(moves.rows.map((m) => m.qty), [5, 10, -15]);
  assert.throws(() => wholeNumber("-3", "Price"));
  assert.throws(() => wholeNumber("1.5", "Price"));
});

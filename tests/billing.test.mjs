import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { schema } from "../src/lib/schema.ts";
import { addProduct, listProducts } from "../src/lib/products.ts";
import { balances, createBill, getBill, receivePayment, listBills, returnItems, salesWeek } from "../src/lib/billing.ts";

test("bills reduce stock, keep udhaar and stay inside the shop", async () => {
  const db = new PGlite();
  await db.exec(schema);
  await db.exec(`insert into tenants (id, name, slug) values (1, 'One', 'one'), (2, 'Two', 'two');
    insert into users (id, tenant_id, name, phone, password_hash, role) values (1, 1, 'a', '1', 'x', 'owner'), (2, 2, 'b', '2', 'x', 'owner')`);
  const me = { id: 1, tenant_id: 1 };
  const other = { id: 2, tenant_id: 2 };
  await addProduct(db, 1, { name: "Register", price: 180, cost: 0, stock: 10, low_stock_at: 0 });
  await addProduct(db, 1, { name: "Pen", price: 420, cost: 0, stock: 1, low_stock_at: 0 });
  const [pen, reg] = await listProducts(db, 1);
  const stocks = async () => (await listProducts(db, 1)).map((p) => p.stock);

  // one short item cancels the whole bill
  await assert.rejects(createBill(db, me, { requestId: "a", customer: "", paid: null, lines: [{ productId: reg.id, qty: 2 }, { productId: pen.id, qty: 5 }] }), /Pen: only 1/);
  assert.deepEqual(await stocks(), [1, 10]);
  await assert.rejects(createBill(db, me, { requestId: "b", customer: "", paid: 0, lines: [{ productId: reg.id, qty: 1 }] }), /customer name/);
  await assert.rejects(createBill(db, other, { requestId: "c", customer: "", paid: null, lines: [{ productId: reg.id, qty: 1 }] }), /not found/);
  assert.deepEqual(await stocks(), [1, 10]);

  const input = { requestId: "d", customer: "Imran", paid: 200, lines: [{ productId: reg.id, qty: 2 }, { productId: reg.id, qty: 1 }] };
  const id = await createBill(db, me, input);
  assert.equal(await createBill(db, me, input), id); // double submit
  assert.deepEqual(await stocks(), [1, 7]);
  const bill = await getBill(db, 1, id);
  assert.equal(bill.total, 540);
  assert.equal(bill.number, 1);
  assert.equal(await getBill(db, 2, id), null);

  const [owing] = await balances(db, 1);
  assert.equal(owing.balance, 340);
  await assert.rejects(receivePayment(db, me, owing.id, 341), /more than/);
  await assert.rejects(receivePayment(db, other, owing.id, 10), /not found/);
  await receivePayment(db, me, owing.id, 340);
  assert.deepEqual(await balances(db, 1), []);
  const today = (await salesWeek(db, 1)).at(-1);
  assert.deepEqual([today.total, today.count], [540, 1]);

  // khata payments clear the oldest bill first
  const second = await createBill(db, me, { requestId: "e", customer: "imran", paid: 0, lines: [{ productId: reg.id, qty: 2 }] });
  const due = async () => (await listBills(db, 1)).bills.map((b) => b.due);
  assert.deepEqual(await due(), [360, 0]);
  await receivePayment(db, me, owing.id, 60);
  assert.deepEqual(await due(), [300, 0]);
  assert.deepEqual((await listBills(db, 1, { q: "#2" })).bills.map((b) => b.id), [second]);
  assert.equal((await listBills(db, 1, { q: "IMR" })).bills.length, 2);
  assert.equal((await listBills(db, 1, { show: "due" })).bills.length, 1);
  assert.equal((await listBills(db, 1, { page: 2 })).bills.length, 0);
  assert.equal((await listBills(db, 2)).bills.length, 0);
});

test("returns and cancel fix stock, udhaar, cash and today's sale", async () => {
  const db = new PGlite();
  await db.exec(schema);
  await db.exec(`insert into tenants (id, name, slug) values (1, 'One', 'one'), (2, 'Two', 'two');
    insert into users (id, tenant_id, name, phone, password_hash, role) values (1, 1, 'a', '1', 'x', 'owner'), (2, 2, 'b', '2', 'x', 'owner')`);
  const me = { id: 1, tenant_id: 1, role: "owner" };
  await addProduct(db, 1, { name: "Register", price: 100, cost: 0, stock: 100, low_stock_at: 0 });
  const [p] = await listProducts(db, 1);
  const stock = async () => (await listProducts(db, 1))[0].stock;

  const billId = await createBill(db, me, { requestId: "a", customer: "Imran", paid: 0, lines: [{ productId: p.id, qty: 90 }] });
  const itemId = (await getBill(db, 1, billId)).items[0].id;
  await receivePayment(db, me, (await balances(db, 1))[0].id, 4000); // owes 5000

  const back = (requestId, qty, who = me) => returnItems(db, who, { billId, requestId, lines: [{ itemId, qty }] });
  await assert.rejects(back("x", 1, { ...me, role: "staff" }), /shop owner/);
  await assert.rejects(back("x", 1, { id: 2, tenant_id: 2, role: "owner" }), /not found/);
  await assert.rejects(back("x", 91), /only 90/);

  await back("r1", 20);
  await back("r1", 20); // double submit
  assert.equal(await stock(), 30);
  assert.equal((await balances(db, 1))[0].balance, 3000);

  await returnItems(db, me, { billId, requestId: "c1", lines: "all" });
  assert.equal(await stock(), 100);
  assert.deepEqual(await balances(db, 1), []);
  const bill = await getBill(db, 1, billId);
  assert.equal(bill.returned, 9000);
  assert.equal(bill.udhaar_cut, 5000); // the 4000 already paid goes back as cash
  assert.ok(bill.cancelled_at);
  const today = (await salesWeek(db, 1)).at(-1);
  assert.deepEqual([today.total, today.count], [0, 0]);
  assert.equal((await listBills(db, 1, { show: "cancelled" })).bills.length, 1);
  await assert.rejects(back("r2", 1), /already cancelled/);
});

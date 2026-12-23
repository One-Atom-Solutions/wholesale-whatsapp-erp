// Tries the real AI API with a made-up shop and customer. Run: npm run ai-check
import { PGlite } from "@electric-sql/pglite";
import { schema } from "../src/lib/schema.ts";
import { aiConfig, answer } from "../src/lib/ai.ts";

const config = aiConfig(process.env);
if (!config) {
  console.log("Key nahi mili. .env.local mein SENSENOVA_API_KEY=... likhein.");
  process.exit(1);
}
const db = new PGlite();
await db.exec(schema);
await db.exec(`insert into tenants (id, name, slug) values (1, 'Test Stationers', 'test');
  insert into products (tenant_id, name, price, stock) values
    (1, 'Register 200 page', 180, 500), (1, 'Blue pen (dabba)', 420, 100), (1, 'A4 paper rim', 950, 40);
  insert into conversations (id, tenant_id) values (1, 1)`);

for (const text of process.argv.slice(2).length ? process.argv.slice(2) : ["A4 rim ka kya rate hai?", "50 register aur 10 dabbe blue pen bhej dein"]) {
  await db.query("update conversations set needs_staff = false");
  await db.query("insert into messages (conversation_id, sender, channel, body) values (1, 'customer', 'portal', $1)", [text]);
  const started = Date.now();
  try {
    await answer(db, 1, 1, config);
    const reply = await db.query("select body from messages where sender = 'ai' order by id desc limit 1");
    console.log(`\nCustomer: ${text}\nAI (${((Date.now() - started) / 1000).toFixed(1)}s):\n${reply.rows[0]?.body ?? "(koi jawab nahi)"}`);
  } catch (e) {
    console.log(`\nCustomer: ${text}\nMasla: ${e.message}`);
  }
}

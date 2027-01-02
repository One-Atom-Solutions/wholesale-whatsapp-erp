import "server-only";
import { mkdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { schema } from "./schema";

// Embedded Postgres for development. Swap for a Postgres server before going live.
const store = globalThis as unknown as { db?: Promise<PGlite>; schema?: string };

async function open() {
  const dir = process.env.DATA_DIR || ".data"; // a second folder keeps test data apart
  mkdirSync(dir, { recursive: true });
  return new PGlite(`${dir}/db`);
}

export function getDb() {
  store.db ??= open();
  // Runs on start, and again when the schema changes while the dev server is running.
  if (store.schema !== schema) {
    store.schema = schema;
    store.db = store.db.then(async (db) => {
      await db.exec(schema);
      return db;
    });
  }
  return store.db;
}

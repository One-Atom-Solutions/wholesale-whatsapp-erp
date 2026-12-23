import "server-only";
import { mkdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { schema } from "./schema";

// Embedded Postgres for development. Swap for a Postgres server before going live.
const store = globalThis as unknown as { db?: Promise<PGlite> };

async function open() {
  mkdirSync(".data", { recursive: true });
  const db = new PGlite(".data/db");
  await db.exec(schema);
  return db;
}

export const getDb = () => (store.db ??= open());


// A shop's colour and logo.
import type { PGlite } from "@electric-sql/pglite";
import { Problem } from "./i18n.ts";

export type Look = { theme: string | null; logo: string | null };

export const getLook = async (db: PGlite, tenant: number) =>
  (await db.query<Look>(`select theme, logo from tenants where id = $1`, [tenant])).rows[0];

export const saveTheme = (db: PGlite, tenant: number, theme: string) => db.query(`update tenants set theme = $2 where id = $1`, [tenant, theme.slice(0, 20)]);

// The browser shrinks the photo to a small square first, so it fits in the shop's row.
export async function saveLogo(db: PGlite, tenant: number, logo: string | null) {
  if (logo !== null && (logo.length > 200_000 || !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(logo))) {
    throw new Problem("That photo did not work. Try another one.");
  }
  await db.query(`update tenants set logo = $2 where id = $1`, [tenant, logo]);
}

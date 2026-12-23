# Build phases

Status aur setup: ../README.md

| Phase | Kya banega | Done jab |
|---|---|---|
| 1. UI/UX (abhi) | Design rules, customer chat, staff inbox (sample data) | Aap screens approve kar dein |
| 2. Core backend | Database, login, shops (tenant), products, stock | Data save ho aur har shop ka alag ho |
| 3. POS + billing | Orders, bill, invoice PDF, udhaar khata, print | Ek order se bill ban jaye |
| 4. WhatsApp | Baileys worker, link button, staff sync, fallback | Asli number se message portal mein aaye |
| 5. AI | gpt-6-luna, voice, parchi photo, draft order | 100 asli messages ka test pass ho |
| 6. Plans + admin | Reply quota, payments, super admin | Nayi shop khud add ho sake |
| 7. Baad mein | Branches, PDF/CSV, website widget, print agent | |

Test: Phase 5 se pehle asli parchiyan aur voice notes jama karein.

## Phase 2 status
- Done: embedded Postgres (`.data/`), products, stock in/out, price change. `npm test` runs the checks.
- Done: shop signup, login, sessions, owner and staff roles.
- Left: password reset, super admin (signup is open to anyone for now).
- Before going live: move from embedded PGlite to a Postgres server.

## Phase 4 status
- Done: portal chat saved in database; WhatsApp worker (copies messages, sends only the one-time chat link); inbox.
- Start worker: `npm run whatsapp -- <shop-slug>`. `WA_SEND=off` stops all sending. Not yet tried with a real number.
- Left: files/voice, personal link fallback after delay, QR screen in the dashboard, one worker per shop on the server.

## Phase 3 status
- Done: bill from products (stock reduces), cash/udhaar, khata payments, bill list, 80mm print (browser print/PDF).
- Done: partial return and bill cancel (owner only).
- Left: discount, cash change, sharing the bill in chat.

## Phase 5 status
- Done: text replies on portal chat, order draft with database prices, handover to staff.
- Tried with the real SenseNova API (`npm run ai-check`). Left: voice, slip photo, quotas.

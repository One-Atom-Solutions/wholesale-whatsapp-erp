# Build phases

Status and setup: [README](../README.md)

| Phase | What it covers | Done when |
|---|---|---|
| 1. UI/UX | Design rules, customer chat, staff inbox | Screens are approved |
| 2. Core backend | Database, login, shops (tenants), products, stock | Data is saved and separate per shop |
| 3. POS and billing | Orders, bills, invoice PDF, udhaar khata, printing | An order becomes a bill |
| 4. WhatsApp | Baileys worker, link button, staff sync, fallback | Messages from a real number reach the portal |
| 5. AI | Text, voice, slip photos, draft orders | A test with 100 real messages passes |
| 6. Plans and admin | Reply quota, payments, super admin | A new shop can be set up end to end |
| 7. Later | Branches, PDF/CSV, website widget, print agent | |

Before finishing phase 5, collect real order slips and voice notes.

## Phase 2
- Done: embedded Postgres (`.data/`), products, stock in and out, price change.
- Done: shop signup, login, sessions, owner and staff roles.
- Done: change your own password, owner resets a staff password, super admin resets an owner's password.
- Left: forgotten-password reset without help.
- Before going live: move from PGlite to a Postgres server.

## Phase 3
- Done: bills from products (stock goes down), cash and udhaar, khata payments, bill list, 80mm print.
- Done: partial return and bill cancellation (owner only).
- Left: discounts, cash change, sharing a bill in chat.

## Phase 4
- Done: portal chat saved in the database; WhatsApp worker (copies messages, sends only the one-time link); inbox.
- Start the worker with `npm run whatsapp -- <shop-slug>`. `WA_SEND=off` stops all sending.
- Not yet tried with a real number.
- Left: files and voice, sending a link after a delay, QR screen in the dashboard, one worker per shop on the server.

## Phase 5
- Done: text replies on portal chat, order drafts with database prices, handover to staff.
- Tried with the real SenseNova API (`npm run ai-check`).
- Left: voice, slip photos, quotas.

## Phase 6
- Done: the AI keeps helping while a chat waits for staff, and learns daily from staff replies with the owner's approval.
- Done: super admin (create, switch off, payments, owner password), plans with AI reply and user limits, usage on the shop dashboard.
- Public signup is removed; only the super admin creates shops.
- Assumption to confirm: a new shop gets a 14-day trial with 100 AI replies and 2 users.
- Left: 75/90/100% notifications, branch limit (branches are not built), online payments.

## Phase 7
- Done: order board, new dashboard design, Cloud API send and receive with manual connection.
- Left: Embedded Signup, coexistence sync, templates, a test against Meta's servers.

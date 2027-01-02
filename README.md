# Wholesale WhatsApp ERP

A small ERP and customer chat for wholesale shops (for example in Lahore's Urdu Bazar or Shah Alam market).
WhatsApp is only the front door: conversations, orders and accounts live in the portal.

> **Status: in development.** Runs on your own computer only. Do not put it online yet
> (see "Before going live").

## What works

- **Chat:** a mobile chat for customers and an inbox for the shop, saved in the database.
- **Languages:** English, Roman Urdu and Urdu (right-to-left), chosen by each user.
- **Shop portal:** side menu (bottom bar on phones), dashboard (today's sale, udhaar, low stock, chats needing staff) and settings.
- **Look:** colour themes and the shop's own logo, saved per shop, so staff and customers see them too.
- **Accounts:** shop registration, mobile-number login, owner and staff roles. Each shop's data is separate.
- **Products:** price, stock in and out, low-stock warning.
- **Billing:** bills, udhaar (credit) khata, returns, cancellation, today's sale, 80mm printing.
- **AI (optional):** answers portal chat, drafts order lists with database prices, hands over to staff.
- **AI training:** once a day the AI reads what staff told customers and suggests answers; it uses them only after the owner approves.
- **Super admin** (`/admin`): create shops, switch them off, record payments, reset an owner's password.
- **Plans:** Trial (100 AI replies, 14 days), Starter, Growth, Pro and Custom, with AI reply and user limits.
- **Order board:** orders the AI drafts in chat move from new to paid, and become a bill in one step.
- **Official WhatsApp Cloud API (optional, per shop):** replies go inside WhatsApp; Meta bills per message.
- **WhatsApp:** a linked device (Baileys) copies messages into the portal. When a customer asks, it sends
  them a one-time link to their chat. It sends nothing else.

## Not done yet

- Photos, files and voice in chat; AI for voice and slip photos; AI replies on WhatsApp.
- Online payments (payments are recorded by hand), usage notifications, branches.
- Forgotten-password reset by the user (signed-in users can change their own, the owner can reset staff), discounts, branches, website widget.
- WhatsApp has not been tried with a real number yet.

Details: [docs/PHASES.md](docs/PHASES.md) · UI rules: [docs/UI_UX.md](docs/UI_UX.md)

## Requirements

- [Node.js](https://nodejs.org) 24
- Git

No database to install: an embedded Postgres (PGlite) keeps data in `.data/`.

## Setup

```bash
git clone https://github.com/One-Atom-Solutions/wholesale-whatsapp-erp.git
cd wholesale-whatsapp-erp
npm install
```

Copy `.env.example` to `.env.local` and set `WA_SECRET` to a long random value:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Then start the app and open `http://localhost:3000`:

```bash
npm run dev
```

## First use

1. Set `ADMIN_PASSWORD` (10 characters or more) in `.env.local`, restart, open `/admin` and create a shop.
   Then sign in as its owner.
2. Add items, prices and stock under **Products**.
3. Create a **New bill**. Udhaar needs a customer name.
4. Open **Customer chat link** from the inbox and send a message as a customer.
5. Add employee accounts on the **Staff** page.

The language menu is on every main screen.

## AI replies (optional)

Set `SENSENOVA_API_KEY` in `.env.local`, test it with `npm run ai-check`, then restart the server.
The AI quotes rates only from your product list, order totals are calculated by the code, and unclear
cases are marked **Needs staff**. Phone numbers are hidden before messages are sent to the provider.
Do not use real customer data while testing.

## Connecting WhatsApp (optional)

> Baileys is **not an official WhatsApp API** and is against WhatsApp's terms. The number can be banned.
> Use a separate test number. The worker reads all personal chats of that number.

Keep the app running and, in a second terminal (replace `your-shop` with the last part of your chat link):

```bash
npm run whatsapp -- your-shop
```

Scan the QR code from **WhatsApp → Linked devices → Link a device**. Stop with `Ctrl+C`.
Set `WA_SEND=off` in `.env.local` to block all sending.

Chat links are built from `PORTAL_URL`. A `localhost` link only opens on this computer.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm test` | Tests |
| `npm run lint` | Code check |
| `npm run build` | Production build |
| `npm run whatsapp -- <shop>` | WhatsApp worker |
| `npm run ai-check` | Test the real AI API |

## Folders

```
src/app/c/[shop]     customer chat
src/app/dashboard    dashboard, inbox, products, bills, khata, staff, settings
src/app/admin        super admin
src/lib              database, accounts, billing, chat, AI, languages
whatsapp/worker.mjs  WhatsApp worker
tests                tests
```

Stack: Next.js, React, Tailwind, PGlite (Postgres), Baileys.

## Adding text to the app

All screen text is in `src/lib/i18n.ts`: the English sentence is the key, followed by Roman Urdu and Urdu.

## Before going live

- A long, unique `ADMIN_PASSWORD`.
- Move from PGlite to a Postgres server, with backups.
- HTTPS and a domain.
- Password reset and stronger rate limits.
- Load and security testing.

## Official WhatsApp Cloud API (optional)

For shops that accept Meta's charges. Others keep using the free chat link.

1. Set `APP_KEY` (32 characters or more), `META_APP_SECRET` and `META_VERIFY_TOKEN` in `.env.local`.
2. In your Meta app, set the webhook to `https://<your-domain>/api/meta` (it must be public HTTPS) and subscribe
   to `messages` and `smb_message_echoes`.
3. In the dashboard, open **WhatsApp** and enter the shop's phone number ID and access token.

Not built yet: Embedded Signup (needs an approved Meta Tech Provider app), coexistence contact and history sync,
message templates, delivery status, and media download. It has not been tested against Meta's servers.

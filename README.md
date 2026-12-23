# Wholesale WhatsApp ERP

Wholesale dukanon (jaise Urdu Bazar ya Shah Alam market) ke liye chhota ERP aur customer chat.
WhatsApp sirf darwaza hai: baat, order aur hisab portal par hota hai.

> **Halat: development mein.** Abhi sirf apne computer par chalane ke liye hai. Ise online na lagayein
> (neeche "Online lagane se pehle" dekhein).

## Kya bana hai

- **Chat:** customer ke liye mobile chat, dukan ke liye inbox. Messages database mein save hote hain.
- **Look:** color themes aur dukan ka apna logo (abhi browser mein save hota hai).
- **Accounts:** dukan register, mobile number se login, malik aur staff. Har dukan ka data alag.
- **Products:** price, stock andar/bahar, kam stock ka nishan.
- **Billing:** bill, udhaar khata, wapsi, bill cancel, aaj ki sale, 80mm print.
- **WhatsApp:** linked device (Baileys) messages portal mein copy karta hai. Customer ke maangne par
  us ko apni chat ka aik dafa chalne wala link bhejta hai. Is ke ilawa kuch nahi bhejta.

## Abhi baqi

- AI ki voice aur parchi ki photo. AI abhi sirf portal ke text par jawab deta hai.
- Chat mein photo, file aur voice.
- Plans, payments aur super admin.
- Password reset, discount, branches, website widget.
- WhatsApp asli number se abhi test nahi hua.

Tafseel: [docs/PHASES.md](docs/PHASES.md) · UI ke usool: [docs/UI_UX.md](docs/UI_UX.md)

## Zaroorat

- [Node.js](https://nodejs.org) 24
- Git

Alag database install karne ki zaroorat nahi: andar chalne wala Postgres (PGlite) data `.data/` mein rakhta hai.

## Chalane ka tareeqa

```bash
git clone https://github.com/One-Atom-Solutions/wholesale-whatsapp-erp.git
cd wholesale-whatsapp-erp
npm install
```

`.env.example` ko `.env.local` ke naam se copy karein aur `WA_SECRET` mein lamba random code likhein.
Code banane ke liye:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Phir:

```bash
npm run dev
```

Browser mein `http://localhost:3000` kholein.

## Pehli dafa istemal

1. **Nayi dukan** register karein. Aap malik ban jate hain.
2. **Products** mein cheezein, price aur stock likhein.
3. **Naya bill** banayein. Udhaar ke liye customer ka naam zaroori hai.
4. Inbox mein **Customer chat link** kholein aur customer ban kar message karein.
5. **Staff** page se apne mulazim ka account banayein.

## AI jawab (optional)

`.env.local` mein `SENSENOVA_API_KEY=` ke aage apni key likhein, phir `npm run ai-check` se test karein
ur server dobara chalayein. AI rate sirf aap ki product list se batata hai, order ka total code banata hai,
aur shak ho to chat par **Staff chahiye** lag jata hai. Testing mein asli customers ka data na bhejein.

## WhatsApp jorna (optional)

> Baileys WhatsApp ka **official tareeqa nahi** hai aur us ke terms ke khilaf hai. Number ban ho sakta hai.
> Sirf alag test number istemal karein. Worker us number ki tamam personal chats parhta hai.

Portal chalta rahe, aur doosre terminal mein (`your-shop` ki jagah chat link ka aakhri hissa):

```bash
npm run whatsapp -- your-shop
```

QR aaye to phone mein **WhatsApp → Linked devices → Link a device** se scan karein.
Band karne ke liye `Ctrl+C`. Sab kuch bhejna rokne ke liye `.env.local` mein `WA_SEND=off`.

Customer ka chat link `PORTAL_URL` se banta hai. `localhost` wala link sirf isi computer par khulta hai.

## Commands

| Command | Kaam |
|---|---|
| `npm run dev` | Development server |
| `npm test` | Accounts, stock, billing aur chat ke tests |
| `npm run lint` | Code check |
| `npm run build` | Production build |
| `npm run ai-check` | Asli AI API ka test |
| `npm run whatsapp -- <shop>` | WhatsApp worker |

## Folders

```
src/app/c/[shop]     customer chat
src/app/dashboard    inbox, products, bills, khata, staff
src/lib              database, accounts, billing, chat
whatsapp/worker.mjs  WhatsApp worker
tests                tests
```

Stack: Next.js, React, Tailwind, PGlite (Postgres), Baileys.

## Online lagane se pehle

- Signup sirf super admin ke haath mein karna (abhi koi bhi dukan bana sakta hai).
- PGlite se asli Postgres server par jana, aur backup.
- HTTPS aur domain.
- Password reset aur login par mazeed rok.
- Load aur security test.

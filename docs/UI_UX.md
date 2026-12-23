# UI/UX rules

**Users:** wholesale customers on cheap Android phones, and busy shop staff.

1. Mobile first (360px wide). Tap targets at least 44px.
2. Customer never sees a form before chatting. No "OTP", "login", "verify".
3. Customer text: simple Roman Urdu. Short sentences.
4. One main button per screen or card (green). Others are quiet.
5. Money always as `Rs 13,200`. Show the total before any confirm.
6. AI drafts, a person confirms. Show who wrote a message: customer, AI or staff.
7. Every list has empty, loading and error states (added with real data).
8. Light theme, high contrast, body text 15-16px. Status uses words, not colour alone.

Chat screens follow the familiar WhatsApp layout (without its logo or name).
Colours: the shop picks a theme (src/lib/theme.ts); background `slate-50`, warning `amber`.

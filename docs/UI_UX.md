# UI/UX rules

**Users:** wholesale customers on cheap Android phones, and busy shop staff.

1. Mobile first (360px wide). Tap targets at least 44px.
2. A customer never sees a form before chatting. No "OTP", "login" or "verify".
3. Every screen text exists in English, Roman Urdu and Urdu (`src/lib/i18n.ts`). Short, simple sentences.
4. Urdu is right-to-left: use start/end spacing, not left/right.
5. One main button per screen or card. Others are quiet.
6. Money is written as `Rs 13,200`. Show the total before any confirmation.
7. AI drafts, a person confirms. Show who wrote a message: customer, AI or staff.
8. Every list has empty, loading and error states.
9. Light theme, high contrast, body text 15-16px. Status uses words, not colour alone.

Chat screens follow the familiar WhatsApp layout (without its logo or name).
The shop picks a colour theme (`src/lib/theme.ts`).

// Keeps one shop's WhatsApp linked (like WhatsApp Web) and copies messages into the portal.
// Start: npm run whatsapp -- <shop-slug>   (the portal must already be running)
import { rm } from "node:fs/promises";
import makeWASocket, { DisconnectReason, fetchLatestWaWebVersion, useMultiFileAuthState as loadAuthState } from "baileys";
import pino from "pino";
import qrcode from "qrcode-terminal";

const shop = process.argv[2];
const portal = process.env.PORTAL_URL || "http://localhost:3000";
const secret = process.env.WA_SECRET;
const canSend = process.env.WA_SEND !== "off"; // kill switch for all outgoing messages

if (!shop || !/^[a-z0-9-]+$/.test(shop)) throw new Error("Usage: npm run whatsapp -- <shop-slug>");
if (!secret) throw new Error("WA_SECRET is missing from .env.local");

const authDir = `.data/wa-${shop}`;
const sentByUs = new Set();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function post(data) {
  const res = await fetch(`${portal}/api/wa`, {
    method: "POST",
    headers: { authorization: `Bearer ${secret}`, "content-type": "application/json" },
    body: JSON.stringify({ shop, ...data }),
  });
  if (!res.ok) throw new Error(`Portal replied ${res.status}`);
  return res.json();
}

function textOf(message) {
  const m = message?.ephemeralMessage?.message ?? message;
  if (!m) return "";
  if (m.conversation) return m.conversation;
  if (m.extendedTextMessage?.text) return m.extendedTextMessage.text;
  if (m.imageMessage) return `📷 Photo ${m.imageMessage.caption ?? ""}`.trim();
  if (m.audioMessage) return "🎤 Voice message";
  if (m.documentMessage) return `📄 ${m.documentMessage.fileName ?? "File"}`;
  if (m.videoMessage) return "🎥 Video";
  return "";
}

const phoneOf = (...ids) => {
  const id = ids.find((x) => x?.endsWith("@s.whatsapp.net"));
  return id ? id.split("@")[0].split(":")[0].replace(/^92/, "0") : null;
};

async function handle(sock, msg) {
  const jid = msg.key.remoteJid;
  // Personal chats only: no groups, status or channels.
  if (!jid || !(jid.endsWith("@s.whatsapp.net") || jid.endsWith("@lid"))) return;
  if (sentByUs.has(msg.key.id)) return;
  const text = textOf(msg.message);
  if (!text) return;

  const { reply } = await post({
    type: "message",
    waId: jid,
    phone: phoneOf(jid, msg.key.remoteJidAlt),
    name: msg.pushName ?? "",
    text,
    id: msg.key.id,
    fromMe: !!msg.key.fromMe,
  });
  if (!reply || !canSend) return;

  await wait(1500 + Math.random() * 2500);
  await sock.sendPresenceUpdate("composing", jid);
  await wait(1000);
  const sent = await sock.sendMessage(jid, { text: reply });
  sentByUs.add(sent?.key.id);
}

async function start() {
  const { state, saveCreds } = await loadAuthState(authDir);
  const { version } = await fetchLatestWaWebVersion();
  const sock = makeWASocket({
    auth: state,
    version,
    logger: pino({ level: "error" }),
    markOnlineOnConnect: false, // the phone keeps getting notifications
    syncFullHistory: false,
  });
  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", async ({ connection, lastDisconnect, qr }) => {
    if (qr) {
      console.log("\nWhatsApp > Linked devices > Link a device, phir ye QR scan karein:\n");
      qrcode.generate(qr, { small: true });
    }
    if (connection === "open") {
      console.log("WhatsApp jur gaya.");
      await post({ type: "connected", number: sock.user.id.split("@")[0].split(":")[0] }).catch((e) => console.error(e.message));
    }
    if (connection === "close") {
      if (lastDisconnect?.error?.output?.statusCode === DisconnectReason.loggedOut) {
        console.log("WhatsApp se logout ho gaya. Dobara chalayein aur naya QR scan karein.");
        await post({ type: "connected", number: "" }).catch(() => {});
        await rm(authDir, { recursive: true, force: true });
        return;
      }
      await wait(5000);
      start().catch(console.error);
    }
  });

  sock.ev.on("messages.upsert", async ({ messages, type }) => {
    if (type !== "notify") return; // old history is not imported
    for (const msg of messages) {
      await handle(sock, msg).catch((e) => console.error("Message save nahi hua:", e.message));
    }
  });
}

await start();

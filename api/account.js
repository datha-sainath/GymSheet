import { OAuth2Client } from "google-auth-library";
import { randomBytes, createHash } from "node:crypto";
import { database } from "../server/database.js";
import { validJournal } from "../src/validate.js";

const google = new OAuth2Client();
const lifetime = 30 * 86400;
const hash = (value) => createHash("sha256").update(value).digest("hex");
const cookie = (token = "", age = 0) =>
  `__Host-gym=${token}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`;

export default async function account(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Vary", "Cookie");
  const method = req.method;
  if (
    method !== "GET" &&
    (req.headers.origin !== "https://" + req.headers.host ||
      req.headers["x-gymsheet"] !== "1")
  )
    return res.status(403).end();
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const token = req.cookies?.["__Host-gym"];
  const guest = () => res.json({ clientId });
  if (method === "GET" && !token) return guest();
  try {
    if (method === "POST") {
      if (!clientId) return res.status(503).end();
      let payload;
      try {
        const ticket = await google.verifyIdToken({
          idToken: req.body.credential,
          audience: clientId,
        });
        payload = ticket.getPayload();
      } catch {
        return res.status(401).end();
      }
      if (!payload?.sub || !payload.email_verified)
        return res.status(401).end();
      const db = await database();
      const sessions = db.collection("sessions"),
        journals = db.collection("journals");
      const user = hash("google:" + payload.sub);
      const id = randomBytes(32).toString("hex");
      await sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
      await journals.updateOne(
        { _id: user },
        { $setOnInsert: { revision: 0 } },
        { upsert: true },
      );
      await sessions.insertOne({
        _id: hash(id),
        user,
        email: payload.email,
        expiresAt: new Date(Date.now() + lifetime * 1000),
      });
      res.setHeader("Set-Cookie", cookie(id, lifetime));
      return res.json({ ok: true });
    }
    if (!token) return res.status(401).end();
    const db = await database();
    const sessions = db.collection("sessions"),
      journals = db.collection("journals");
    if (method === "DELETE") {
      if (token) await sessions.deleteOne({ _id: hash(token) });
      res.setHeader("Set-Cookie", cookie());
      return res.json({ ok: true });
    }
    const session =
      token &&
      (await sessions.findOne({
        _id: hash(token),
        expiresAt: { $gt: new Date() },
      }));
    if (!session) return method === "GET" ? guest() : res.status(401).end();
    const { user, email } = session;
    if (method === "GET") {
      const unchanged =
        req.query.user === user && Number.isSafeInteger(Number(req.query.rev));
      const journal = await journals.findOne({
        _id: user,
        ...(unchanged ? { revision: { $ne: Number(req.query.rev) } } : {}),
      });
      if (!journal) return res.status(204).end();
      return res.json({
        user,
        email,
        revision: journal.revision,
        data: journal.data,
      });
    }
    if (method !== "PUT") return res.status(405).end();
    const { revision, data, user: owner } = req.body || {};
    if (owner !== user) return res.status(403).end();
    if (!Number.isSafeInteger(revision) || !validJournal(data))
      return res.status(400).end();
    if (Buffer.byteLength(JSON.stringify(data)) > 3000000)
      return res.status(413).end();
    const result = await journals.updateOne(
      { _id: user, revision },
      { $set: { data }, $inc: { revision: 1 } },
    );
    if (!result.matchedCount) return res.status(409).end();
    return res.json({ revision: revision + 1 });
  } catch (error) {
    // Keep credentials, hostnames, request bodies and user data out of logs.
    const server = error.reason?.servers?.values?.().next().value;
    const cause = server?.error || error.cause;
    console.error("Journal storage unavailable", {
      type: error.name,
      code: error.code,
      cause: cause?.name,
      networkCode: cause?.cause?.code || cause?.code,
    });
    return res.status(503).json({ error: "Storage unavailable" });
  }
}

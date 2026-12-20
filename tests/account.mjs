// Integration test against the configured Atlas database. Only the Google
// verifier is stubbed in this process. No test login route exists on the site.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { OAuth2Client } from "google-auth-library";
import account from "../api/account.js";
import { database } from "../server/database.js";

const db = await database(),
  ids = [];
let subject = randomUUID();
const headers = {
  host: "localhost",
  origin: "https://localhost",
  "x-gymsheet": "1",
};
async function call(method, token, body, query = {}) {
  const req = {
    method,
    headers,
    cookies: { "__Host-gym": token },
    body,
    query,
  };
  const res = {
    code: 200,
    setHeader(k, v) {
      if (k === "Set-Cookie") this.token = v.split(";")[0].split("=")[1];
    },
    status(n) {
      this.code = n;
      return this;
    },
    json(v) {
      this.data = v;
    },
    end() {},
  };
  await account(req, res);
  return res;
}
try {
  assert.equal((await call("POST", null, { credential: "invalid" })).code, 401);
  OAuth2Client.prototype.verifyIdToken = async () => ({
    getPayload: () => ({
      sub: subject,
      email: "test@example.invalid",
      email_verified: true,
    }),
  });
  async function login() {
    const response = await call("POST", null, {});
    assert.equal(response.code, 200);
    const result = await call("GET", response.token);
    assert.ok(result.data?.user);
    ids.push(result.data.user);
    return { token: response.token, user: result.data.user };
  }
  const a = await login(),
    b = await login();
  subject = randomUUID();
  const other = await login();
  const body = {
    user: a.user,
    revision: 0,
    data: {
      version: 1,
      start: "2026-12-21",
      full: false,
      logs: {
        "2026-12-21": {
          steps: "555",
          sets: { 0: [{ kg: "5", reps: "9", done: true }] },
        },
      },
    },
  };
  assert.equal((await call("PUT", null, body)).code, 401);
  assert.equal((await call("PUT", other.token, body)).code, 403);
  assert.equal((await call("PUT", a.token, body)).code, 200);
  assert.equal((await call("PUT", b.token, body)).code, 409);
  assert.deepEqual((await call("GET", b.token)).data.data, body.data);
  assert.equal((await call("GET", other.token)).data.data, undefined);
  assert.equal((await call("DELETE", a.token)).code, 200);
  assert.equal((await call("GET", a.token)).data.user, undefined);
  console.log(
    "Atlas integration passed: invalid sign-in, two sessions, isolation, conflict, logout",
  );
} finally {
  await db.collection("sessions").deleteMany({ user: { $in: ids } });
  await db.collection("journals").deleteMany({ _id: { $in: ids } });
  await db.client.close();
}


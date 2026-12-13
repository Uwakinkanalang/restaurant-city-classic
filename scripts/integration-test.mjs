import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required for integration tests.");
const port = 18766;
const base = "http://127.0.0.1:" + port;
const child = spawn(process.execPath, ["server.js"], {
  env: { ...process.env, PORT: String(port) },
  stdio: ["ignore", "pipe", "pipe"]
});
let output = "";
child.stdout.on("data", chunk => { output += chunk.toString(); });
child.stderr.on("data", chunk => { output += chunk.toString(); });

async function request(path, method = "GET", body, cookie = "") {
  const response = await fetch(base + path, {
    method,
    headers: {
      ...(body === undefined ? {} : { "content-type": "application/json" }),
      ...(cookie ? { cookie } : {})
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
  const data = await response.json().catch(() => ({}));
  const setCookie = response.headers.getSetCookie?.()[0] || response.headers.get("set-cookie") || "";
  return { status: response.status, data, cookie: setCookie.split(";")[0] };
}

async function waitForServer() {
  for (let i = 0; i < 100; i++) {
    if (child.exitCode !== null) throw new Error("Server exited before readiness.\n" + output);
    try {
      const response = await fetch(base + "/health");
      const data = await response.json();
      if (response.ok && data.database === true) return;
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 150));
  }
  throw new Error("Database-backed server did not become ready.\n" + output);
}

try {
  await waitForServer();
  const suffix = randomBytes(5).toString("hex");
  const password = "RestaurantCity-Test-" + randomBytes(8).toString("hex");
  const first = await request("/api/register", "POST", {
    email: "rc-test-a-" + suffix + "@example.test",
    username: "RCtestA" + suffix,
    password
  });
  assert.equal(first.status, 200, JSON.stringify(first.data));
  assert.match(first.cookie, /^rc_session=/);
  assert.match(first.cookie, /.+/);
  const a = first.cookie;

  const second = await request("/api/register", "POST", {
    email: "rc-test-b-" + suffix + "@example.test",
    username: "RCtestB" + suffix,
    password
  });
  assert.equal(second.status, 200, JSON.stringify(second.data));
  const b = second.cookie;
  const playerA = first.data.player;
  const playerB = second.data.player;
  assert.ok(playerA?.id && playerB?.id && playerA.id !== playerB.id);

  const me = await request("/api/me", "GET", undefined, a);
  assert.equal(me.status, 200);
  assert.equal(me.data.player.id, playerA.id);
  const initialSave = await request("/api/save", "GET", undefined, a);
  assert.equal(initialSave.status, 200);
  assert.equal(initialSave.data.version, 1);

  const save = {
    name: "Integration Test Cafe",
    level: 1,
    coins: 1250,
    rep: 12,
    expanded: false,
    things: [["counter",5,0],["stove",7,0],["table",3,3],["chair",2,3],["chair",4,3]],
    inventory: { bread: 8, meat: 6 },
    staff: [],
    reviews: []
  };
  const saved = await request("/api/save", "PUT", { save, version: 1 }, a);
  assert.equal(saved.status, 200, JSON.stringify(saved.data));
  assert.equal(saved.data.version, 2);

  const stale = await request("/api/save", "PUT", { save, version: 1 }, a);
  assert.equal(stale.status, 409, "stale cloud versions must not overwrite newer progress");
  const duplicateTiles = structuredClone(save);
  duplicateTiles.things.push(["plant",3,3]);
  const invalidLayout = await request("/api/save", "PUT", { save: duplicateTiles, version: 2 }, a);
  assert.equal(invalidLayout.status, 400, "duplicate furniture tiles must be rejected");

  const friendRequest = await request("/api/friends/request", "POST", { username: playerB.username }, a);
  assert.equal(friendRequest.status, 200, JSON.stringify(friendRequest.data));
  const incoming = await request("/api/friends", "GET", undefined, b);
  assert.equal(incoming.status, 200);
  const pending = incoming.data.incoming.find(friend => friend.username === playerA.username);
  assert.ok(pending, "recipient should see incoming friend request");
  const accepted = await request("/api/friends/accept", "POST", { id: pending.id }, b);
  assert.equal(accepted.status, 200);

  const note = await request("/api/guestbook/" + playerB.id, "POST", { message: "Lovely test restaurant!" }, a);
  assert.equal(note.status, 200, JSON.stringify(note.data));
  const guestbook = await request("/api/guestbook/" + playerB.id, "GET", undefined, b);
  assert.equal(guestbook.status, 200);
  assert.equal(guestbook.data.entries[0].message, "Lovely test restaurant!");

  const visit = await request("/api/visit/" + playerB.id, "GET", undefined, a);
  assert.equal(visit.status, 200);
  assert.equal(visit.data.restaurant.name, "The Cozy Spoon");

  const gift = await request("/api/gifts", "POST", { receiverId: Number(playerB.id), ingredientId: "bread", quantity: 2 }, a);
  assert.equal(gift.status, 200, JSON.stringify(gift.data));
  const inbox = await request("/api/gifts", "GET", undefined, b);
  assert.equal(inbox.status, 200);
  assert.equal(inbox.data.gifts.length, 1);
  const giftId = inbox.data.gifts[0].id;
  const claims = await Promise.all([
    request("/api/gifts/claim", "POST", { giftId }, b),
    request("/api/gifts/claim", "POST", { giftId }, b)
  ]);
  assert.deepEqual(claims.map(result => result.status).sort(), [200, 404], "a gift must only be claimable once");
  const claimedSave = await request("/api/save", "GET", undefined, b);
  assert.equal(claimedSave.data.save.inventory.bread, 2, "concurrent gift claims must credit inventory once");

  const leaderboard = await request("/api/leaderboard");
  assert.equal(leaderboard.status, 200);
  assert.ok(leaderboard.data.players.some(player => player.username === playerA.username));

  const logout = await request("/api/logout", "POST", {}, b);
  assert.equal(logout.status, 200);
  const signedOut = await request("/api/me", "GET", undefined, b);
  assert.equal(signedOut.status, 200);
  assert.equal(signedOut.data.player, null);

  console.log("Integration tests passed: registration, sessions, cloud-save validation/version conflicts, friendships, guestbooks, visits, one-time gift claims and leaderboard.");
} catch (error) {
  console.error(error);
  console.error(output);
  process.exitCode = 1;
} finally {
  child.kill("SIGTERM");
}

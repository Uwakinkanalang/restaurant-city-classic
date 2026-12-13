import { readFile } from "node:fs/promises";

const [html, game] = await Promise.all([
  readFile("public/index.html", "utf8"),
  readFile("public/game.js", "utf8")
]);

const selectors = new Set([
  ...[...game.matchAll(/document\.querySelector\(["'`]#([\w-]+)/g)].map(match => match[1]),
  ...[...game.matchAll(/document\.getElementById\(["'`]([\w-]+)/g)].map(match => match[1])
]);
const dynamicIds = new Set(["game-toast", "friend-floor", "guestbook-entries", "guestbook-message", "guestbook-post", "gift-ingredient", "gift-quantity", "gift-send", "daily-special"]);
const missing = [...selectors].filter(id => !dynamicIds.has(id) && !html.includes(`id="${id}"`));
if (missing.length) throw new Error("Game references missing HTML IDs: " + missing.join(", "));

const recipeSource = game.match(/const recipes = \[(.*?)\];/s)?.[1];
const catalogSource = game.match(/const catalog = \[(.*?)\n\];/s)?.[1];
const ingredientSource = game.match(/const ingredients = \[(.*?)\];/s)?.[1];
if (!recipeSource || !catalogSource || !ingredientSource) throw new Error("Could not inspect game content tables.");

const recipeIds = [...recipeSource.matchAll(/\{id:"([^"]+)"/g)].map(match => match[1]);
if (new Set(recipeIds).size !== recipeIds.length) throw new Error("Recipe IDs must be unique.");
const priceSource = game.match(/prices:\{([^}]+)\}/)?.[1] || "";
const pricedRecipes = new Set([...priceSource.matchAll(/([a-z]+):\d+/g)].map(match => match[1]));
for (const id of recipeIds) if (!pricedRecipes.has(id)) throw new Error("Recipe is missing a default menu price: " + id);

const catalogIds = new Set([...catalogSource.matchAll(/\["([^"]+)",\s*"[^"]+"/g)].map(match => match[1]));
const ingredientIds = new Set([...ingredientSource.matchAll(/\{id:"([^"]+)"/g)].map(match => match[1]));
for (const match of recipeSource.matchAll(/station:"([^"]+)"/g)) {
  if (!catalogIds.has(match[1])) throw new Error("Recipe uses an unknown kitchen station: " + match[1]);
}
for (const match of recipeSource.matchAll(/needs:\{([^}]+)\}/g)) {
  for (const item of match[1].matchAll(/([a-z]+):\d+/g)) {
    if (!ingredientIds.has(item[1])) throw new Error("Recipe uses an unknown ingredient: " + item[1]);
  }
}

if (!html.includes('src="/game.js"') || !html.includes('href="/style.css"')) {
  throw new Error("HTML must load the game script and stylesheet.");
}
if (!game.includes("escapeHtml(r.text||")) {
  throw new Error("Customer review text must be escaped before rendering.");
}
if (game.includes("Array.isArray(state.things)?state.things: fresh().things")) {
  throw new Error("Malformed local saves must not call fresh() before its initialization.");
}
if (!game.includes("state.guests.some(g=>g.seatX===x&&g.seatY===y)")) {
  throw new Error("A chair or sofa seat must never be reserved by two guests.");
}
const questStart=game.indexOf("const questList=[");
const questEnd=game.indexOf("];",questStart);
const questIds=[...game.slice(questStart,questEnd).matchAll(/\\{id:"([^"]+)"/g)].map(match=>match[1]);
if(questIds.length<10||new Set(questIds).size!==questIds.length) {
  throw new Error("The long-term quest list must contain at least ten unique quests.");
}
if (!game.includes("const boundedSaveNumber=") || !game.includes("state.inventory=Object.fromEntries")) {
  throw new Error("Restored local save values must be normalized before gameplay.");
}
const stateDeclaration=game.indexOf("let state;");
if(stateDeclaration<0||game.slice(0,stateDeclaration).includes("state.")) {
  throw new Error("Game state must be initialized before any save sanitization runs.");
}
const server = await readFile("server.js", "utf8");
if (!server.includes('await client.query("BEGIN");') || !server.includes('await client.query("COMMIT");') || !server.includes('await client.query("ROLLBACK");')) {
  throw new Error("Account creation must keep the player and starter save in one transaction.");
}
if (!server.includes('"content-security-policy"') || !server.includes('"cross-origin-opener-policy"')) {
  throw new Error("HTTP security headers are missing.");
}
if (!server.includes('url.searchParams.set("sslmode", "verify-full")')) {
  throw new Error("The application must normalize legacy PostgreSQL SSL modes to verify-full.");
}
const migration = await readFile("scripts/migrate.js", "utf8");
if (!migration.includes('url.searchParams.set("sslmode", "verify-full")')) {
  throw new Error("Database migrations must use the same explicit PostgreSQL SSL mode.");
}
if (!server.includes("function authLimited(") || !server.includes("if(authLimited(req,res))return;")) {
  throw new Error("Login and registration routes must have a dedicated attempt limit.");
}
if (!server.includes("LEAST($1::bigint,$2::bigint)") || !server.includes("GREATEST($1::bigint,$2::bigint)")) {
  throw new Error("Friendship ID comparisons must use explicit bigint casts.");
}
if (!server.includes("jsonb_build_object($2::text,COALESCE((save_data->'inventory'->>($2::text))::int,0)+$3::int)")) {
  throw new Error("Gift claims must explicitly type inventory JSONB parameters.");
}
if (!server.includes("occupied.add(thing[1]+\",\"+thing[2])")) {
  throw new Error("Cloud saves must reject duplicate furniture tiles.");
}
if (!server.includes("RETURNING version\",values.slice(0,6))")) {
  throw new Error("Cloud-save fallback inserts must bind only their six SQL parameters.");
}
console.log("Game validation passed: HTML hooks, recipes, stations, ingredients, safe review output, atomic registration and cloud-save validation.");

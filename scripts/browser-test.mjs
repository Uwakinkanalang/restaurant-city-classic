import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { chromium } from "playwright";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required for browser account tests.");
const port = 18767;
const base = "http://127.0.0.1:" + port;
const child = spawn(process.execPath, ["server.js"], {
  env: { ...process.env, PORT: String(port) },
  stdio: ["ignore", "pipe", "pipe"]
});
let output = "";
child.stdout.on("data", chunk => { output += chunk.toString(); });
child.stderr.on("data", chunk => { output += chunk.toString(); });
let browser;

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    if (child.exitCode !== null) throw new Error("Server exited before browser test.\n" + output);
    try {
      const response = await fetch(base + "/health");
      if (response.ok) return;
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 150));
  }
  throw new Error("Game server did not become ready.\n" + output);
}

try {
  await waitForServer();
  browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  const page = await browser.newPage({ viewport: { width: 1365, height: 950 } });
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));

  await page.goto(base, { waitUntil: "networkidle" });
  assert.equal(await page.title(), "Restaurant City Classic");
  assert.equal(await page.locator("#name").textContent(), "The Cozy Spoon");
  assert.equal(await page.locator("#coins").textContent(), "1,250");
  await page.locator("#floor").waitFor({ state: "visible" });

  await page.locator("#pause").click();
  await page.waitForTimeout(150);
  let pauseState = await page.evaluate(() => ({
    button: document.querySelector("#pause")?.textContent,
    status: document.querySelector("#open-status")?.textContent,
    saved: JSON.parse(localStorage.getItem("rc-save") || "{}").paused
  }));
  assert.equal(pauseState.saved, true, "pause click should persist paused state: " + JSON.stringify(pauseState) + " page errors: " + pageErrors.join(" | "));
  assert.match(pauseState.button, /Resume/);
  await page.locator("#pause").click();
  await page.waitForTimeout(150);
  pauseState = await page.evaluate(() => ({
    button: document.querySelector("#pause")?.textContent,
    saved: JSON.parse(localStorage.getItem("rc-save") || "{}").paused
  }));
  assert.equal(pauseState.saved, false, "resume click should persist running state: " + JSON.stringify(pauseState));
  assert.match(pauseState.button, /Pause/);

  await page.locator('#menu [data-price-up="burger"]').click();
  let saved = await page.evaluate(() => JSON.parse(localStorage.getItem("rc-save")));
  assert.equal(saved.prices.burger, 100, "menu price controls should persist");

  const breadBefore = saved.inventory.bread;
  await page.locator('#pantry [data-stock="bread"]').click();
  saved = await page.evaluate(() => JSON.parse(localStorage.getItem("rc-save")));
  assert.equal(saved.inventory.bread, breadBefore + 5, "pantry purchase should update saved inventory");

  const plantButton=page.locator('#shop [data-id="plant"]');
  await plantButton.click();
  assert.ok(await plantButton.evaluate(node=>node.classList.contains("active")), "plant should become the selected build item");
  const selectedState=await page.evaluate(()=>({selected:state.selected,placing:state.placing,coins:state.coins}));
  assert.equal(selectedState.selected,"plant","selected furniture should update game state");
  assert.equal(selectedState.placing,true,"selecting furniture should enter placement mode");
  const floor = page.locator("#floor");
  await floor.scrollIntoViewIfNeeded();
  const floorBounds = await floor.boundingBox();
  const targetX=floorBounds.x+523*floorBounds.width/900,targetY=floorBounds.y+350*floorBounds.height/600;
  await page.mouse.click(targetX,targetY);
  saved = await page.evaluate(() => JSON.parse(localStorage.getItem("rc-save")));
  const floorState=await page.evaluate(()=>({selected:state.selected,placing:state.placing,things:state.things}));
  assert.ok(saved.things.some(thing => thing[0] === "plant" && !((thing[1]===10&&thing[2]===1)||(thing[1]===1&&thing[2]===1))), "floor click should place a new plant; bounds="+JSON.stringify(floorBounds)+" active="+await plantButton.evaluate(node=>node.className)+" saved="+JSON.stringify(saved.things)+" live="+JSON.stringify(floorState)+" pageErrors="+pageErrors.join(" | "));

  await page.locator("#order-board .order-row").first().waitFor({ state: "visible", timeout: 15000 });
  await page.waitForFunction(() => Number(document.querySelector("#served")?.textContent || 0) > 0, undefined, { timeout: 45000 });
  await page.waitForFunction(() => Number(JSON.parse(localStorage.getItem("rc-save") || "{}").served || 0) > 0, undefined, { timeout: 7000 });
  saved = await page.evaluate(() => JSON.parse(localStorage.getItem("rc-save")));
  assert.ok(saved.served > 0, "a customer should complete an order and pay");
  assert.ok(await page.locator("#reviews .review").count() > 0, "serving guests should generate customer feedback");
  const suffix=Date.now().toString(36);
  const email="browser-"+suffix+"@example.test",username="Browser"+suffix,password="Browser-Test-Password-2026";
  await page.locator("#account-email").fill(email);
  await page.locator("#account-username").fill(username);
  await page.locator("#account-password").fill(password);
  await page.locator("#account-register").click();
  await page.waitForFunction(()=>!document.querySelector("#account-status")?.textContent.includes("Creating your account"),undefined,{timeout:10000});
  const registrationState=await page.evaluate(()=>({signedInHidden:document.querySelector("#account-signed-in")?.hidden,status:document.querySelector("#account-status")?.textContent}));
  assert.equal(registrationState.signedInHidden,false,"browser account registration failed: "+registrationState.status+" pageErrors="+pageErrors.join(" | "));
  await page.waitForFunction(async()=>{const response=await fetch("/api/save");const data=await response.json();return data.save&&Number(data.save.served)>0;},undefined,{timeout:10000});
  let cloud=await page.evaluate(async()=>{const response=await fetch("/api/save");return response.json();});
  assert.equal(cloud.save.served,saved.served,"account registration should upload local gameplay progress");
  assert.ok(cloud.save.things.some(thing=>thing[0]==="plant"),"cloud save should include placed furniture");

  await page.locator("#account-logout").click();
  await page.locator("#account-form").waitFor({state:"visible"});
  page.once("dialog",dialog=>dialog.accept());
  await page.locator("#account-login").click();
  await page.locator("#account-signed-in").waitFor({state:"visible",timeout:10000});
  cloud=await page.evaluate(async()=>{const response=await fetch("/api/save");return response.json();});
  assert.equal(cloud.save.served,saved.served,"sign-in should restore the saved restaurant");

  assert.deepEqual(pageErrors, [], "the browser should not report uncaught JavaScript errors");

  console.log("Browser tests passed: game startup, pause/resume, menu pricing, pantry purchases, furniture placement, guest arrival, order completion and customer reviews, account registration, cloud sync and sign-in.");
} catch (error) {
  console.error(error);
  console.error(output);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  child.kill("SIGTERM");
}

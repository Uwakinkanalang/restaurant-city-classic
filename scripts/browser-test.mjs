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
  assert.ok(await page.locator("#quests .quest-row").count()>=12,"the restaurant should offer twelve long-term quests");
  assert.equal(await page.locator("#achievements .achievement").count(),7,"the restaurant should track seven guest-service milestones");
  await page.locator("#floor").waitFor({ state: "visible" });
  await page.keyboard.press("Tab");
  const focusStyle=await page.evaluate(()=>({outline:getComputedStyle(document.activeElement).outlineStyle,width:getComputedStyle(document.activeElement).outlineWidth}));
  assert.deepEqual(focusStyle,{outline:"solid",width:"3px"},"keyboard focus should remain clearly visible");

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

  await page.locator('#staff [data-hire="cook"]').click();
  saved = await page.evaluate(() => JSON.parse(localStorage.getItem("rc-save")));
  assert.ok(saved.staff.some(employee=>employee.role==="cook"),"hiring a cook should add staff and persist");
  await page.evaluate(()=>{state.coins=10000;renderStats();renderStaff();});
  await page.locator('#staff [data-hire="waiter"]').click();
  await page.locator('#staff [data-hire="cleaner"]').click();
  await page.evaluate(()=>renderQuests());
  await page.locator('#quests [data-quest="team-builder"]').click();
  const teamQuest=await page.evaluate(()=>({roles:new Set(state.staff.map(employee=>employee.role)).size,claimed:state.questsClaimed.includes("team-builder")}));
  assert.deepEqual(teamQuest,{roles:3,claimed:true},"hiring all three staff roles should unlock the team-builder quest");

  const movePlan=await page.evaluate(()=>{
    const plant=state.things.find(thing=>thing[0]==="plant"&&!((thing[1]===10&&thing[2]===1)||(thing[1]===1&&thing[2]===1)));
    const candidates=[[8,5],[9,5],[10,5],[11,5],[8,6],[9,6],[10,6],[11,6],[7,5],[7,6]];
    const destination=candidates.find(([col,row])=>!state.things.some(thing=>thing[1]===col&&thing[2]===row));
    return {from:[plant[1],plant[2]],to:destination};
  });
  async function clickFloorTile(col,row){
    const point=await page.evaluate(([c,r])=>{const [x,y]=isoPoint(c,r);return {x:x+3,y:y+3};},[col,row]);
    const bounds=await floor.boundingBox();
    await page.mouse.click(bounds.x+point.x*bounds.width/900,bounds.y+point.y*bounds.height/600);
  }
  await page.locator("#move-mode").click();
  await clickFloorTile(...movePlan.from);
  await clickFloorTile(...movePlan.to);
  const moved=await page.evaluate(([col,row])=>state.things.some(thing=>thing[0]==="plant"&&thing[1]===col&&thing[2]===row),movePlan.to);
  assert.ok(moved,"move mode should relocate the selected furniture");

  const saleBefore=await page.evaluate(()=>({coins:state.coins,refund:Math.floor(catalog.find(entry=>entry[0]==="plant")[3]*.5)}));
  await page.locator("#sell-mode").click();
  await clickFloorTile(...movePlan.to);
  const saleAfter=await page.evaluate(()=>({coins:state.coins,things:state.things}));
  assert.equal(saleAfter.coins,saleBefore.coins+saleBefore.refund,"selling furniture should refund half its purchase price");
  assert.ok(!saleAfter.things.some(thing=>thing[0]==="plant"&&thing[1]===movePlan.to[0]&&thing[2]===movePlan.to[1]),"sold furniture should leave the floor");

  await page.locator("#order-board .order-row").first().waitFor({ state: "visible", timeout: 15000 });
  await page.waitForFunction(() => Number(document.querySelector("#served")?.textContent || 0) > 0, undefined, { timeout: 45000 });
  await page.waitForFunction(() => Number(JSON.parse(localStorage.getItem("rc-save") || "{}").served || 0) > 0, undefined, { timeout: 7000 });
  saved = await page.evaluate(() => JSON.parse(localStorage.getItem("rc-save")));
  assert.ok(saved.served > 0, "a customer should complete an order and pay");
  assert.ok(await page.locator("#reviews .review").count() > 0, "serving guests should generate customer feedback");
  await page.evaluate(()=>{state.level=5;state.coins=5000;save();renderStats();renderExpansion();});
  await page.locator("#expand-restaurant").click();
  const expansion=await page.evaluate(()=>({expanded:state.expanded,cols:COLS,rows:ROWS,coins:state.coins}));
  assert.deepEqual(expansion,{expanded:true,cols:16,rows:10,coins:2000},"level-five expansion should unlock the larger floor and deduct its cost");
  await page.evaluate(()=>renderQuests());
  const reputationBeforeQuest=await page.evaluate(()=>state.rep);
  await page.locator('#quests [data-quest="grand-opening"]').click();
  const questReward=await page.evaluate(()=>({claimed:state.questsClaimed.includes("grand-opening"),coins:state.coins,rep:state.rep}));
  assert.deepEqual(questReward,{claimed:true,coins:3500,rep:reputationBeforeQuest+5},"completing the expansion quest should award coins and five reputation");
  await page.evaluate(()=>{state.level=9;renderMenu();renderQuests();});
  await page.locator('#quests [data-quest="chef-de-table"]').click();
  assert.ok(await page.evaluate(()=>state.questsClaimed.includes("chef-de-table")),"reaching level nine should unlock the Chef de Table quest reward");
  assert.ok(await page.locator('#menu [data-recipe="herbchicken"]').evaluate(node=>!node.classList.contains("locked")),"level nine should unlock herb-roasted chicken");
  assert.ok(await page.locator('#menu [data-recipe="tropicalbowl"]').evaluate(node=>node.classList.contains("locked")),"the tropical fruit bowl should remain locked before level ten");
  await page.evaluate(()=>{state.level=10;renderMenu();renderQuests();});
  await page.locator('#quests [data-quest="tropical-star"]').click();
  assert.ok(await page.evaluate(()=>state.questsClaimed.includes("tropical-star")),"reaching level ten should unlock the Tropical Star quest reward");
  assert.ok(await page.locator('#menu [data-recipe="tropicalbowl"]').evaluate(node=>!node.classList.contains("locked")),"level ten should unlock the tropical fruit bowl");
  const herbStationBefore=await page.evaluate(()=>hasStation(recipes.find(recipe=>recipe.id==="herbchicken")));
  assert.equal(herbStationBefore,false,"herb-roasted chicken should require an oven station");
  await page.evaluate(()=>{state.things.push(["oven",8,0]);save();drawFloor();});
  const herbReady=await page.evaluate(()=>({station:hasStation(recipes.find(recipe=>recipe.id==="herbchicken")),stock:canCook(recipes.find(recipe=>recipe.id==="herbchicken"))}));
  assert.deepEqual(herbReady,{station:true,stock:true},"placing an oven with stocked ingredients should make the late-game dish cookable");
  await page.locator('#menu [data-recipe="herbchicken"]').click();
  assert.ok(await page.evaluate(()=>state.menu.includes("herbchicken")),"the unlocked herb-roasted chicken should be selectable on the menu");
  const lateGameGuests=await page.evaluate(()=>customerTypes.filter(type=>type.unlock<=state.level).map(type=>type.id));
  assert.ok(lateGameGuests.includes("blogger")&&lateGameGuests.includes("travelcritic"),"late-game progress should unlock food bloggers and travel critics");
  const lateGameContracts=await page.evaluate(()=>contractDefinitions.filter(contract=>["herbchicken","tropicalbowl"].includes(contract.id)).length);
  assert.equal(lateGameContracts,2,"both late-game dishes should have rotating daily contracts");
  await page.locator('#menu [data-price-up="herbchicken"]').click();
  const lateGamePrice=await page.evaluate(()=>state.prices.herbchicken);
  assert.equal(lateGamePrice,215,"late-game recipes should support individual menu pricing");

  await page.locator("#pause").click();
  saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("rc-save")||"{}"));
  const suffix=Date.now().toString(36);
  const email="browser-"+suffix+"@example.test",username="Browser"+suffix,password="Browser-Test-Password-2026";
  await page.locator("#account-email").fill(email);
  await page.locator("#account-username").fill(username);
  await page.locator("#account-password").fill(password);
  await page.locator("#account-register").click();
  await page.waitForFunction(()=>!document.querySelector("#account-status")?.textContent.includes("Creating your account"),undefined,{timeout:10000});
  const registrationState=await page.evaluate(()=>({signedInHidden:document.querySelector("#account-signed-in")?.hidden,status:document.querySelector("#account-status")?.textContent}));
  assert.equal(registrationState.signedInHidden,false,"browser account registration failed: "+registrationState.status+" pageErrors="+pageErrors.join(" | "));
  await page.waitForFunction(()=>document.querySelector("#account-status")?.textContent.includes("Cloud save synced"),undefined,{timeout:15000});
  await page.waitForFunction(async()=>{const response=await fetch("/api/save");const data=await response.json();return data.save&&Number(data.save.served)>0;},undefined,{timeout:10000});
  let cloud=await page.evaluate(async()=>{const response=await fetch("/api/save");return {status:response.status,data:await response.json()};});
  assert.ok(cloud.data?.save,"cloud save missing after registration: "+JSON.stringify(cloud)+" status="+await page.locator("#account-status").textContent());
  cloud=cloud.data;
  assert.equal(cloud.save.served,saved.served,"account registration should upload local gameplay progress");
  assert.ok(cloud.save.things.some(thing=>thing[0]==="plant"),"cloud save should include placed furniture");
  assert.ok(cloud.save.staff.some(employee=>employee.role==="cook"),"cloud save should include hired staff");
  assert.equal(cloud.save.expanded,true,"cloud save should preserve the expanded restaurant floor");

  await page.locator("#account-logout").click();
  await page.locator("#account-form").waitFor({state:"visible"});
  page.once("dialog",dialog=>dialog.accept());
  await page.locator("#account-login").click();
  await page.locator("#account-signed-in").waitFor({state:"visible",timeout:10000});
  cloud=await page.evaluate(async()=>{const response=await fetch("/api/save");return response.json();});
  assert.equal(cloud.save.served,saved.served,"sign-in should restore the saved restaurant");

  const syncContext=await browser.newContext({viewport:{width:1280,height:900}});
  const syncPage=await syncContext.newPage();
  syncPage.on("pageerror",error=>pageErrors.push("sync device: "+error.message));
  await syncPage.goto(base,{waitUntil:"networkidle"});
  await syncPage.locator("#account-email").fill(email);
  await syncPage.locator("#account-username").fill(username);
  await syncPage.locator("#account-password").fill(password);
  syncPage.once("dialog",dialog=>dialog.accept());
  await syncPage.locator("#account-login").click();
  await syncPage.locator("#account-signed-in").waitFor({state:"visible",timeout:10000});
  await syncPage.waitForFunction(()=>state.expanded===true&&state.staff.some(employee=>employee.role==="cook"),undefined,{timeout:10000});
  const secondDeviceSave=await syncPage.evaluate(()=>({served:state.served,expanded:state.expanded,staff:state.staff.length,quests:state.questsClaimed}));
  assert.equal(secondDeviceSave.served,saved.served,"a separate browser device should restore cloud progress");
  assert.equal(secondDeviceSave.expanded,true,"a separate browser device should restore restaurant expansion");
  assert.ok(secondDeviceSave.staff>0,"a separate browser device should restore hired staff");
  assert.ok(secondDeviceSave.quests.includes("grand-opening")&&secondDeviceSave.quests.includes("chef-de-table")&&secondDeviceSave.quests.includes("tropical-star"),"a separate browser device should restore all claimed progression quests");
  await syncContext.close();

  await page.evaluate(()=>refreshLeaderboard());
  await page.locator("#leaderboard .leader-row").filter({hasText:username}).waitFor({state:"visible",timeout:10000});

  await page.setViewportSize({width:390,height:844});
  await page.waitForTimeout(150);
  const mobile=await page.evaluate(()=>({width:window.innerWidth,scrollWidth:document.documentElement.scrollWidth,floorWidth:document.querySelector("#floor").getBoundingClientRect().width}));
  assert.ok(mobile.scrollWidth<=mobile.width+1,"mobile layout should not scroll horizontally: "+JSON.stringify(mobile));
  assert.ok(mobile.floorWidth<=mobile.width+1,"restaurant floor should fit the mobile viewport: "+JSON.stringify(mobile));
  await page.setViewportSize({width:768,height:1024});
  const tablet=await page.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth}));
  assert.ok(tablet.scrollWidth<=tablet.width+1,"tablet layout should not scroll horizontally: "+JSON.stringify(tablet));

  const visitorContext=await browser.newContext({viewport:{width:390,height:844},reducedMotion:"reduce"});
  const visitorPage=await visitorContext.newPage();
  visitorPage.on("pageerror",error=>pageErrors.push("visitor: "+error.message));
  await visitorPage.goto(base,{waitUntil:"networkidle"});
  const visitorSuffix=Date.now().toString(36);
  const visitorEmail="visitor-"+visitorSuffix+"@example.test",visitorName="Visitor"+visitorSuffix;
  await visitorPage.locator("#account-email").fill(visitorEmail);
  await visitorPage.locator("#account-username").fill(visitorName);
  await visitorPage.locator("#account-password").fill(password);
  await visitorPage.locator("#account-register").click();
  await visitorPage.locator("#account-signed-in").waitFor({state:"visible",timeout:10000});
  await visitorPage.locator("#friend-username").fill(username);
  await visitorPage.locator("#friend-add-button").click();
  await visitorPage.waitForFunction(async username=>{const response=await fetch("/api/friends");const data=await response.json();return data.outgoing?.some(friend=>friend.username===username)||data.friends?.some(friend=>friend.username===username);},username,{timeout:10000});
  await page.evaluate(()=>refreshFriends());
  await page.locator("#friends [data-accept-friend]").waitFor({state:"visible",timeout:10000});
  await page.locator("#friends [data-accept-friend]").click();
  await page.waitForFunction(async username=>{const response=await fetch("/api/friends");const data=await response.json();return data.friends?.some(friend=>friend.username===username);},visitorName,{timeout:10000});
  await visitorPage.waitForFunction(async username=>{const response=await fetch("/api/friends");const data=await response.json();return data.friends?.some(friend=>friend.username===username);},username,{timeout:10000});
  await page.evaluate(()=>refreshFriends());
  await visitorPage.evaluate(()=>refreshFriends());
  const hostPresence=await page.evaluate(async()=>{const response=await fetch("/api/friends");return {status:response.status,data:await response.json()};});
  const visitorPresence=await visitorPage.evaluate(async()=>{const response=await fetch("/api/friends");return {status:response.status,data:await response.json()};});
  assert.ok(hostPresence.data.friends?.some(friend=>friend.online), "host should see active visitor online: "+JSON.stringify(hostPresence));
  assert.ok(visitorPresence.data.friends?.some(friend=>friend.online), "visitor should see host online: "+JSON.stringify(visitorPresence));
  await visitorPage.locator("#friends [data-visit-friend]").waitFor({state:"visible",timeout:10000});
  await visitorPage.locator("#friends [data-visit-friend]").click();
  await visitorPage.locator("#friend-floor").waitFor({state:"visible",timeout:10000});
  const visitViewport=await visitorPage.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth}));
  assert.ok(visitViewport.scrollWidth<=visitViewport.width+1,"friend visit scene should fit mobile screens: "+JSON.stringify(visitViewport));
  await page.evaluate(()=>refreshRecentVisits());
  await page.locator("#recent-visits .recent-visit").filter({hasText:visitorName}).waitFor({state:"visible",timeout:10000});
  const visitorBefore=await visitorPage.locator("#friend-floor").evaluate(node=>({col:Number(node.dataset.visitorCol),row:Number(node.dataset.visitorRow)}));
  await visitorPage.locator('#friend-visit [data-visit-step="right"]').click();
  await visitorPage.waitForFunction(([col,row])=>{const canvas=document.querySelector("#friend-floor");return Number(canvas?.dataset.visitorCol)!==col||Number(canvas?.dataset.visitorRow)!==row;},[visitorBefore.col,visitorBefore.row],{timeout:3000});
  const visitorAfter=await visitorPage.locator("#friend-floor").evaluate(node=>({col:Number(node.dataset.visitorCol),row:Number(node.dataset.visitorRow)}));
  assert.notDeepEqual(visitorAfter,visitorBefore,"friend restaurant visit controls should move the visitor avatar");
  const keyboardDirection=await visitorPage.locator("#friend-floor").evaluate(node=>[["walkableUp","ArrowUp"],["walkableDown","ArrowDown"],["walkableLeft","ArrowLeft"],["walkableRight","ArrowRight"]].find(([name])=>node.dataset[name]==="true")?.[1]);
  assert.ok(keyboardDirection,"friend visit should have a walkable neighboring tile");
  const keyboardBefore=await visitorPage.locator("#friend-floor").evaluate(node=>({col:Number(node.dataset.visitorCol),row:Number(node.dataset.visitorRow)}));
  await visitorPage.keyboard.press(keyboardDirection);
  await visitorPage.waitForFunction(([col,row])=>{const canvas=document.querySelector("#friend-floor");return Number(canvas?.dataset.visitorCol)!==col||Number(canvas?.dataset.visitorRow)!==row;},[keyboardBefore.col,keyboardBefore.row],{timeout:3000});

  await visitorPage.locator("#guestbook-message").fill("Your restaurant looks lovely!");
  await visitorPage.locator("#guestbook-post").click();
  await visitorPage.locator(".guestbook-entry").filter({hasText:"Your restaurant looks lovely!"}).waitFor({state:"visible",timeout:10000});
  const inventoryBeforeGift=await page.evaluate(()=>Number(state.inventory.bread||0));
  await visitorPage.locator("#gift-ingredient").selectOption("bread");
  const visitorBread=await visitorPage.evaluate(()=>Number(state.inventory.bread||0));
  assert.ok(visitorBread>=1,"new visitor account should have starter bread inventory, found "+visitorBread);
  await visitorPage.locator("#gift-quantity").fill("1");
  await visitorPage.locator("#gift-send").click();
  await visitorPage.waitForFunction(()=>{const status=document.querySelector("#account-status")?.textContent||"";return status!=="Guestbook note posted."&&status.length>0;},undefined,{timeout:10000});
  const giftStatus=await visitorPage.locator("#account-status").textContent();
  assert.match(giftStatus,/gift sent/i,"ingredient gift request should succeed: "+giftStatus);
  await page.evaluate(()=>refreshGifts());
  await page.locator("#gift-inbox [data-claim-gift]").waitFor({state:"visible",timeout:10000});
  await page.locator("#gift-inbox [data-claim-gift]").click();
  await page.waitForFunction(()=>document.querySelector("#account-status")?.textContent.includes("Gift claimed"),undefined,{timeout:10000});
  const inventoryAfterGift=await page.evaluate(()=>Number(state.inventory.bread||0));
  assert.equal(inventoryAfterGift,inventoryBeforeGift+1,"claiming a friend gift should add the ingredient to pantry inventory");
  await visitorPage.locator("#friend-visit-close").click();
  assert.equal(await visitorPage.locator("#friend-floor").count(),0,"closing a friend visit should return to the friends list");
  await visitorContext.close();

  assert.deepEqual(pageErrors, [], "the browser should not report uncaught JavaScript errors");

  console.log("Browser tests passed: game startup, seven guest-service milestones, visible keyboard focus, pause/resume, menu pricing, pantry purchases, furniture placement, staff hiring and team-builder quest, furniture moving/selling, restaurant expansion and quest rewards, level-nine and level-ten recipes, quests and guest types, guest arrival, order completion, customer reviews, account registration, cloud sync across browser devices, sign-in, leaderboard ranking, mobile layout, friend requests and live online presence, walkable restaurant visits with keyboard and touch controls, guestbook posts, ingredient gifts, recent visitor activity and return navigation.");
} catch (error) {
  console.error(error);
  console.error(output);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  child.kill("SIGTERM");
}

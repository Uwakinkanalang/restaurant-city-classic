const canvas = document.querySelector("#floor");
const ctx = canvas.getContext("2d");
const WIDTH = 900, HEIGHT = 600, TILE = 62, OX = 78, OY = 48;
let COLS=12,ROWS=8;
const DAY_LENGTH = 120;
const ingredients = [{id:"bread",name:"Bread",emoji:"🍞",price:45},{id:"meat",name:"Meat",emoji:"🥩",price:90},{id:"cheese",name:"Cheese",emoji:"🧀",price:65},{id:"tomato",name:"Tomato",emoji:"🍅",price:35},{id:"lettuce",name:"Lettuce",emoji:"🥬",price:30},{id:"flour",name:"Flour",emoji:"🌾",price:40},{id:"strawberry",name:"Strawberries",emoji:"🍓",price:75},{id:"pasta",name:"Pasta",emoji:"🍝",price:70},{id:"garlic",name:"Garlic",emoji:"🧄",price:25},{id:"basil",name:"Fresh Basil",emoji:"🌿",price:30},{id:"fish",name:"Fresh Fish",emoji:"🐟",price:95},{id:"potato",name:"Potatoes",emoji:"🥔",price:40},{id:"banana",name:"Bananas",emoji:"🍌",price:35},{id:"mango",name:"Mangoes",emoji:"🥭",price:60},{id:"coffee",name:"Coffee Beans",emoji:"☕",price:85},{id:"milk",name:"Fresh Milk",emoji:"🥛",price:55}];
const recipes = [{id:"burger",name:"Classic Burger",emoji:"🍔",price:95,prep:6,cost:22,unlock:1,station:"stove",needs:{bread:1,meat:1,lettuce:1,tomato:1}},{id:"pizza",name:"Cheese Pizza",emoji:"🍕",price:125,prep:9,cost:34,unlock:2,station:"oven",needs:{flour:2,cheese:2,tomato:1}},{id:"salad",name:"Garden Salad",emoji:"🥗",price:75,prep:4,cost:16,unlock:1,station:"counter",needs:{lettuce:2,tomato:1}},{id:"cake",name:"Strawberry Cake",emoji:"🍰",price:110,prep:7,cost:27,unlock:3,station:"oven",needs:{flour:2,strawberry:2}},{id:"pasta",name:"Pasta Primavera",emoji:"🍝",price:145,prep:8,cost:38,unlock:4,station:"stove",needs:{pasta:2,tomato:1,cheese:1,garlic:1,basil:1}},{id:"fishchips",name:"Fish & Chips",emoji:"🐟",price:165,prep:10,cost:48,unlock:5,station:"fryer",needs:{fish:1,potato:2,bread:1}},{id:"smoothie",name:"Mango Banana Smoothie",emoji:"🥭",price:135,prep:5,cost:32,unlock:6,station:"blender",needs:{banana:2,mango:1}},{id:"espresso",name:"City Espresso",emoji:"☕",price:155,prep:4,cost:38,unlock:7,station:"coffeeMachine",needs:{coffee:2,milk:1}},{id:"waffles",name:"Strawberry Waffles",emoji:"🧇",price:175,prep:8,cost:42,unlock:8,station:"oven",needs:{flour:2,milk:1,strawberry:1}},{id:"herbchicken",name:"Herb-Roasted Chicken",emoji:"🍗",price:210,prep:11,cost:58,unlock:9,station:"oven",needs:{meat:2,garlic:1,basil:1,potato:2}},{id:"tropicalbowl",name:"Tropical Fruit Bowl",emoji:"🥭",price:185,prep:6,cost:45,unlock:10,station:"counter",needs:{mango:2,banana:1,strawberry:1,milk:1}}];
const validRecipeIds=new Set(recipes.map(recipe=>recipe.id));
const customerTypes=[{id:"regular",name:"Regular",emoji:"🙂",unlock:1,patience:28,tip:0,rep:1},{id:"foodie",name:"Food critic",emoji:"🍽️",unlock:2,patience:34,tip:18,rep:2},{id:"critic",name:"Restaurant critic",emoji:"🧐",unlock:3,patience:22,tip:35,rep:3},{id:"vip",name:"VIP guest",emoji:"⭐",unlock:4,patience:30,tip:80,rep:5},{id:"family",name:"Family group",emoji:"👨‍👩‍👧",unlock:5,patience:40,tip:20,rep:2},{id:"celebrity",name:"Celebrity guest",emoji:"💎",unlock:6,patience:25,tip:120,rep:6},{id:"blogger",name:"Food blogger",emoji:"📸",unlock:8,patience:32,tip:55,rep:4},{id:"travelcritic",name:"Travel critic",emoji:"✈️",unlock:10,patience:28,tip:160,rep:8}];
const staffRoles = [{id:"cook",name:"Cook",emoji:"👩‍🍳",hire:350,wage:45},{id:"waiter",name:"Waiter",emoji:"🧑‍🍽️",hire:250,wage:30},{id:"cleaner",name:"Cleaner",emoji:"🧹",hire:200,wage:25}];
const validStaffRoles=new Set(staffRoles.map(role=>role.id));
const catalog = [
  ["table", "Dining table", "🪑", 120, "seat", 1],
  ["chair", "Chair", "🪑", 45, "decor", 1],
  ["stove", "Cooktop", "🍳", 260, "kitchen", 1],
  ["oven", "Stone oven", "♨️", 480, "kitchen", 2],
  ["fryer","Deep fryer","🍟",720,"kitchen",5],
  ["blender","Smoothie blender","🥤",620,"kitchen",6],
  ["counter", "Counter", "🧾", 180, "kitchen", 1],
  ["plant", "Potted plant", "🪴", 80, "decor", 1],
  ["lamp", "Floor lamp", "💡", 95, "decor", 1],
  ["sofa", "Cozy sofa", "🛋️", 210, "seat", 2],
  ["rug", "Warm rug", "🟫", 70, "decor", 1],
  ["cake", "Dessert stand", "🍰", 240, "kitchen", 3],
  ["bin", "Waste bin", "🗑️", 35, "decor", 1],
  ["aquarium","Aquarium","🐠",420,"decor",4],
  ["chandelier","Chandelier","✨",550,"decor",5],
  ["piano","Grand piano","🎹",850,"decor",6],
  ["fountain","Garden fountain","⛲",1200,"decor",7],
  ["jukebox","Retro jukebox","🎶",1450,"decor",8],
  ["flowerbed","Flower bed","🌷",1650,"decor",9],
  ["fireplace","Grand fireplace","🔥",2200,"decor",10],
  ["coffeeMachine","Espresso machine","☕",1050,"kitchen",7]
];
const fresh = () => ({
  coins: 1250, rep: 12, level: 1, day: 1, served: 0, earned: 0,
  dayEarned: 0, dayServed: 0, dayDecor: 0, happy: 100,
  name: "The Cozy Spoon", selected: "table", placing: false, paused: false, sellMode:false, moveMode:false, expanded:false,
  staff: [], menu: ["burger","salad"], prices:{burger:95,pizza:125,salad:75,cake:110,pasta:145,fishchips:165,smoothie:135,espresso:155,waffles:175,herbchicken:210,tropicalbowl:185}, achievements:[], reviews:[], inventory:{bread:8,meat:6,cheese:6,tomato:8,lettuce:8,flour:6,strawberry:4,pasta:6,garlic:5,basil:5,fish:4,potato:8,banana:6,mango:4,coffee:6,milk:6},
  things: [["counter",5,0],["stove",7,0],["table",3,3],["chair",2,3],["chair",4,3],["plant",10,1],["plant",1,1]],
  guests: [], clock: 0, goalPaid: false, decorGoalPaid: false,
  contracts:{day:1,progress:{},claimed:[]}, questsClaimed:[]
});
let state;
try {
  const stored = JSON.parse(localStorage.getItem("rc-save") || "{}");
  state = { ...fresh(), ...stored, inventory:{...fresh().inventory,...(stored.inventory||{})}, prices:{...fresh().prices,...(stored.prices||{})}, guests: [] };
  state.questsClaimed=Array.isArray(state.questsClaimed)?state.questsClaimed:[];state.staff=Array.isArray(state.staff)?state.staff:[];state.menu=Array.isArray(state.menu)&&state.menu.length?state.menu:["burger"];state.achievements=Array.isArray(state.achievements)?state.achievements:[];state.reviews=Array.isArray(state.reviews)?state.reviews:[];
  state.contracts={day:state.day,progress:{},claimed:[],...(stored.contracts||{}),progress:{...(stored.contracts?.progress||{})},claimed:Array.isArray(stored.contracts?.claimed)?stored.contracts.claimed:[]};
} catch { state = fresh(); }
state.menu=Array.isArray(state.menu)?state.menu.filter(id=>validRecipeIds.has(id)):["burger","salad"];
if(!state.menu.length)state.menu=["burger"];
for(const recipe of recipes){const price=Number(state.prices?.[recipe.id]);state.prices[recipe.id]=Number.isFinite(price)?Math.min(Math.round(recipe.price*2),Math.max(Math.round(recipe.price*.5),Math.round(price))):recipe.price;}
state.staff=(Array.isArray(state.staff)?state.staff:[]).filter(employee=>employee&&validStaffRoles.has(employee.role)).slice(0,12);
state.reviews=(Array.isArray(state.reviews)?state.reviews:[]).filter(review=>review&&typeof review.text==="string").slice(0,4);
state.expanded=state.expanded===true;
const validFurnitureIds=new Set(catalog.map(entry=>entry[0])),occupiedTiles=new Set(),floorCols=state.expanded?16:12,floorRows=state.expanded?10:8;
state.things=(Array.isArray(state.things)?state.things:fresh().things).filter(thing=>{
  if(!Array.isArray(thing)||thing.length!==3||!validFurnitureIds.has(thing[0])||!Number.isInteger(thing[1])||!Number.isInteger(thing[2])||thing[1]<0||thing[1]>=floorCols||thing[2]<0||thing[2]>=floorRows)return false;
  const key=thing[1]+","+thing[2];if(occupiedTiles.has(key))return false;occupiedTiles.add(key);return true;
}).slice(0,500);
const boundedSaveNumber=(value,fallback,min,max)=>Number.isFinite(Number(value))?Math.min(max,Math.max(min,Math.floor(Number(value)))):fallback;
for(const [field,fallback,min,max] of [["coins",1250,0,2_000_000_000],["rep",12,0,2_000_000_000],["level",1,1,1000],["day",1,1,1_000_000],["served",0,0,2_000_000_000],["earned",0,0,2_000_000_000],["dayEarned",0,0,2_000_000_000],["dayServed",0,0,2_000_000_000],["dayDecor",0,0,2_000_000_000],["happy",100,0,100],["clock",0,0,120]])state[field]=boundedSaveNumber(state[field],fallback,min,max);
state.name=typeof state.name==="string"&&state.name.trim()?state.name.trim().slice(0,40):"The Cozy Spoon";
state.expanded=state.expanded===true;
for(const flag of ["paused","placing","sellMode","moveMode","goalPaid","decorGoalPaid"])state[flag]=state[flag]===true;
const baseInventory=fresh().inventory;
state.inventory=Object.fromEntries(Object.keys(baseInventory).map(key=>[key,boundedSaveNumber(state.inventory?.[key],baseInventory[key],0,10000)]));
state.questsClaimed=state.questsClaimed.filter(id=>typeof id==="string").slice(0,100);
state.achievements=state.achievements.filter(id=>typeof id==="string").slice(0,100);
const item = id => catalog.find(entry => entry[0] === id);
const center = (col,row) => [OX + col*TILE + TILE/2, OY + row*TILE + TILE/2];
const money = amount => "¢" + Math.floor(amount).toLocaleString();
const clamp = (v,min,max) => Math.max(min,Math.min(max,v));
let toastTimer;
let movingFurnitureIndex=-1;
function toast(message) {
  let el = document.querySelector("#game-toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "game-toast";
    Object.assign(el.style, {position:"fixed",left:"50%",bottom:"24px",transform:"translateX(-50%)",zIndex:"20",background:"#3b3028",color:"#fffdf8",padding:"12px 18px",borderRadius:"12px",boxShadow:"0 8px 30px #0003",font:"600 13px DM Sans,sans-serif",opacity:"0",transition:"opacity .2s",pointerEvents:"none",maxWidth:"90vw",textAlign:"center"});
    document.body.append(el);
  }
  el.textContent = message;
  el.style.opacity = "1";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.style.opacity = "0", 2300);
}
function save() {
  const snapshot = { ...state, guests: [] };
  localStorage.setItem("rc-save", JSON.stringify(snapshot));
}
let ISO_W=72, ISO_H=36, ISO_CX=450;const ISO_TOP=92;
function updateFloorGeometry(){ISO_CX=WIDTH/2-(COLS-ROWS)*ISO_W/4;}
if(state.expanded){COLS=16;ROWS=10;ISO_W=60;ISO_H=30;}
updateFloorGeometry();
function isoPoint(col,row){
  return [ISO_CX+(col-row)*ISO_W/2,ISO_TOP+(col+row)*ISO_H/2];
}
function diamond(x,y,fill,stroke="#d0c2aa"){
  ctx.beginPath();ctx.moveTo(x,y-ISO_H/2);ctx.lineTo(x+ISO_W/2,y);ctx.lineTo(x,y+ISO_H/2);ctx.lineTo(x-ISO_W/2,y);ctx.closePath();
  ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();
}
function drawFloor() {
  ctx.clearRect(0,0,WIDTH,HEIGHT);
  const bg=ctx.createLinearGradient(0,0,0,HEIGHT);bg.addColorStop(0,"#f3eadb");bg.addColorStop(1,"#d9c9ae");
  ctx.fillStyle=bg;ctx.fillRect(0,0,WIDTH,HEIGHT);
  ctx.fillStyle="#f8f0e3";ctx.fillRect(0,0,WIDTH,54);
  ctx.fillStyle="#8d7259";ctx.font="800 12px sans-serif";ctx.textAlign="left";ctx.fillText("YOUR RESTAURANT",28,31);
  // Isometric floor tiles.
  for(let sum=0;sum<COLS+ROWS-1;sum++)for(let col=0;col<COLS;col++){
    const row=sum-col;if(row<0||row>=ROWS)continue;
    const [x,y]=isoPoint(col,row);
    diamond(x,y,(col+row)%2?"#e8dcc7":"#eee3d0");
  }
  // Back wall and windows.
  ctx.fillStyle="#d6c3a5";ctx.beginPath();ctx.moveTo(ISO_CX-COLS*ISO_W/2,ISO_TOP);ctx.lineTo(ISO_CX,ISO_TOP-ROWS*ISO_H/2);ctx.lineTo(ISO_CX+ROWS*ISO_W/2,ISO_TOP);ctx.lineTo(ISO_CX+ROWS*ISO_W/2,ISO_TOP+8);ctx.lineTo(ISO_CX,ISO_TOP-ROWS*ISO_H/2+8);ctx.lineTo(ISO_CX-COLS*ISO_W/2,ISO_TOP+8);ctx.closePath();ctx.fill();
  for(const [id,col,row] of state.things.slice().sort((a,b)=>(a[1]+a[2])-(b[1]+b[2]))){
    const [x,y]=isoPoint(col,row),def=item(id);
    ctx.fillStyle="#49372235";ctx.beginPath();ctx.ellipse(x,y+10,23,9,0,0,Math.PI*2);ctx.fill();
    // Small stylized furniture silhouettes under the original emoji-free scene props.
    if(id==="table"||id==="sofa"){
      ctx.fillStyle=id==="table"?"#a66e48":"#829b91";ctx.beginPath();ctx.roundRect(x-21,y-12,42,22,7);ctx.fill();
      ctx.fillStyle=id==="table"?"#d7ad7b":"#b5c6b8";ctx.beginPath();ctx.roundRect(x-18,y-17,36,17,6);ctx.fill();
    }else if(id==="counter"||id==="stove"||id==="oven"||id==="cake"){
      ctx.fillStyle=id==="stove"||id==="oven"?"#64757a":id==="cake"?"#c58d76":"#9b7659";ctx.beginPath();ctx.roundRect(x-20,y-18,40,26,5);ctx.fill();
      ctx.fillStyle="#f5e5cf";ctx.fillRect(x-15,y-15,30,5);
    }else if(id==="plant"){
      ctx.fillStyle="#a66e48";ctx.fillRect(x-9,y-5,18,14);ctx.fillStyle="#5c8b68";ctx.beginPath();ctx.arc(x,y-15,14,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.arc(x-9,y-10,9,0,Math.PI*2);ctx.fill();
    }else{
      ctx.font="30px serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(def?.[2]||"?",x,y-5);
    }
  }
  if(movingFurnitureIndex>=0&&state.things[movingFurnitureIndex]){
    const thing=state.things[movingFurnitureIndex],[x,y]=isoPoint(thing[1],thing[2]);
    ctx.strokeStyle="#d9785d";ctx.lineWidth=3;ctx.setLineDash([5,4]);ctx.beginPath();ctx.ellipse(x,y,30,18,0,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
  }
  for(const guest of state.guests){
    const [x,y]=isoPoint(guest.x,guest.y);
    ctx.fillStyle="#49372235";ctx.beginPath();ctx.ellipse(x,y+10,11,5,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=guest.color;ctx.beginPath();ctx.ellipse(x,y,10,14,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#f0c9a5";ctx.beginPath();ctx.arc(x,y-13,8,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#45352d";ctx.beginPath();ctx.arc(x-2.5,y-14,1,0,Math.PI*2);ctx.arc(x+2.5,y-14,1,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#fff";ctx.font="12px sans-serif";const profile=customerTypes.find(t=>t.id===guest.customerType)||customerTypes[0];ctx.fillText(profile.emoji,x,y-29);ctx.fillText(guest.phase==="waiting"?(recipes.find(r=>r.id===guest.order)?.emoji||"…"):guest.phase==="preparing"?"🍳":guest.phase==="eating"?"♥":"·",x,y-43);
  }
  if(state.placing){
    for(let col=0;col<COLS;col++)for(let row=0;row<ROWS;row++){const [x,y]=isoPoint(col,row);diamond(x,y,"#d9785d18","#d9785d");}
  }
}

let lastGoalKey = "";
function renderGoals() {
  const panel = [...document.querySelectorAll("aside .panel")].find(el => el.textContent.includes("Daily goals"));
  if (!panel) return;
  const goalKey = [state.day,state.dayServed,state.dayDecor,state.goalPaid,state.decorGoalPaid].join(":");
  if (goalKey === lastGoalKey) return;
  lastGoalKey = goalKey;
  panel.innerHTML = '<small>SMALL STEPS, BIG DREAMS</small><h2>Daily goals</h2>' +
    '<p>Serve 5 guests <b>'+Math.min(state.dayServed,5)+'/5</b></p>' +
    '<div style="height:7px;background:#eee5d8;border-radius:9px;overflow:hidden"><div style="height:100%;width:'+Math.min(100,state.dayServed/5*100)+'%;background:#d9785d"></div></div>' +
    '<p>Place 2 decorations <b>'+Math.min(state.dayDecor,2)+'/2</b></p>' +
    '<div style="height:7px;background:#eee5d8;border-radius:9px;overflow:hidden"><div style="height:100%;width:'+Math.min(100,state.dayDecor/2*100)+'%;background:#8caa91"></div></div>' +
    '<p class="muted">'+(state.goalPaid?"✓ Guest goal reward claimed · "+money(250):"Reward: ¢250 for serving 5 guests")+'</p>' +
    '<p class="muted">'+(state.decorGoalPaid?"✓ Decor goal reward claimed · "+money(150):"Reward: ¢150 for placing 2 decorations")+'</p>';
}
const questList=[
 {id:"first-service",title:"A Warm Welcome",description:"Serve 10 guests.",goal:10,reward:500,progress:()=>state.served},
 {id:"decorator",title:"A Place to Call Home",description:"Own 10 decorations.",goal:10,reward:450,progress:()=>state.things.filter(t=>item(t[0])?.[4]==="decor").length},
 {id:"city-known",title:"Word Around Town",description:"Reach 100 reputation.",goal:100,reward:700,progress:()=>state.rep},
 {id:"menu-master",title:"Something for Everyone",description:"Reach restaurant level 4.",goal:4,reward:800,progress:()=>state.level},
 {id:"grand-opening",title:"Room to Grow",description:"Expand your restaurant.",goal:1,reward:1500,progress:()=>state.expanded?1:0},
 {id:"local-legend",title:"A Local Legend",description:"Serve 50 guests.",goal:50,reward:1800,progress:()=>state.served},
 {id:"team-builder",title:"A Full Team",description:"Hire a cook, waiter and cleaner.",goal:3,reward:1200,progress:()=>new Set(state.staff.map(employee=>employee.role)).size},
 {id:"menu-explorer",title:"Menu Explorer",description:"Offer five different dishes.",goal:5,reward:1100,progress:()=>state.menu.length},
 {id:"city-sensation",title:"A City Sensation",description:"Serve 100 guests.",goal:100,reward:3500,progress:()=>state.served},
 {id:"decor-district",title:"The Decor District",description:"Own 20 decorative items.",goal:20,reward:1700,progress:()=>state.things.filter(thing=>item(thing[0])?.[4]==="decor").length},
 {id:"chef-de-table",title:"Chef de Table",description:"Reach restaurant level 9.",goal:9,reward:2600,progress:()=>state.level},
 {id:"tropical-star",title:"A Tropical Star",description:"Reach restaurant level 10.",goal:10,reward:4000,progress:()=>state.level}
];
let lastQuestKey="";
function renderQuests(){
 const target=document.querySelector("#quests");if(!target)return;
 const key=questList.map(q=>q.id+":"+q.progress()+":"+state.questsClaimed.includes(q.id)).join("|");if(key===lastQuestKey)return;lastQuestKey=key;
 target.innerHTML=questList.map(q=>{const progress=Math.min(q.goal,q.progress()),done=progress>=q.goal,claimed=state.questsClaimed.includes(q.id);return '<div class="quest-row"><div><b>'+q.title+'</b><p>'+q.description+'</p><small>'+progress+'/'+q.goal+' · Reward '+money(q.reward)+'</small></div><button data-quest="'+q.id+'" '+(!done||claimed?'disabled':'')+'>'+(claimed?'Claimed':done?'Claim reward':'In progress')+'</button></div>';}).join("");
 target.querySelectorAll("[data-quest]").forEach(button=>button.addEventListener("click",()=>claimQuest(button.dataset.quest)));
}
function claimQuest(id){
 const q=questList.find(x=>x.id===id);if(!q||state.questsClaimed.includes(id)||q.progress()<q.goal)return;
 state.questsClaimed.push(id);state.coins+=q.reward;state.rep+=5;lastQuestKey="";renderStats();save();toast("Quest complete: "+q.title+" · +"+money(q.reward)+" and +5 reputation!");
}
function renderStaff() {
  const panel=document.querySelector("#staff"); if(!panel)return;
  panel.innerHTML=staffRoles.map(role=>{
    const count=staffCount(role.id);
    return '<div class="staff-row"><span>'+role.emoji+' <b>'+role.name+'</b> <small>'+count+' hired · '+money(role.wage)+'/day</small></span><div class="staff-actions">'+(count?'<button data-fire="'+role.id+'">Fire one</button> ':'')+'<button data-hire="'+role.id+'">Hire · '+money(role.hire)+'</button></div></div>';
  }).join("");
  panel.querySelectorAll("[data-hire]").forEach(button=>button.addEventListener("click",()=>hireStaff(button.dataset.hire)));
  panel.querySelectorAll("[data-fire]").forEach(button=>button.addEventListener("click",()=>fireStaff(button.dataset.fire)));
  const roster=document.querySelector("#roster"); if(roster)roster.textContent=state.staff.length?state.staff.map((x,i)=>staffRoles.find(r=>r.id===x.role).emoji+' '+staffRoles.find(r=>r.id===x.role).name+' '+(i+1)).join(" · "):"No employees yet. Hire a cook to prepare meals.";
}
function fireStaff(roleId){
  const index=state.staff.findIndex(x=>x.role===roleId);if(index<0)return;
  const role=staffRoles.find(x=>x.id===roleId);state.staff.splice(index,1);
  renderStaff();renderStats();save();toast("One "+role.name+" has left your team.");
}
function hasStation(recipe){return state.things.some(t=>t[0]===recipe.station);}
function canCook(recipe){return hasStation(recipe)&&Object.entries(recipe.needs).every(([id,qty])=>(state.inventory[id]||0)>=qty);}
function renderPantry(){
  const panel=document.querySelector("#pantry");if(!panel)return;
  panel.innerHTML=ingredients.map(ing=>{const stock=state.inventory[ing.id]||0;return '<div class="pantry-row"><span>'+ing.emoji+' <b>'+ing.name+'</b><small>'+stock+' in stock</small></span><button data-stock="'+ing.id+'">Buy 5 · '+money(ing.price)+'</button></div>';}).join("");
  panel.querySelectorAll("[data-stock]").forEach(btn=>btn.addEventListener("click",()=>buyIngredient(btn.dataset.stock)));
}
function buyIngredient(id){const ing=ingredients.find(x=>x.id===id);if(!ing)return;if(state.coins<ing.price){toast("Not enough coins to restock "+ing.name+".");return;}state.coins-=ing.price;state.inventory[id]=(state.inventory[id]||0)+5;renderPantry();renderStats();save();toast("Restocked 5 "+ing.name+".");}
function consumeIngredients(recipe){for(const [id,qty] of Object.entries(recipe.needs))state.inventory[id]-=qty;renderPantry();renderMenu();}
function renderMenu() {
  const panel=document.querySelector("#menu"); if(!panel)return;
  panel.innerHTML=recipes.map(r=>{const locked=state.level<r.unlock,price=state.prices[r.id]||r.price;return '<div class="recipe-card"><button class="recipe '+(state.menu.includes(r.id)?"active ":"")+(locked?"locked":"")+'" data-recipe="'+r.id+'" '+(locked?"disabled":"")+'><span>'+(locked?"🔒":r.emoji)+'</span><b>'+r.name+'</b><small>'+(locked?"Unlock at level "+r.unlock:money(price)+" · "+money(price-r.cost)+" margin · "+r.prep+"s")+'</small></button>'+(locked?"":'<div class="price-adjust"><button type="button" data-price-down="'+r.id+'" title="Lower price">−</button><small>Set price</small><button type="button" data-price-up="'+r.id+'" title="Raise price">+</button></div>')+'</div>';}).join("");
  panel.querySelectorAll(".recipe").forEach(btn=>{const recipe=recipes.find(r=>r.id===btn.dataset.recipe);if(recipe&&!hasStation(recipe)){btn.classList.add("needs-station");btn.title="Requires "+(item(recipe.station)?.[1]||recipe.station)+".";}else if(recipe&&!canCook(recipe)){btn.classList.add("out-of-stock");btn.title="Out of ingredients";}});
  panel.querySelectorAll("[data-recipe]").forEach(button=>button.addEventListener("click",()=>{const id=button.dataset.recipe;const recipe=recipes.find(r=>r.id===id);if(!recipe||state.level<recipe.unlock){toast("Reach level "+(recipe?.unlock||1)+" to unlock this dish.");return;}if(state.menu.includes(id)){if(state.menu.length===1){toast("Keep at least one dish on the menu.");return;}state.menu=state.menu.filter(x=>x!==id);}else state.menu.push(id);renderMenu();save();}));
  panel.querySelectorAll("[data-price-up],[data-price-down]").forEach(button=>button.addEventListener("click",()=>{const id=button.dataset.priceUp||button.dataset.priceDown,recipe=recipes.find(r=>r.id===id);if(!recipe)return;const delta=button.hasAttribute("data-price-up")?5:-5;state.prices[id]=clamp((state.prices[id]||recipe.price)+delta,Math.max(1,Math.round(recipe.price*.5)),recipe.price*2);renderMenu();save();}));
}
function hireStaff(roleId) {
  const role=staffRoles.find(x=>x.id===roleId);if(!role)return;
  if(state.coins<role.hire){toast("Not enough coins to hire this employee.");return;}
  if(state.staff.length>=12){toast("Your restaurant can employ up to 12 staff members.");return;}
  state.coins-=role.hire;state.staff.push({role:roleId,id:Date.now()+Math.random()});
  renderStaff();renderStats();save();toast("Hired a new "+role.name+"!");
}
function staffCount(role){return state.staff.filter(x=>x.role===role).length;}
let lastReviewKey=null;
function addReview(text,stars){
  state.reviews.unshift({text,stars,day:state.day});state.reviews=state.reviews.slice(0,4);lastReviewKey="";
}
function renderReviews(){
  const panel=document.querySelector("#reviews");if(!panel)return;
  const key=state.reviews.map(r=>r.text+r.stars).join("|");if(key===lastReviewKey)return;lastReviewKey=key;
  panel.innerHTML=state.reviews.length?state.reviews.slice(0,4).map(r=>{const stars=clamp(Math.floor(Number(r.stars)||1),1,5),day=Math.max(1,Math.floor(Number(r.day)||1));return '<div class="review"><span>'+("★".repeat(stars))+'<i>'+("☆".repeat(5-stars))+'</i></span><p>'+escapeHtml(r.text||"A guest enjoyed their visit.")+'</p><small>DAY '+day+'</small></div>';}).join(""):'<p class="muted">Your first customer review will appear here.</p>';
}
const milestones=[{id:"serve10",count:10,title:"Neighborhood Favorite",reward:300},{id:"serve25",count:25,title:"Local Hotspot",reward:650},{id:"serve50",count:50,title:"City Sensation",reward:1400},{id:"serve100",count:100,title:"Restaurant Legend",reward:3000},{id:"serve250",count:250,title:"Regional Favorite",reward:6000},{id:"serve500",count:500,title:"National Favorite",reward:12000},{id:"serve1000",count:1000,title:"World-Class Restaurant",reward:25000}];
const contractDefinitions=[
  {id:"burger",title:"Burger Rush",detail:"Serve 3 Classic Burgers",goal:3,reward:350},
  {id:"salad",title:"Fresh & Green",detail:"Serve 2 Garden Salads",goal:2,reward:300},
  {id:"pizza",title:"Pizza Party",detail:"Serve 2 Cheese Pizzas",goal:2,reward:450},
  {id:"cake",title:"Sweet Success",detail:"Serve 2 Strawberry Cakes",goal:2,reward:400},
  {id:"pasta",title:"Pasta Perfection",detail:"Serve 2 Pasta Primavera dishes",goal:2,reward:500},
  {id:"fishchips",title:"Catch of the Day",detail:"Serve 2 Fish & Chips orders",goal:2,reward:550},
  {id:"smoothie",title:"Tropical Treats",detail:"Serve 2 Mango Banana Smoothies",goal:2,reward:450},
  {id:"revenue",title:"Busy Till",detail:"Earn ¢600 from orders",goal:600,reward:350},
  {id:"vip",title:"Special Guests",detail:"Serve 2 VIP or critic guests",goal:2,reward:500},
  {id:"herbchicken",title:"Sunday Roast",detail:"Serve 2 Herb-Roasted Chicken dishes",goal:2,reward:650},
  {id:"tropicalbowl",title:"Tropical Rush",detail:"Serve 2 Tropical Fruit Bowls",goal:2,reward:600},
  {id:"service",title:"Full House",detail:"Serve 5 guests",goal:5,reward:300}
];
function dailyContracts(){
  if(!state.contracts||state.contracts.day!==state.day)state.contracts={day:state.day,progress:{},claimed:[]};
  const start=(state.day*3)%contractDefinitions.length;
  return [0,1,2].map(offset=>contractDefinitions[(start+offset)%contractDefinitions.length]);
}
let lastContractKey="";
function renderContracts(){
  const panel=document.querySelector("#contracts");if(!panel)return;
  const list=dailyContracts();
  const key=state.day+":"+list.map(q=>q.id+":"+(state.contracts.progress[q.id]||0)+":"+(state.contracts.claimed.includes(q.id)?1:0)).join("|");
  if(key===lastContractKey)return;lastContractKey=key;
  panel.innerHTML=list.map(q=>{
    const progress=Math.min(q.goal,state.contracts.progress[q.id]||0),done=progress>=q.goal,claimed=state.contracts.claimed.includes(q.id);
    return '<div class="contract '+(claimed?"claimed":done?"complete":"")+'"><div class="contract-top"><b>'+q.title+'</b><small>'+(claimed?"REWARDED":done?"COMPLETE":money(q.reward))+'</small></div><p>'+q.detail+'</p><div class="contract-track"><span style="width:'+(progress/q.goal*100)+'%"></span></div><small class="contract-count">'+progress+' / '+q.goal+'</small></div>';
  }).join("");
}
function progressContracts(guest,dish,payment,customer){
  const increments={ [dish.id]:1, revenue:payment, service:1 };
  if(["vip","critic","foodie","celebrity"].includes(customer.id))increments.vip=1;
  for(const q of dailyContracts()){
    const next=Math.min(q.goal,(state.contracts.progress[q.id]||0)+(increments[q.id]||0));
    state.contracts.progress[q.id]=next;
    if(next>=q.goal&&!state.contracts.claimed.includes(q.id)){
      state.contracts.claimed.push(q.id);state.coins+=q.reward;
      toast("Daily contract complete: "+q.title+" · +"+money(q.reward));
    }
  }
  lastContractKey="";
  renderContracts();
}
const guestNames=["Avery","Jordan","Casey","Riley","Morgan","Taylor","Jamie","Cameron","Quinn","Skyler","Alex","Parker","Drew","Rowan","Sage"];
let lastOrderKey=null;
function renderOrders(){
  const panel=document.querySelector("#order-board");if(!panel)return;
  const key=state.guests.map(g=>[g.name,g.order,g.phase,Math.ceil(g.timer),Math.ceil(g.patience)].join(":")).join("|");
  if(key===lastOrderKey)return;lastOrderKey=key;
  if(!state.guests.length){panel.innerHTML='<p class="muted">No guests in service. Your restaurant is ready for customers.</p>';return;}
  const labels={arriving:"Arriving",waiting:"Waiting to order",preparing:"In the kitchen",eating:"Dining",leaving:"Leaving"};
  panel.innerHTML=state.guests.map(g=>{
    const dish=recipes.find(r=>r.id===g.order)||recipes[0],customer=customerTypes.find(t=>t.id===g.customerType)||customerTypes[0];
    return '<div class="order-row"><div><b>'+customer.emoji+" "+g.name+'</b><small>'+dish.emoji+" "+dish.name+'</small></div><span class="order-status">'+(labels[g.phase]||g.phase)+'</span></div>';
  }).join("");
}
let lastAchievementKey="";
function awardMilestones(){
  for(const m of milestones){if(state.served>=m.count&&!state.achievements.includes(m.id)){state.achievements.push(m.id);state.coins+=m.reward;toast("Achievement: "+m.title+" · +"+money(m.reward));}}
}
function renderAchievements(){
  const panel=document.querySelector("#achievements");if(!panel)return;
  const key=milestones.map(m=>state.achievements.includes(m.id)?"1":"0").join("");
  if(key===lastAchievementKey)return;lastAchievementKey=key;
  panel.innerHTML=milestones.map(m=>'<div class="achievement '+(state.achievements.includes(m.id)?"earned":"")+'"><span>'+(state.achievements.includes(m.id)?"🏆":"🔒")+'</span><div><b>'+m.title+'</b><small>Serve '+m.count+' guests · Reward '+money(m.reward)+'</small></div></div>').join("");
}
function renderStats() {
  const values = {
    coins:state.coins.toLocaleString(), rep:state.rep, level:state.level, rating:(Math.min(5,Math.max(1,state.happy/25+Math.min(1,state.rep/100)))).toFixed(1)+" ★",
    served:state.served, waiting:state.guests.filter(g=>g.phase==="waiting").length,
    earned:money(state.dayEarned), happy:state.happy+"%", name:state.name,
    day:"DAY "+state.day, guests:state.guests.length?state.guests.length+" guests in your restaurant":"Waiting for your first guests", "open-status":state.paused?"Ⅱ SERVICE PAUSED":"● OPEN FOR BUSINESS",
    pause:state.paused?"▶ Resume":"Ⅱ Pause", "sell-mode":state.sellMode?"Cancel selling":"Sell furniture", "move-mode":state.moveMode?"Cancel moving":"Move furniture"
  };
  for (const [id,value] of Object.entries(values)) {
    const node=document.getElementById(id); if(node) node.textContent=value;
  }
  renderGoals();renderAchievements();renderExpansion();renderReviews();renderContracts();renderOrders();renderDayMeter();renderQuests();renderDailySpecial();
}
function renderDayMeter(){
  const fill=document.querySelector("#day-progress");if(fill)fill.style.width=Math.min(100,state.clock/DAY_LENGTH*100)+"%";
}
function renderExpansion(){
  const panel=document.querySelector("#expansion-status");if(!panel)return;
  const button=document.querySelector("#expand-restaurant");
  if(state.expanded){panel.textContent="Expanded restaurant · 16 × 10 floor";if(button)button.textContent="Expansion complete";if(button)button.disabled=true;return;}
  panel.textContent=state.level<5?"Unlock at restaurant level 5":"Your next room is ready to unlock.";
  if(button){button.textContent=state.level<5?"Unlock at level 5":"Expand · "+money(3000);button.disabled=state.level<5||state.coins<3000;}
}
function expandRestaurant(){
  if(state.expanded)return;
  if(state.level<5){toast("Reach restaurant level 5 to expand.");return;}
  if(state.coins<3000){toast("You need "+money(3000)+" to expand.");return;}
  state.coins-=3000;state.expanded=true;COLS=16;ROWS=10;ISO_W=60;ISO_H=30;updateFloorGeometry();
  state.things.push(["table",13,4],["chair",12,4],["chair",14,4],["table",14,7],["chair",13,7],["chair",15,7],["plant",15,1]);
  renderExpansion();renderShop();renderStats();drawFloor();save();toast("Restaurant expanded! New seating is ready.");
}
function renderShop() {
  document.querySelector("#shop").innerHTML = catalog.map(def => {
    const locked=state.level<(def[5]||1);
    return '<button class="item '+(state.selected===def[0]?"active ":"")+(locked?"locked":"")+'" data-id="'+def[0]+'" '+(locked?"disabled":"")+'><span>'+(locked?"🔒":def[2])+'</span><b>'+def[1]+'</b><small>'+(locked?"Level "+def[5]:money(def[3]))+'</small></button>';
  }).join("");
  document.querySelectorAll(".item").forEach(button => button.addEventListener("click",()=>{
    const chosen=item(button.dataset.id);if(!chosen||state.level<(chosen[5]||1)){toast("Unlock this item by reaching level "+(chosen?.[5]||1)+".");return;}
    state.selected=button.dataset.id; state.placing=true; renderShop(); drawFloor();
    toast("Selected "+item(state.selected)[1]+". Choose an empty floor tile.");
  }));
}
function finishDay() {
  let wageMessage="";
  const wages=state.staff.reduce((sum,employee)=>sum+(staffRoles.find(r=>r.id===employee.role)?.wage||0),0);
  state.coins-=wages;
  if(state.coins<0){state.coins=0;state.happy=clamp(state.happy-10,0,100);wageMessage=" Staff wages were short; happiness dropped.";}
  else if(wages)wageMessage=" Staff wages paid: "+money(wages)+".";
  state.day++;
  state.contracts={day:state.day,progress:{},claimed:[]};lastContractKey="";
  state.dayEarned=0; state.dayServed=0; state.dayDecor=0;
  state.goalPaid=false; state.decorGoalPaid=false;
  state.happy=clamp(state.happy+5+staffCount("cleaner")*3,0,100);
  toast("A new day begins! Daily goals refreshed."+wageMessage);
  save();
}
function rewardGoals() {
  if(state.dayServed>=5 && !state.goalPaid) {
    state.goalPaid=true; state.coins+=250; toast("Daily guest goal complete! +¢250");
  }
  if(state.dayDecor>=2 && !state.decorGoalPaid) {
    state.decorGoalPaid=true; state.coins+=150; toast("Daily decorating goal complete! +¢150");
  }
}
function moveFurnitureAt(col,row){
  if(col<0||col>=COLS||row<0||row>=ROWS)return;
  if(movingFurnitureIndex<0){
    const index=state.things.findIndex(t=>t[1]===col&&t[2]===row);
    if(index<0){toast("Choose a piece of furniture to move.");return;}
    if(state.guests.some(g=>(g.tableX===col&&g.tableY===row)||(g.seatX===col&&g.seatY===row))){toast("Wait until guests leave before moving occupied furniture.");return;}
    movingFurnitureIndex=index;renderStats();drawFloor();toast("Now choose an empty tile for the furniture.");return;
  }
  if(state.things.some((t,index)=>index!==movingFurnitureIndex&&t[1]===col&&t[2]===row)){toast("That tile is occupied.");return;}
  const thing=state.things[movingFurnitureIndex];if(!thing){movingFurnitureIndex=-1;return;}
  thing[1]=col;thing[2]=row;movingFurnitureIndex=-1;state.moveMode=false;
  renderStats();drawFloor();save();toast("Furniture moved.");
}
function sellAt(col,row){
  const index=state.things.findIndex(t=>t[1]===col&&t[2]===row);
  if(index<0){toast("There is no furniture on that tile.");return;}
  if(state.guests.some(g=>(g.tableX===col&&g.tableY===row)||(g.seatX===col&&g.seatY===row))){toast("Wait until the guests leave before selling this furniture.");return;}
  const [id]=state.things[index],def=item(id);state.things.splice(index,1);
  const refund=Math.floor(def[3]*.5);state.coins+=refund;state.sellMode=false;
  renderShop();renderStats();drawFloor();save();toast("Sold "+def[1]+" for "+money(refund)+".");
}
function place(col,row) {
  if(col<0||col>=COLS||row<0||row>=ROWS) return;
  if(state.things.some(t=>t[1]===col&&t[2]===row)){toast("That tile is occupied.");return;}
  const def=item(state.selected);
  if(!def||state.level<(def[5]||1)) return;
  if(state.coins<def[3]){toast("Not enough coins for that item.");return;}
  state.coins-=def[3]; state.things.push([def[0],col,row]); state.placing=false;
  if(def[4]==="decor"||def[0]==="chair"||def[0]==="rug") state.dayDecor++;
  rewardGoals(); renderShop(); renderStats(); drawFloor(); save();
}
canvas.addEventListener("click",event=>{
  if(!state.placing&&!state.sellMode&&!state.moveMode) return;
  const rect=canvas.getBoundingClientRect();
  const sx=(event.clientX-rect.left)*WIDTH/rect.width;
  const sy=(event.clientY-rect.top)*HEIGHT/rect.height;
  const dx=(sx-ISO_CX)/(ISO_W/2),dy=(sy-ISO_TOP)/(ISO_H/2);
  const col=Math.floor((dx+dy)/2),row=Math.floor((dy-dx)/2);
  if(state.sellMode){sellAt(col,row);return;}
  if(state.moveMode){moveFurnitureAt(col,row);return;}
  place(col,row);
});
document.querySelector("#sell-mode")?.addEventListener("click",()=>{state.sellMode=!state.sellMode;state.placing=false;state.moveMode=false;movingFurnitureIndex=-1;renderStats();drawFloor();toast(state.sellMode?"Click furniture to sell it for half its price.":"Furniture selling cancelled.");});
document.querySelector("#move-mode")?.addEventListener("click",()=>{state.moveMode=!state.moveMode;state.placing=false;state.sellMode=false;movingFurnitureIndex=-1;renderStats();drawFloor();toast(state.moveMode?"Choose furniture, then choose an empty destination tile.":"Furniture moving cancelled.");});
document.querySelector("#pause").addEventListener("click",()=>{
  state.paused=!state.paused; renderStats(); save();
});
document.querySelector("#rename").addEventListener("click",()=>{
  const name=prompt("Restaurant name",state.name);
  if(name?.trim()){state.name=name.trim().slice(0,26);renderStats();save();}
});
document.querySelector("#export-save")?.addEventListener("click",()=>{
  const payload=JSON.stringify({...state,guests:[]},null,2);
  const url=URL.createObjectURL(new Blob([payload],{type:"application/json"}));
  const link=document.createElement("a");link.href=url;link.download="restaurant-city-save.json";link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);toast("Restaurant backup downloaded.");
});
document.querySelector("#import-save-button")?.addEventListener("click",()=>document.querySelector("#import-save")?.click());
document.querySelector("#import-save")?.addEventListener("change",async event=>{
  const file=event.target.files?.[0];if(!file)return;
  try{
    const imported=JSON.parse(await file.text());
    if(!imported||!Array.isArray(imported.things)||!Number.isFinite(Number(imported.coins)))throw new Error("This file is not a valid restaurant backup.");
    state={...fresh(),...imported,inventory:{...fresh().inventory,...(imported.inventory||{})},prices:{...fresh().prices,...(imported.prices||{})},staff:Array.isArray(imported.staff)?imported.staff:[],menu:Array.isArray(imported.menu)&&imported.menu.length?imported.menu:["burger"],achievements:Array.isArray(imported.achievements)?imported.achievements:[],contracts:{day:imported.contracts?.day||imported.day||1,progress:{...(imported.contracts?.progress||{})},claimed:Array.isArray(imported.contracts?.claimed)?imported.contracts.claimed:[]},guests:[],paused:false,placing:false,moveMode:false};
    if(state.expanded){COLS=16;ROWS=10;ISO_W=60;ISO_H=30;}else{COLS=12;ROWS=8;ISO_W=72;ISO_H=36;}
    updateFloorGeometry();renderShop();renderMenu();renderStaff();renderPantry();renderStats();drawFloor();save();toast("Restaurant backup restored.");
  }catch(error){toast(error.message||"Could not restore that backup.");}
  event.target.value="";
});
document.querySelector("#reset").addEventListener("click",()=>{
  if(confirm("Reset all restaurant progress?")){state=fresh();movingFurnitureIndex=-1;lastContractKey="";COLS=12;ROWS=8;ISO_W=72;ISO_H=36;updateFloorGeometry();renderShop();renderMenu();renderStaff();renderPantry();renderStats();drawFloor();save();toast("Your restaurant is ready for a fresh start.");}
});
addEventListener("keydown",event=>{if(event.key==="Escape"&&(state.placing||state.sellMode||state.moveMode||movingFurnitureIndex>=0)){state.placing=false;state.sellMode=false;state.moveMode=false;movingFurnitureIndex=-1;renderShop();renderStats();drawFloor();}});
function availableSeat(table){
  let seats=[];
  if(table[0]==="sofa"){
    seats=[[table[1]-1,table[2]],[table[1]+1,table[2]],[table[1],table[2]-1],[table[1],table[2]+1]]
      .filter(([x,y])=>x>=0&&x<COLS&&y>=0&&y<ROWS&&!state.things.some(t=>t[1]===x&&t[2]===y));
  }else{
    seats=state.things.filter(t=>t[0]==="chair"&&Math.abs(t[1]-table[1])+Math.abs(t[2]-table[2])===1).map(t=>[t[1],t[2]]);
  }
  return seats.find(([x,y])=>!state.guests.some(g=>g.seatX===x&&g.seatY===y));
}
function freeTable() {
  const tables=state.things.filter(t=>["table","sofa"].includes(t[0]));
  return tables.find(table=>availableSeat(table));
}
const colors=["#d98d70","#71918a","#8c82a9","#d1a24f","#8d9c72"];
function findGuestPath(targetX,targetY,startX=0,startY=4){
  const start=[startX,startY],goal=[targetX,targetY],queue=[start],came=new Map(),key=(x,y)=>x+","+y;
  came.set(key(start[0],start[1]),null);
  const blocked=(x,y)=>state.things.some(t=>t[1]===x&&t[2]===y)&&!(x===goal[0]&&y===goal[1]);
  let found=false;
  for(let i=0;i<queue.length;i++){
    const [x,y]=queue[i];if(x===goal[0]&&y===goal[1]){found=true;break;}
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const nx=x+dx,ny=y+dy,k=key(nx,ny);
      if(nx<0||nx>=COLS||ny<0||ny>=ROWS||came.has(k)||blocked(nx,ny))continue;
      came.set(k,[x,y]);queue.push([nx,ny]);
    }
  }
  if(!found)return null;
  const path=[];let current=goal;
  while(current){path.push([current[0]+.5,current[1]+.5]);current=came.get(key(current[0],current[1]));}
  return path.reverse();
}
let lastSpecialKey="";
function dailySpecial(){
 const available=recipes.filter(recipe=>state.menu.includes(recipe.id)&&state.level>=recipe.unlock&&hasStation(recipe));
 return available.length?available[(Math.max(1,state.day)-1)%available.length]:null;
}
function renderDailySpecial(){
 const target=document.querySelector("#daily-special");if(!target)return;
 const recipe=dailySpecial(),key=state.day+":"+(recipe?.id||"none");
 if(key===lastSpecialKey)return;lastSpecialKey=key;
 target.innerHTML=recipe?'<small>⭐ TODAY’S FEATURED DISH</small><b>'+recipe.emoji+' '+recipe.name+'</b><span>Guests are more likely to order this dish. Earn a 25% featured-dish bonus on every serving today.</span>':'<small>⭐ TODAY’S FEATURED DISH</small><b>No special available</b><span>Add a dish to your menu and make sure its kitchen station is installed.</span>';
}
function spawnGuest() {
  const kitchen=state.things.some(t=>item(t[0])?.[4]==="kitchen");
  const table=freeTable();
  const guestLimit=Math.min(14,8+Math.floor(state.level/3));
  if(!kitchen||!table||state.guests.length>=guestLimit) return;
  const seat=availableSeat(table);if(!seat)return;
  const path=findGuestPath(seat[0],seat[1]);if(!path)return;
  const choices=recipes.filter(r=>state.menu.includes(r.id)&&state.level>=r.unlock&&canCook(r));
  if(!choices.length)return;
  const featured=dailySpecial();const order=featured&&choices.some(recipe=>recipe.id===featured.id)&&Math.random()<0.4?featured:(choices[Math.floor(Math.random()*choices.length)]||recipes[0]);
  const availableCustomers=customerTypes.filter(type=>state.level>=type.unlock);
  const customer=availableCustomers[Math.floor(Math.random()*availableCustomers.length)]||customerTypes[0];
  state.guests.push({
    name:guestNames[Math.floor(Math.random()*guestNames.length)],
    x:-0.8,y:4.6,targetX:seat[0]+0.5,targetY:seat[1]+0.5,
    tableX:table[1],tableY:table[2],seatX:seat[0],seatY:seat[1],path,pathIndex:0,phase:"arriving",timer:0,order:order.id,customerType:customer.id,
    patience:customer.patience+(staffCount("waiter")?10:0),color:colors[Math.floor(Math.random()*colors.length)]
  });
}
function sendGuestAway(guest,completed=false){
  guest.phase="leaving";guest.completed=completed;guest.targetX=-1;guest.targetY=4.6;
  const sx=clamp(Math.floor(guest.x),0,COLS-1),sy=clamp(Math.floor(guest.y),0,ROWS-1);
  guest.path=findGuestPath(0,4,sx,sy);guest.pathIndex=0;
}
function moveGuest(guest,dt) {
  const step=2.1*dt;
  if((guest.phase==="arriving"||guest.phase==="leaving")&&Array.isArray(guest.path)){
    const waypoint=guest.path[guest.pathIndex];
    if(!waypoint)return true;
    const dx=waypoint[0]-guest.x,dy=waypoint[1]-guest.y,distance=Math.hypot(dx,dy);
    if(distance<=step){guest.x=waypoint[0];guest.y=waypoint[1];guest.pathIndex++;if(guest.pathIndex>=guest.path.length){if(guest.phase==="leaving"){guest.path=null;return false;}return true;}return false;}
    guest.x+=dx/distance*step;guest.y+=dy/distance*step;return false;
  }
  const dx=guest.targetX-guest.x,dy=guest.targetY-guest.y,distance=Math.hypot(dx,dy);
  if(distance<=step){guest.x=guest.targetX;guest.y=guest.targetY;return true;}
  guest.x+=dx/distance*step;guest.y+=dy/distance*step;return false;
}
function serveGuest(guest,index) {
  const dish=recipes.find(r=>r.id===guest.order)||recipes[0];
  const customer=customerTypes.find(x=>x.id===guest.customerType)||customerTypes[0];
  const menuPrice=state.prices[dish.id]||dish.price;
  const featured=dailySpecial()?.id===dish.id;const featuredBonus=featured?Math.round(menuPrice*.25):0;const payment=menuPrice+customer.tip+featuredBonus;
  state.coins+=payment;state.earned+=payment;state.dayEarned+=payment;
  state.served++;state.dayServed++;state.rep+=customer.rep;awardMilestones();
  progressContracts(guest,dish,payment,customer);
  state.happy=clamp(state.happy+2+(featured?3:0)+(["vip","celebrity"].includes(customer.id)?2:0)+(menuPrice<dish.price*.8?1:0)-(menuPrice>dish.price*1.5?4:0),0,100);
  const stars=clamp((state.happy>=80?5:state.happy>=55?4:state.happy>=30?3:2)-(menuPrice>dish.price*1.5?1:0),1,5);
  addReview(featured?"The featured "+dish.name+" was a wonderful choice!":menuPrice>dish.price*1.5?"Good food, but the price felt a little high.":customer.id==="critic"?"A thoughtful meal. "+dish.name+" deserves attention.":["vip","celebrity"].includes(customer.id)?"Wonderful service and a lovely "+dish.name+".": "Enjoyed the "+dish.name+". I will visit again!",stars);
  state.guests.splice(index,1);renderMenu();
  if(state.served%8===0){state.level++;state.coins+=100;const unlocked=recipes.filter(r=>r.unlock===state.level).map(r=>r.name);toast("Level up! Restaurant level "+state.level+" · +¢100"+(unlocked.length?" · Unlocked: "+unlocked.join(", "):""));renderMenu();}
  rewardGoals();
}
let lastFrame=performance.now(),saveClock=0,spawnClock=0;
function gameLoop(now) {
  const dt=Math.min(.05,(now-lastFrame)/1000);lastFrame=now;
  if(!state.paused){
    state.clock+=dt;spawnClock+=dt;saveClock+=dt;
    const spawnInterval=Math.max(3.8,6.5-state.rep/100-state.level*.08);
    if(spawnClock>=spawnInterval){spawnClock=0;spawnGuest();}
    for(let i=state.guests.length-1;i>=0;i--){
      const guest=state.guests[i];
      if(guest.phase==="arriving"){
        if(moveGuest(guest,dt)){guest.phase="waiting";guest.timer=2.5;}
      }else if(guest.phase==="waiting"){
        guest.timer-=dt;guest.patience-=dt;
        if(guest.timer<=0){
          const dish=recipes.find(r=>r.id===guest.order)||recipes[0];
          if(!canCook(dish)){sendGuestAway(guest);state.happy=clamp(state.happy-5,0,100);addReview("The kitchen ran out of ingredients for my order.",2);}
          else {consumeIngredients(dish);guest.phase="preparing";guest.timer=dish.prep/(1+staffCount("cook")*.35);}
        }
        if(guest.patience<=0){state.happy=clamp(state.happy-8,0,100);addReview("The wait was too long. I left without ordering.",2);sendGuestAway(guest);}
      }else if(guest.phase==="preparing"){
        guest.timer-=dt;guest.patience-=dt*.6;
        if(guest.patience<=0){state.happy=clamp(state.happy-8,0,100);sendGuestAway(guest);}
        else if(guest.timer<=0){guest.phase="eating";guest.timer=5+Math.random()*3;}
      }else if(guest.phase==="eating"){
        guest.timer-=dt;
        if(guest.timer<=0){sendGuestAway(guest,true);}
      }else if(guest.phase==="leaving"){
        if(moveGuest(guest,dt)){
          if(guest.completed){serveGuest(guest,i);}
          else state.guests.splice(i,1);
        }
      }
    }
    if(state.clock>=DAY_LENGTH){state.clock=0;finishDay();}
    if(saveClock>=5){saveClock=0;save();}
  }
  drawFloor();renderStats();requestAnimationFrame(gameLoop);
}
renderShop();renderMenu();renderStaff();renderPantry();renderStats();drawFloor();
document.querySelector("#expand-restaurant")?.addEventListener("click",expandRestaurant);
requestAnimationFrame(gameLoop);
addEventListener("beforeunload",save);


// Cloud account and cross-device save support.
let cloudPlayer=null, cloudSaveTimer=null, cloudBusy=false, cloudDirty=false, cloudInFlight=null, cloudVersion=null, cloudRetryCount=0, cloudConflict=false;
const accountStatus=document.querySelector("#account-status");
function accountMessage(message){if(accountStatus)accountStatus.textContent=message;}
async function api(path,options={}) {
  const response=await fetch(path,{...options,headers:{"content-type":"application/json",...(options.headers||{})},credentials:"same-origin"});
  const data=await response.json().catch(()=>({error:"Unexpected server response."}));
  if(!response.ok)throw new Error(data.error||"Request failed.");
  return data;
}
function showAccount(){
  const form=document.querySelector("#account-form"),signed=document.querySelector("#account-signed-in");
  if(form)form.hidden=!!cloudPlayer;if(signed)signed.hidden=!cloudPlayer;
  const name=document.querySelector("#account-player");if(name&&cloudPlayer)name.textContent="Signed in as "+cloudPlayer.username;
  if(cloudPlayer)accountMessage("Cloud save is connected. Your progress syncs automatically.");
}
async function cloudSave(){
  if(!cloudPlayer||cloudConflict)return;
  if(cloudBusy){
    cloudDirty=true;
    if(cloudInFlight)await cloudInFlight;
    if(cloudDirty&&cloudPlayer&&!cloudConflict){clearTimeout(cloudSaveTimer);return cloudSave();}
    return;
  }
  cloudBusy=true;cloudDirty=false;
  const snapshot=JSON.stringify({...state,guests:[]});
  const operation=(async()=>{
    try{
      const data=await api("/api/save",{method:"PUT",body:JSON.stringify({save:JSON.parse(snapshot),version:cloudVersion})});
      cloudVersion=data.version;cloudRetryCount=0;
      accountMessage("Cloud save synced · "+new Date().toLocaleTimeString());
    }catch(error){
      if(error.message.includes("another device")){
        cloudDirty=false;cloudConflict=true;
        accountMessage("Cloud save paused because another device has newer progress. Load the latest cloud save before syncing again.");
      }else{
        cloudDirty=true;cloudRetryCount++;
        accountMessage("Cloud save will retry automatically: "+error.message);
      }
    }finally{
      cloudBusy=false;cloudInFlight=null;
      if(cloudDirty&&cloudPlayer&&!cloudConflict){
        const delay=Math.min(30000,1000*Math.pow(2,Math.min(cloudRetryCount,5)));
        clearTimeout(cloudSaveTimer);cloudSaveTimer=setTimeout(cloudSave,delay);
      }
    }
  })();
  cloudInFlight=operation;
  return operation;
}
const localSave=save;
save=function(){
  localSave();
  if(cloudPlayer&&!cloudConflict){cloudDirty=true;clearTimeout(cloudSaveTimer);cloudSaveTimer=setTimeout(cloudSave,900);}
};
async function loadCloudSave(askBeforeReplace=true){
  const data=await api("/api/save");cloudVersion=data.version;
  if(!data.save){cloudConflict=false;cloudRetryCount=0;accountMessage("No cloud save yet. Your current restaurant will be uploaded.");await cloudSave();return true;}
  if(askBeforeReplace&&!confirm("Load your cloud restaurant? This replaces the current browser save."))return false;
  cloudConflict=false;cloudRetryCount=0;
  const imported=data.save;
  state={...fresh(),...imported,inventory:{...fresh().inventory,...(imported.inventory||{})},prices:{...fresh().prices,...(imported.prices||{})},staff:Array.isArray(imported.staff)?imported.staff:[],menu:Array.isArray(imported.menu)&&imported.menu.length?imported.menu:["burger"],achievements:Array.isArray(imported.achievements)?imported.achievements:[],reviews:Array.isArray(imported.reviews)?imported.reviews:[],contracts:{day:imported.contracts?.day||imported.day||1,progress:{...(imported.contracts?.progress||{})},claimed:Array.isArray(imported.contracts?.claimed)?imported.contracts.claimed:[]},guests:[],paused:false,placing:false,moveMode:false};
  if(state.expanded){COLS=16;ROWS=10;ISO_W=60;ISO_H=30;}else{COLS=12;ROWS=8;ISO_W=72;ISO_H=36;}
  updateFloorGeometry();movingFurnitureIndex=-1;renderShop();renderMenu();renderStaff();renderPantry();renderStats();drawFloor();localSave();accountMessage("Cloud restaurant loaded successfully.");return true;
}
async function accountAction(mode){
  const email=document.querySelector("#account-email")?.value||"",password=document.querySelector("#account-password")?.value||"",username=document.querySelector("#account-username")?.value||"";
  try{
    accountMessage(mode==="login"?"Signing in…":"Creating your account…");
    const data=await api("/api/"+(mode==="login"?"login":"register"),{method:"POST",body:JSON.stringify({email,password,username})});
    cloudPlayer=data.player;showAccount();
    const remote=await api("/api/save");cloudVersion=remote.version;
    if(remote.save){
      if(confirm("A cloud restaurant already exists. Load it now? This replaces the restaurant saved in this browser.")){
        await loadCloudSave(false);
      }else if(confirm("Keep this browser's restaurant and replace the cloud restaurant with it? This permanently overwrites the cloud copy.")){
        await cloudSave();
      }else{
        accountMessage("Cloud restaurant kept unchanged. Your browser save remains local until you choose what to sync.");
      }
    }else await cloudSave();
    refreshLeaderboard();refreshFriends();refreshGifts();refreshRecentVisits();
  }catch(error){accountMessage(error.message);}
}
document.querySelector("#account-discord")?.addEventListener("click",()=>{location.href="/api/discord/start";});
document.querySelector("#account-discord-link")?.addEventListener("click",()=>{location.href="/api/discord/start";});
document.querySelector("#account-login")?.addEventListener("click",()=>accountAction("login"));
document.querySelector("#account-register")?.addEventListener("click",()=>accountAction("register"));
document.querySelector("#cloud-load")?.addEventListener("click",()=>loadCloudSave().catch(e=>accountMessage(e.message)));
document.querySelector("#account-logout")?.addEventListener("click",async()=>{try{await api("/api/logout",{method:"POST",body:"{}"});cloudPlayer=null;cloudVersion=null;showAccount();accountMessage("Signed out. This browser still keeps its local save.");refreshFriends();refreshGifts();refreshRecentVisits();}catch(e){accountMessage(e.message);}});
async function refreshDiscordCommunity(){const target=document.querySelector("#discord-members");if(!target)return;target.textContent="Loading Barracks members…";try{const data=await api("/api/discord/community");target.innerHTML=data.members.length?'<b>Barracks members on Restaurant City</b>'+data.members.map(member=>'<div class="friend-card"><strong>'+escapeHtml(member.discord_username||member.username)+'</strong><span>'+escapeHtml(member.restaurant_name||"Restaurant")+' · Level '+Number(member.level||1)+'</span><br><button data-discord-friend="'+Number(member.id)+'">Add in-game friend</button></div>').join(""):'<p class="muted">No linked Barracks members found yet. Invite your friends to link Discord and join the game.</p>';}catch(error){target.textContent=error.message;}}
document.querySelector("#discord-community")?.addEventListener("click",refreshDiscordCommunity);
document.querySelector("#discord-members")?.addEventListener("click",async event=>{const button=event.target.closest("[data-discord-friend]");if(!button)return;try{const data=await api("/api/discord/community"),match=data.members.find(item=>Number(item.id)===Number(button.dataset.discordFriend));if(!match)return;const result=await api("/api/friends/request",{method:"POST",body:JSON.stringify({username:match.username})});accountMessage(result.message);refreshFriends();}catch(error){accountMessage(error.message);}});
const discordResult=new URLSearchParams(location.search).get("discord");if(discordResult==="connected"){accountMessage("Discord connected successfully. Your Barracks identity is linked.");history.replaceState({}, "", "/");}else if(discordResult==="already-linked"){accountMessage("That Discord account is already linked to another restaurant account.");history.replaceState({}, "", "/");}else if(discordResult==="error"){accountMessage("Discord sign-in could not be completed. Please try again.");history.replaceState({}, "", "/");}

async function refreshLeaderboard(){
  const target=document.querySelector("#leaderboard");if(!target)return;
  try{const data=await api("/api/leaderboard");target.innerHTML=data.players.length?data.players.map((p,i)=>'<div class="leader-row"><b>#'+(i+1)+' '+escapeHtml(p.username)+'</b><span>Lv. '+Number(p.level)+' · '+escapeHtml(p.restaurant_name)+'</span><small>'+Number(p.reputation).toLocaleString()+' reputation</small></div>').join(""):'<p class="muted">No restaurants ranked yet. Be the first!</p>';}
  catch{target.textContent="Leaderboard is temporarily unavailable.";}
}
function escapeHtml(value){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
(async()=>{
  try{const data=await api("/api/me");cloudPlayer=data.player;showAccount();
if(cloudPlayer){refreshFriends();refreshGifts();refreshRecentVisits();}if(cloudPlayer){const remote=await api("/api/save");cloudVersion=remote.version;if(remote.save){const local=JSON.parse(localStorage.getItem("rc-save")||"null");if(!local||!local.things||confirm("A cloud save is available. Load it into this browser?"))await loadCloudSave();}}}
  catch(error){accountMessage("Cloud connection unavailable: "+error.message);}
  refreshLeaderboard();
})();



let friendVisitScene=null;
function drawFriendFloor(things,expanded){
 const canvas=document.querySelector("#friend-floor");if(!canvas)return;
 const ctx=canvas.getContext("2d"),w=canvas.width,h=canvas.height,cols=expanded?16:12,rows=expanded?10:8,tw=expanded?34:42,th=expanded?18:22,cx=w/2-(cols-rows)*tw/4,top=62;
 ctx.clearRect(0,0,w,h);const bg=ctx.createLinearGradient(0,0,0,h);bg.addColorStop(0,"#f5ecdf");bg.addColorStop(1,"#e1d0b8");ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 const point=(c,r)=>[cx+(c-r)*tw/2,top+(c+r)*th/2];
 for(let sum=0;sum<cols+rows-1;sum++)for(let c=0;c<cols;c++){const r=sum-c;if(r<0||r>=rows)continue;const [x,y]=point(c,r);ctx.beginPath();ctx.moveTo(x,y-th/2);ctx.lineTo(x+tw/2,y);ctx.lineTo(x,y+th/2);ctx.lineTo(x-tw/2,y);ctx.closePath();ctx.fillStyle=(c+r)%2?"#e3d4bd":"#eee2d0";ctx.fill();ctx.strokeStyle="#d3c2a9";ctx.stroke();}
 ctx.fillStyle="#d6c3a5";ctx.beginPath();ctx.moveTo(cx-cols*tw/4,top);ctx.lineTo(cx,top-rows*th/2);ctx.lineTo(cx+rows*tw/4,top);ctx.lineTo(cx+rows*tw/4,top+7);ctx.lineTo(cx,top-rows*th/2+7);ctx.lineTo(cx-cols*tw/4,top+7);ctx.closePath();ctx.fill();
 const blocked=new Set();
 for(const [id,c,r] of things){if(c<0||r<0||c>=cols||r>=rows)continue;blocked.add(c+","+r);const [x,y]=point(c,r),def=catalog.find(item=>item[0]===id);
  ctx.fillStyle="#6d574233";ctx.beginPath();ctx.ellipse(x,y+7,tw*.25,th*.25,0,0,Math.PI*2);ctx.fill();
  if(id==="table"||id==="sofa"){ctx.fillStyle=id==="table"?"#a66e48":"#829b91";ctx.beginPath();ctx.roundRect(x-tw*.31,y-11,tw*.62,20,6);ctx.fill();ctx.fillStyle=id==="table"?"#d7ad7b":"#b5c6b8";ctx.beginPath();ctx.roundRect(x-tw*.27,y-15,tw*.54,15,5);ctx.fill();}
  else if(["counter","stove","oven","fryer","blender"].includes(id)){ctx.fillStyle=id==="stove"||id==="oven"||id==="fryer"?"#64757a":"#9b7659";ctx.beginPath();ctx.roundRect(x-tw*.29,y-17,tw*.58,24,4);ctx.fill();ctx.fillStyle="#f5e5cf";ctx.fillRect(x-tw*.2,y-14,tw*.4,4);}
  else if(id==="plant"){ctx.fillStyle="#a66e48";ctx.fillRect(x-8,y-5,16,13);ctx.fillStyle="#5c8b68";ctx.beginPath();ctx.arc(x,y-15,13,0,Math.PI*2);ctx.fill();}
  else{ctx.font="22px serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(def?.[2]||"•",x,y-5);}
 }
 if(friendVisitScene){const [x,y]=point(friendVisitScene.col,friendVisitScene.row);ctx.fillStyle="#49372235";ctx.beginPath();ctx.ellipse(x,y+9,11,5,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#547d9b";ctx.beginPath();ctx.ellipse(x,y,10,14,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#f0c9a5";ctx.beginPath();ctx.arc(x,y-13,8,0,Math.PI*2);ctx.fill();ctx.fillStyle="#45352d";ctx.beginPath();ctx.arc(x-2.5,y-14,1,0,Math.PI*2);ctx.arc(x+2.5,y-14,1,0,Math.PI*2);ctx.fill();ctx.font="11px sans-serif";ctx.textAlign="center";ctx.fillStyle="#fff";ctx.fillText("YOU",x,y-28);}
 canvas.dataset.cols=String(cols);canvas.dataset.rows=String(rows);canvas.dataset.tw=String(tw);canvas.dataset.th=String(th);canvas.dataset.cx=String(cx);canvas.dataset.top=String(top);canvas.dataset.visitorCol=String(friendVisitScene?.col??"");canvas.dataset.visitorRow=String(friendVisitScene?.row??"");const occupied=new Set(things.map(t=>t[1]+","+t[2]));for(const [name,dc,dr] of [["Up",0,-1],["Down",0,1],["Left",-1,0],["Right",1,0]])canvas.dataset["walkable"+name]=String(!!friendVisitScene&&friendVisitScene.col+dc>=0&&friendVisitScene.row+dr>=0&&friendVisitScene.col+dc<cols&&friendVisitScene.row+dr<rows&&!occupied.has((friendVisitScene.col+dc)+","+(friendVisitScene.row+dr)));
}
function moveFriendVisitor(targetCol,targetRow){
 if(!friendVisitScene)return;
 const movementToken=(friendVisitScene.movementToken||0)+1;friendVisitScene.movementToken=movementToken;
 const cols=friendVisitScene.expanded?16:12,rows=friendVisitScene.expanded?10:8,blocked=new Set(friendVisitScene.things.map(t=>t[1]+","+t[2]));
 const start=friendVisitScene.col+","+friendVisitScene.row,target=targetCol+","+targetRow;
 if(targetCol<0||targetRow<0||targetCol>=cols||targetRow>=rows||blocked.has(target))return;
 const queue=[[friendVisitScene.col,friendVisitScene.row]],previous=new Map([[start,null]]);let found=false;
 for(let i=0;i<queue.length&&!found;i++){const [c,r]=queue[i];if(c===targetCol&&r===targetRow){found=true;break;}for(const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1]]){const nc=c+dc,nr=r+dr,key=nc+","+nr;if(nc<0||nr<0||nc>=cols||nr>=rows||blocked.has(key)||previous.has(key))continue;previous.set(key,c+","+r);queue.push([nc,nr]);}}
 if(!found)return;let key=target,path=[];while(key!==start){const [c,r]=key.split(",").map(Number);path.unshift([c,r]);key=previous.get(key);}
 if(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches){friendVisitScene.col=targetCol;friendVisitScene.row=targetRow;drawFriendFloor(friendVisitScene.things,friendVisitScene.expanded);return;}
 const step=()=>{if(!friendVisitScene||friendVisitScene.movementToken!==movementToken)return;if(!path.length){drawFriendFloor(friendVisitScene.things,friendVisitScene.expanded);return;}[friendVisitScene.col,friendVisitScene.row]=path.shift();drawFriendFloor(friendVisitScene.things,friendVisitScene.expanded);setTimeout(step,115);};step();
}
document.addEventListener("keydown",event=>{
 if(!friendVisitScene||/^(INPUT|TEXTAREA|SELECT)$/.test(event.target?.tagName))return;
 const directions={ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1],ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0]},move=directions[event.key];if(!move)return;event.preventDefault();moveFriendVisitor(friendVisitScene.col+move[0],friendVisitScene.row+move[1]);
});
document.querySelector("#friend-visit")?.addEventListener("click",event=>{
 if(event.target.closest("#friend-visit-close")){friendVisitScene=null;document.querySelector("#friend-visit").innerHTML="";return;}
 const button=event.target.closest("[data-visit-step]");if(button&&friendVisitScene){const moves={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]},d=moves[button.dataset.visitStep];moveFriendVisitor(friendVisitScene.col+d[0],friendVisitScene.row+d[1]);return;}
 const canvas=event.target.closest("#friend-floor");if(canvas&&friendVisitScene){const rect=canvas.getBoundingClientRect(),x=(event.clientX-rect.left)*canvas.width/rect.width,y=(event.clientY-rect.top)*canvas.height/rect.height,cols=Number(canvas.dataset.cols),rows=Number(canvas.dataset.rows),tw=Number(canvas.dataset.tw),th=Number(canvas.dataset.th),cx=Number(canvas.dataset.cx),top=Number(canvas.dataset.top);let nearest=null,distance=Infinity;for(let c=0;c<cols;c++)for(let r=0;r<rows;r++){const px=cx+(c-r)*tw/2,py=top+(c+r)*th/2,d=(px-x)**2+(py-y)**2;if(d<distance){distance=d;nearest=[c,r];}}if(nearest)moveFriendVisitor(...nearest);}
});

function renderGuestbookEntries(entries){return entries.length?entries.map(entry=>'<div class="guestbook-entry"><b>'+escapeHtml(entry.username)+'</b><p>'+escapeHtml(entry.message)+'</p><small>'+new Date(entry.created_at).toLocaleDateString()+'</small></div>').join(""):'<p class="muted">No guestbook notes yet. Be the first to leave one.</p>';}
async function refreshFriends(){
  const target=document.querySelector("#friends");if(!target)return;
  if(!cloudPlayer){target.innerHTML='<p class="muted">Sign in to build your restaurant circle.</p>';return;}
  try{
    const data=await api("/api/friends");
    const incoming=data.incoming.map(f=>'<div class="friend-card"><strong>↙ '+escapeHtml(f.username)+'</strong><span>Sent you a friend request</span><br><button data-accept-friend="'+Number(f.id)+'">Accept</button></div>').join("");
    const friends=data.friends.map(f=>'<div class="friend-card"><strong>♟ '+escapeHtml(f.username)+'</strong><span>'+escapeHtml(f.restaurant_name||"Restaurant")+' · Level '+Number(f.level||1)+' · '+Number(f.reputation||0)+' reputation</span><small class="presence '+(f.online?"online":"offline")+'">'+(f.online?"● Online now":"● Offline")+'</small><br><button data-visit-friend="'+Number(f.id)+'">Visit restaurant</button></div>').join("");
    const outgoing=data.outgoing.map(f=>'<div class="friend-card"><strong>→ '+escapeHtml(f.username)+'</strong><span>Request pending</span></div>').join("");
    target.innerHTML=(incoming||"")+(friends||"")+(outgoing||"")||'<p class="muted">No friends yet. Add a player by username to get started.</p>';
  }catch(error){target.textContent=error.message;}
}
document.querySelector("#friend-add-button")?.addEventListener("click",async()=>{
  const input=document.querySelector("#friend-username"),username=input?.value.trim();if(!username)return;
  try{const result=await api("/api/friends/request",{method:"POST",body:JSON.stringify({username})});accountMessage(result.message);input.value="";refreshFriends();}
  catch(error){accountMessage(error.message);}
});
document.querySelector("#friends")?.addEventListener("click",async event=>{
  const accept=event.target.closest("[data-accept-friend]"),visit=event.target.closest("[data-visit-friend]");
  if(accept){try{const result=await api("/api/friends/accept",{method:"POST",body:JSON.stringify({id:Number(accept.dataset.acceptFriend)})});accountMessage(result.message);refreshFriends();}catch(error){accountMessage(error.message);}}
  if(visit){try{
    const ownerId=Number(visit.dataset.visitFriend),data=await api("/api/visit/"+ownerId),r=data.restaurant,box=document.querySelector("#friend-visit"),guestbook=await api("/api/guestbook/"+ownerId);
    const counts={};for(const t of r.things||[])counts[t[0]]=(counts[t[0]]||0)+1;
    const labels=Object.entries(counts).map(([id,count])=>{const def=catalog.find(x=>x[0]===id);return '<span class="visit-item">'+escapeHtml(def?.[2]||"🏠")+' '+escapeHtml(def?.[1]||id)+' ×'+count+'</span>';}).join("");
    friendVisitScene={ownerId,things:r.things||[],expanded:!!r.expanded,col:0,row:0};const visitCols=r.expanded?16:12,visitRows=r.expanded?10:8;for(let row=0;row<visitRows;row++){for(let col=0;col<visitCols;col++){if(!friendVisitScene.things.some(t=>t[1]===col&&t[2]===row)){friendVisitScene.col=col;friendVisitScene.row=row;row=visitRows;break;}}}box.innerHTML='<div class="visit-heading"><b>'+escapeHtml(r.name)+'</b><button type="button" id="friend-visit-close">Close visit</button></div><p class="muted">Owned by '+escapeHtml(r.owner)+' · Level '+Number(r.level)+'</p><p>⭐ '+Number(r.reputation)+' reputation · '+Number(r.things?.length||0)+' furniture pieces</p><p class="visit-hint">Walk around their restaurant with WASD / arrow keys, tap the arrows, or select a floor tile.</p><canvas id="friend-floor" width="600" height="390" aria-label="Interactive friend restaurant floor. Use arrow keys or WASD to walk."></canvas><div class="visit-controls"><button type="button" data-visit-step="up" aria-label="Walk up">↑</button><div><button type="button" data-visit-step="left" aria-label="Walk left">←</button><button type="button" data-visit-step="down" aria-label="Walk down">↓</button><button type="button" data-visit-step="right" aria-label="Walk right">→</button></div></div><div class="visit-items">'+(labels||'<span class="muted">This restaurant is still being decorated.</span>')+'</div><div class="gift-send"><b>Send an ingredient gift</b><select id="gift-ingredient">'+ingredients.map(item=>'<option value="'+item.id+'">'+item.emoji+' '+item.name+'</option>').join("")+'</select><input id="gift-quantity" type="number" min="1" max="5" value="2"><button id="gift-send" data-owner="'+ownerId+'">Send gift</button></div><div class="guestbook"><b>Guestbook</b><div id="guestbook-entries">'+renderGuestbookEntries(guestbook.entries)+'</div><textarea id="guestbook-message" maxlength="180" placeholder="Leave a kind note for the owner…"></textarea><button id="guestbook-post" data-owner="'+ownerId+'">Post guestbook note</button></div>';drawFriendFloor(r.things||[],!!r.expanded);
  }catch(error){accountMessage(error.message);}}
});
if(cloudPlayer){refreshFriends();refreshRecentVisits();}
setInterval(()=>{if(cloudPlayer){refreshFriends();refreshRecentVisits();refreshGifts();}},30000);

async function refreshRecentVisits(){
 const target=document.querySelector("#recent-visits");if(!target)return;
 if(!cloudPlayer){target.innerHTML="";return;}
 try{const data=await api("/api/visits");target.innerHTML='<b>Recent visitors</b>'+(data.visits.length?data.visits.map(visit=>'<div class="recent-visit"><span>'+escapeHtml(visit.username)+'</span><small>'+new Date(visit.visited_at).toLocaleString()+'</small></div>').join(""):'<p class="muted">No visitors yet. Invite a friend to explore your restaurant.</p>');}
 catch(error){target.textContent=error.message;}
}
async function refreshGifts(){
 const target=document.querySelector("#gift-inbox");if(!target)return;
 if(!cloudPlayer){target.innerHTML="";return;}
 try{const data=await api("/api/gifts");target.innerHTML=data.gifts.length?'<b>Gift box</b>'+data.gifts.map(gift=>{const item=ingredients.find(x=>x.id===gift.ingredient_id);return '<div class="gift-row"><span>'+escapeHtml(gift.username)+' sent '+escapeHtml(item?.name||gift.ingredient_id)+' ×'+Number(gift.quantity)+'</span><button data-claim-gift="'+Number(gift.id)+'">Claim</button></div>';}).join(""):'<p class="muted">Your gift box is empty.</p>';}
 catch(error){target.textContent=error.message;}
}
document.querySelector("#gift-inbox")?.addEventListener("click",async event=>{
 const button=event.target.closest("[data-claim-gift]");if(!button)return;
 try{const result=await api("/api/gifts/claim",{method:"POST",body:JSON.stringify({giftId:Number(button.dataset.claimGift)})});const gift=result.gift;cloudVersion=result.version;state.inventory[gift.ingredient_id]=(state.inventory[gift.ingredient_id]||0)+Number(gift.quantity);renderPantry();save();accountMessage("Gift claimed: "+gift.ingredient_id+" ×"+gift.quantity);refreshGifts();}
 catch(error){accountMessage(error.message);}
});
document.querySelector("#friend-visit")?.addEventListener("click",async event=>{
 const giftButton=event.target.closest("#gift-send");
 if(giftButton){const owner=Number(giftButton.dataset.owner),ingredientId=document.querySelector("#gift-ingredient")?.value,quantity=Number(document.querySelector("#gift-quantity")?.value||1);try{const result=await api("/api/gifts",{method:"POST",body:JSON.stringify({receiverId:owner,ingredientId,quantity})});cloudVersion=result.version;state.inventory[ingredientId]=Math.max(0,(state.inventory[ingredientId]||0)-quantity);renderPantry();save();accountMessage(result.message);}catch(error){accountMessage(error.message);}return;}
 const button=event.target.closest("#guestbook-post");if(!button)return;
 const owner=Number(button.dataset.owner),input=document.querySelector("#guestbook-message"),message=input?.value.trim();if(!message)return;
 try{const result=await api("/api/guestbook/"+owner,{method:"POST",body:JSON.stringify({message})});accountMessage(result.message);input.value="";const data=await api("/api/guestbook/"+owner);document.querySelector("#guestbook-entries").innerHTML=renderGuestbookEntries(data.entries);}
 catch(error){accountMessage(error.message);}
});

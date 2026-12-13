const canvas = document.querySelector("#floor");
const ctx = canvas.getContext("2d");
const WIDTH = 900, HEIGHT = 600, COLS = 12, ROWS = 8, TILE = 62, OX = 78, OY = 48;
const DAY_LENGTH = 120;
const catalog = [
  ["table", "Dining table", "🪑", 120, "seat"],
  ["chair", "Chair", "🪑", 45, "decor"],
  ["stove", "Cooktop", "🍳", 260, "kitchen"],
  ["counter", "Counter", "🧾", 180, "kitchen"],
  ["plant", "Potted plant", "🪴", 80, "decor"],
  ["lamp", "Floor lamp", "💡", 95, "decor"],
  ["sofa", "Cozy sofa", "🛋️", 210, "seat"],
  ["rug", "Warm rug", "🟫", 70, "decor"],
  ["cake", "Dessert stand", "🍰", 240, "kitchen"],
  ["bin", "Waste bin", "🗑️", 35, "decor"]
];
const fresh = () => ({
  coins: 1250, rep: 12, level: 1, day: 1, served: 0, earned: 0,
  dayEarned: 0, dayServed: 0, dayDecor: 0, happy: 100,
  name: "The Cozy Spoon", selected: "table", placing: false, paused: false,
  things: [["counter",5,0],["stove",7,0],["table",3,3],["chair",2,3],["chair",4,3],["plant",10,1],["plant",1,1]],
  guests: [], clock: 0, goalPaid: false, decorGoalPaid: false
});
let state;
try {
  const stored = JSON.parse(localStorage.getItem("rc-save") || "{}");
  state = { ...fresh(), ...stored, guests: [] };
} catch { state = fresh(); }
const item = id => catalog.find(entry => entry[0] === id);
const center = (col,row) => [OX + col*TILE + TILE/2, OY + row*TILE + TILE/2];
const money = amount => "¢" + Math.floor(amount).toLocaleString();
const clamp = (v,min,max) => Math.max(min,Math.min(max,v));
let toastTimer;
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
function drawFloor() {
  ctx.clearRect(0,0,WIDTH,HEIGHT);
  ctx.fillStyle = "#e9dfca"; ctx.fillRect(0,0,WIDTH,HEIGHT);
  ctx.fillStyle = "#f4ead8"; ctx.fillRect(0,0,WIDTH,36);
  for (let row=0; row<ROWS; row++) for (let col=0; col<COLS; col++) {
    ctx.fillStyle = (col+row)%2 ? "#e5d8c0" : "#eadfc9";
    ctx.fillRect(OX+col*TILE, OY+row*TILE, TILE, TILE);
    ctx.strokeStyle = "#d8cbb4"; ctx.strokeRect(OX+col*TILE, OY+row*TILE, TILE, TILE);
  }
  ctx.fillStyle = "#b8d6d7"; ctx.fillRect(100,7,112,29); ctx.fillRect(260,7,112,29);
  ctx.fillStyle = "#527477"; ctx.font = "700 11px sans-serif"; ctx.textAlign = "center";
  ctx.fillText("ENTRANCE",156,26); ctx.fillText("SERVICE",316,26);
  for (const [id,col,row] of state.things) {
    const [px,py] = center(col,row), def = item(id);
    ctx.fillStyle = "#67513c28"; ctx.beginPath(); ctx.ellipse(px,py+18,24,8,0,0,Math.PI*2); ctx.fill();
    ctx.font = "34px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(def?.[2] || "?",px,py);
  }
  for (const guest of state.guests) {
    const [px,py] = [OX+guest.x*TILE+TILE/2, OY+guest.y*TILE+TILE/2];
    ctx.fillStyle = "#67513c30"; ctx.beginPath(); ctx.ellipse(px,py+13,12,5,0,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = guest.color; ctx.beginPath(); ctx.arc(px,py,12,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = "#f0c9a5"; ctx.beginPath(); ctx.arc(px,py-15,9,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = "#3b3028"; ctx.beginPath(); ctx.arc(px-3,py-16,1.2,0,Math.PI*2); ctx.arc(px+3,py-16,1.2,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "12px sans-serif";
    ctx.fillText(guest.phase==="waiting"?"…":guest.phase==="eating"?"♥":"·",px,py-31);
  }
  if (state.placing) {
    ctx.strokeStyle = "#d9785d"; ctx.lineWidth = 2;
    for (let col=0;col<COLS;col++) for(let row=0;row<ROWS;row++) ctx.strokeRect(OX+col*TILE+2,OY+row*TILE+2,TILE-4,TILE-4);
    ctx.lineWidth = 1;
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
function renderStats() {
  const values = {
    coins:state.coins.toLocaleString(), rep:state.rep, level:state.level,
    served:state.served, waiting:state.guests.filter(g=>g.phase==="waiting").length,
    earned:money(state.dayEarned), happy:state.happy+"%", name:state.name,
    day:"DAY "+state.day, guests:state.guests.length?state.guests.length+" guests in your restaurant":"Waiting for your first guests",
    pause:state.paused?"▶ Resume":"Ⅱ Pause"
  };
  for (const [id,value] of Object.entries(values)) {
    const node=document.getElementById(id); if(node) node.textContent=value;
  }
  renderGoals();
}
function renderShop() {
  document.querySelector("#shop").innerHTML = catalog.map(def =>
    '<button class="item '+(state.selected===def[0]?"active":"")+'" data-id="'+def[0]+'"><span>'+def[2]+'</span><b>'+def[1]+'</b><small>'+money(def[3])+'</small></button>'
  ).join("");
  document.querySelectorAll(".item").forEach(button => button.addEventListener("click",()=>{
    state.selected=button.dataset.id; state.placing=true; renderShop(); drawFloor();
    toast("Selected "+item(state.selected)[1]+". Choose an empty floor tile.");
  }));
}
function finishDay() {
  state.day++;
  state.dayEarned=0; state.dayServed=0; state.dayDecor=0;
  state.goalPaid=false; state.decorGoalPaid=false;
  state.happy=clamp(state.happy+5,0,100);
  toast("A new day begins! Your daily goals have refreshed.");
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
function place(col,row) {
  if(col<0||col>=COLS||row<0||row>=ROWS) return;
  if(state.things.some(t=>t[1]===col&&t[2]===row)){toast("That tile is occupied.");return;}
  const def=item(state.selected);
  if(!def) return;
  if(state.coins<def[3]){toast("Not enough coins for that item.");return;}
  state.coins-=def[3]; state.things.push([def[0],col,row]); state.placing=false;
  if(def[4]==="decor"||def[0]==="chair"||def[0]==="rug") state.dayDecor++;
  rewardGoals(); renderShop(); renderStats(); drawFloor(); save();
}
canvas.addEventListener("click",event=>{
  if(!state.placing) return;
  const rect=canvas.getBoundingClientRect();
  const col=Math.floor(((event.clientX-rect.left)*WIDTH/rect.width-OX)/TILE);
  const row=Math.floor(((event.clientY-rect.top)*HEIGHT/rect.height-OY)/TILE);
  place(col,row);
});
document.querySelector("#pause").addEventListener("click",()=>{
  state.paused=!state.paused; renderStats(); save();
});
document.querySelector("#rename").addEventListener("click",()=>{
  const name=prompt("Restaurant name",state.name);
  if(name?.trim()){state.name=name.trim().slice(0,26);renderStats();save();}
});
document.querySelector("#reset").addEventListener("click",()=>{
  if(confirm("Reset all restaurant progress?")){state=fresh();renderShop();renderStats();drawFloor();save();toast("Your restaurant is ready for a fresh start.");}
});
addEventListener("keydown",event=>{if(event.key==="Escape"&&state.placing){state.placing=false;renderShop();drawFloor();}});
function freeTable() {
  const tables=state.things.filter(t=>["table","sofa"].includes(item(t[0])?.[4]));
  return tables.find(table=>state.guests.filter(g=>g.tableX===table[1]&&g.tableY===table[2]&&g.phase!=="leaving").length<2);
}
const colors=["#d98d70","#71918a","#8c82a9","#d1a24f","#8d9c72"];
function spawnGuest() {
  const kitchen=state.things.some(t=>item(t[0])?.[4]==="kitchen");
  const table=freeTable();
  if(!kitchen||!table||state.guests.length>=8) return;
  const slot=state.guests.filter(g=>g.tableX===table[1]&&g.tableY===table[2]).length;
  const offset=slot===0?-0.22:0.22;
  state.guests.push({
    x:-0.8,y:4.6,targetX:table[1]+0.5+offset,targetY:table[2]+0.5,
    tableX:table[1],tableY:table[2],phase:"arriving",timer:0,
    patience:15,color:colors[Math.floor(Math.random()*colors.length)]
  });
}
function moveGuest(guest,dt) {
  const dx=guest.targetX-guest.x,dy=guest.targetY-guest.y;
  const distance=Math.hypot(dx,dy),step=2.1*dt;
  if(distance<=step){guest.x=guest.targetX;guest.y=guest.targetY;return true;}
  guest.x+=dx/distance*step;guest.y+=dy/distance*step;return false;
}
function serveGuest(guest,index) {
  const payment=55+Math.floor(Math.random()*46);
  state.coins+=payment;state.earned+=payment;state.dayEarned+=payment;
  state.served++;state.dayServed++;state.rep++;
  state.happy=clamp(state.happy+2,0,100);
  state.guests.splice(index,1);
  if(state.served%8===0){state.level++;state.coins+=100;toast("Level up! Restaurant level "+state.level+" · +¢100");}
  rewardGoals();
}
let lastFrame=performance.now(),saveClock=0,spawnClock=0;
function gameLoop(now) {
  const dt=Math.min(.05,(now-lastFrame)/1000);lastFrame=now;
  if(!state.paused){
    state.clock+=dt;spawnClock+=dt;saveClock+=dt;
    if(spawnClock>=6){spawnClock=0;spawnGuest();}
    for(let i=state.guests.length-1;i>=0;i--){
      const guest=state.guests[i];
      if(guest.phase==="arriving"){
        if(moveGuest(guest,dt)){guest.phase="waiting";guest.timer=2.5;}
      }else if(guest.phase==="waiting"){
        guest.timer-=dt;guest.patience-=dt;
        if(guest.timer<=0){guest.phase="eating";guest.timer=5+Math.random()*3;}
        if(guest.patience<=0){state.happy=clamp(state.happy-8,0,100);guest.phase="leaving";guest.targetX=-1;guest.targetY=4.6;}
      }else if(guest.phase==="eating"){
        guest.timer-=dt;
        if(guest.timer<=0){guest.phase="leaving";guest.completed=true;guest.targetX=-1;guest.targetY=4.6;}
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
renderShop();renderStats();drawFloor();requestAnimationFrame(gameLoop);
addEventListener("beforeunload",save);

import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import { randomBytes, scrypt as scryptCallback, timingSafeEqual, createHash } from "node:crypto";
import { promisify } from "node:util";
import pg from "pg";

const { Pool } = pg;
const scrypt = promisify(scryptCallback);
const port = Number(process.env.PORT || 8080);
const root = resolve(process.cwd(), "public");
const pool = process.env.DATABASE_URL ? new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false }, max: 5, idleTimeoutMillis: 30000, connectionTimeoutMillis: 10000 }) : null;
const types = { ".html":"text/html; charset=utf-8", ".css":"text/css; charset=utf-8", ".js":"text/javascript; charset=utf-8", ".json":"application/json; charset=utf-8", ".png":"image/png", ".jpg":"image/jpeg", ".svg":"image/svg+xml" };
const rate = new Map();
const json = (res, status, data, extra={}) => { res.writeHead(status, { "content-type":"application/json; charset=utf-8", "cache-control":"no-store", ...extra }); res.end(JSON.stringify(data)); };
const hash = value => createHash("sha256").update(value).digest("hex");
function limited(req, res) {
  const ip = req.socket.remoteAddress || "unknown", now = Date.now(), old = rate.get(ip) || { count:0, start:now };
  if (now-old.start > 60000) { old.count=0; old.start=now; }
  old.count++; rate.set(ip,old);
  if (old.count > 90) { json(res,429,{error:"Too many requests. Please wait a moment."}); return true; }
  return false;
}
async function body(req, max=2_000_000) {
  let raw=""; for await (const chunk of req) { raw += chunk; if (raw.length > max) throw Object.assign(new Error("Request is too large."),{status:413}); }
  try { return raw ? JSON.parse(raw) : {}; } catch { throw Object.assign(new Error("Invalid JSON body."),{status:400}); }
}
function cookie(req) {
  const part=(req.headers.cookie||"").split(";").map(x=>x.trim()).find(x=>x.startsWith("rc_session="));
  return part ? decodeURIComponent(part.slice(11)) : "";
}
async function playerFor(req) {
  if (!pool) return null;
  const token=cookie(req); if (!token) return null;
  const result=await pool.query("SELECT p.id,p.email,p.username FROM rc_sessions s JOIN rc_players p ON p.id=s.player_id WHERE s.token_hash=$1 AND s.expires_at>now()",[hash(token)]);
  return result.rows[0] || null;
}
async function route(req,res,url) {
  if (url.pathname === "/health") {
    if (pool) await pool.query("SELECT 1");
    return json(res,200,{status:"ok",database:!!pool});
  }
  if (url.pathname.startsWith("/api/")) {
    if (!pool) return json(res,503,{error:"Cloud saves are not configured yet."});
    if (limited(req,res)) return;
    if (req.method==="POST" && (url.pathname==="/api/register" || url.pathname==="/api/login")) {
      const data=await body(req,16000), email=String(data.email||"").trim().toLowerCase(), password=String(data.password||""), username=String(data.username||"").trim().slice(0,24);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(res,400,{error:"Enter a valid email address."});
      if (password.length<10 || password.length>200) return json(res,400,{error:"Password must be 10–200 characters."});
      let player;
      if(url.pathname==="/api/register"){
        if(username.length<2) return json(res,400,{error:"Choose a username with at least 2 characters."});
        const salt=randomBytes(16).toString("hex"), derived=await scrypt(password,salt,64);
        try {
          const inserted=await pool.query("INSERT INTO rc_players(email,username,password_hash) VALUES($1,$2,$3) RETURNING id,email,username",[email,username,salt+":"+Buffer.from(derived).toString("hex")]);
          player=inserted.rows[0];
          await pool.query("INSERT INTO rc_saves(player_id,restaurant_name,level,coins,reputation,save_data) VALUES($1,'The Cozy Spoon',1,1250,12,'{}'::jsonb)",[player.id]);
        } catch(e) { if(e.code==="23505") return json(res,409,{error:"An account with that email already exists."}); throw e; }
      } else {
        const found=await pool.query("SELECT id,email,username,password_hash FROM rc_players WHERE email=$1",[email]);
        if(!found.rows.length) return json(res,401,{error:"Email or password is incorrect."});
        const record=found.rows[0], [salt,stored]=record.password_hash.split(":"), derived=Buffer.from(await scrypt(password,salt,64)), expected=Buffer.from(stored,"hex");
        if(derived.length!==expected.length || !timingSafeEqual(derived,expected)) return json(res,401,{error:"Email or password is incorrect."});
        player={id:record.id,email:record.email,username:record.username};
      }
      const token=randomBytes(32).toString("base64url");
      await pool.query("INSERT INTO rc_sessions(token_hash,player_id,expires_at) VALUES($1,$2,now()+interval '30 days')",[hash(token),player.id]);
      return json(res,200,{player},{ "set-cookie":"rc_session="+encodeURIComponent(token)+"; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=2592000" });
    }
    if(req.method==="POST" && url.pathname==="/api/logout"){
      const token=cookie(req); if(token) await pool.query("DELETE FROM rc_sessions WHERE token_hash=$1",[hash(token)]);
      return json(res,200,{ok:true},{ "set-cookie":"rc_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0" });
    }
    const player=await playerFor(req);
    if(url.pathname==="/api/me" && req.method==="GET") return json(res,200,{player:player?{id:player.id,username:player.username,email:player.email}:null});
    if(url.pathname==="/api/save" && req.method==="GET"){
      if(!player)return json(res,401,{error:"Sign in to access your cloud save."});
      const result=await pool.query("SELECT save_data,updated_at FROM rc_saves WHERE player_id=$1",[player.id]);
      const saved=result.rows[0]?.save_data||null; return json(res,200,{save:saved&&Object.keys(saved).length?saved:null,updatedAt:result.rows[0]?.updated_at||null});
    }
    if(url.pathname==="/api/save" && req.method==="PUT"){
      if(!player)return json(res,401,{error:"Sign in to save your restaurant to the cloud."});
      const data=await body(req), save=data.save;
      if(!save || typeof save!=="object" || Array.isArray(save) || !Array.isArray(save.things) || save.things.length>500 || !Number.isFinite(Number(save.coins)) || !Number.isFinite(Number(save.level))) return json(res,400,{error:"That restaurant save is not valid."});
      const level=Math.max(1,Math.min(1000,Math.floor(Number(save.level)))), coins=Math.max(0,Math.min(2_000_000_000,Math.floor(Number(save.coins)))), reputation=Math.max(0,Math.min(2_000_000_000,Math.floor(Number(save.rep)||0)));
      await pool.query("INSERT INTO rc_saves(player_id,restaurant_name,level,coins,reputation,save_data,updated_at) VALUES($1,$2,$3,$4,$5,$6::jsonb,now()) ON CONFLICT(player_id) DO UPDATE SET restaurant_name=EXCLUDED.restaurant_name,level=EXCLUDED.level,coins=EXCLUDED.coins,reputation=EXCLUDED.reputation,save_data=EXCLUDED.save_data,updated_at=now()",[player.id,String(save.name||"My Restaurant").slice(0,40),level,coins,reputation,JSON.stringify(save)]);
      return json(res,200,{ok:true,savedAt:new Date().toISOString()});
    }
    if(url.pathname==="/api/leaderboard" && req.method==="GET"){
      const result=await pool.query("SELECT p.username,s.restaurant_name,s.level,s.reputation,s.coins FROM rc_saves s JOIN rc_players p ON p.id=s.player_id ORDER BY s.level DESC,s.reputation DESC,s.coins DESC LIMIT 50");
      return json(res,200,{players:result.rows});
    }
    return json(res,404,{error:"API route not found."});
  }
  if(req.method!=="GET" && req.method!=="HEAD") return json(res,405,{error:"Method not allowed."});
  let pathname;
  try { pathname=decodeURIComponent(url.pathname==="/" ? "/index.html" : url.pathname); } catch { return json(res,400,{error:"Invalid path."}); }
  const file=resolve(root,"."+pathname);
  if(file!==root && !file.startsWith(root+sep)) return json(res,403,{error:"Forbidden."});
  try { const content=await readFile(file); res.writeHead(200,{"content-type":types[extname(file)]||"application/octet-stream","cache-control":"no-cache"}); if(req.method==="HEAD")return res.end(); res.end(content); }
  catch { res.writeHead(404,{"content-type":"text/plain; charset=utf-8"});res.end("Not found"); }
}
http.createServer(async(req,res)=>{
  try { await route(req,res,new URL(req.url||"/","http://localhost")); }
  catch(error){ console.error("Request failed:",error.message); if(!res.headersSent) json(res,error.status||500,{error:error.status?error.message:"Something went wrong. Please try again."}); else res.destroy(); }
}).listen(port,"0.0.0.0",()=>console.log("Restaurant City Classic on "+port));

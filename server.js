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
function normalizeDatabaseUrl(raw) {
  const url = new URL(raw);
  const mode = (url.searchParams.get("sslmode") || "").toLowerCase();
  if (["prefer", "require", "verify-ca"].includes(mode)) url.searchParams.set("sslmode", "verify-full");
  return url.toString();
}
const pool = process.env.DATABASE_URL ? new Pool({ connectionString: normalizeDatabaseUrl(process.env.DATABASE_URL), max: 5, idleTimeoutMillis: 30000, connectionTimeoutMillis: 10000 }) : null;
const types = { ".html":"text/html; charset=utf-8", ".css":"text/css; charset=utf-8", ".js":"text/javascript; charset=utf-8",".svg":"image/svg+xml", ".json":"application/json; charset=utf-8", ".png":"image/png", ".jpg":"image/jpeg" };
const rate = new Map();
const authRate = new Map();
const securityHeaders = { "x-content-type-options":"nosniff", "x-frame-options":"DENY", "referrer-policy":"strict-origin-when-cross-origin", "permissions-policy":"camera=(), microphone=(), geolocation=()", "strict-transport-security":"max-age=31536000; includeSubDomains", "content-security-policy":"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'", "cross-origin-opener-policy":"same-origin", "x-dns-prefetch-control":"off" };
const json = (res, status, data, extra={}) => { res.writeHead(status, { ...securityHeaders, "content-type":"application/json; charset=utf-8", "cache-control":"no-store", ...extra }); res.end(JSON.stringify(data)); };
const hash = value => createHash("sha256").update(value).digest("hex");
function limited(req, res) {
  const ip = req.socket.remoteAddress || "unknown", now = Date.now(), old = rate.get(ip) || { count:0, start:now };
  if (now-old.start > 60000) { old.count=0; old.start=now; }
  old.count++; rate.set(ip,old);
  if (rate.size > 5000) {
    for (const [key,entry] of rate) if (now-entry.start > 120000) rate.delete(key);
    while (rate.size > 5000) rate.delete(rate.keys().next().value);
  }
  if (old.count > 90) { json(res,429,{error:"Too many requests. Please wait a moment."}); return true; }
  return false;
}
function authLimited(req,res) {
  const ip=req.socket.remoteAddress||"unknown",now=Date.now(),old=authRate.get(ip)||{count:0,start:now};
  if(now-old.start>300000){old.count=0;old.start=now;}
  old.count++;authRate.set(ip,old);
  if(authRate.size>5000){
    for(const [key,entry] of authRate)if(now-entry.start>600000)authRate.delete(key);
    while(authRate.size>5000)authRate.delete(authRate.keys().next().value);
  }
  if(old.count>20){json(res,429,{error:"Too many sign-in attempts. Please wait a few minutes."});return true;}
  return false;
}
async function body(req, max=2_000_000) {
  let raw=""; for await (const chunk of req) { raw += chunk; if (raw.length > max) throw Object.assign(new Error("Request is too large."),{status:413}); }
  try { return raw ? JSON.parse(raw) : {}; } catch { throw Object.assign(new Error("Invalid JSON body."),{status:400}); }
}
function cookie(req) {
  const part=(req.headers.cookie||"").split(";").map(x=>x.trim()).find(x=>x.startsWith("rc_session="));
  return part ? part.slice(11) : "";
}
async function playerFor(req) {
  if (!pool) return null;
  const token=cookie(req); if (!token) return null;
  const result=await pool.query("SELECT p.id,p.email,p.username FROM rc_sessions s JOIN rc_players p ON p.id=s.player_id WHERE s.token_hash=$1 AND s.expires_at>now()",[hash(token)]);
  const player=result.rows[0]||null;
  if(player)await pool.query("UPDATE rc_players SET last_seen_at=now() WHERE id=$1 AND (last_seen_at IS NULL OR last_seen_at<now()-interval '30 seconds')",[player.id]);
  return player;
}
function redirect(res, location, cookies=[]) { res.writeHead(302,{...securityHeaders,"location":location,"cache-control":"no-store","set-cookie":cookies});res.end(); }
function discordConfigReady(){return !!(process.env.DISCORD_CLIENT_ID&&process.env.DISCORD_CLIENT_SECRET&&process.env.DISCORD_REDIRECT_URI);}
async function discordRequest(path,options={}){const response=await fetch("https://discord.com/api/v10"+path,options);const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.message||"Discord request failed.");return data;}
async function notifyGameChannel(content){const hook=process.env.DISCORD_GAME_WEBHOOK_URL;if(!hook)return;try{await fetch(hook,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({content,allowed_mentions:{parse:[]}})});}catch(error){console.warn("Discord game notification failed:",error.message);}}

async function route(req,res,url) {
  if (url.pathname === "/health") {
    if (pool) await pool.query("SELECT 1");
    return json(res,200,{status:"ok",database:!!pool});
  }
  if (url.pathname.startsWith("/api/")) {
    if (!pool) return json(res,503,{error:"Cloud saves are not configured yet."});
    if (limited(req,res)) return;
    if(url.pathname==="/api/discord/start"&&req.method==="GET"){
      if(!discordConfigReady())return json(res,503,{error:"Discord sign-in is not configured yet."});
      const state=randomBytes(24).toString("base64url"),authorize=new URL("https://discord.com/oauth2/authorize");
      authorize.searchParams.set("client_id",process.env.DISCORD_CLIENT_ID);authorize.searchParams.set("redirect_uri",process.env.DISCORD_REDIRECT_URI);authorize.searchParams.set("response_type","code");authorize.searchParams.set("scope","identify");authorize.searchParams.set("state",state);
      return redirect(res,authorize.toString(),["rc_discord_state="+state+"; HttpOnly; Secure; SameSite=Lax; Path=/api/discord; Max-Age=600"]);
    }
    if(url.pathname==="/api/discord/callback"&&req.method==="GET"){
      const stateCookie=(req.headers.cookie||"").split(";").map(x=>x.trim()).find(x=>x.startsWith("rc_discord_state="))?.slice(17)||"",state=url.searchParams.get("state")||"",code=url.searchParams.get("code");
      const clearState="rc_discord_state=; HttpOnly; Secure; SameSite=Lax; Path=/api/discord; Max-Age=0";
      if(!state||!stateCookie||state!==stateCookie||!code)return redirect(res,"/?discord=error",[clearState]);
      try{
        const tokenResponse=await fetch("https://discord.com/api/v10/oauth2/token",{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},body:new URLSearchParams({client_id:process.env.DISCORD_CLIENT_ID,client_secret:process.env.DISCORD_CLIENT_SECRET,grant_type:"authorization_code",code,redirect_uri:process.env.DISCORD_REDIRECT_URI})});
        const tokenData=await tokenResponse.json();if(!tokenResponse.ok||!tokenData.access_token)throw new Error("Discord authorization could not be completed.");
        const identity=await discordRequest("/users/@me",{headers:{authorization:"Bearer "+tokenData.access_token}});
        const discordId=String(identity.id),discordName=String(identity.global_name||identity.username||"Discord Player").slice(0,24),avatar=identity.avatar?("https://cdn.discordapp.com/avatars/"+discordId+"/"+identity.avatar+".png?size=128"):null;
        const current=await playerFor(req);let player;
        if(current){
          const linked=await pool.query("SELECT id FROM rc_players WHERE discord_id=$1",[discordId]);
          if(linked.rows.length&&String(linked.rows[0].id)!==String(current.id))return redirect(res,"/?discord=already-linked",[clearState]);
          const updated=await pool.query("UPDATE rc_players SET discord_id=$2,discord_username=$3,discord_avatar=$4,updated_at=now() WHERE id=$1 RETURNING id,email,username",[current.id,discordId,discordName,avatar]);player=updated.rows[0];
        }else{
          const found=await pool.query("SELECT id,email,username FROM rc_players WHERE discord_id=$1",[discordId]);
          if(found.rows.length)player=found.rows[0];
          else{
            const suffix=discordId.slice(-5),base=discordName.replace(/[^a-zA-Z0-9_ -]/g,"").trim().slice(0,18)||"Discord Player",username=(base+"-"+suffix).slice(0,24),salt=randomBytes(16).toString("hex"),derived=await scrypt(randomBytes(32).toString("hex"),salt,64),client=await pool.connect();
            try{await client.query("BEGIN");const inserted=await client.query("INSERT INTO rc_players(email,username,password_hash,discord_id,discord_username,discord_avatar) VALUES($1,$2,$3,$4,$5,$6) RETURNING id,email,username",["discord-"+discordId+"@users.local",username,salt+":"+Buffer.from(derived).toString("hex"),discordId,discordName,avatar]);player=inserted.rows[0];await client.query("INSERT INTO rc_saves(player_id,restaurant_name,level,coins,reputation,save_data) VALUES($1,'The Cozy Spoon',1,1250,12,'{}'::jsonb)",[player.id]);await client.query("COMMIT");}catch(error){await client.query("ROLLBACK");throw error;}finally{client.release();}
          }
        }
        await pool.query("DELETE FROM rc_sessions WHERE expires_at<=now()");const session=randomBytes(32).toString("base64url");await pool.query("INSERT INTO rc_sessions(token_hash,player_id,expires_at) VALUES($1,$2,now()+interval '30 days')",[hash(session),player.id]);
        return redirect(res,"/?discord=connected",["rc_session="+encodeURIComponent(session)+"; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=2592000",clearState]);
      }catch(error){console.warn("Discord OAuth failed:",error.message);return redirect(res,"/?discord=error",[clearState]);}
    }

    if (req.method==="POST" && (url.pathname==="/api/register" || url.pathname==="/api/login")) {
      if(authLimited(req,res))return;
      const data=await body(req,16000), email=String(data.email||"").trim().toLowerCase(), password=String(data.password||""), username=String(data.username||"").trim().slice(0,24);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(res,400,{error:"Enter a valid email address."});
      if (password.length<10 || password.length>200) return json(res,400,{error:"Password must be 10–200 characters."});
      let player;
      if(url.pathname==="/api/register"){
        if(username.length<2) return json(res,400,{error:"Choose a username with at least 2 characters."});
        const salt=randomBytes(16).toString("hex"), derived=await scrypt(password,salt,64);
        const client=await pool.connect();
        try {
          await client.query("BEGIN");
          const inserted=await client.query("INSERT INTO rc_players(email,username,password_hash) VALUES($1,$2,$3) RETURNING id,email,username",[email,username,salt+":"+Buffer.from(derived).toString("hex")]);
          player=inserted.rows[0];
          await client.query("INSERT INTO rc_saves(player_id,restaurant_name,level,coins,reputation,save_data) VALUES($1,'The Cozy Spoon',1,1250,12,'{}'::jsonb)",[player.id]);
          await client.query("COMMIT");
        } catch(e) {
          await client.query("ROLLBACK");
          if(e.code==="23505") return json(res,409,{error:"That email or username is already in use."});
          throw e;
        } finally { client.release(); }
      } else {
        const found=await pool.query("SELECT id,email,username,password_hash FROM rc_players WHERE email=$1",[email]);
        if(!found.rows.length) return json(res,401,{error:"Email or password is incorrect."});
        const record=found.rows[0], [salt,stored]=record.password_hash.split(":"), derived=Buffer.from(await scrypt(password,salt,64)), expected=Buffer.from(stored,"hex");
        if(derived.length!==expected.length || !timingSafeEqual(derived,expected)) return json(res,401,{error:"Email or password is incorrect."});
        player={id:record.id,email:record.email,username:record.username};
      }
      await pool.query("DELETE FROM rc_sessions WHERE expires_at<=now()");
      const token=randomBytes(32).toString("base64url");
      await pool.query("INSERT INTO rc_sessions(token_hash,player_id,expires_at) VALUES($1,$2,now()+interval '30 days')",[hash(token),player.id]);
      await pool.query("UPDATE rc_players SET last_seen_at=now() WHERE id=$1",[player.id]);
      return json(res,200,{player},{ "set-cookie":"rc_session="+encodeURIComponent(token)+"; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=2592000" });
    }
    if(req.method==="POST" && url.pathname==="/api/logout"){
      const token=cookie(req); if(token) await pool.query("DELETE FROM rc_sessions WHERE token_hash=$1",[hash(token)]);
      return json(res,200,{ok:true},{ "set-cookie":"rc_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0" });
    }
    if(url.pathname==="/api/bot/profile"&&req.method==="GET"){
      const expected=process.env.DISCORD_BOT_API_SECRET||"",provided=req.headers["x-game-bot-secret"]||"";
      if(!expected||provided.length!==expected.length||!timingSafeEqual(Buffer.from(provided),Buffer.from(expected)))return json(res,401,{error:"Unauthorized."});
      const discordId=String(url.searchParams.get("discordId")||"");
      if(!/^\d{15,22}$/.test(discordId))return json(res,400,{error:"A valid Discord user ID is required."});
      const result=await pool.query("SELECT p.username,p.discord_username,s.restaurant_name,s.level,s.reputation,s.coins FROM rc_players p LEFT JOIN rc_saves s ON s.player_id=p.id WHERE p.discord_id=$1",[discordId]);
      if(!result.rows.length)return json(res,404,{error:"This Discord account has not linked a restaurant yet."});
      return json(res,200,{player:result.rows[0]});
    }
    if(url.pathname==="/api/bot/leaderboard"&&req.method==="GET"){
      const expected=process.env.DISCORD_BOT_API_SECRET||"",provided=req.headers["x-game-bot-secret"]||"";
      if(!expected||provided.length!==expected.length||!timingSafeEqual(Buffer.from(provided),Buffer.from(expected)))return json(res,401,{error:"Unauthorized."});
      const result=await pool.query("SELECT p.username,p.discord_username,s.restaurant_name,s.level,s.reputation,s.coins FROM rc_saves s JOIN rc_players p ON p.id=s.player_id ORDER BY s.level DESC,s.reputation DESC,s.coins DESC LIMIT 10");
      return json(res,200,{players:result.rows});
    }
    const player=await playerFor(req);
    if(url.pathname==="/api/me" && req.method==="GET") return json(res,200,{player:player?{id:player.id,username:player.username,email:player.email}:null});
    if(url.pathname==="/api/save" && req.method==="GET"){
      if(!player)return json(res,401,{error:"Sign in to access your cloud save."});
      const result=await pool.query("SELECT save_data,updated_at,version FROM rc_saves WHERE player_id=$1",[player.id]);
      const saved=result.rows[0]?.save_data||null; return json(res,200,{save:saved&&Object.keys(saved).length?saved:null,version:result.rows[0]?.version||1,updatedAt:result.rows[0]?.updated_at||null});
    }
    if(url.pathname==="/api/save" && req.method==="PUT"){
      if(!player)return json(res,401,{error:"Sign in to save your restaurant to the cloud."});
      const data=await body(req), save=data.save;
      if(!save || typeof save!=="object" || Array.isArray(save) || !Array.isArray(save.things) || save.things.length>500 || !Number.isFinite(Number(save.coins)) || !Number.isFinite(Number(save.level))) return json(res,400,{error:"That restaurant save is not valid."});
      const furnitureIds=new Set(["table","chair","stove","oven","fryer","blender","counter","plant","lamp","sofa","rug","cake","bin","aquarium","chandelier","piano","fountain","jukebox","flowerbed","fireplace","coffeeMachine"]);
      const cols=save.expanded===true?16:12,rows=save.expanded===true?10:8,occupied=new Set();
      if(save.things.some(thing=>!Array.isArray(thing)||thing.length!==3||!furnitureIds.has(thing[0])||!Number.isInteger(thing[1])||!Number.isInteger(thing[2])||thing[1]<0||thing[1]>=cols||thing[2]<0||thing[2]>=rows||occupied.has(thing[1]+","+thing[2])||(occupied.add(thing[1]+","+thing[2]),false))) return json(res,400,{error:"Your restaurant furniture layout is invalid."});
      const staffRoles=new Set(["cook","waiter","cleaner"]);
      if(save.staff!==undefined&&(!Array.isArray(save.staff)||save.staff.length>12||save.staff.some(employee=>!employee||!staffRoles.has(employee.role))))return json(res,400,{error:"Your restaurant staff list is invalid."});
      const reviewText=save.reviews;
      if(reviewText!==undefined&&(!Array.isArray(reviewText)||reviewText.length>4||reviewText.some(review=>!review||typeof review.text!=="string"||review.text.length>180||!Number.isInteger(Number(review.stars))||Number(review.stars)<1||Number(review.stars)>5||!Number.isFinite(Number(review.day)))))return json(res,400,{error:"Your customer reviews are invalid."});
      const allowedInventory=new Set(["bread","meat","cheese","tomato","lettuce","flour","strawberry","pasta","garlic","basil","fish","potato","banana","mango","coffee","milk"]);
      if(save.inventory!==undefined && (!save.inventory || typeof save.inventory!=="object" || Array.isArray(save.inventory) || Object.entries(save.inventory).some(([key,value])=>!allowedInventory.has(key)||!Number.isSafeInteger(Number(value))||Number(value)<0||Number(value)>10000))) return json(res,400,{error:"Your ingredient inventory is invalid."});
      const level=Math.max(1,Math.min(1000,Math.floor(Number(save.level)))), coins=Math.max(0,Math.min(2_000_000_000,Math.floor(Number(save.coins)))), reputation=Math.max(0,Math.min(2_000_000_000,Math.floor(Number(save.rep)||0)));
      const expected=Number(data.version);
      if(!Number.isSafeInteger(expected)||expected<1)return json(res,400,{error:"Cloud save version is missing. Reload your cloud save."});
      const priorLevel=await pool.query("SELECT level FROM rc_saves WHERE player_id=$1",[player.id]);
      const values=[player.id,String(save.name||"My Restaurant").slice(0,40),level,coins,reputation,JSON.stringify(save),expected];
      let updated=await pool.query("UPDATE rc_saves SET restaurant_name=$2,level=$3,coins=$4,reputation=$5,save_data=$6::jsonb,updated_at=now(),version=version+1 WHERE player_id=$1 AND version=$7 RETURNING version",values);
      if(!updated.rows.length && expected===1){
        updated=await pool.query("INSERT INTO rc_saves(player_id,restaurant_name,level,coins,reputation,save_data,version,updated_at) VALUES($1,$2,$3,$4,$5,$6::jsonb,2,now()) ON CONFLICT(player_id) DO NOTHING RETURNING version",values.slice(0,6));
      }
      if(!updated.rows.length)return json(res,409,{error:"Your cloud save changed on another device. Load the latest cloud save before continuing to sync."});
      if(priorLevel.rows[0]&&level>Number(priorLevel.rows[0].level))notifyGameChannel("🎉 **"+player.username+"** just reached Restaurant City level **"+level+"**!");
      return json(res,200,{ok:true,version:updated.rows[0].version,savedAt:new Date().toISOString()});
    }
    if(url.pathname==="/api/discord/community"&&req.method==="GET"){
      if(!player)return json(res,401,{error:"Sign in first to find Barracks members."});
      if(!process.env.DISCORD_BOT_TOKEN||!process.env.DISCORD_GUILD_ID)return json(res,503,{error:"Barracks server discovery is not configured yet."});
      try{const members=await discordRequest("/guilds/"+encodeURIComponent(process.env.DISCORD_GUILD_ID)+"/members?limit=1000",{headers:{authorization:"Bot "+process.env.DISCORD_BOT_TOKEN}});const ids=members.map(member=>String(member.user?.id)).filter(Boolean);if(!ids.length)return json(res,200,{members:[]});const linked=await pool.query("SELECT p.id,p.username,p.discord_id,p.discord_username,p.discord_avatar,s.restaurant_name,s.level,s.reputation,(p.last_seen_at>now()-interval '2 minutes') AS online FROM rc_players p LEFT JOIN rc_saves s ON s.player_id=p.id WHERE p.discord_id=ANY($1::text[]) AND p.id<>$2 ORDER BY p.username LIMIT 100",[ids,player.id]);return json(res,200,{members:linked.rows});}catch(error){console.warn("Discord server member lookup failed:",error.message);return json(res,502,{error:"Could not load Barracks members from Discord."});}
    }

    if(url.pathname==="/api/friends" && req.method==="GET"){
      if(!player)return json(res,401,{error:"Sign in to see your friends."});
      const [friends,incoming,outgoing]=await Promise.all([
        pool.query("SELECT p.id,p.username,s.restaurant_name,s.level,s.reputation,(p.last_seen_at>now()-interval '2 minutes') AS online FROM rc_friendships f JOIN rc_players p ON p.id=CASE WHEN f.player_low=$1 THEN f.player_high ELSE f.player_low END LEFT JOIN rc_saves s ON s.player_id=p.id WHERE f.status='accepted' AND (f.player_low=$1 OR f.player_high=$1) ORDER BY p.username",[player.id]),
        pool.query("SELECT f.id,p.username FROM rc_friendships f JOIN rc_players p ON p.id=f.requested_by WHERE f.status='pending' AND (f.player_low=$1 OR f.player_high=$1) AND f.requested_by<>$1 ORDER BY f.created_at DESC",[player.id]),
        pool.query("SELECT f.id,p.username FROM rc_friendships f JOIN rc_players p ON p.id=CASE WHEN f.requested_by=$1 THEN CASE WHEN f.player_low=$1 THEN f.player_high ELSE f.player_low END ELSE f.requested_by END WHERE f.status='pending' AND f.requested_by=$1 AND (f.player_low=$1 OR f.player_high=$1) ORDER BY f.created_at DESC",[player.id])
      ]);
      return json(res,200,{friends:friends.rows,incoming:incoming.rows,outgoing:outgoing.rows});
    }
    if(req.method==="POST" && url.pathname==="/api/friends/request"){
      if(!player)return json(res,401,{error:"Sign in to add friends."});
      const data=await body(req,8000), username=String(data.username||"").trim();
      if(username.length<2)return json(res,400,{error:"Enter a username."});
      const found=await pool.query("SELECT id,username FROM rc_players WHERE lower(username)=lower($1)",[username]);
      if(!found.rows.length)return json(res,404,{error:"No player found with that username."});
      const other=found.rows[0];if(String(other.id)===String(player.id))return json(res,400,{error:"You cannot add yourself."});
      const low=Math.min(Number(player.id),Number(other.id)),high=Math.max(Number(player.id),Number(other.id));
      const existing=await pool.query("SELECT id,status,requested_by FROM rc_friendships WHERE player_low=$1 AND player_high=$2",[low,high]);
      if(existing.rows.length){
        const row=existing.rows[0];
        if(row.status==="accepted")return json(res,409,{error:"You are already friends."});
        if(String(row.requested_by)!==String(player.id)){
          await pool.query("UPDATE rc_friendships SET status='accepted',updated_at=now() WHERE id=$1",[row.id]);
          return json(res,200,{ok:true,message:"Friend request accepted. You are now friends."});
        }
        return json(res,409,{error:"Friend request already sent."});
      }
      await pool.query("INSERT INTO rc_friendships(player_low,player_high,requested_by) VALUES($1,$2,$3)",[low,high,player.id]);
      return json(res,200,{ok:true,message:"Friend request sent to "+other.username+"."});
    }
    if(req.method==="POST" && url.pathname==="/api/friends/accept"){
      if(!player)return json(res,401,{error:"Sign in to accept requests."});
      const data=await body(req,8000), id=Number(data.id);
      const result=await pool.query("UPDATE rc_friendships SET status='accepted',updated_at=now() WHERE id=$1 AND status='pending' AND requested_by<>$2 AND (player_low=$2 OR player_high=$2) RETURNING id",[id,player.id]);
      if(!result.rows.length)return json(res,404,{error:"That friend request is no longer available."});
      return json(res,200,{ok:true,message:"Friend request accepted."});
    }
    if(url.pathname==="/api/gifts" && req.method==="GET"){
      if(!player)return json(res,401,{error:"Sign in to open your gift box."});
      const gifts=await pool.query("SELECT g.id,g.ingredient_id,g.quantity,g.created_at,p.username FROM rc_gifts g JOIN rc_players p ON p.id=g.sender_id WHERE g.receiver_id=$1 AND g.status='pending' ORDER BY g.created_at DESC LIMIT 20",[player.id]);
      return json(res,200,{gifts:gifts.rows});
    }
    if(req.method==="POST" && url.pathname==="/api/gifts"){
      if(!player)return json(res,401,{error:"Sign in to send gifts."});
      const data=await body(req,8000),receiverId=Number(data.receiverId),ingredientId=String(data.ingredientId||""),quantity=Number(data.quantity);
      const validIngredients=new Set(["bread","meat","cheese","tomato","lettuce","flour","strawberry","pasta","garlic","basil","fish","potato","banana","mango","coffee","milk"]);
      if(!Number.isSafeInteger(receiverId)||receiverId<1||receiverId===Number(player.id))return json(res,400,{error:"Choose a valid friend."});
      if(!validIngredients.has(ingredientId))return json(res,400,{error:"That ingredient cannot be gifted."});
      if(!Number.isInteger(quantity)||quantity<1||quantity>5)return json(res,400,{error:"Gift quantity must be between 1 and 5."});
      const client=await pool.connect();
      try{
        await client.query("BEGIN");
        await client.query("SELECT pg_advisory_xact_lock($1::bigint)",[player.id]);
        const friend=await client.query("SELECT 1 FROM rc_friendships WHERE status='accepted' AND player_low=LEAST($1::bigint,$2::bigint) AND player_high=GREATEST($1::bigint,$2::bigint)",[player.id,receiverId]);
        if(!friend.rows.length){await client.query("ROLLBACK");return json(res,403,{error:"You can send gifts to friends only."});}
        const sent=await client.query("SELECT count(*)::int AS total FROM rc_gifts WHERE sender_id=$1 AND created_at>now()-interval '1 day'",[player.id]);
        if(sent.rows[0].total>=5){await client.query("ROLLBACK");return json(res,429,{error:"Daily gift limit reached. Try again tomorrow."});}
        const debit=await client.query("UPDATE rc_saves SET save_data=jsonb_set(COALESCE(save_data,'{}'::jsonb),'{inventory}',COALESCE(save_data->'inventory','{}'::jsonb)||jsonb_build_object($2,COALESCE((save_data->'inventory'->>$2)::int,0)-$3),true),version=version+1,updated_at=now() WHERE player_id=$1 AND COALESCE((save_data->'inventory'->>$2)::int,0)>=$3 RETURNING version",[player.id,ingredientId,quantity]);
        if(!debit.rows.length){await client.query("ROLLBACK");return json(res,409,{error:"You do not have enough of that ingredient to send."});}
        await client.query("INSERT INTO rc_gifts(sender_id,receiver_id,ingredient_id,quantity) VALUES($1,$2,$3,$4)",[player.id,receiverId,ingredientId,quantity]);
        await client.query("COMMIT");
        return json(res,200,{ok:true,version:debit.rows[0].version,message:"Ingredient gift sent!"});
      }catch(error){await client.query("ROLLBACK");throw error;}finally{client.release();}
    }
    if(req.method==="POST" && url.pathname==="/api/gifts/claim"){
      if(!player)return json(res,401,{error:"Sign in to claim gifts."});
      const data=await body(req,8000),giftId=Number(data.giftId);
      if(!Number.isSafeInteger(giftId)||giftId<1)return json(res,400,{error:"Choose a valid gift."});
      const client=await pool.connect();
      try{
        await client.query("BEGIN");
        const gift=await client.query("SELECT ingredient_id,quantity FROM rc_gifts WHERE id=$1 AND receiver_id=$2 AND status='pending' FOR UPDATE",[giftId,player.id]);
        if(!gift.rows.length){await client.query("ROLLBACK");return json(res,404,{error:"That gift has already been claimed or is unavailable."});}
        const item=gift.rows[0];
        const credit=await client.query("UPDATE rc_saves SET save_data=jsonb_set(COALESCE(save_data,'{}'::jsonb),'{inventory}',COALESCE(save_data->'inventory','{}'::jsonb)||jsonb_build_object($2::text,COALESCE((save_data->'inventory'->>($2::text))::int,0)+$3::int),true),version=version+1,updated_at=now() WHERE player_id=$1 RETURNING version",[player.id,item.ingredient_id,item.quantity]);
        if(!credit.rows.length){await client.query("ROLLBACK");return json(res,409,{error:"Create a restaurant save before claiming gifts."});}
        await client.query("UPDATE rc_gifts SET status='claimed',claimed_at=now() WHERE id=$1",[giftId]);
        await client.query("COMMIT");
        return json(res,200,{ok:true,gift:item,version:credit.rows[0].version});
      }catch(error){await client.query("ROLLBACK");throw error;}finally{client.release();}
    }
    if(url.pathname.startsWith("/api/guestbook/") && req.method==="GET"){
      if(!player)return json(res,401,{error:"Sign in to view guestbooks."});
      const ownerId=Number(url.pathname.slice("/api/guestbook/".length));
      if(!Number.isSafeInteger(ownerId)||ownerId<1)return json(res,400,{error:"Invalid restaurant owner."});
      if(ownerId!==Number(player.id)){
        const friend=await pool.query("SELECT 1 FROM rc_friendships WHERE status='accepted' AND player_low=LEAST($1::bigint,$2::bigint) AND player_high=GREATEST($1::bigint,$2::bigint)",[player.id,ownerId]);
        if(!friend.rows.length)return json(res,403,{error:"Guestbooks are visible to friends only."});
      }
      const entries=await pool.query("SELECT g.id,g.message,g.created_at,p.username FROM rc_guestbook_entries g JOIN rc_players p ON p.id=g.author_id WHERE g.owner_id=$1 ORDER BY g.created_at DESC LIMIT 20",[ownerId]);
      return json(res,200,{entries:entries.rows});
    }
    if(req.method==="POST" && url.pathname.startsWith("/api/guestbook/")){
      if(!player)return json(res,401,{error:"Sign in to leave a guestbook note."});
      const ownerId=Number(url.pathname.slice("/api/guestbook/".length)),data=await body(req,8000),message=String(data.message||"").trim().slice(0,180);
      if(!Number.isSafeInteger(ownerId)||ownerId<1)return json(res,400,{error:"Invalid restaurant owner."});
      if(!message)return json(res,400,{error:"Write a short note first."});
      if(ownerId===Number(player.id))return json(res,400,{error:"You cannot leave a note on your own guestbook."});
      const friend=await pool.query("SELECT 1 FROM rc_friendships WHERE status='accepted' AND player_low=LEAST($1::bigint,$2::bigint) AND player_high=GREATEST($1::bigint,$2::bigint)",[player.id,ownerId]);
      if(!friend.rows.length)return json(res,403,{error:"You can leave notes for friends only."});
      const recent=await pool.query("SELECT count(*)::int AS total FROM rc_guestbook_entries WHERE author_id=$1 AND created_at>now()-interval '1 day'",[player.id]);
      if(recent.rows[0].total>=10)return json(res,429,{error:"Daily guestbook limit reached. Try again tomorrow."});
      await pool.query("INSERT INTO rc_guestbook_entries(owner_id,author_id,message) VALUES($1,$2,$3)",[ownerId,player.id,message]);
      return json(res,200,{ok:true,message:"Guestbook note posted."});
    }
    if(url.pathname.startsWith("/api/visit/") && req.method==="GET"){
      if(!player)return json(res,401,{error:"Sign in to visit restaurants."});
      const hostId=Number(url.pathname.slice("/api/visit/".length));
      if(!Number.isSafeInteger(hostId)||hostId<1)return json(res,400,{error:"Invalid restaurant owner."});
      const friendship=await pool.query("SELECT 1 FROM rc_friendships WHERE status='accepted' AND player_low=LEAST($1::bigint,$2::bigint) AND player_high=GREATEST($1::bigint,$2::bigint)",[player.id,hostId]);
      if(!friendship.rows.length)return json(res,403,{error:"You can only visit a friend's restaurant."});
      const result=await pool.query("SELECT p.username,s.restaurant_name,s.level,s.coins,s.reputation,s.save_data,s.updated_at FROM rc_players p JOIN rc_saves s ON s.player_id=p.id WHERE p.id=$1",[hostId]);
      if(!result.rows.length)return json(res,404,{error:"That restaurant has no saved progress yet."});
      await pool.query("INSERT INTO rc_restaurant_visits(visitor_id,host_id) VALUES($1,$2)",[player.id,hostId]);
      const row=result.rows[0];
      return json(res,200,{restaurant:{owner:row.username,name:row.restaurant_name,level:row.level,coins:row.coins,reputation:row.reputation,things:row.save_data?.things||[],expanded:!!row.save_data?.expanded,updatedAt:row.updated_at}});
    }
    if(url.pathname==="/api/visits" && req.method==="GET"){
      if(!player)return json(res,401,{error:"Sign in to see restaurant visitors."});
      const visits=await pool.query("SELECT p.username,v.visited_at FROM rc_restaurant_visits v JOIN rc_players p ON p.id=v.visitor_id WHERE v.host_id=$1 ORDER BY v.visited_at DESC LIMIT 10",[player.id]);
      return json(res,200,{visits:visits.rows});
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
  try { const content=await readFile(file); res.writeHead(200,{...securityHeaders,"content-type":types[extname(file)]||"application/octet-stream","cache-control":"no-cache"}); if(req.method==="HEAD")return res.end(); res.end(content); }
  catch { res.writeHead(404,{...securityHeaders,"content-type":"text/plain; charset=utf-8","cache-control":"no-store"});res.end("Not found"); }
}
async function start(){
  if(pool){
    const schema=await readFile(new URL("./migrations/001_init.sql",import.meta.url),"utf8");
    await pool.query(schema);
    console.log("Restaurant City database schema is ready.");
  }
  http.createServer(async(req,res)=>{
    try { await route(req,res,new URL(req.url||"/","http://localhost")); }
    catch(error){ console.error("Request failed:",error.message); if(!res.headersSent) json(res,error.status||500,{error:error.status?error.message:"Something went wrong. Please try again."}); else res.destroy(); }
  }).listen(port,"0.0.0.0",()=>console.log("Restaurant City Classic on "+port));
}
start().catch(error=>{console.error("Startup failed:",error.message);process.exit(1);});

import assert from "node:assert/strict";
import { spawn } from "node:child_process";

const port=18765;
const child=spawn(process.execPath,["server.js"],{env:{...process.env,PORT:String(port),DATABASE_URL:""},stdio:"ignore"});
const base="http://127.0.0.1:"+port;
let ready=false;
try{
  for(let i=0;i<40;i++){
    try{const response=await fetch(base+"/health");if(response.ok){ready=true;break;}}catch{}
    await new Promise(resolve=>setTimeout(resolve,100));
  }
  assert.equal(ready,true,"server should start and answer health checks");
  const health=await fetch(base+"/health").then(r=>r.json());
  assert.equal(health.status,"ok");
  assert.equal(health.database,false);
  const home=await fetch(base+"/");
  assert.equal(home.status,200);
  assert.equal(home.headers.get("x-content-type-options"),"nosniff");
  assert.equal(home.headers.get("x-frame-options"),"DENY");
  assert.match(home.headers.get("content-security-policy")||"",/default-src 'self'/);
  assert.match(home.headers.get("content-security-policy")||"",/https:\/\/fonts\.googleapis\.com/);
  assert.match(home.headers.get("content-security-policy")||"",/font-src 'self' https:\/\/fonts\.gstatic\.com/);
  assert.equal(home.headers.get("cross-origin-opener-policy"),"same-origin");
  const html=await home.text();
  assert.match(html,/Restaurant City/);
  assert.match(html,/account-form/);
  assert.match(html,/leaderboard/);
  const css=await fetch(base+"/style.css");
  assert.equal(css.status,200);
  const favicon=await fetch(base+"/favicon.svg");
  assert.equal(favicon.status,200);
  assert.match(favicon.headers.get("content-type"),/image\/svg\+xml/);
  assert.match(await favicon.text(),/<svg/);
  const cloudUnavailable=await fetch(base+"/api/me");
  assert.equal(cloudUnavailable.status,503,"account APIs should fail clearly without a database");
  const missing=await fetch(base+"/missing-asset.js");
  assert.equal(missing.status,404,"unknown static files should return 404");
  assert.equal(missing.headers.get("x-content-type-options"),"nosniff","404 responses should keep security headers");
  assert.equal(missing.headers.get("cache-control"),"no-store");
  const traversal=await fetch(base+"/..%2fserver.js");
  assert.equal(traversal.status,403,"static server must block path traversal");
  console.log("Smoke tests passed: health, homepage, CSP, security headers, account UI, stylesheet, favicon, database fallback, 404 handling and path traversal protection.");
}finally{
  child.kill("SIGTERM");
}

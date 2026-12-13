import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
const port=Number(process.env.PORT||8080), root=join(process.cwd(),"public");
const types={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".json":"application/json; charset=utf-8"};
http.createServer(async(req,res)=>{
 const url=new URL(req.url||"/","http://localhost");
 if(url.pathname==="/health"){res.writeHead(200,{"content-type":"application/json"});return res.end('{"status":"ok"}');}
 let path=normalize(decodeURIComponent(url.pathname==="/"?"/index.html":url.pathname)).replace(/^([.][.][/\\\\])+/, "");
 try{const body=await readFile(join(root,path));res.writeHead(200,{"content-type":types[extname(path)]||"application/octet-stream","cache-control":"no-cache"});res.end(body);}
 catch{res.writeHead(404,{"content-type":"text/plain"});res.end("Not found");}
}).listen(port,"0.0.0.0",()=>console.log("Restaurant City Classic on "+port));
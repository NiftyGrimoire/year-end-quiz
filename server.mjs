import http from "node:http";
import {readFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import path from "node:path";
const root=path.dirname(fileURLToPath(import.meta.url));
const types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json; charset=utf-8",".png":"image/png",".jpg":"image/jpeg",".jpeg":"image/jpeg",".webp":"image/webp",".svg":"image/svg+xml"};
const allowed=new Set(["index.html","play.html","app.js","game.js","styles.css","questions.json","firebase-sync.js","firebase-config.js"]);
http.createServer(async(req,res)=>{
 try{const url=new URL(req.url,"http://localhost");const name=decodeURIComponent(url.pathname.slice(1))||"index.html";
 if(!allowed.has(name)&&!/^images\/[a-zA-Z0-9_.-]+\.(png|jpe?g|webp|svg)$/i.test(name)){res.writeHead(404);res.end("Not found");return}
 const data=await readFile(path.join(root,name));res.writeHead(200,{"Content-Type":types[path.extname(name)]||"application/octet-stream","Cache-Control":"no-store"});res.end(data)
 }catch{res.writeHead(404);res.end("Not found")}
}).listen(Number(process.env.PORT)||4173,"127.0.0.1",()=>console.log("Quiz host: http://localhost:"+(process.env.PORT||4173)));


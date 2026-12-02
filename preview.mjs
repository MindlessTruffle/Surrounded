import {createServer} from "node:http";
import {readFile,readdir} from "node:fs/promises";
const port=Number(process.argv[2] || 8948);
const assets=new Map(Object.entries({"index.html":"text/html","style.css":"text/css","catalog.js":"text/javascript","app.js":"text/javascript","match.js":"text/javascript","tie.png":"image/png","chamber.webp":"image/webp","menu-wide.webp":"image/webp","menu-tall.webp":"image/webp","society.webp":"image/webp","audience.webp":"image/webp","chamber-portrait.webp":"image/webp","world.js":"text/javascript","debates.js":"text/javascript","assets/VT323-Regular.ttf":"font/ttf"}));
assets.set("cast/index.html","text/html");
for(const file of await readdir(new URL("./docs/cast/",import.meta.url))){
  if(file.endsWith(".mp3"))assets.set("cast/"+file,"audio/mpeg");
}
createServer(async(req,res)=>{
  const requested=req.url.split("?")[0].slice(1);
  const path=requested==="cast/"?"cast/index.html":requested||"index.html";
  if(!assets.has(path)){res.writeHead(404).end();return;}
  try{const data=await readFile(new URL("./docs/"+path,import.meta.url));res.writeHead(200,{"Content-Type":assets.get(path)+"; charset=utf-8","Cache-Control":"no-cache"}).end(data);}
  catch{res.writeHead(500).end("Could not read game file.");}
}).on("error",error=>{console.error(error.message);process.exit(1);}).listen(port,"127.0.0.1",()=>console.log("Surrounded: http://127.0.0.1:"+port+"/"));

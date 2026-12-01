// Seat coordinates are in the chamber illustration's 1280 × 720 space.
const canvas=document.querySelector("#world"), ctx=canvas.getContext("2d");
const room=new Image(), cast=new Image();
room.src="chamber.webp";cast.src="society.webp";
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
const W=1280,H=720;
const benches=[
  {y:436,x:[24,74,125,1155,1206,1256],size:57},
  {y:486,x:[22,90,168,1112,1190,1258],size:75},
  {y:546,x:[35,128,222,1058,1152,1245],size:96}
];
const places=[[2,1],[0,4],[1,2],[0,1],[1,0],[1,5],[2,3]];
const hero={x:640,y:492,size:80};
let playing=false,seat=0,cell=0,shot="heckler",phase="title",since=0,entryEnd=null,frame=0,last=0;
let lineKey="",notifyFocus=false;
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>x*x*(3-2*x);
function sprite(id,x,y,size){
  if(!cast.naturalWidth)return;
  const sw=cast.naturalWidth/3,sh=cast.naturalHeight/2;
  ctx.drawImage(cast,id%3*sw,Math.floor(id/3)*sh,sw,sh,x-size/2,y-size,size,size);
}
function occupant(row,col,active,rise,now){
  const b=benches[row],x=b.x[col],size=b.size;
  const motion=reduced.matches?0:Math.sin(now/700+col+row)*.75;
  // At rest only the head and shoulders clear the chair. Its rail masks the
  // torso throughout the rise, before the lens starts moving.
  const y=b.y+size*(active?.32-.34*rise:.23)+motion;
  ctx.save();ctx.beginPath();ctx.rect(x-size*.55,b.y-size*1.3,size*1.1,size*1.3);ctx.clip();
  if(active){sprite(cell,x,y,size);}
  else{
    ctx.fillStyle=row===2?"#182c23":"#243427";
    ctx.beginPath();ctx.ellipse(x,y-size*.72,size*.145,size*.19,0,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.moveTo(x-size*.4,y);ctx.lineTo(x-size*.32,y-size*.48);
    ctx.lineTo(x-size*.13,y-size*.57);ctx.lineTo(x+size*.10,y-size*.57);
    ctx.lineTo(x+size*.31,y-size*.49);ctx.lineTo(x+size*.39,y);ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle=active && rise>0?"#b69a64":"#65462e";ctx.fillRect(x-size*.51,b.y,size*1.02,3);
}
function draw(now){
  const w=innerWidth,h=innerHeight,dpr=canvas.width/w;
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle="#172b23";ctx.fillRect(0,0,w,h);
  const wide=Math.max(w/W,h/H);
  // Portrait devices need a view of BOTH seating wings for the establishing shot.
  const establishing=w<h?Math.min(w/W,h/H):wide;
  const [row,col]=places[seat],b=benches[row];
  const elapsed=now-since;
  const isPlay=phase==="play",isReply=shot==="debater";
  const rise=!isPlay?0:reduced.matches||isReply?1:ease(clamp((elapsed-210)/390));
  const cut=!isPlay?0:reduced.matches||isReply?1:ease(clamp((elapsed-570)/205));
  const cellBox=document.querySelector("#speakerArt").getBoundingClientRect();
  const active=isReply?hero:{x:b.x[col],y:b.y-2,size:b.size};
  const targetScale=cellBox.width>0?cellBox.width/active.size:establishing;
  const scale=establishing+(targetScale-establishing)*cut;
  const initialX=(w-W*establishing)/2,initialY=(h-H*establishing)/2;
  let tx=initialX*(1-cut)+(cellBox.left+cellBox.width/2-active.x*targetScale)*cut;
  let ty=initialY*(1-cut)+(cellBox.bottom-active.y*targetScale)*cut;
  if(phase==="title"){tx=(w-W*wide)/2;ty=(h-H*wide)/2;}
  ctx.save();
  ctx.translate(tx,ty);ctx.scale(phase==="title"?wide:scale,phase==="title"?wide:scale);
  if(room.naturalWidth){
    ctx.drawImage(room,0,0,W,H);
    // Continue the timber at the outer seats so tight shots have no hard image edge.
    if(cut>0){
      ctx.save();ctx.scale(-1,1);ctx.drawImage(room,0,0,W,H);ctx.drawImage(room,-2*W,0,W,H);ctx.restore();
    }
  }
  for(let r=0;r<benches.length;r++){
    for(let c=0;c<benches[r].x.length;c++)occupant(r,c,isPlay&&!isReply&&r===row&&c===col,rise,now);
  }
  if(isPlay && isReply)sprite(5,hero.x,hero.y,hero.size);
  if(phase==="entry"){
    const t=clamp(elapsed/1400),stride=Math.sin(t*32),p=ease(clamp((t-.14)/.7));
    const x=365+275*p,y=735-246*p,size=240-160*p;
    ctx.fillStyle="#18251e";ctx.fillRect(x-size*.13,y-size*.10,size*.095,size*.2+stride*4);
    ctx.fillRect(x+size*.03,y-size*.1,size*.095,size*.2-stride*4);
    sprite(5,x,y-Math.abs(stride)*2,size);
    document.body.dataset.beat=t<.16?"tie":t<.8?"stride":"plant";
  }
  ctx.restore();
  if(isPlay){
    document.body.dataset.camera=cut===1?"close":rise===0?"wide":"rising";
    if(cut===1 && notifyFocus){notifyFocus=false;document.dispatchEvent(new Event("speakerready"));}
  }
  if(phase==="entry"&&elapsed>=1400)skipEntry();
}
function loop(now){
  if(now-last>=25){last=now;draw(now);}
  frame=requestAnimationFrame(loop);
}
function restart(){
  cancelAnimationFrame(frame);draw(performance.now());
  if(!reduced.matches&&!document.hidden)frame=requestAnimationFrame(loop);
}
function resize(){
  const dpr=Math.min(devicePixelRatio||1,2);
  canvas.width=Math.round(innerWidth*dpr);canvas.height=Math.round(innerHeight*dpr);restart();
}
export function setHall(inPlay,chair,view,id,key){
  playing=inPlay;seat=chair;shot=view;cell=id;
  const right=benches[places[seat][0]].x[places[seat][1]]>W/2;
  document.body.dataset.actorSide=(shot==="debater"?!right:right)?"right":"left";
  if(phase!=="entry"){
    phase=playing?"play":"title";
    if(key!==lineKey){since=performance.now();notifyFocus=true;}
    lineKey=key;
  }
  draw(performance.now());
}
export function finishCamera(){
  if(phase==="play"){since=-Infinity;draw(performance.now());}
}
export function shout(){draw(performance.now());}
export function enterHall(onFinish){
  entryEnd=onFinish;phase="entry";since=performance.now();
  if(reduced.matches)skipEntry();else restart();
}
export function skipEntry(){
  if(!entryEnd)return;
  const done=entryEnd;entryEnd=null;phase="play";since=performance.now();notifyFocus=true;done();restart();
}
reduced.addEventListener("change",()=>{if(reduced.matches)skipEntry();restart();});
document.addEventListener("visibilitychange",restart);addEventListener("resize",resize);
addEventListener("scroll",()=>{if(reduced.matches)draw(performance.now());},{passive:true});
new ResizeObserver(()=>{if(reduced.matches)draw(performance.now());}).observe(document.querySelector(".reading"));
room.onload=cast.onload=restart;resize();

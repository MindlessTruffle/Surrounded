// Seat coordinates are in the chamber illustration's 1280 × 720 space.
const canvas=document.querySelector("#world"), ctx=canvas.getContext("2d");
const room=new Image(), cast=new Image();
room.src="chamber.webp";cast.src="society.webp";
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
const W=1280,H=720;
const places=[
  {x:194,y:452,size:105},{x:964,y:127,size:76},{x:120,y:335,size:95},
  {x:407,y:115,size:72},{x:177,y:234,size:87},{x:1125,y:334,size:99},{x:1044,y:479,size:106}
];
const hero={x:645,y:361,size:116};
let scoreMarks=[],pose=5;
let playing=false,seat=0,cell=0,shot="heckler",phase="title",since=0,entryEnd=null,frame=0,last=0;
let lineKey="",notifyFocus=false;
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>x*x*(3-2*x);
function sprite(id,x,y,size){
  if(!cast.naturalWidth)return;
  const sw=cast.naturalWidth/4,sh=cast.naturalHeight/2;
  ctx.drawImage(cast,id%4*sw,Math.floor(id/4)*sh,sw,sh,x-size/2,y-size,size,size);
}
function audienceSpeaker(position,rise){
  const {x,y,size}=position;
  ctx.save();ctx.beginPath();ctx.rect(x-size*.54,y-size*1.2,size*1.08,size*1.2);ctx.clip();
  sprite(cell,x,y+size*.44*(1-rise),size);
  ctx.restore();
  
}
function floorProgress(){
  for(let i=0;i<7;i++){
    const x=560+i*28,y=392+Math.abs(3-i)*1.7;
    ctx.fillStyle=scoreMarks[i]===true?"#d08923":scoreMarks[i]===false?"#97645c":"#bca77d";
    ctx.save();ctx.translate(x,y);ctx.scale(1,.48);ctx.rotate(Math.PI/4);ctx.fillRect(-8,-8,16,16);ctx.restore();
  }
}
function draw(now){
  const w=innerWidth,h=innerHeight,dpr=canvas.width/w;
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle="#faf5ea";ctx.fillRect(0,0,w,h);
  const wide=Math.max(w/W,h/H);
  // Portrait devices need a view of BOTH seating wings for the establishing shot.
  const establishing=w<h?Math.min(w/W,h/H):wide;
  const place=places[seat];
  const elapsed=now-since;
  const isPlay=phase==="play",isReply=shot==="debater";
  const rise=!isPlay?0:reduced.matches||isReply?1:ease(clamp((elapsed-210)/390));
  const cut=!isPlay?0:reduced.matches||isReply?1:ease(clamp((elapsed-570)/205));
  const cellBox=document.querySelector("#speakerArt").getBoundingClientRect();
  const active=isReply?hero:place;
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
    // Mirror the outer crowd so tight shots retain a continuous backdrop.
    if(cut>0){
      ctx.save();ctx.scale(-1,1);ctx.drawImage(room,0,0,W,H);ctx.drawImage(room,-2*W,0,W,H);ctx.restore();
    }
  }
  if(isPlay){
    floorProgress();
    if(cut>.8){
      ctx.fillStyle="rgba(250,245,234,"+(.97*(cut-.8)/.2)+")";
      ctx.fillRect(-W,-H*4,W*3,H*9);
    }
    if(isReply||cut<.8)sprite(isReply?pose:5,hero.x,hero.y,hero.size);
    if(!isReply)audienceSpeaker(place,rise);
  }
  if(phase==="entry"){
    const t=clamp(elapsed/1400),stride=Math.sin(t*32),p=ease(clamp((t-.14)/.7));
    const x=640+5*p,y=735-374*p,size=240-124*p;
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
export function setHall(inPlay,chair,view,id,key,marks,award){
  scoreMarks=marks;pose=award>=35?7:award>0?6:5;
  playing=inPlay;seat=chair;shot=view;cell=id;
  const right=places[seat].x>W/2;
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

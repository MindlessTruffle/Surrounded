import {fx} from "./audio.js";
// The inner row stays in world space through the wide shot, rise and close-up.
const canvas=document.querySelector("#world");
const ctx=canvas.getContext("2d"),cast=new Image(),audience=new Image();
const W=1280,H=720,reduced=matchMedia("(prefers-reduced-motion: reduce)");
const seats=[],rows=[];
// Broken concentric rows leave one aisle downstage. Speakers occupy ordinary seats.
for(let row=0;row<5;row++){
  const count=34+row*8,rx=375+row*68,ry=194+row*46;
  const bank=[],start=1.87,end=7.55;
  // Reserve more bench length for the larger people in the foreground.
  const arc=[0],samples=240;
  for(let k=1;k<=samples;k++){
    const a=start+(end-start)*(k-.5)/samples;
    arc.push(arc[k-1]+Math.hypot(rx*Math.sin(a),ry*Math.cos(a))/(78+22*Math.sin(a)));
  }
  let k=1;
  for(let n=0;n<count;n++){
    const target=arc[samples]*(n+.22+.5*(row%2))/count;
    while(k<samples&&arc[k]<target)k++;
    const angle=start+(end-start)*(k-1+(target-arc[k-1])/(arc[k]-arc[k-1]))/samples;
    const benchX=640+rx*Math.cos(angle),benchY=356+ry*Math.sin(angle);
    const size=74+21*Math.sin(angle)+row;
    // Feet sit downstage of the bench; hips sit back from the planted heel.
    const x=benchX+Math.sign(640-benchX)*size*.11,y=benchY+size*.32;
    bank.push(seats.length);seats.push([x,y,size]);
  }
  rows.push(bank);
}
const chairs=[rows[0][4],rows[1][25],rows[0][9],rows[1][15],rows[0][12],rows[0][26],rows[0][30]];
const depth=seats.map((_,i)=>i).sort((a,b)=>seats[a][1]-seats[b][1]);
const hero=[642,392,134];
let playing=false,seat=0,shot="",key="",since=0,award=0,pending=false,frame=0;
let lastView=null,answerView=null;
const settleStart=1630,seatDown=2450;
const clamp=v=>Math.min(1,Math.max(0,v));
const ease=v=>{v=clamp(v);return v*v*(3-2*v);};
// Reserve distinct speakers, then spread each silhouette across the surrounding tiers.
const castSize=12,wardrobe=new Int8Array(seats.length).fill(-1);
const occupied=Array.from({length:castSize},()=>[]);
function assign(i,look){wardrobe[i]=look;occupied[look].push(seats[i]);}
chairs.forEach((i,n)=>assign(i,[0,7,2,9,4,11,6][n]));
for(const i of depth){
  if(wardrobe[i]>=0)continue;
  const [x,y]=seats[i];let best=-1,bestDistance=-1;
  for(let j=0;j<castSize;j++){
    const look=(j+7*i)%castSize;
    const distance=occupied[look].reduce((min,[xx,yy])=>Math.min(min,(x-xx)**2+2*(y-yy)**2),Infinity);
    if(distance>bestDistance){best=look;bestDistance=distance;}
  }
  assign(i,best);
}
// Each drawing shares the same planted heel. Motion carries across the four ink cels.
function performancePose(time){
  if(time<620)return {cel:0,tilt:0,stretch:1};
  if(time<1120){
    const t=ease((time-620)/500);
    return {cel:t<.5?0:1,tilt:4*Math.sin(t*Math.PI),stretch:1-.025*t};
  }
  if(time<1880){
    const t=ease((time-1120)/760);
    return {cel:t<.28?1:2,tilt:3-5*t,stretch:.975+.05*t};
  }
  const settle=ease((time-1880)/480);
  return {cel:3,tilt:-2*(1-settle),stretch:1+.025*(1-settle)};
}
// Gestures pivot at the planted foot. The ink accents follow the head through the lean.
function answerPose(elapsed,hit){
  const hold=1-ease((elapsed-settleStart)/360);
  if(hit){
    const recoil=ease(elapsed/140)*Math.exp(-elapsed/650);
    const shake=Math.sin(elapsed/43)*ease(elapsed/210)*Math.exp(-elapsed/850);
    return {tilt:(-13*recoil+4*shake+4*ease(elapsed/420))*hold,stretch:1-(.09*recoil+.046*ease(elapsed/390))*hold};
  }
  const lean=ease(elapsed/460),nod=Math.sin(clamp((elapsed-540)/590)*Math.PI);
  return {tilt:(-7*lean+4*nod)*hold,stretch:1+(.05*lean-.035*nod)*hold};
}
const vein=new Path2D("M-17 -11 Q-6 -9 -7 -20 M4 -20 Q2 -9 13 -11 M14 -1 Q2 -4 4 8 M-7 8 Q-5 -3 -17 -1");
const bead=new Path2D("M0 -10 Q-10 2 -6 7 Q0 14 5 7 Q9 2 0 -10Z");
const star=new Path2D("M0 -15 Q2 -2 13 0 Q2 2 0 16 Q-2 2 -13 0 Q-2 -2 0 -15Z");
function drawTell(elapsed,hit){
  const alpha=ease((elapsed-120)/200)*(1-ease((elapsed-1350)/400));
  if(!alpha)return;
  ctx.save();ctx.globalAlpha=alpha;ctx.lineJoin="round";ctx.lineCap="round";
  ctx.translate(101,-281);
  if(hit){
    // Four pinched strokes form a manga anger vein. A nervous sweat drop slips away.
    const pulse=1+.12*Math.sin(elapsed/90);ctx.scale(pulse,pulse);
    ctx.strokeStyle="#311e24";ctx.lineWidth=8;ctx.stroke(vein);
    ctx.strokeStyle="#ff5755";ctx.lineWidth=4;ctx.stroke(vein);
    ctx.translate(-90,10+10*ease(elapsed/1000));
    ctx.fillStyle="#9ae8fc";ctx.fill(bead);ctx.lineWidth=2;ctx.strokeStyle="#263139";ctx.stroke(bead);
  }else{
    // A deliberate chin lift and a single polished glint sell the smug pause.
    ctx.rotate(.16*Math.sin(elapsed/240));ctx.fillStyle="#ffe45d";ctx.fill(star);ctx.strokeStyle="#382b24";ctx.lineWidth=2.5;ctx.stroke(star);
  }
  ctx.restore();
}
function student(i,time,reaction,answerTime=null){
  if(!audience.naturalWidth)return;
  const [x,y,size]=seats[i],pose=performancePose(time);
  const sw=audience.naturalWidth/castSize,sh=audience.naturalHeight/4;
  ctx.save();ctx.translate(x,y);
  ctx.scale(x<W/2?size/305:-size/305,size/305);
  const acting=answerTime!==null&&answerTime<settleStart+360?answerPose(answerTime,award>0):pose;
  ctx.rotate(reaction*.075+acting.tilt*Math.PI/180);ctx.scale(1,acting.stretch);
  // Sprite resolution can change independently of its size on the bench.
  ctx.drawImage(audience,wardrobe[i]*sw,pose.cel*sh,sw,sh,-112,-314,360,320);
  if(answerTime!==null)drawTell(answerTime,award>0);
  ctx.restore();
}
function suit(id,x,y,size){
  if(!cast.naturalWidth)return;
  const sw=cast.naturalWidth/4,sh=cast.naturalHeight/2;
  ctx.drawImage(cast,id%4*sw,sh,sw,sh,x-size/2,y-size,size,size);
}
function drawFloor(){
  ctx.fillStyle="#f3e8d5";ctx.fillRect(-3500,-2000,8500,5400);
  for(let r=rows.length-1;r>=0;r--){
    ctx.beginPath();ctx.ellipse(640,356,375+68*r,194+46*r,0,1.87,7.55);
    ctx.lineWidth=22;ctx.strokeStyle="#786757";ctx.stroke();
    ctx.lineWidth=14;ctx.strokeStyle=r%2?"#b59d80":"#bfac93";ctx.stroke();
  }
  ctx.lineWidth=1.5;ctx.strokeStyle="#9f9f9f";
  ctx.beginPath();ctx.ellipse(640,376,254,131,0,0,Math.PI*2);ctx.stroke();
}
function spotlight(x,y,size,strength){
  if(strength<=0)return;
  ctx.save();ctx.translate(x,y-size*.51);ctx.scale(1,1.25);
  const light=ctx.createRadialGradient(0,0,size*.34,0,0,size*1.18);
  light.addColorStop(0,"rgba(219,219,219,.10)");
  light.addColorStop(.54,"rgba(41,41,41,.17)");
  light.addColorStop(1,"rgba(28,28,28,.81)");
  ctx.globalAlpha=strength;ctx.fillStyle=light;ctx.fillRect(-4000,-3000,8000,6000);ctx.restore();
}
function draw(now){
  const w=innerWidth,h=innerHeight,dpr=canvas.width/w;
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle="#f5f5f5";ctx.fillRect(0,0,w,h);
  const time=reduced.matches?Infinity:now-since;
  const reply=shot==="debater",hit=reply&&award>0;
  const rise=reply?1:ease((time-620)/1250),point=reply?1:ease((time-1880)/410);
  const cut=playing?ease((time-(reply?seatDown:3140))/(reply?560:530)):0;
  const wide=playing?Math.min(w/(w<h?1020:W),h/H):Math.max(w/W,h/H);
  const [ax,ay,size]=reply?hero:seats[seat];
  const box=document.querySelector("#speakerArt").getBoundingClientRect();
  const portraitScale=reply?.96:1.18;
  const close=Math.max(wide,box.width/size*portraitScale);
  let scale=wide+(close-wide)*cut;
  // Make room for the extended hand on the side facing the dialogue.
  const aimX=reply?.5:ax<W/2?.36:.64;
  let tx=(w-W*wide)/2*(1-cut)+(box.left+box.width*aimX-ax*close)*cut;
  let ty=(h-H*wide)/2*(1-cut)+(box.bottom+(reply?-box.width*.02:0)-ay*close)*cut;
  const acting=playing&&reply&&time<seatDown;
  if(playing&&reply&&cut<1){
    const [sx,sy,ss]=seats[seat];
    const zoom=Math.max(wide,Math.min(h*.52,w*.56)/ss);
    const pan=ease(time/470);
    const start=answerView||{scale:zoom,tx:w*.5-sx*zoom,ty:h*.78-sy*zoom,w,h};
    const reactionScale=start.scale+(zoom-start.scale)*pan;
    const left=start.tx*w/start.w*(1-pan)+(w*.5-sx*zoom)*pan;
    const top=start.ty*h/start.h*(1-pan)+(h*.78-sy*zoom)*pan;
    scale=reactionScale*(1-cut)+close*cut;
    tx=left*(1-cut)+(box.left+box.width*aimX-ax*close)*cut;
    ty=top*(1-cut)+(box.bottom-box.width*.02-ay*close)*cut;
  }
  lastView={scale,tx,ty,w,h};
  ctx.save();ctx.translate(tx,ty);ctx.scale(scale,scale);
  drawFloor();
  let heroDrawn=false;
  for(const i of depth){
    const [x,y,memberSize]=seats[i];
    const screenX=tx+x*scale,screenY=ty+y*scale,margin=memberSize*scale*1.2;
    if(playing&&!heroDrawn&&y>hero[1]+35){
      suit(reply?(award>=35?7:award?6:5):5,...hero);heroDrawn=true;
    }
    if(screenX < -margin || screenX > w+margin || screenY < -margin || screenY > h+margin)continue;
    const distance=Math.hypot(x-seats[seat][0],y-seats[seat][1]);
    const t=(time-160-distance*.8)/980;
    const reaction=playing&&hit&&t>0&&t<1?Math.sin(t*Math.PI*2)*Math.sin(t*Math.PI):0;
    const selected=playing&&i===seat;
    const poseTime=selected&&!reply?time:0;
    if(selected&&(acting||(!reply&&point>.08)))continue;
    student(i,poseTime,reaction*2);
  }
  if(playing&&reply&&cut<1)spotlight(...seats[seat],1-cut);
  if(playing)spotlight(ax,ay,size,reply?cut:Math.max(rise*.77,cut));
  if(acting){
    const sit=ease((time-settleStart)/(seatDown-settleStart));
    student(seat,2350*(1-sit),0,time);
  }
  // Keep the standing silhouette and pointing hand clear of nearer rows.
  if(playing&&!reply&&point>.08)student(seat,time,0);
  ctx.restore();
  if(playing){
    const previousCamera = document.body.dataset.camera;
    document.body.dataset.camera=cut===1?"close":reply?(acting?(time<settleStart?(hit?"flustered":"smug"):"sitting"):"reaction"):point===1?"pointing":rise?"rising":"wide";
    if(document.body.dataset.phase==="play" && document.body.dataset.camera==="rising" && previousCamera!=="rising" && !document.querySelector("#whisper[open]")) fx("bench");
    if(cut===1&&pending){pending=false;document.dispatchEvent(new Event("speakerready"));}
  }
  if(playing && cut<1 && !document.hidden)frame=requestAnimationFrame(draw);
}
function repaint(){cancelAnimationFrame(frame);draw(performance.now());}
function resize(){
  // Use native density on phones while bounding the backing store on large displays.
  const ratio=Math.min(devicePixelRatio||1,Math.sqrt(16777216/(innerWidth*innerHeight)));
  canvas.width=Math.round(innerWidth*ratio);canvas.height=Math.round(innerHeight*ratio);
  ctx.imageSmoothingQuality="high";
  repaint();
}
export function setHall(inPlay,chair,view,lineKey,points){
  if(view==="debater"&&key!==lineKey)answerView=playing&&shot==="heckler"?lastView:null;
  playing=inPlay;seat=chairs[chair];shot=view;award=points;
  document.body.dataset.actorSide=(view==="debater"?seats[seat][0]<W/2:seats[seat][0]>W/2)?"right":"left";
  if(key!==lineKey){key=lineKey;since=performance.now();pending=true;}
  repaint();
}
export function finishCamera(){since=-Infinity;repaint();}
audience.onload=repaint;audience.src="audience.webp";
cast.onload=repaint;cast.src="society.webp";
addEventListener("resize",resize);addEventListener("scroll",repaint,{passive:true});
new ResizeObserver(repaint).observe(document.querySelector(".reading"));
document.addEventListener("visibilitychange",repaint);reduced.addEventListener("change",repaint);resize();

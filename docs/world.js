// The inner row stays in world space through the wide shot, rise and close-up.
const canvas=document.querySelector("#world");
const ctx=canvas.getContext("2d"),cast=new Image(),audience=new Image();
const W=1280,H=720,reduced=matchMedia("(prefers-reduced-motion: reduce)");
const seats=[],rows=[];
// Broken concentric rows leave one aisle downstage. Speakers occupy ordinary seats.
for(let row=0;row<5;row++){
  const count=34+row*8,rx=375+row*68,ry=194+row*46;
  const bank=[];
  for(let n=0;n<count;n++){
    const angle=1.84+(Math.PI*2-.54)*(n+(row%2)*.4)/(count-1);
    const x=640+rx*Math.cos(angle),y=370+ry*Math.sin(angle);
    const size=79+24*Math.sin(angle)+row*2;
    bank.push(seats.length);seats.push([x,y,size]);
  }
  rows.push(bank);
}
const chairs=[rows[0][4],rows[1][25],rows[0][9],rows[1][15],rows[0][12],rows[0][26],rows[0][30]];
const depth=seats.map((_,i)=>i).sort((a,b)=>seats[a][1]-seats[b][1]);
const hero=[642,404,160];
let playing=false,seat=0,shot="",key="",since=0,award=0,pending=false,frame=0;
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
function student(i,rise,point,reaction){
  if(!audience.naturalWidth)return;
  const [x,y,size]=seats[i],standing=point>.08||rise>.94;
  const sw=audience.naturalWidth/castSize,sh=audience.naturalHeight/2;
  ctx.save();ctx.translate(x,y);
  ctx.scale(x<W/2?size/305:-size/305,size/305);
  ctx.rotate(reaction*.075-(standing?0:rise*.07));
  if(!standing)ctx.translate(0,-23*rise-4*Math.abs(reaction));
  ctx.drawImage(audience,wardrobe[i]*sw,standing?sh:0,sw,sh,-sw/2,-sh+6,sw,sh);
  ctx.restore();
}
function suit(id,x,y,size){
  if(!cast.naturalWidth)return;
  const sw=cast.naturalWidth/4,sh=cast.naturalHeight/2;
  ctx.drawImage(cast,id%4*sw,sh,sw,sh,x-size/2,y-size,size,size);
}
function drawFloor(){
  ctx.fillStyle="#e6e6e6";ctx.fillRect(-3500,-2000,8500,5400);
  for(let r=rows.length-1;r>=0;r--){
    ctx.beginPath();ctx.ellipse(640,356-r*.36,375+68*r,190+46*r,0,1.83,7.58);
    ctx.lineWidth=22;ctx.strokeStyle="#666666";ctx.stroke();
    ctx.lineWidth=14;ctx.strokeStyle=r%2?"#989898":"#a4a4a4";ctx.stroke();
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
  const rise=reply?1:ease((time-650)/820),point=reply?1:ease((time-1420)/450);
  const cut=playing?ease((time-(reply?(hit?2130:550):2500))/(reply?620:530)):0;
  const wide=playing?Math.min(w/(w<h?1020:W),h/H):Math.max(w/W,h/H);
  const [ax,ay,size]=reply?hero:seats[seat];
  const box=document.querySelector("#speakerArt").getBoundingClientRect();
  const close=Math.max(wide,box.width/size*(reply?1.16:1));
  const scale=wide+(close-wide)*cut;
  const tx=(w-W*wide)/2*(1-cut)+(box.left+box.width/2-ax*close)*cut;
  const ty=(h-H*wide)/2*(1-cut)+(box.bottom+(reply?box.width*.08:0)-ay*close)*cut;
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
    const standing=selected?(reply?1-ease((time-160)/800):rise):0;
    if(selected&&!reply&&point>.08)continue;
    student(i,standing,selected&&!reply?point:0,reaction*2);
  }
  if(playing)spotlight(ax,ay,size,reply?cut:Math.max(rise*.77,cut));
  // Keep the standing silhouette and pointing hand clear of nearer rows.
  if(playing&&!reply&&point>.08)student(seat,rise,point,0);
  ctx.restore();
  if(playing){
    document.body.dataset.camera=cut===1?"close":reply&&hit?"reaction":point===1?"pointing":rise?"rising":"wide";
    if(cut===1&&pending){pending=false;document.dispatchEvent(new Event("speakerready"));}
  }
  if(playing && cut<1 && !document.hidden)frame=requestAnimationFrame(draw);
}
function repaint(){cancelAnimationFrame(frame);draw(performance.now());}
function resize(){
  const ratio=Math.min(devicePixelRatio||1,2);
  canvas.width=Math.round(innerWidth*ratio);canvas.height=Math.round(innerHeight*ratio);repaint();
}
export function setHall(inPlay,chair,view,lineKey,points){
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

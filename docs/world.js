// The inner row stays in world space through the wide shot, rise and close-up.
const canvas=document.querySelector("#world");
const ctx=canvas.getContext("2d"),cast=new Image();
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
const hero=[642,379,130];
const shirts=["#b1b7a6","#e9e3d8","#929c91","#d6c8ac","#bcc2b4","#ece7dd","#a9aca1"];
const ink="#293028", paper="#f6efdf";
let playing=false,seat=0,shot="",key="",since=0,award=0,pending=false,frame=0;
const clamp=v=>Math.min(1,Math.max(0,v));
const ease=v=>{v=clamp(v);return v*v*(3-2*v);};
function shape(path,fill){
  const p=new Path2D(path);
  if(fill){ctx.fillStyle=fill;ctx.fill(p);}
  ctx.stroke(p);
}
function student(i,rise,point,reaction,accent){
  const [x,y,size]=seats[i], direction=x<W/2?1:-1;
  ctx.save();ctx.translate(x,y);ctx.scale(direction*size/100,size/100);
  ctx.lineJoin="round";ctx.lineCap="round";ctx.strokeStyle=ink;ctx.lineWidth=1.35;
  // Knees straighten above the shared bench while the feet stay planted.
  const hip=-19-17*rise,kneeX=15-11*rise,kneeY=-18-2*rise;
  shape(`M-9 ${hip-4} Q7 ${hip-5} ${kneeX+4} ${kneeY} L10 -2 L4 -2 L${kneeX-4} ${kneeY+4} Q-12 ${hip+8} -9 ${hip-4}Z`,"#586157");
  shape("M4 -3 Q10 -4 15 -1 L15 0 L3 0Z",ink);
  ctx.translate(0,hip+reaction*2);
  ctx.rotate((.08-.13*rise)+reaction*.15);
  shape("M-5 -38 Q-12 -37 -13 -23 L-12 1 Q-3 4 9 1 L7 -25 Q6 -35 0 -38Z",shirts[(i*3+Math.floor(i/9))%shirts.length]);
  shape("M-3 -42 L-4 -37 Q-1 -33 4 -36 L4 -43Z",paper);
  shape("M-8 -54 Q-8 -63 1 -61 Q10 -61 9 -51 L11 -47 L8 -46 Q7 -40 3 -40 Q-5 -40 -8 -51Z",paper);
  const hair=[
   "M-9 -47 Q-15 -62 -3 -64 Q9 -69 11 -55 L6 -56 L1 -50 L0 -55 L-5 -47 L-5 -44Z",
   "M-10 -45 Q-14 -64 -2 -65 Q10 -65 10 -54 Q5 -55 3 -58 Q1 -50 -3 -46 L-4 -38 L-11 -39Z",
   "M-9 -47 L-13 -56 L-9 -56 L-11 -61 L-6 -61 L-5 -66 L0 -64 L5 -67 L7 -62 Q13 -60 10 -54 L4 -55 L-5 -48Z"
  ];
  shape(hair[i%3],ink);
  // Continuous shoulder, elbow, wrist and fingertip on the same body.
  const ex=-4+25*point,ey=-10-18*point-8*Math.abs(reaction),wx=8+34*point,wy=-5-27*point-20*Math.abs(reaction);
  shape(`M-6 -32 Q0 -33 2 -27 L${ex+2} ${ey-2} L${wx} ${wy-2} L${wx+4+5*point} ${wy-2-point} Q${wx+10*point} ${wy+1} ${wx+3} ${wy+1} L${wx} ${wy+4} L${ex-3} ${ey+4} Q${ex-6} ${ey+3} -9 -22`,paper);
  shape("M-6 -33 Q0 -34 2 -27 L3 -23 L-7 -19 L-10 -25",shirts[(i*3+Math.floor(i/9))%shirts.length]);
  if(Math.abs(reaction)>.5){ctx.save();ctx.strokeStyle="#6d705e";shape("M-18 -52 Q-22 -56 -20 -60 M-22 -48 L-26 -53");ctx.restore();}
  if(accent>0){
    ctx.globalAlpha=accent;ctx.strokeStyle="#aa7427";ctx.lineWidth=1.8;
    shape("M13 -67 L17 -73 M18 -62 L25 -66");
  }
  ctx.restore();
}
function suit(id,x,y,size){
  if(!cast.naturalWidth)return;
  const sw=cast.naturalWidth/4,sh=cast.naturalHeight/2;
  ctx.save();ctx.translate(x,y);ctx.scale(size/100,size/100);ctx.strokeStyle=ink;ctx.lineWidth=1.2;shape("M-17 -16 L16 -16 L13 29 L3 29 L0 0 L-4 29 L-13 29Z","#263a30");shape("M-14 28 L-3 28 L-3 32 L-19 32Z M3 28 L13 28 L18 32 L3 32Z",ink);ctx.restore();
  ctx.drawImage(cast,id%4*sw,sh,sw,sh,x-size/2,y-size,size,size);
}
function drawFloor(){
  ctx.fillStyle="#f3e5c9";ctx.fillRect(-3500,-2000,8500,5400);
  for(let r=rows.length-1;r>=0;r--){
    ctx.beginPath();ctx.ellipse(640,356-r*.36,375+68*r,190+46*r,0,1.83,7.58);
    ctx.lineWidth=22;ctx.strokeStyle="#726450";ctx.stroke();
    ctx.lineWidth=14;ctx.strokeStyle=r%2?"#ac9675":"#b7a27f";ctx.stroke();
  }
  ctx.lineWidth=1.5;ctx.strokeStyle="#b49d76";
  ctx.beginPath();ctx.ellipse(640,376,254,131,0,0,Math.PI*2);ctx.stroke();
}
function spotlight(x,y,size,strength){
  if(strength<=0)return;
  ctx.save();ctx.translate(x,y-size*.51);ctx.scale(1,1.25);
  const light=ctx.createRadialGradient(0,0,size*.34,0,0,size*1.18);
  light.addColorStop(0,"rgba(255,218,126,.10)");
  light.addColorStop(.54,"rgba(30,43,60,.17)");
  light.addColorStop(1,"rgba(17,29,51,.81)");
  ctx.globalAlpha=strength;ctx.fillStyle=light;ctx.fillRect(-4000,-3000,8000,6000);ctx.restore();
}
function draw(now){
  const w=innerWidth,h=innerHeight,dpr=canvas.width/w;
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle="#faf5ea";ctx.fillRect(0,0,w,h);
  const time=reduced.matches?Infinity:now-since;
  const reply=shot==="debater",hit=reply&&award>0;
  const rise=reply?1:ease((time-650)/820),point=reply?1:ease((time-1420)/450);
  const cut=playing?ease((time-(reply?(hit?2130:550):2500))/(reply?620:530)):0;
  const wide=playing?Math.min(w/(w<h?1020:W),h/H):Math.max(w/W,h/H);
  const [ax,ay,size]=reply?hero:seats[seat];
  const box=document.querySelector("#speakerArt").getBoundingClientRect();
  const close=Math.max(wide,box.width/size);
  const scale=wide+(close-wide)*cut;
  const tx=(w-W*wide)/2*(1-cut)+(box.left+box.width/2-ax*close)*cut;
  const ty=(h-H*wide)/2*(1-cut)+(box.bottom-ay*close)*cut;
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
    student(i,standing,selected&&!reply?point:0,reaction*2,selected&&!reply?rise:0);
  }
  if(playing)spotlight(ax,ay,size,reply?cut:Math.max(rise*.77,cut));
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
cast.onload=repaint;cast.src="society.webp";
addEventListener("resize",resize);addEventListener("scroll",repaint,{passive:true});
new ResizeObserver(repaint).observe(document.querySelector(".reading"));
document.addEventListener("visibilitychange",repaint);reduced.addEventListener("change",repaint);resize();

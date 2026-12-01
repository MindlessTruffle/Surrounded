// The inner row stays in world space through the wide shot, rise and close-up.
const canvas=document.querySelector("#world");
let ctx=canvas.getContext("2d");
const softRow=document.createElement("canvas");
let cachedRow="";
const room=new Image(), cast=new Image();
const softRoom=document.createElement("canvas");
const W=1280,H=720, reduced=matchMedia("(prefers-reduced-motion: reduce)");
const seats=[
  [318,485,123],[859,195,89],[274,337,112],[444,193,87],
  [345,251,99],[1003,335,111],[954,487,124]
];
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
  // Seat and back stay put while knees straighten and shoulders rise.
  shape("M-14 -33 L-18 -34 L-17 -15 L8 -15 L9 -18 L-12 -19 Z","#907e64");
  shape("M-14 -15 L-16 0 M6 -15 L9 0");
  const hip=-19-17*rise,kneeX=15-11*rise,kneeY=-18-2*rise;
  shape(`M-9 ${hip-4} Q7 ${hip-5} ${kneeX+4} ${kneeY} L10 -2 L4 -2 L${kneeX-4} ${kneeY+4} Q-12 ${hip+8} -9 ${hip-4}Z`,"#586157");
  shape("M4 -3 Q10 -4 15 -1 L15 0 L3 0Z",ink);
  ctx.translate(0,hip+reaction*2);
  ctx.rotate((.08-.13*rise)+reaction*.15);
  shape("M-5 -38 Q-12 -37 -13 -23 L-12 1 Q-3 4 9 1 L7 -25 Q6 -35 0 -38Z",shirts[i]);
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
  shape("M-6 -33 Q0 -34 2 -27 L3 -23 L-7 -19 L-10 -25",shirts[i]);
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
function drawRow(reply,hit,time){
    for(const i of [1,3,4,2,5,0,6]){
      if(i===seat&&!reply)continue;
      const t=(time-220-Math.abs(i-seat)*105)/1200;
      const reaction=hit&&t>0&&t<1?Math.sin(t*Math.PI*2)*Math.sin(t*Math.PI):0;
      student(i,i===seat&&reply?1-ease((time-180)/850):0,0,reaction*2,0);
    }
    if(!reply)suit(5,...hero);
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
  if(room.naturalWidth){
    for(const tile of (cut>0?[-1,0,1]:[0])){
      ctx.save();ctx.translate(tile===-1?0:tile===1?W*2:0,0);if(tile)ctx.scale(-1,1);
      ctx.drawImage(room,0,0,W,H);
      if(cut && softRoom.width===W){ctx.globalAlpha=cut;ctx.drawImage(softRoom,0,0);ctx.globalAlpha=1;}
      ctx.restore();
    }
  }
  if(playing){
    if(cut<1){ctx.save();ctx.globalAlpha=1-cut;drawRow(reply,hit,time);ctx.restore();}
    if(cut>0){
      if(cachedRow!==key){
        softRow.width=W;softRow.height=H;
        const original=ctx;
        const layer=document.createElement("canvas");layer.width=W;layer.height=H;
        ctx=layer.getContext("2d");drawRow(reply,false,Infinity);ctx=original;
        const blur=softRow.getContext("2d");blur.filter="blur(8px)";blur.drawImage(layer,0,0);
        cachedRow=key;
      }
      ctx.save();ctx.globalAlpha=cut;ctx.drawImage(softRow,0,0);ctx.restore();
    }
    if(reply)suit(award>=35?7:award?6:5,...hero);
    if(!reply)student(seat,rise,point,0,rise);
  }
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
  playing=inPlay;seat=chair;shot=view;award=points;
  document.body.dataset.actorSide=(view==="debater"?seats[chair][0]<W/2:seats[chair][0]>W/2)?"right":"left";
  if(key!==lineKey){key=lineKey;since=performance.now();pending=true;}
  repaint();
}
export function finishCamera(){since=-Infinity;repaint();}
room.onload=()=>{
  softRoom.width=W;softRoom.height=H;
  const buffer=softRoom.getContext("2d");buffer.filter="blur(7px)";buffer.drawImage(room,-5,-5,W+10,H+10);repaint();
};
cast.onload=()=>{cachedRow="";repaint();};room.src="chamber.webp";cast.src="society.webp";
addEventListener("resize",resize);addEventListener("scroll",repaint,{passive:true});
new ResizeObserver(repaint).observe(document.querySelector(".reading"));
document.addEventListener("visibilitychange",repaint);reduced.addEventListener("change",repaint);resize();

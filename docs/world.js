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
const ns="http://www.w3.org/2000/svg";
const ink="#202020",skin="#f8f8f8";
const hairstyles=[
  "M-9 -4Q-14 -8 -11 -13Q-13 -17 -9 -20Q-8 -25 -3 -23Q2 -27 6 -23Q13 -24 13 -17L10 -11 6 -14 4 -9 2 -13 -3 -7 -4 -10 -6 -3Z",
  "M-8 -2Q-14 -14 -7 -20Q4 -28 12 -17L11 -13 5 -15 1 -8 -3 -6 -5 -1Z M-8 -15Q-19 -26 -19 -11Q-18 -1 -24 6Q-14 4 -11 -4Z",
  "M-9 -4Q-12 -12 -10 -17L-6 -21Q5 -25 11 -18L12 -15 4 -17 -2 -15 -5 -8 -6 -4Z",
  "M-10 6L-11 -13Q-8 -25 3 -23Q12 -20 12 -12L7 -15 5 -11 2 -15 -2 -9 -2 12 -7 8 -12 13Z",
  "M-8 -2Q-14 -13 -8 -20Q5 -28 12 -16Q4 -17 -1 -9L-5 -3Z M-9 -18Q-18 -23 -18 -14Q-17 -6 -9 -10Z",
  "M-9 -1L-11 -14 -14 -16 -8 -17 -9 -23 -4 -21 1 -26 2 -22 10 -24 8 -21 14 -19 9 -13 3 -12 2 -15 -4 -8 -5 -2Z",
  "M-11 2Q-15 -12 -9 -19Q1 -27 9 -20L13 -14 9 -16 5 -9 3 -12 0 -5 -2 3 -7 1 -12 6Z",
  "M-9 -4Q-15 -11 -11 -19L-15 -22Q-6 -21 -2 -24Q9 -25 13 -17L8 -15Q0 -17 -3 -12L-5 -4Z",
  "M-9 -4Q-13 -16 -6 -21Q6 -25 12 -16L6 -15 3 -10 0 -12 -4 -5Z M-10 -8Q-18 -2 -12 2Q-19 8 -13 11Q-16 16 -11 19L-6 11 -9 7 -5 1Z",
  "M-11 6Q-16 2 -12 -7Q-16 -16 -10 -20Q-7 -25 0 -23Q9 -27 13 -15L9 -12 6 -15 5 -9 1 -13 -1 -5 -4 -6 -5 6 -9 3Z",
  "M-9 -3L-13 -9 -10 -11 -13 -15 -9 -15 -9 -21 -5 -20 1 -24 4 -21 11 -21 9 -18 14 -16 8 -12 6 -14 1 -9 1 -13 -5 -6Z",
  "M-10 0L-12 -8 -10 -12 -13 -16 -8 -17 -9 -21 -3 -20 0 -24 2 -20 10 -23 9 -19 14 -16 8 -10 6 -13 2 -8 1 -12 -4 -5 -5 0Z"
];
const cloth=["#d8d8d8","#707070","#f5f5f5","#ccc","#ededed","#aaa","#eee","#999","#c8c8c8","#444","#c1c1c1","#e2e2e2"];
const garment=[
 "M-9 -24L1 -18 7 -24 M-4 -15L1 -6 5 -16",
 "M-8 -28L-10 -8 M-5 -27L-7 -8",
 "M-6 -28L0 -22 6 -27 8 -23 4 -19 0 -22 -4 -18Z",
 "M-9 -20L7 -21 M-10 -15L7 -16 M-11 -10L7 -11",
 "M-5 -28L0 -17 5 -27 M0 -17L0 -2",
 "M-6 -27L0 -20 5 -27 M0 -20L-2 -5",
 "M-8 -24Q1 -17 7 -23 M-10 -6L-6 -9",
 "M-6 -28L0 -18 6 -27 M-9 -6L8 -6",
 "M-7 -27L-5 -17 4 -17 6 -26 M-5 -15L3 -15 2 -10 -4 -10Z",
 "M-9 -25Q0 -32 8 -25L3 -21Z M-1 -20L-2 -14 M3 -20L4 -15",
 "M-6 -28L0 -22 -4 -15 -7 -20 M4 -24L0 -4",
 "M-9 -20L7 -21 M-10 -12L7 -13"
];
function path(d,fill="none"){return '<path d="'+d+'" fill="'+fill+'"/>';}
function figure(look,rise=0,point=0){
  const hip=-22-23*rise,knee=19-16*rise,lean=(look%4-1)*4*(1-rise)+3*point;
  const pants=look%3===0?"#505050":"#939393";
  const leg=path(`M-9 ${hip-1} Q3 ${hip-4} ${knee+5} -24 L${knee+4} -19 9 -3 3 -3 ${knee-3} -17 Q-8 ${hip+9} -10 ${hip+2}Z`,pants);
  const shoe=path("M3 -4L10 -4 13 -2 18 -1 18 1 2 1Z","#3a3a3a");
  const ex=-2+23*point,ey=(-10-look%3*2)*(1-point)-30*point;
  const wx=(look%2?7:13)+31*point,wy=(-7-look%4*3)*(1-point)-34*point;
  const arm=path(`M-6 -25Q-1 -27 1 -22L${ex+3} ${ey-1}L${wx} ${wy-2} L${wx+3+7*point} ${wy-3} Q${wx+6+5*point} ${wy-1} ${wx+4} ${wy} L${wx+3} ${wy+3}L${ex-2} ${ey+5}Q${ex-5} ${ey+5} -9 -19Z`,skin);
  const sleeve=path("M-6 -29Q0 -29 2 -23L4 -17 -6 -14 -10 -21Q-11 -26 -6 -29Z",cloth[look]);
  const head=path("M-8 -13Q-8 -23 1 -22Q10 -22 10 -13L10 -9 13 -6 10 -5 9 -1 4 2 0 1 -2 6 -7 4 -5 -2Q-10 -6 -8 -13Z",skin)+path(hairstyles[look],look===7||look===4?"#acacac":ink);
  return '<g transform="translate(-3 -2)">'+leg+shoe+'</g>'+leg+shoe+
    `<g transform="translate(0 ${hip}) rotate(${lean})">`+
    path("M-5 -31Q-11 -30 -12 -23L-13 0Q-5 4 9 1L8 -8 9 -19Q9 -26 3 -30Z",cloth[look])+path(garment[look])+path("M-10 -7L-6 -5 M5 -5L2 -3")+
    `<g transform="translate(0 -31) rotate(${point*5})">`+head+'</g>'+arm+sleeve+'</g>';
}
function svgCrowd(svg,seats,depth,wardrobe){
  svg.innerHTML='<defs>'+hairstyles.map((_,i)=>'<g id="ink-person-'+i+'">'+figure(i)+'</g>').join("")+
    '<radialGradient id="ink-spot" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="100"><stop offset=".27" stop-color="#fff" stop-opacity=".05"/><stop offset=".64" stop-color="#222" stop-opacity=".25"/><stop offset="1" stop-color="#161616" stop-opacity=".81"/></radialGradient></defs><g class="ink-camera"><g class="ink-seats"/><rect class="ink-light" x="-5000" y="-5000" width="10000" height="10000" fill="url(#ink-spot)" stroke="none"/><g class="ink-lead"/></g>';
  const camera=svg.querySelector(".ink-camera"),bank=svg.querySelector(".ink-seats"),lead=svg.querySelector(".ink-lead"),light=svg.querySelector(".ink-light");
  const actors=[],transforms=[];
  function element(tag,parent){const node=document.createElementNS(ns,tag);parent.append(node);return node;}
  for(const i of depth){
    const [x,y,size]=seats[i],scale=size/100;
    transforms[i]=`translate(${x} ${y}) scale(${x<640?scale:-scale} ${scale})`;
    const slot=element("g",bank);slot.setAttribute("transform",transforms[i]);
    const person=actors[i]=element("use",slot);person.setAttribute("href","#ink-person-"+wardrobe[i]);
  }
  let previousSeat=-1,previousPose="";
  return function render({tx,ty,scale,playing,seat,reply,rise,point,hit,time,focus,strength}){
    camera.setAttribute("transform",`translate(${tx} ${ty}) scale(${scale})`);
    if(previousSeat>=0)actors[previousSeat].removeAttribute("visibility");
    const sittingBack=reply&&time<1000;
    const active=playing&&(!reply||sittingBack);
    lead.style.display=active?"":"none";
    if(active){
      actors[seat].setAttribute("visibility","hidden");
      lead.setAttribute("transform",transforms[seat]);
      const lift=sittingBack?1-ease((time-140)/840):rise;
      const reach=sittingBack?1-ease(time/460):point;
      const pose=wardrobe[seat]+":"+lift.toFixed(2)+":"+reach.toFixed(2);
      if(previousPose!==pose){lead.innerHTML=figure(wardrobe[seat],lift,reach);previousPose=pose;}
    }
    previousSeat=active?seat:-1;
    for(const i of depth){
      const t=(time-160-Math.hypot(seats[i][0]-seats[seat][0],seats[i][1]-seats[seat][1])*.8)/980;
      const angle=playing&&hit&&t>0&&t<1?Math.sin(t*Math.PI*2)*Math.sin(t*Math.PI)*14:0;
      if(angle)actors[i].setAttribute("transform","rotate("+angle.toFixed(1)+")");
      else if(actors[i].hasAttribute("transform"))actors[i].removeAttribute("transform");
    }
    const [x,y,size]=focus;
    light.setAttribute("transform",`translate(${x} ${y-size*.52}) scale(${size*.012} ${size*.015})`);
    light.setAttribute("opacity",strength);
  };
}

const svg=document.querySelector("#ink-world"),toggle=document.querySelector("#art-mode");
let useSvg=false,drawSvg;
try{useSvg=localStorage.getItem("surrounded.art")==="svg";}catch{}
function applyStyle(){
  document.body.dataset.art=useSvg?"svg":"illustrated";
  svg.style.display=useSvg?"block":"none";
  toggle.setAttribute("aria-pressed",String(useSvg));
  toggle.querySelector("strong").textContent=useSvg?"SVG":"Illustrated";
  if(useSvg&&!drawSvg)drawSvg=svgCrowd(svg,seats,depth,wardrobe);
}
toggle.onclick=()=>{
  useSvg=!useSvg;
  try{localStorage.setItem("surrounded.art",useSvg?"svg":"illustrated");}catch{}
  applyStyle();repaint();
};
applyStyle();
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
  if(useSvg){
    if(playing)suit(reply?(award>=35?7:award?6:5):5,...hero);
    drawSvg({tx,ty,scale,playing,seat,reply,rise,point,hit,time,focus:reply?hero:seats[seat],strength:playing?(reply?cut:Math.max(rise*.77,cut)):0});
  }else{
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

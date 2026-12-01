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
const hero=[642,392,134];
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
const poseHref=(look,cel)=>"crowd-poses.svg#person-"+look+"-"+cel;
function svgCrowd(svg,seats,depth,wardrobe){
  svg.innerHTML='<defs><radialGradient id="ink-spot" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="100"><stop offset=".27" stop-color="#fff" stop-opacity=".05"/><stop offset=".64" stop-color="#222" stop-opacity=".25"/><stop offset="1" stop-color="#161616" stop-opacity=".81"/></radialGradient></defs><g class="ink-camera"><g class="ink-seats"/><rect class="ink-light" x="-5000" y="-5000" width="10000" height="10000" fill="url(#ink-spot)" stroke="none"/><g class="ink-lead"/></g>';
  const camera=svg.querySelector(".ink-camera"),bank=svg.querySelector(".ink-seats"),lead=svg.querySelector(".ink-lead"),light=svg.querySelector(".ink-light");
  const titleFrame=document.createElementNS(ns,"g");
  svg.append(titleFrame);
  let titleSize="";
  function fitTitleCrowd(w,h){
    if(titleSize===w+"x"+h)return;
    titleSize=w+"x"+h;
    const unit=Math.min(w,h);
    const prints=[];
    function add(x,y,height,direction,look){
      const scale=height/100;
      prints.push({y,markup:'<use href="'+poseHref(look%castSize,0)+'" transform="translate('+x+' '+y+') scale('+direction*scale+' '+scale+')"/>'});
    }
    for(let row=0;row<3;row++){
      const size=unit*(.07+row*.011),pitch=size*.42;
      for(let j=0;j<Math.ceil(w/pitch)+2;j++){
        const x=(j-.65+(row%2)*.5)*pitch;
        add(x,size*(.33+row*.23+.22*Math.abs(2*x/w-1)),size,x<w/2?1:-1,j*7+row*5);
      }
      for(let j=0,y=unit*.05;y<h+unit*.17;j++){
        const depth=Math.min(1,y/h);
        const size=unit*(.077+.13*depth);
        const inset=size*((row-1)*.31+.15*depth);
        add(inset,y,size,1,j*5+row*3);
        add(w-inset,y+size*.12,size,-1,j*7+row*3+2);
        y+=size*.55;
      }
    }
    titleFrame.innerHTML=prints.sort((a,b)=>a.y-b.y).map(p=>p.markup).join("");
  }
  const actors=[],transforms=[];
  function element(tag,parent){const node=document.createElementNS(ns,tag);parent.append(node);return node;}
  for(const i of depth){
    const [x,y,size]=seats[i],scale=size/100;
    transforms[i]=`translate(${x} ${y}) scale(${x<640?scale:-scale} ${scale})`;
    const slot=element("g",bank);slot.setAttribute("transform",transforms[i]);
    const person=actors[i]=element("use",slot);person.setAttribute("href",poseHref(wardrobe[i],0));
  }
  const activeDrawing=element("use",lead);
  let previousSeat=-1,previousPose="";
  return function render({tx,ty,scale,playing,seat,reply,rise,point,hit,time,focus,strength}){
    const title=document.body.dataset.phase==="title";
    titleFrame.style.display=title?"":"none";
    camera.style.display=title?"none":"";
    if(title){fitTitleCrowd(innerWidth,innerHeight);return;}
    camera.setAttribute("transform",`translate(${tx} ${ty}) scale(${scale})`);
    if(previousSeat>=0)actors[previousSeat].removeAttribute("visibility");
    const sittingBack=reply&&time<1000;
    const active=playing&&(!reply||sittingBack);
    lead.style.display=active?"":"none";
    if(active){
      actors[seat].setAttribute("visibility","hidden");
      lead.setAttribute("transform",transforms[seat]);
      const pose=performancePose(sittingBack?Math.max(0,2350-time*2.35):time);
      const href=poseHref(wardrobe[seat],pose.cel);
      if(previousPose!==href){activeDrawing.setAttribute("href",href);previousPose=href;}
      activeDrawing.setAttribute("transform",`rotate(${pose.tilt}) scale(1 ${pose.stretch})`);
      lead.dataset.pose=["seated","lean","push","point"][pose.cel];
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
function student(i,time,reaction){
  if(!audience.naturalWidth)return;
  const [x,y,size]=seats[i],pose=performancePose(time);
  const sw=audience.naturalWidth/castSize,sh=audience.naturalHeight/4;
  ctx.save();ctx.translate(x,y);
  ctx.scale(x<W/2?size/305:-size/305,size/305);
  ctx.rotate(reaction*.075+pose.tilt*Math.PI/180);ctx.scale(1,pose.stretch);
  ctx.drawImage(audience,wardrobe[i]*sw,pose.cel*sh,sw,sh,-112,-sh+6,sw,sh);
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
    ctx.beginPath();ctx.ellipse(640,356-r*.36,375+68*r,190+46*r,0,1.83,7.58);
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
  const cut=playing?ease((time-(reply?(hit?2130:550):3140))/(reply?620:530)):0;
  const wide=playing?Math.min(w/(w<h?1020:W),h/H):Math.max(w/W,h/H);
  const [ax,ay,size]=reply?hero:seats[seat];
  const box=document.querySelector("#speakerArt").getBoundingClientRect();
  const portraitScale=reply?.96:1.18;
  const close=Math.max(wide,box.width/size*portraitScale);
  const scale=wide+(close-wide)*cut;
  // Make room for the extended hand on the side facing the dialogue.
  const aimX=reply?.5:ax<W/2?.36:.64;
  const tx=(w-W*wide)/2*(1-cut)+(box.left+box.width*aimX-ax*close)*cut;
  const ty=(h-H*wide)/2*(1-cut)+(box.bottom+(reply?-box.width*.02:0)-ay*close)*cut;
  ctx.save();ctx.translate(tx,ty);ctx.scale(scale,scale);
  if(useSvg&&document.body.dataset.phase==="title"){
    ctx.fillStyle="#faf6ed";ctx.fillRect(-3500,-2000,8500,5400);
  }else drawFloor();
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
      const poseTime=selected?(reply?Math.max(0,2350-time*2.35):time):0;
      if(selected&&!reply&&point>.08)continue;
      student(i,poseTime,reaction*2);
    }
    if(playing)spotlight(ax,ay,size,reply?cut:Math.max(rise*.77,cut));
    // Keep the standing silhouette and pointing hand clear of nearer rows.
    if(playing&&!reply&&point>.08)student(seat,time,0);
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

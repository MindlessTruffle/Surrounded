const screen=document.querySelector("#world"), pen=screen.getContext("2d",{alpha:false});
const motion=matchMedia("(prefers-reduced-motion: reduce)");
const hall=new Image();hall.src="hall.png";
let phase="title",seat=0,impact=0,entranceStart=0,last=0,frame=0,finish;
const duration=2900;
function box(x,y,w,h,color){pen.fillStyle=color;pen.fillRect(Math.round(x),Math.round(y),w,h);}
function polygon(points,color){
  pen.fillStyle=color;pen.beginPath();
  points.forEach(([x,y],i)=>i?pen.lineTo(Math.round(x),Math.round(y)):pen.moveTo(Math.round(x),Math.round(y)));
  pen.closePath();pen.fill();
}
function figure(x,y,scale,step,hero,raised,variant=0){
  pen.save();pen.translate(Math.round(x),Math.round(y));pen.scale(scale,scale);
  const edge=hero?"#eb4542":raised?"#c44841":"#663634";
  const cloth=hero?"#34242a":raised?"#301e24":"#17161a";
  const leg=Math.round(step*2);
  box(-4,-8,3,8+leg,"#111017");box(1,-8,3,8-leg,"#17151a");
  if(hero){box(-4,-7,1,6+leg,"#a53c40");box(3,-6,1,5-leg,"#542d33");}
  box(-5,leg-1,4,2,"#0c0b10");box(1,-leg-1,5,2,"#0c0b10");
  pen.translate(0,step?Math.round(-Math.abs(step)):0);
  polygon([[-3,-17],[-7,-15],[-8,-9],[-5,-8],[-5,-6],[5,-6],[5,-10],[8,-9],[7,-15],[3,-17]],cloth);
  polygon([[-7,-15],[-4,-17],[-2,-17],[-4,-15],[-6,-14],[-7,-11]],edge);
  box(-3,-24,6,7,"#111016");box(-4,-23,1,4,edge);box(-3,-24,5,1,edge);
  if(hero){
    polygon([[-3,-17],[0,-16],[3,-17],[0,-10]],"#e7c8bd");
    polygon([[-1,-16],[1,-16],[1,-12],[0,-10],[-1,-12]],"#fb393b");
    polygon([[2,-17],[5,-16],[3,-14],[4,-13],[1,-9]],"#7e292e");box(3,-13,2,1,"#ef4e47");
    if(step){box(-8,-11+Math.round(step*2),2,4,"#8c383c");box(6,-11-Math.round(step*2),2,4,"#482931");}
  }else{
    if(variant%3===0)box(-4,-24,8,2,cloth);
    if(variant%3===1)box(-4,-20,2,5,cloth);
    if(raised){polygon([[4,-15],[8,-17],[10,-21],[12,-20],[10,-15],[6,-11]],cloth);box(10,-22,2,3,edge);}
  }
  pen.restore();
}
function draw(now){
  const w=screen.width,h=screen.height;
  pen.setTransform(1,0,0,1,0,0);pen.imageSmoothingEnabled=false;box(0,0,w,h,"#140e13");
  if(hall.naturalWidth){
    const fit=Math.max(w/hall.width,h/hall.height),dw=Math.ceil(hall.width*fit),dh=Math.ceil(hall.height*fit);
    pen.drawImage(hall,Math.floor((w-dw)/2),Math.floor((h-dh)/2),dw,dh);
  }
  const t=motion.matches?0:now/1000;
  const reaction=motion.matches?0:Math.max(0,1-(now-impact)/640);
  for(let row=0;row<3;row++){
    const n=5+row*2;
    for(let side=0;side<2;side++)for(let k=0;k<n;k++){
      const id=k+row*9+side*31,x=(side?1:-1)*((k+.5)/n)*w*.42;
      const active=row===1 && side===seat%2 && k===seat%5, gesture=active || Math.sin(t*3+id*2.8)>.84;
      const base=(side?.65:.35)*w+x;
      const y=h*(.64+row*.14)+Math.round(Math.sin(t*(2+row)+id)*(gesture?1:0)+reaction*Math.sin(id)*2);
      figure(base,y,.34+row*.18,0,false,gesture,id);
      if(active && phase==="play"){
        const lift=Math.round(Math.sin(t*5));
        box(base+3,y-19+lift,1,3,"#f8a4a0");box(base+6,y-17+lift,2,1,"#fa564e");
      }
    }
  }
  let progress=phase==="entry"?Math.min(1,(now-entranceStart)/duration):1;
  const walking=phase==="entry", stride=walking?Math.sin(progress*Math.PI*14):0;
  const scale=walking?2.85-1.37*progress:phase==="title"?1.55:1.48;
  const x=w*(walking?.45+.05*progress:.5)+stride*.7;
  const y=h*(walking?1.12-.16*progress:phase==="title"?.98:.96);
  polygon([[w*.49,0],[w*.50,0],[x+13*scale,y+2],[x-10*scale,y+2]],"rgba(248,144,126,0.065)");
  box(x-8*scale,y,16*scale,2,"#0f0c10");figure(x,y,scale,stride,true,false);
  if(walking && progress>=1)skipEntry();
}
function loop(now){
  if(now-last>=60){last=now;draw(now);}
  frame=requestAnimationFrame(loop);
}
function sync(){
  cancelAnimationFrame(frame);draw(performance.now());
  if(!motion.matches&&!document.hidden)frame=requestAnimationFrame(loop);
}
function resize(){const pitch=Math.max(2,Math.round(Math.max(innerWidth/250,innerHeight/160)));screen.width=Math.ceil(innerWidth/pitch);screen.height=Math.ceil(innerHeight/pitch);sync();}
export function setHall(playing,speaker){seat=speaker;if(phase!=="entry")phase=playing?"play":"title";draw(performance.now());}
export function shout(){impact=performance.now();draw(impact);}
export function enterHall(onFinish){
  finish=onFinish;phase="entry";entranceStart=performance.now();
  if(motion.matches)skipEntry();else sync();
}
export function skipEntry(){if(!finish)return;const done=finish;finish=null;phase="play";done();}
motion.addEventListener("change",()=>{if(motion.matches)skipEntry();sync();});
document.addEventListener("visibilitychange",sync);addEventListener("resize",resize);hall.onload=sync;resize();

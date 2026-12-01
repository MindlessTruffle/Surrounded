import { visit } from "./world.js";
import { debates } from "./debates.js";
import { catalog } from "./catalog.js";
import { typoDistance } from "./match.js";

const $ = id => document.getElementById(id);
const localDay = () => {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth()+1).padStart(2,"0"), String(d.getDate()).padStart(2,"0")].join("-");
};
function opponentOrder(previous){
  const ids=debates.map((_,i)=>i);
  for(let i=ids.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [ids[i],ids[j]]=[ids[j],ids[i]];
  }
  if(ids[0]===previous)[ids[0],ids[1]]=[ids[1],ids[0]];
  return ids;
}
let mode="daily",day=localDay(),state,choices=[],active=-1;
const key=()=> "slippery-slope.debate.v1."+mode;
function load(){
  try{state=JSON.parse(localStorage.getItem(key()));}catch{state=null;}
  if(state && (mode==="endless" || state.day===day))return;
  const dailyOpponent=Math.floor(Date.parse(day+"T00:00:00Z")/86400000)%debates.length;
  state={day,deck:mode==="daily"?[dailyOpponent]:opponentOrder(),pos:0,turn:0,reviewed:0,correct:0,streak:0,history:[],pick:null,typed:""};
  save();
}
function save(){try{localStorage.setItem(key(),JSON.stringify(state));}catch{/* Play remains available without storage. */}}
let playing=false;
function switchMode(next){mode=next;day=localDay();load();render();}
function showPhase(){
  const hash=location.hash.slice(1);
  playing=hash==="daily" || hash==="endless";
  document.body.dataset.phase=playing?"play":"title";
  $("titleScreen").hidden=playing;$("run").hidden=!playing;$("home").hidden=!playing;
  switchMode(playing?hash:mode);
  if(playing){document.querySelector(".reading").focus({preventScroll:true});tone([392,330,262]);}
  else if(document.activeElement===$("home") || location.hash==="#menu")$("begin").focus({preventScroll:true});
  window.scrollTo(0,0);
}
addEventListener("hashchange",showPhase);
$("begin").onclick=()=>{location.hash=mode;};
$("home").onclick=()=>{location.hash="menu";};
$("instructions").onclick=()=>$("help").showModal();
$("closeHelp").onclick=()=>$("help").close();
function rollover(){if(localDay()!==day){switchMode(mode);return true;}return false;}
setInterval(rollover,10000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)rollover();});
const normalize=s=>s.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]/g,"");
function rank(raw){
  const q=normalize(raw);
  return catalog.map(item=>{
    const names=[item.name,...item.aliases].map(normalize);
    const exact=names.includes(q);
    const near=Boolean(q.length>=4 && names.some(n=>Math.abs(n.length-q.length)<=2 && typoDistance(q,n)<=(q.length>=8?2:1)));
    const score=exact?0:names.some(n=>n.startsWith(q))?1:names.some(n=>n.includes(q))?2:near?3:9;
    return {item,score,exact,near};
  }).filter(r=>r.score<9).sort((a,b)=>a.score-b.score);
}
function closeList(){$("options").hidden=true;$("answer").setAttribute("aria-expanded","false");$("answer").removeAttribute("aria-activedescendant");active=-1;}
function choose(i){$("answer").value=choices[i].item.name;$("answer").focus();closeList();}
function showList(){
  choices=rank($("answer").value);active=-1;
  $("answer").removeAttribute("aria-activedescendant");
  $("options").replaceChildren(...choices.map(({item},i)=>{
    const div=document.createElement("div");div.textContent=item.name;div.id="opt"+i;div.role="option";div.setAttribute("aria-selected","false");
    div.onmousedown=e=>e.preventDefault();div.onclick=()=>choose(i);return div;
  }));
  $("options").hidden=!choices.length;$("answer").setAttribute("aria-expanded",String(!!choices.length));
}
$("answer").onfocus=showList;$("answer").oninput=showList;
$("toggle").onmousedown=e=>e.preventDefault();
$("toggle").onclick=()=>{const wasClosed=$("options").hidden;$("answer").focus();if(wasClosed)showList();else closeList();};
document.addEventListener("focusin",e=>{if(!e.target.closest("#form"))closeList();});
document.addEventListener("click",e=>{if(!e.target.closest("#form"))closeList();});
$("answer").onkeydown=e=>{
  if(e.key==="Escape"){closeList();return;}
  if(["ArrowDown","ArrowUp"].includes(e.key)){
    e.preventDefault();if($("options").hidden)showList();if(!choices.length)return;
    active=active<0?(e.key==="ArrowDown"?0:choices.length-1):(active+(e.key==="ArrowDown"?1:-1)+choices.length)%choices.length;
    [...$("options").children].forEach((el,i)=>el.setAttribute("aria-selected",String(i===active)));
    const option=$("opt"+active);$("answer").setAttribute("aria-activedescendant",option.id);option.scrollIntoView({block:"nearest"});
  }else if(e.key==="Enter" && active>=0){e.preventDefault();choose(active);}
};
const opponent=()=>debates[state.deck[state.pos]];
const current=()=>opponent().rounds[state.turn];
$("form").onsubmit=e=>{
  e.preventDefault();if(rollover()||state.pick)return;
  const raw=$("answer").value.trim(), ranked=rank(raw);
  const matches=ranked.filter(r=>r.exact);
  const options=matches.length?matches:ranked.filter(r=>r.near);
  if(options.length!==1){$("hint").textContent="Choose a catalogue entry or type its full name.";$("answer").focus();showList();return;}
  state.pick=options[0].item.name;state.typed=raw;
  const hit=current().answers.includes(state.pick);
  state.streak=hit?(state.streak??(state.history.length-1-state.history.lastIndexOf(false)))+1:0;
  state.correct+=Number(hit);state.reviewed++;state.history.push(hit);state.history=state.history.slice(-7);
  save();render();fileLeaf(hit);$("next")?.focus();
};
function render(){
  closeList();
  const daily=mode==="daily",done=daily && state.reviewed===7;
  const rival=opponent(), record=current(),number=state.reviewed+(state.pick?0:1);
  const depth=String(Math.floor((number-1)/7)+1).padStart(2,"0");
  visit(playing?number:0,playing);
  document.querySelector(".location").textContent="B"+depth+"  /  Boreal Stacks";
  document.body.style.setProperty("--rival",rival.accent);
  $("portrait").style.backgroundPosition=((rival.portrait%4)*100/3)+"% "+(Math.floor(rival.portrait/4)*100)+"%";
  $("rivalName").textContent=rival.name;
  $("rivalRole").textContent=rival.role;
  $("begin").innerHTML="<span aria-hidden='true'>▼</span> "+(done?"Review debate":state.reviewed?"Resume descent":"Begin descent")+" <span aria-hidden='true'>▼</span>";
  $("mission").textContent=daily?rival.topic:"Eight opponents · Seven exchanges each";
  $("daily").setAttribute("aria-pressed",String(daily));$("endless").setAttribute("aria-pressed",String(!daily));
  $("logTitle").textContent=daily?"Daily debate":"Endless debate";
  $("date").textContent=daily?new Date(day+"T12:00:00").toLocaleDateString("en-US",{month:"long",day:"numeric",year:"numeric"}):"Independent study";
  $("caseLabel").textContent="EXCHANGE "+(state.turn+1)+" / 7";
  $("scene").textContent=rival.topic;$("quote").textContent=record.quote;$("reviewed").textContent=state.reviewed+(daily?" / 7":"");$("correct").textContent=state.correct;
  $("slots").replaceChildren(...Array.from({length:7},(_,i)=>{const bar=document.createElement("span");
    bar.className=i<state.history.length?(state.history[i]?"hit":"miss"):i===state.history.length?"now":"";return bar;}));
  $("form").hidden=!!state.pick;$("answer").value="";$("hint").textContent="";
  const panel=$("result");panel.hidden=!state.pick;panel.replaceChildren();if(!state.pick)return;
  const hit=record.answers.includes(state.pick);panel.dataset.hit=String(hit);panel.dataset.sealed=String(done);
  const title=document.createElement("h2");title.textContent=(hit?"Objection sustained":"Missed objection")+" · "+record.answers.join(" / ");
  const p=document.createElement("p");p.className="rebuttal";p.textContent=(hit?"You":"Quill, assisting")+" › “"+record.reply+"”";
  const next=document.createElement("button");next.id="next";next.textContent=done?"Play endless":state.turn===6?"Next opponent ▼":"Hear their reply";
  next.onclick=()=>{
    if(rollover())return;
    if(done){location.hash="endless";return;}
    if(state.turn===6){
      state.turn=0;state.history=[];state.pos++;
      if(state.pos===state.deck.length){state.deck=opponentOrder(rival.portrait);state.pos=0;}
    }else state.turn++;
    state.pick=null;state.typed="";save();render();turnPage();document.querySelector(".reading").focus({preventScroll:true});window.scrollTo(0,0);
  };
  panel.append(title,p);
  if(!hit || normalize(state.typed)!==normalize(state.pick)){
    const recorded=document.createElement("small");recorded.textContent="Your answer: "+state.pick;panel.append(recorded);
  }
  if(state.turn===6){const closing=document.createElement("p");closing.textContent=rival.name+" › “"+rival.closing+"”";panel.append(closing);}
  if(hit && state.streak>=2){const badge=document.createElement("span");badge.className="streak";badge.textContent="✦ "+state.streak+" in a row";panel.append(badge);}
  if(done){const final=document.createElement("p");final.textContent="Debate complete · "+state.correct+" of 7 correct. Your next debate opens at local midnight.";panel.append(final);}
  panel.append(next);
}
$("daily").onclick=()=>switchMode("daily");$("endless").onclick=()=>switchMode("endless");
function drawIndex(){
  const q=normalize($("search").value);$("defs").replaceChildren();
  for(const entry of catalog.filter(e=>[e.name,...e.aliases].some(v=>normalize(v).includes(q)))){
    const dt=document.createElement("dt"),dd=document.createElement("dd");dt.textContent=entry.name;dd.textContent=entry.definition;$("defs").append(dt,dd);
  }
  if(!$("defs").children.length)$("defs").textContent="No matching entries.";
}
$("index").onclick=()=>{$("search").value="";drawIndex();$("library").showModal();$("search").focus();};
$("close").onclick=()=>$("library").close();$("search").oninput=drawIndex;
const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)");
let audioContext, soundEnabled=false;
function tone(notes){
  if(!audioContext || !soundEnabled)return;
  const start=audioContext.currentTime;
  notes.forEach((frequency,i)=>{
    const osc=audioContext.createOscillator(), gain=audioContext.createGain(), at=start+i*.095;
    osc.type="triangle";osc.frequency.value=frequency;
    gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(.065,at+.016);gain.gain.exponentialRampToValueAtTime(.0001,at+.38);
    osc.connect(gain);gain.connect(audioContext.destination);osc.start(at);osc.stop(at+.4);
  });
}
$("sound").onclick=async()=>{
  if(!audioContext)audioContext=new AudioContext();
  await audioContext.resume();soundEnabled=!soundEnabled;
  $("sound").setAttribute("aria-pressed",String(soundEnabled));$("sound").setAttribute("aria-label",soundEnabled?"Turn sound off":"Turn sound on");
  tone([440,660]);
};
function fileLeaf(hit){
  const sealed=mode==="daily" && state.reviewed===7;
  const cadence=hit?[392,494,587,784]:[330,262];
  const lift=hit?2**(Math.min(5,Math.max(0,state.streak-1))/12):1;
  tone(sealed?[392,494,587,784,988]:cadence.map(note=>note*lift));
  const result=$("result");
  if(!reducedMotion.matches){
    result.animate(hit?[{transform:"scale(.985)",filter:"brightness(1.35)"},{transform:"scale(1)",filter:"brightness(1)"}]:[{translate:"-3px"},{translate:"3px"},{translate:"0"}],{duration:260});
    if(hit || sealed){
      burst(sealed?28:12);
      const curtain=document.querySelector(".shade");curtain.classList.remove("hit");void curtain.offsetWidth;curtain.classList.add("hit");
    }
    $("portrait").animate(hit?[{translate:"0 0"},{translate:"0 -5px",offset:.4},{translate:"0 0"}]:[{rotate:"0deg"},{rotate:"-5deg"},{rotate:"0deg"}],{duration:320,easing:"steps(4,end)"});
    if(hit)document.querySelector(".score").animate([{color:"#ffe096",transform:"scale(1.13)"},{transform:"scale(1)"}],{duration:320});
  }
  if(reducedMotion.matches)return;
  const from=$("portrait").getBoundingClientRect();
  const slot=$("slots").children[Math.min(state.history.length-1,6)];
  const to=slot.getBoundingClientRect();
  const leaf=document.createElement("span");leaf.className="flying-leaf";leaf.setAttribute("aria-hidden","true");document.body.append(leaf);
  const move=leaf.animate([{transform:"translate("+from.left+"px,"+from.top+"px) rotate(-16deg)"},{transform:"translate("+to.left+"px,"+to.top+"px) rotate(360deg) scale(.6)"}],{duration:650,easing:"cubic-bezier(.18,.75,.35,1)"});
  move.onfinish=()=>{
    leaf.remove();
    if(slot.isConnected && !reducedMotion.matches)slot.animate(
      [{transform:"scaleY(1.65)",filter:"brightness(1.8)"},{transform:"scaleY(1)",filter:"brightness(1)"}],
      {duration:240,easing:"ease-out"}
    );
  };
}
function turnPage(){
  tone([392,330,262]);
  if(reducedMotion.matches)return;
  const sheet=document.querySelector(".passage");sheet.classList.remove("sheet-enter");void sheet.offsetWidth;sheet.classList.add("sheet-enter");
}
const dust=document.querySelector(".dust");
for(let i=0;i<8;i++){
  const mote=document.createElement("i");mote.style.left=(10+(i*31)%80)+"%";mote.style.top=(12+(i*13)%63)+"%";mote.style.animationDelay=(-(i*1.29))+"s";mote.style.animationDuration=(4+i%5)+"s";dust.append(mote);
}

function burst(count){
  const anchor=document.querySelector(".location").getBoundingClientRect();
  for(let i=0;i<count;i++){
    const star=document.createElement("i");star.className="spark";star.style.left=(anchor.left+anchor.width/2)+"px";star.style.top=anchor.top+"px";document.body.append(star);
    const angle=Math.PI*(.08+.84*(i/(count-1))),distance=30+Math.random()*78;
    const x=Math.cos(angle)*distance,y=-Math.sin(angle)*distance;
    const animation=star.animate([{transform:"scale(1.3)",opacity:1},{transform:"translate("+x+"px,"+y+"px)",opacity:1,offset:.72},{transform:"translate("+x*1.1+"px,"+(y+8)+"px)",opacity:0}],{duration:460+Math.random()*220,easing:"ease-out"});
    animation.onfinish=()=>star.remove();
  }
}
showPhase();

const icons={
  home:["...##...","..####..",".######.","##....##",".######.",".##..##.",".##..##.",".######."],
  index:[".######.","##......","########","##....##","##.##.##","##....##","##....##",".#######"],
  sound:["...#....","..##.#..",".###..#.","####.#.#","####.#.#",".###..#.","..##.#..","...#...."]
};
for(const icon of document.querySelectorAll("canvas.icon")){
  const pen=icon.getContext("2d");pen.fillStyle="#efc883";
  icons[icon.dataset.icon].forEach((row,y)=>[...row].forEach((pixel,x)=>{if(pixel==="#")pen.fillRect(x,y,1,1);}));
}
const pine = $("pine").getContext("2d");
pine.fillStyle = "#acc397";
for (const [x,y,width] of [[6,0,1],[5,1,3],[4,2,5],[5,3,3],[3,4,7],[2,5,9],[4,6,5],[2,7,9],[1,8,11],[0,9,13],[5,10,3],[5,11,3]]) {
  pine.fillRect(x,y,width,1);
}

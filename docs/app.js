import { setHall, enterHall, skipEntry, shout, finishCamera } from "./world.js";
import { debates } from "./debates.js";
import { catalog, entryFor, tierFor } from "./catalog.js";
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
  if(state && (mode==="endless" || state.day===day)){
    if(state.points===undefined){
      state.points=state.correct*10;
      state.award=state.pick && state.history.at(-1) ? 10 : 0;
      save();
    }
    return;
  }
  const dailyOpponent=Math.floor(Date.parse(day+"T00:00:00Z")/86400000)%debates.length;
  state={day,deck:mode==="daily"?[dailyOpponent]:opponentOrder(),pos:0,turn:0,reviewed:0,correct:0,points:0,award:0,streak:0,history:[],pick:null,typed:""};
  save();
}
function save(){try{localStorage.setItem(key(),JSON.stringify(state));}catch{/* Play remains available without storage. */}}
let playing=false,enterRequested=false;
const menu=document.querySelector(".utilities");
menu.addEventListener("click",event=>{if(event.target.closest("button"))menu.open=false;});
document.addEventListener("pointerdown",event=>{if(!menu.contains(event.target))menu.open=false;});
document.addEventListener("keydown",event=>{if(event.key==="Escape"&&menu.open){menu.open=false;menu.querySelector("summary").focus();}});
let letters=[],letterFrame=0,letterCount=0,lineVersion="";
function paintLetters(count){
  letterCount=count;
  $("spoken").textContent=letters.slice(0,count).join("");
  $("unspoken").textContent=letters.slice(count).join("");
}
function reveal(){
  cancelAnimationFrame(letterFrame);finishCamera();cancelAnimationFrame(letterFrame);paintLetters(letters.length);
}
function readLine(){
  cancelAnimationFrame(letterFrame);
  if(matchMedia("(prefers-reduced-motion: reduce)").matches){paintLetters(letters.length);return;}
  const start=performance.now();
  function next(now){
    const count=Math.min(letters.length,Math.floor((now-start)/19)+1);
    if(count!==letterCount)paintLetters(count);
    if(count<letters.length)letterFrame=requestAnimationFrame(next);
  }
  letterFrame=requestAnimationFrame(next);
}
function prepareLine(line,key){
  if(key===lineVersion)return;
  lineVersion=key;cancelAnimationFrame(letterFrame);letters=Array.from(line);
  $("accessibleLine").textContent=line;$("quote").setAttribute("aria-label",line);paintLetters(0);
}
document.addEventListener("speakerready",readLine);
$("quote").onclick=reveal;
$("quote").onkeydown=e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();reveal();}};
$("answer").addEventListener("focus",reveal);
const seats=["Front row","Upper gallery","By the aisle","Back row","Left balcony","Right gallery","At the rail"];
const settings=["A neighbourhood cinema","A crowded dance floor","A family pizzeria","The home supporters’ section","A late-night arcade","The box-office queue","A kitchen-table game night","A trailhead before dawn"];
const briefs=["Make the case for trying a scheduled interval.","Defend letting partygoers request a track.","Argue for giving the new topping a trial.","Challenge the claim that a chair wins matches.","Defend a separate leaderboard for continues.","Challenge the pressure to buy immediately.","Defend a limited take-back for beginners.","Test the case for taking the ridge path."];
function entryVisibility(active){
  $("arrival").hidden=!active;$("run").hidden=active||!playing;
  document.querySelector(".utilities").hidden=active;
  document.body.dataset.phase=active?"entry":playing?"play":"title";
}
$("skip").onclick=skipEntry;
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("arrival").hidden)skipEntry();});
$("caseBtn").onclick=()=>{$("file").showModal();$("closeFile").focus();};
$("closeFile").onclick=$("fileBack").onclick=()=>$("file").close();
function switchMode(next){mode=next;day=localDay();load();render();}
function showPhase(){
  skipEntry();
  const hash=location.hash.slice(1);
  playing=hash==="daily" || hash==="endless";
  document.body.dataset.phase=playing?"play":"title";
  $("titleScreen").hidden=playing;$("run").hidden=!playing;$("home").hidden=!playing;
  switchMode(playing?hash:mode);
  if(playing && enterRequested){
    enterRequested=false;entryVisibility(true);$("skip").focus();
    tone([147,165,196]);
    enterHall(()=>{entryVisibility(false);document.querySelector(".reading").focus({preventScroll:true});tone([196,294]);});
  }else if(playing){document.querySelector(".reading").focus({preventScroll:true});tone([392,330,262]);}
  else if(document.activeElement===$("home") || location.hash==="#menu")$("begin").focus({preventScroll:true});
  window.scrollTo(0,0);
}
addEventListener("hashchange",showPhase);
$("begin").onclick=()=>{enterRequested=true;location.hash=mode;};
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
    const div=document.createElement("div");div.textContent=item.name;
    const value=document.createElement("span");value.className="option-value";value.textContent=tierFor(item.points)+" · "+item.points;div.append(value);
    div.id="opt"+i;div.role="option";div.setAttribute("aria-selected","false");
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
  state.award=hit?entryFor(state.pick).points:0;
  state.points+=state.award;
  state.correct+=Number(hit);state.reviewed++;state.history.push(hit);state.history=state.history.slice(-7);
  save();render();fileLeaf(hit);$("next")?.focus({preventScroll:true});window.scrollTo(0,0);
};
function render(){
  closeList();
  const daily=mode==="daily",done=daily && state.reviewed===7;
  const rival=opponent(), record=current();

  const seat=(rival.portrait+state.turn)%seats.length;
  const shot=state.pick?"debater":"heckler";
  document.body.dataset.shot=shot;

  const cell=state.pick?5:(rival.portrait+state.turn)%5;

  const caseNo="DEBATE "+String(rival.portrait+1).padStart(3,"0");
  document.querySelector(".location").textContent=caseNo;
  $("fileNo").textContent=caseNo+" / "+(daily?"DAILY":"ENDLESS");
  $("fileTitle").textContent=rival.topic;$("fileVoice").textContent=rival.name+" · "+rival.role;
  $("fileSetting").textContent=settings[rival.portrait];$("fileBrief").textContent=briefs[rival.portrait];
  $("rivalName").textContent=state.pick?"You":state.turn===0?rival.name:seats[seat];
  $("rivalRole").textContent=state.pick?(state.history.at(-1)?"Your counter":"Suggested reply"):state.turn===0?rival.role+" · "+seats[seat]:"Audience";
  $("begin").textContent=done?"Review case":state.reviewed?"Return to the floor":"Take the stage";
  $("mission").textContent=daily?rival.topic:"Eight debates · Seven exchanges each";
  $("daily").setAttribute("aria-pressed",String(daily));$("endless").setAttribute("aria-pressed",String(!daily));
  $("logTitle").textContent=daily?"Daily debate":"Endless debate";
  $("date").textContent=daily?new Date(day+"T12:00:00").toLocaleDateString("en-US",{month:"long",day:"numeric",year:"numeric"}):"Independent study";
  $("caseLabel").textContent="EXCHANGE "+(state.turn+1)+" / 7";
  $("scene").textContent=rival.topic;const key=[playing,mode,day,rival.name,state.reviewed,state.turn,shot].join("|");
  prepareLine(state.pick?record.reply:record.quote,key);
  setHall(playing,seat,shot,cell,key,state.history,state.award);$("reviewed").textContent=state.reviewed+(daily?" / 7":"");$("correct").textContent=state.correct;
  $("points").textContent=state.points;
  $("slots").replaceChildren(...Array.from({length:7},(_,i)=>{const bar=document.createElement("span");
    bar.className=i<state.history.length?(state.history[i]?"hit":"miss"):i===state.history.length?"now":"";return bar;}));
  $("form").hidden=!!state.pick;$("answer").value="";$("hint").textContent="";
  const panel=$("result");panel.hidden=!state.pick;panel.replaceChildren();if(!state.pick)return;
  const hit=state.history.at(-1);panel.dataset.hit=String(hit);panel.dataset.sealed=String(done);
  const title=document.createElement("h2");title.textContent=(hit?"Counter landed":"Missed the fallacy")+" · "+(hit?state.pick:record.answers[0]);
  const exchange=document.createElement("details");
  const summary=document.createElement("summary");summary.textContent="Review this exchange";
  const original=document.createElement("p");original.textContent=record.quote;
  exchange.append(summary,original);
  const next=document.createElement("button");next.id="next";next.textContent=done?"Play endless":state.turn===6?"Next debate":"Hear the crowd";
  next.onclick=()=>{
    if(rollover())return;
    if(done){location.hash="endless";return;}
    if(state.turn===6){
      state.turn=0;state.history=[];state.pos++;
      if(state.pos===state.deck.length){state.deck=opponentOrder(rival.portrait);state.pos=0;}
    }else state.turn++;
    state.pick=null;state.typed="";save();render();turnPage();document.querySelector(".reading").focus({preventScroll:true});window.scrollTo(0,0);
  };
  const award=document.createElement("strong");
  award.className="award";award.dataset.points=state.award;
  award.textContent=hit?tierFor(state.award)+" · +"+state.award+" pts":"+0 pts";
  title.append(" ",award);
  panel.append(title,exchange);
  const alternatives=record.answers.filter(name=>name!==state.pick).sort((a,b)=>entryFor(b).points-entryFor(a).points);
  if(alternatives.length){
    const other=document.createElement("small");
    other.textContent="Also accepted: "+alternatives.map(name=>name+" ("+entryFor(name).points+" pts)").join(" · ");
    exchange.append(other);
  }
  const best=entryFor([...record.answers].sort((a,b)=>entryFor(b).points-entryFor(a).points)[0]);
  if(best.points>10){
    const clue=document.createElement("p");clue.className="precision-note";
    clue.textContent=best.name+" — "+best.definition;exchange.append(clue);
  }
  if(!hit || normalize(state.typed)!==normalize(state.pick)){
    const recorded=document.createElement("small");recorded.textContent="Your answer: "+state.pick;exchange.append(recorded);
  }
  if(state.turn===6){const closing=document.createElement("p");closing.textContent=rival.name+" › “"+rival.closing+"”";panel.append(closing);}
  if(hit && state.streak>=2){const badge=document.createElement("span");badge.className="streak";badge.textContent="✦ "+state.streak+" in a row";panel.append(badge);}
  if(done){const final=document.createElement("p");final.textContent="Debate complete · "+state.correct+" of 7 correct · "+state.points+" pts. Your next debate opens at local midnight.";panel.append(final);}
  panel.append(next);
}
$("daily").onclick=()=>switchMode("daily");$("endless").onclick=()=>switchMode("endless");
function drawIndex(){
  const q=normalize($("search").value);$("defs").replaceChildren();
  for(const entry of catalog.filter(e=>[e.name,...e.aliases].some(v=>normalize(v).includes(q)))){
    const dt=document.createElement("dt"),dd=document.createElement("dd");dt.textContent=entry.name+" · "+tierFor(entry.points)+" · "+entry.points+" pts";dd.textContent=entry.definition;$("defs").append(dt,dd);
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
  shout();
  const sealed=mode==="daily" && state.reviewed===7;
  const cutin=$("cutin");
  cutin.textContent=sealed?"DEBATE CLOSED!":state.award===35?"PINPOINT!":hit?"COUNTER!":"MISSED!";
  cutin.dataset.hit=String(hit);cutin.classList.remove("strike");void cutin.offsetWidth;cutin.classList.add("strike");
  const cadence=hit?[392,494,587,784]:[330,262];
  const lift=hit?2**(Math.min(5,Math.max(0,state.streak-1))/12):1;
  tone(sealed?[392,494,587,784,988]:cadence.map(note=>note*lift));
  const result=$("result");
  if(!reducedMotion.matches){
    result.animate(hit?[{transform:"scale(.985)",filter:"brightness(1.35)"},{transform:"scale(1)",filter:"brightness(1)"}]:[{translate:"-3px"},{translate:"3px"},{translate:"0"}],{duration:260});
    if(hit || sealed){
      burst(sealed?28:state.award===35?22:state.award===20?16:10);
      const curtain=document.querySelector(".shade");curtain.classList.remove("hit");void curtain.offsetWidth;curtain.classList.add("hit");
    }
    document.querySelector(".voice").animate(hit?[{translate:"0 0"},{translate:"0 -5px",offset:.4},{translate:"0 0"}]:[{rotate:"0deg"},{rotate:"-5deg"},{rotate:"0deg"}],{duration:320,easing:"steps(4,end)"});
    if(hit)document.querySelector(".score").animate([{color:"#ffe096",transform:"scale(1.13)"},{transform:"scale(1)"}],{duration:320});
  }
  if(reducedMotion.matches)return;
  const from=document.querySelector(".voice").getBoundingClientRect();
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
  $("cutin").classList.remove("strike");
  shout();tone([392,330,262]);
  if(reducedMotion.matches)return;
  const sheet=document.querySelector(".passage");sheet.classList.remove("sheet-enter");void sheet.offsetWidth;sheet.classList.add("sheet-enter");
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
  const pen=icon.getContext("2d");pen.fillStyle="#dfc498";
  icons[icon.dataset.icon].forEach((row,y)=>[...row].forEach((pixel,x)=>{if(pixel==="#")pen.fillRect(x,y,1,1);}));
}

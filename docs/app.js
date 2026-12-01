import { setHall, finishCamera } from "./world.js";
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
let playing=false;
const menu=document.querySelector(".utilities");
menu.addEventListener("click",event=>{if(event.target.closest("button"))menu.open=false;});
document.addEventListener("pointerdown",event=>{if(!menu.contains(event.target))menu.open=false;});
document.addEventListener("keydown",event=>{if(event.key==="Escape"&&menu.open){menu.open=false;menu.querySelector("summary").focus();}});
let letters=[],letterFrame=0,letterCount=0,lineVersion="";
function paintLetters(count){
  letterCount=count;
  const tail=count<letters.length?Math.max(0,count-2):count;
  $("spoken").textContent=letters.slice(0,tail).join("");
  if(tail<count){
    const tip=document.createElement("span");tip.className="type-tip";
    tip.textContent=letters.slice(tail,count).join("");$("spoken").append(tip);
  }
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
    const count=Math.min(letters.length,Math.floor((now-start)/17)+1);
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
const setups=[
  ["Vera runs a cinema that plays long films straight through.","You want to try one bathroom break during a three-hour film."],
  ["Kit is picking every song at the party.","You want each guest to be able to request one song."],
  ["Pip wants to keep pineapple off the pizza menu.","You want to try it as a Friday special and see who orders it."],
  ["Jo thinks sitting in a certain seat helped the team win.","You want Jo to explain how a seat could change the score."],
  ["Nix wants the arcade leaderboard to count only games played on one credit.","You want a second leaderboard for players who pay to keep going."],
  ["Bea wants your group to buy expensive concert tickets tonight.","You want to check other options before anyone pays."],
  ["A new player wants to undo a move. Felix says the move has to stand.","You want everyone to get one take-back while they learn."],
  ["Ruth wants your hiking group to take the ridge trail at sunrise.","You want to check the weather before choosing the ridge or the lake."]
];
let startingTopic=false,impactTimer;
function openGoal(start){
  startingTopic=start;$("fileBack").textContent=start?"Start":"Back";
  if(!$("file").open)$("file").showModal();
  $("fileBack").focus();
}
$("caseBtn").onclick=()=>openGoal(false);
$("fileBack").onclick=()=>$("file").close();
$("file").addEventListener("close",()=>{
  if(!startingTopic)return;
  startingTopic=false;
  if(!playing)return;
  state.introSeen=true;save();render();
  document.querySelector(".reading").focus({preventScroll:true});
});
function switchMode(next){mode=next;day=localDay();load();render();}
function showPhase(){
  clearTimeout(impactTimer);$("impact").hidden=true;
  if($("file").open){startingTopic=false;$("file").close();}
  const hash=location.hash.slice(1);
  playing=hash==="daily" || hash==="endless";
  document.body.dataset.phase=playing?"play":"title";
  $("titleScreen").hidden=playing;$("run").hidden=!playing;$("home").hidden=!playing;
  switchMode(playing?hash:"daily");
  if(playing){document.querySelector(".reading").focus({preventScroll:true});tone([392,330,262]);}
  else if(document.activeElement===$("home") || location.hash==="#menu")$("begin").focus({preventScroll:true});
  window.scrollTo(0,0);
}
addEventListener("hashchange",showPhase);
$("begin").onclick=()=>{location.hash="daily";};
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


  const caseNo="DEBATE "+String(rival.portrait+1).padStart(3,"0");
  document.querySelector(".location").textContent=caseNo;
  $("fileTitle").textContent=rival.topic;
  $("fileBrief").replaceChildren(...[...setups[rival.portrait],"Name the fallacy in each of the crowd’s seven arguments."].map(line=>{
    const item=document.createElement("li");item.textContent=line;return item;
  }));
  const needsIntro=playing&&state.turn===0&&!state.pick&&!state.introSeen;
  if(needsIntro)openGoal(true);
  $("rivalName").textContent=state.pick?"You":state.turn===0?rival.name:seats[seat];
  $("rivalRole").textContent=state.pick?(state.history.at(-1)?"Your counter":"Suggested reply"):state.turn===0?rival.role+" · "+seats[seat]:"Audience";
  $("begin").textContent=done?"Review daily debate":state.reviewed?"Resume daily debate":"Daily debate";
  $("mission").textContent=rival.topic;
  document.querySelectorAll(".title-track i").forEach((mark,i)=>mark.className=i<state.history.length?(state.history[i]?"hit":"miss"):"");
  $("logTitle").textContent=daily?"Daily debate":"Endless debate";
  $("date").textContent=daily?new Date(day+"T12:00:00").toLocaleDateString("en-US",{month:"long",day:"numeric",year:"numeric"}):"Independent study";
  $("caseLabel").textContent="EXCHANGE "+(state.turn+1)+" / 7";
  $("scene").textContent=rival.topic;const key=[playing,mode,day,rival.name,state.reviewed,state.turn,shot].join("|");
  prepareLine(state.pick?record.reply:record.quote,key);
  setHall(playing&&!needsIntro,seat,shot,key+(needsIntro?"|intro":""),state.award);$("reviewed").textContent=state.reviewed+(daily?" / 7":"");$("correct").textContent=state.correct;
  $("points").textContent=state.points;
  $("slots").replaceChildren(...Array.from({length:7},(_,i)=>{const bar=document.createElement("span");
    bar.className=i<state.history.length?(state.history[i]?"hit":"miss"):i===state.history.length?"now":"";return bar;}));
  $("form").hidden=!!state.pick;$("answer").value="";$("hint").textContent="";
  const panel=$("result");panel.hidden=!state.pick;panel.replaceChildren();if(!state.pick)return;
  const hit=state.history.at(-1);panel.dataset.hit=String(hit);panel.dataset.sealed=String(done);
  const title=document.createElement("h2");title.textContent=(hit?"Counter landed":"Missed the fallacy")+" · "+(hit?state.pick:record.answers[0]);
  const exchange=document.createElement("details");
  const summary=document.createElement("summary");summary.textContent="Review";
  const original=document.createElement("p");original.textContent=record.quote;
  exchange.append(summary,original);
  const next=document.createElement("button");next.id="next";next.textContent=done?"Play endless":state.turn===6?"Next debate":"Hear the crowd";
  next.onclick=()=>{
    if(rollover())return;
    if(done){location.hash="endless";return;}
    if(state.turn===6){
      state.turn=0;state.introSeen=false;state.history=[];state.pos++;
      if(state.pos===state.deck.length){state.deck=opponentOrder(rival.portrait);state.pos=0;}
    }else state.turn++;
    state.pick=null;state.typed="";save();render();turnPage();document.querySelector(".reading").focus({preventScroll:true});window.scrollTo(0,0);
  };
  const award=document.createElement("strong");
  award.className="award";award.dataset.points=state.award;
  award.textContent=hit?tierFor(state.award)+" · +"+state.award+" pts":"+0 pts";

  panel.append(award,exchange);exchange.append(title);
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
  if(state.turn===6){const closing=document.createElement("p");closing.textContent=rival.name+" › “"+rival.closing+"”";exchange.append(closing);}
  if(hit && state.streak>=2){const badge=document.createElement("span");badge.className="streak";badge.textContent="✦ "+state.streak+" in a row";exchange.append(badge);}
  if(done){const final=document.createElement("p");final.textContent="Debate complete · "+state.correct+" of 7 correct · "+state.points+" pts. Your next debate opens at local midnight.";panel.append(final);}
  panel.append(next);
}
$("endless").onclick=()=>{location.hash="endless";};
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
  const rare=state.award===35,impact=$("impact");
  impact.dataset.kind=rare?"rare":hit?"hit":"miss";
  impact.querySelector("b").textContent=rare?"PINPOINT!":hit?"COUNTER!":"OFF TARGET!";
  impact.querySelector("small").textContent=rare?"RARE  +35":hit?"+"+state.award:"MISS";
  clearTimeout(impactTimer);impact.hidden=false;
  impactTimer=setTimeout(()=>{impact.hidden=true;},rare?1380:980);
  const sealed=mode==="daily" && state.reviewed===7;
  const cadence=rare?[523,659,784,1047,1319]:hit?[392,494,587,784]:[330,262];
  const lift=hit?2**(Math.min(5,Math.max(0,state.streak-1))/12):1;
  tone(sealed?[392,494,587,784,988]:cadence.map(note=>note*lift));
}
function turnPage(){clearTimeout(impactTimer);$("impact").hidden=true;tone([294,330]);}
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

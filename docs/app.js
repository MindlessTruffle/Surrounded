import {fx,tone,speak,stopVoice,ambience,reward,warmPlayerVoice} from "./audio.js";
import {judge} from "./live.js";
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
  const dailyOpponent=Math.floor(Date.parse(day+"T00:00:00Z")/86400000)%debates.length;
  try{state=JSON.parse(localStorage.getItem(key()));}catch{state=null;}
  if(state && (mode!=="daily" || state.day===day)){
    if(mode==="endless" && !state.independentStart && state.pos===0 && !state.reviewed && !state.introSeen && state.deck[0]===dailyOpponent){
      state.deck=opponentOrder(dailyOpponent);state.independentStart=true;save();
    }
    if(state.points===undefined){
      state.points=state.correct*10;
      state.award=state.pick && state.history.at(-1) ? 10 : 0;
      save();
    }
    const caseId=state.deck[state.pos],topic=debates[caseId].topic;
    if([4,7].includes(caseId) && state.caseTopic!==topic && !(state.turn===6 && state.pick)){
      state.rebrief=true;
      if(mode==="live" && state.conversation?.length){
        Object.assign(state,{conversation:[],turn:0,pick:null,typed:"",award:0,history:[],pulls:[],caseStartPoints:state.points});
      }
      save();
    }
    return;
  }

  state={day,independentStart:true,deck:mode==="daily"?[dailyOpponent]:opponentOrder(dailyOpponent),pos:0,turn:0,reviewed:0,correct:0,points:0,award:0,streak:0,history:[],pulls:[],caseStartPoints:0,pick:null,typed:""};
  save();
}
function save(){state.caseTopic=debates[state.deck[state.pos]].topic;try{localStorage.setItem(key(),JSON.stringify(state));}catch{/* Play remains available without storage. */}}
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
let voicedCounter = null;
function readLine(){
  if(playing&&!$("whisper").open&&!$("recap").open){const r=current();const dynamic=mode==="live"&&(state.pick||state.turn>0);if(!(mode==="live" && voicedCounter && (request || (state.pick && voicedCounter===r.reply))))speak(state.pick?r.reply:r.quote,dynamic?null:opponent().portrait+"-"+(state.pick?"a":"q")+state.turn,state.pick?"debater":"crowd"+opponent().portrait);}
  cancelAnimationFrame(letterFrame);
  if(matchMedia("(prefers-reduced-motion: reduce)").matches){paintLetters(letters.length);return;}
  const start=performance.now();
  function next(now){
    const count=Math.min(letters.length,Math.floor((now-start)/17)+1);
    if(count!==letterCount){fx("letter");paintLetters(count);}
    if(count<letters.length)letterFrame=requestAnimationFrame(next);
  }
  letterFrame=requestAnimationFrame(next);
}
function prepareLine(line,key){
  if(!state.pick && !request)voicedCounter=null;
  if(key===lineVersion)return;
  if(playing&&!state.pick&&state.introSeen&&!$("whisper").open)fx("room");
  if(playing&&!reducedMotion.matches)document.querySelector(".hud").animate([{transform:"translateY(-2px)",opacity:.78},{transform:"none",opacity:1}],{duration:230});
  lineVersion=key;cancelAnimationFrame(letterFrame);letters=Array.from(line);
  $("accessibleLine").textContent=line;$("quote").setAttribute("aria-label",line);paintLetters(0);
}
document.addEventListener("speakerready",readLine);
$("quote").onclick=reveal;
$("quote").onkeydown=e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();reveal();}};
$("answer").addEventListener("focus",reveal);
$("freeAnswer").addEventListener("focus",reveal);
const seats=["Front row","Upper gallery","By the aisle","Back row","Left balcony","Right gallery","At the rail"];
const setups=[
  ["You’re seeing a three-hour movie at Vera’s cinema.","You want a bathroom break halfway through. Vera wants the film to keep rolling."],
  ["Kit has the speaker at a party and keeps skipping everyone else’s songs.","You want each guest to get one song on the playlist."],
  ["Pip runs the pizza place. You want to order a slice with pineapple.","Ask Pip to put it on the menu for one night and see who buys it."],
  ["Your team just scored. Now Jo won’t let you sit in the empty seat.","Jo thinks switching seats made the team score. You just want somewhere to sit."],
  ["Dinner’s over. You had soup. Your three friends each ordered steak.","Nix wants to split the bill four ways. You’d like to pay for what you ordered."],
  ["Bea found concert tickets for two hundred dollars each.","Bea wants you to buy now. You want to check for cheaper seats first."],
  ["It’s your friend’s first board game. They moved the wrong piece.","Felix says the move counts. You want everyone to get one do-over while they learn."],
  ["You’re meeting friends for lunch. It looks like rain.","Ruth wants to eat outside. You want to check the forecast before you leave."]
];
let impactTimer,streetTimer,tallyFrame,whisperIndex=0;
let whisperFrame=0,whisperPending=false,replayingBrief=false;
const liveBrief="Explain what’s wrong in your own words. OpenRouter grades your reply, then the crowd answers back.";
const whispers=()=>[...setups[opponent().portrait],mode==="live"?liveBrief:"Seven people will speak up. Name the fallacy each one uses."];
function finishWhisperLine(){
  cancelAnimationFrame(whisperFrame);
  whisperPending=false;
  $("whisperLine").textContent=$("whisperTranscript").textContent;
  $("whisperCue").textContent=whisperIndex<2?"Listen  ›":replayingBrief?"Back  ›":"Face the crowd  ›";
}
function sayWhisper(){
  cancelAnimationFrame(whisperFrame);
  const line=whispers()[whisperIndex];
  $("whisperCount").textContent="IN CONFIDENCE  /  "+(whisperIndex+1)+" OF 3";
  $("whisperTranscript").textContent=line;
  $("whisperLine").textContent="";
  speak(line,whisperIndex<2?opponent().portrait+"-w"+whisperIndex:mode==="live"?"brief-live":"brief","brief");
  if(reducedMotion.matches){finishWhisperLine();return;}
  whisperPending=true;
  $("whisperCue").textContent="Reveal line  ›";
  let index=0,deadline=performance.now()+90;
  function type(now){
    if(!$("whisper").open)return;
    const before=index;
    while(index<line.length && now>=deadline){
      const ch=line[index++];
      deadline+=/[.!?]/.test(ch)?110:/[,;:]/.test(ch)?70:24;
    }
    if(index!==before){$("whisperLine").textContent=line.slice(0,index);fx("letter");}
    if(index===line.length)finishWhisperLine();
    else whisperFrame=requestAnimationFrame(type);
  }
  whisperFrame=requestAnimationFrame(type);
}
function openWhisper(replay=false){
  if($("whisper").open)return;
  replayingBrief=replay;whisperIndex=0;$("whisper").classList.remove("leaving");$("whisperStep").disabled=false;
  ambience("street");$("whisper").showModal();sayWhisper();$("whisperStep").focus();
}
$("whisperStep").onclick=()=>{
  if(rollover())return;
  if(whisperPending){finishWhisperLine();return;}
  if(whisperIndex<2){whisperIndex++;sayWhisper();fx("paper");return;}
  $("whisperStep").disabled=true;$("whisper").classList.add("leaving");
  streetTimer=setTimeout(()=>{
    if(replayingBrief){stopVoice();$("whisper").close();menu.querySelector("summary").focus();return;}
    stopVoice();state.rebrief=false;state.introSeen=true;save();$("whisper").close();render();
    if(!reducedMotion.matches)$("world").animate([{transform:"scale(1.6)",filter:"grayscale(1)"},{transform:"scale(1)",filter:"grayscale(0)"}],{duration:920,easing:"cubic-bezier(.2,.7,.2,1)"});
    document.querySelector(".reading").focus({preventScroll:true});
  },reducedMotion.matches?0:720);
};
$("whisper").oncancel=e=>{if(replayingBrief){stopVoice();return;}e.preventDefault();location.hash="menu";};
$("whisper").addEventListener("close",()=>{if(!$("whisper").open){ambience(!playing?"lobby":$("recap").open?"":"hall");clearTimeout(streetTimer);cancelAnimationFrame(whisperFrame);whisperPending=false;}});
$("caseBtn").onclick=()=>openWhisper(true);

function showRecap(){
  ambience("");
  stopVoice();fx(state.history.some(Boolean)?"win":"miss");
  const daily=mode==="daily",hasBase=daily||Number.isFinite(state.caseStartPoints);
  const total=state.points-(daily?0:(state.caseStartPoints??0));
  $("recapTopic").textContent=opponent().topic;
  $("recapHits").textContent=state.history.filter(Boolean).length+" / 7 correct"+(hasBase?"":" · Showing your Endless run total");
  $("recapMarks").replaceChildren(...state.history.map((hit,i)=>{
    const mark=document.createElement("span");mark.textContent=hit?"◆":"×";
    mark.style.setProperty("--order",i);return mark;
  }));
  const pulls=(state.pulls||[]).filter(item=>item&&item.points>0);
  // Earlier versions only retained the last answer and the aggregate score.
  if(!state.pulls?.[state.turn]&&state.award>0&&state.pick)pulls.push({name:state.pick,points:state.award});
  const highest=Math.max(0,...pulls.map(p=>p.points));
  const list=$("recapPulls");list.replaceChildren();
  const names=new Map();
  for(const p of pulls.filter(p=>p.points===highest))names.set(p.name,(names.get(p.name)||0)+1);
  for(const [name,count] of names){
    const li=document.createElement("li");
    li.dataset.points=highest;li.append(chip(name));if(count>1)li.append(" ×"+count);
    li.style.setProperty("--order",list.children.length);list.append(li);
  }
  if(!names.size){const li=document.createElement("li");li.textContent=state.history.some(Boolean)?"Earlier pull details weren’t saved.":"No pulls this round.";list.append(li);}
  const grades=$("recapGrades");grades.replaceChildren();
  if(mode==="live") {
    const turns=state.conversation.filter(item=>item?.stats);
    if(turns.length){
      const best=turns.reduce((a,b)=>quality(a)>=quality(b)?a:b);
      grades.append(heading("Strongest counter"), makeBars(best.stats), note("What landed",best.strength));
    }
  }
  $("recapNext").textContent=daily?"Play Endless":"Next topic";
  if(!$("recap").open)$("recap").showModal();
  speak(opponent().closing,opponent().portrait+"-end","crowd"+opponent().portrait);
  cancelAnimationFrame(tallyFrame);const start=performance.now();
  let tallyBeat=-1;
  function count(now){
    const t=reducedMotion.matches?1:Math.min(1,(now-start)/1100);
    $("recapPoints").textContent=Math.round(total*(1-(1-t)**3))+" pts";
    const beat=Math.floor(t*7);if(beat!==tallyBeat){tallyBeat=beat;tone([390+beat*65],.025,.04,"triangle",.11);}
    if(t<1)tallyFrame=requestAnimationFrame(count);else if(total>0)fx("tallyEnd");
  }
  count(start);
}
$("recapHome").onclick=()=>{location.hash="menu";};
$("recapNext").onclick=()=>{
  if(rollover())return;
  $("recap").close();
  if(mode==="daily"){location.hash="endless";return;}
  advanceEndless();
};
function advanceEndless(){
  if(mode==="daily" || !playing)return;
  cancelJudge();stopVoice();$("freeAnswer").value="";state.conversation=[];
  clearTimeout(streetTimer);clearTimeout(impactTimer);$("impact").hidden=true;
  if($("whisper").open)$("whisper").close();
  state.award=0;
  state.caseStartPoints=state.points;state.pulls=[];state.turn=0;state.rebrief=false;state.introSeen=false;state.history=[];state.pos++;
  if(state.pos===state.deck.length){state.deck=opponentOrder(state.deck.at(-1));state.pos=0;}
  state.pick=null;state.typed="";save();render();
}
$("skipCase").onclick=$("skipBrief").onclick=advanceEndless;
function switchMode(next){mode=next;day=localDay();load();render();}
function showPhase(){
  cancelJudge();stopVoice();$("freeAnswer").value="";
  clearTimeout(impactTimer);$("impact").hidden=true;
  clearTimeout(streetTimer);cancelAnimationFrame(tallyFrame);
  for(const id of ["whisper","recap","help","library"])if($(id).open)$(id).close();
  const hash=location.hash.slice(1);
  playing=["daily","endless","live"].includes(hash);
  ambience(playing?"hall":"lobby");
  document.body.dataset.phase=playing?"play":"title";
  $("titleScreen").hidden=playing;$("run").hidden=!playing;$("home").hidden=!playing;
  switchMode(playing?hash:"daily");
  if(playing&&state.turn===6&&state.pick)showRecap();
  if(playing){document.querySelector(".reading").focus({preventScroll:true});tone([392,330,262]);}
  else if(document.activeElement===$("home") || location.hash==="#menu")$("begin").focus({preventScroll:true});
  window.scrollTo(0,0);
}
addEventListener("hashchange",showPhase);
$("begin").onclick=()=>{location.hash="daily";};
$("home").onclick=()=>{location.hash="menu";};
$("instructions").onclick=()=>$("help").showModal();
$("closeHelp").onclick=()=>$("help").close();
function rollover(){if(localDay()!==day){showPhase();return true;}return false;}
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
  if(mode==="live")return;
  choices=rank($("answer").value);active=-1;
  $("answer").removeAttribute("aria-activedescendant");
  $("options").replaceChildren(...choices.map(({item},i)=>{
    const div=document.createElement("div");div.append(chip(item.name));
    const value=document.createElement("span");value.className="option-value";value.dataset.points=item.points;value.textContent=tierFor(item.points)+" · "+item.points;div.append(value);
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
const current=()=>{
  const r=opponent().rounds[state.turn];
  if(mode!=="live")return r;
  return {...r,quote:state.conversation?.[state.turn-1]?.nextLine||r.quote,reply:state.conversation?.[state.turn]?.answer||r.reply};
};
let request=null;
function cancelJudge(){request?.abort();request=null;$("submit").disabled=false;$("freeAnswer").readOnly=false;}
$("liveStart").onclick=()=>{location.hash="live"};
async function liveCounter(){
  const answer=$("freeAnswer").value.trim();
  if(request||!answer){if(!answer)$("hint").textContent="Explain what went wrong first.";return;}
  const controller=new AbortController();request=controller;
  $("submit").disabled=true;$("freeAnswer").readOnly=true;
  const timer=setTimeout(()=>controller.abort(),65000);
  try{
    if(request!==controller)return;
    $("hint").textContent="The crowd is considering your counter…";fx("send");voicedCounter=answer;speak(answer,null,"debater");
    const history=state.conversation??=[],quote=current().quote;
    const verdict=await judge({rival:opponent(),turn:state.turn,quote,answer,history,signal:controller.signal});
    if(request!==controller)return;
    state.conversation=history;history[state.turn]={quote,answer,...verdict};
    const best=verdict.identified.map(entryFor).sort((a,b)=>b.points-a.points)[0];
    state.pick=best?.name||"No match";state.typed=answer;$("freeAnswer").value="";scoreCounter(!!best);
  }catch(error){if(request===controller)$("hint").textContent=error.name==="AbortError"?"The judge timed out. Retry your counter.":error.message;}
  finally{clearTimeout(timer);if(request===controller)cancelJudge();}
}
$("form").onsubmit=e=>{
  e.preventDefault();if(rollover()||state.pick)return;
  if(mode==="live"){liveCounter();return;}
  const raw=$("answer").value.trim(), ranked=rank(raw);
  const matches=ranked.filter(r=>r.exact);
  const options=matches.length?matches:ranked.filter(r=>r.near);
  if(options.length!==1){$("hint").textContent="Choose a catalogue entry or type its full name.";$("answer").focus();showList();return;}
  state.pick=options[0].item.name;state.typed=raw;
  stopVoice();fx("send");scoreCounter(current().answers.includes(state.pick));
};
function scoreCounter(hit){
  state.streak=hit?(state.streak??(state.history.length-1-state.history.lastIndexOf(false)))+1:0;
  state.award=hit?entryFor(state.pick).points:0;
  (state.pulls??=[])[state.turn]={name:state.pick,points:state.award};
  const stats=mode==="live" ? state.conversation?.[state.turn]?.stats : null;
  state.points+=state.award+(stats?.reduce((sum,item)=>sum+item.score,0)??0);
  state.correct+=Number(hit);state.reviewed++;state.history.push(hit);state.history=state.history.slice(-7);
  save();render();fileLeaf(hit);$("next")?.focus({preventScroll:true});window.scrollTo(0,0);
};
function render(){
  closeList();
  const live=mode==="live";
  document.querySelector(".combo").hidden=live;$("freeAnswer").hidden=!live;
  $("promptLabel").textContent=live?"What’s wrong with that argument?":"Which fallacy did they use?";$("promptLabel").htmlFor=live?"freeAnswer":"answer";
  const daily=mode==="daily",done=daily&&state.reviewed===7;
  const rival=opponent(), record=current();

  const seat=(rival.portrait+state.turn)%seats.length;
  const shot=state.pick?"debater":"heckler";
  document.body.dataset.shot=shot;


  $("caseProgress").textContent="Round "+(state.turn+1)+" / 7";
  const caseNo="DEBATE "+String(rival.portrait+1).padStart(3,"0");
  document.querySelector(".location").textContent=caseNo;
  const needsIntro=playing&&(state.rebrief || (state.turn===0&&!state.pick&&!state.introSeen));
  $("skipCase").hidden=$("skipBrief").hidden=!playing||daily;
  if(needsIntro){if(live && !$("whisper").open)warmPlayerVoice();openWhisper();}
  $("rivalName").textContent=state.pick?"You":state.turn===0?rival.name:seats[seat];
  $("rivalRole").textContent=state.pick?(state.history.at(-1)?"Your counter":"Suggested reply"):state.turn===0?rival.role+" · "+seats[seat]:"Audience";
  $("begin").textContent="Daily Challenge";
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
  const exchange=document.createElement("details");
  const summary=document.createElement("summary");summary.textContent="Breakdown";
  exchange.append(summary);
  const next=document.createElement("button");next.id="next";next.textContent=state.turn===6?"See final tally":"Hear the crowd";
  next.onclick=()=>{
    if(rollover())return;
    if(state.turn===6){showRecap();return;}
    state.turn++;
    state.pick=null;state.typed="";save();render();turnPage();document.querySelector(".reading").focus({preventScroll:true});window.scrollTo(0,0);
  };
  const award=document.createElement("strong");
  award.className="award";award.dataset.points=state.award;
  const verdict=live?state.conversation[state.turn]:null;
  const grade=quality(verdict);
  award.textContent="+"+(state.award+grade)+" pts";
  const pulls=live?verdict.identified:hit?[state.pick]:[];
  const chips=document.createElement("div");chips.className="pull-strip";
  for(const name of pulls)chips.append(chip(name));
  if(!pulls.length){chips.append("Missed ",chip(record.answers[0]));}
  panel.append(award,chips);
  if(verdict?.stats){
    panel.append(makeBars(verdict.stats));
    panel.append(note("What landed",verdict.strength),note("Next time",verdict.improve));
    exchange.append(note("Points",grade+" for delivery + "+state.award+" for the pull."));
  }else if(verdict?.feedback)exchange.append(note("Your counter",verdict.feedback));
  if(live){
    const replay=document.createElement("button");replay.type="button";replay.textContent="▶ Your counter";
    replay.onclick=()=>speak(verdict.answer,null,"debater");exchange.append(replay);
  }
  exchange.append(note("Their claim",record.quote));
  const others=record.answers.filter(name=>!pulls.includes(name));
  if(others.length){
    exchange.append(heading(pulls.length?"Also in that line":"Listen for"));
    const row=document.createElement("div");row.className="pull-strip";
    others.forEach(name=>row.append(chip(name)));exchange.append(row);
    const best=others.map(entryFor).sort((a,b)=>b.points-a.points)[0];
    exchange.append(note(best.name,best.definition));
  }
  if(!live&&!hit)exchange.append(heading("Your pick"),chip(state.pick));
  panel.append(exchange);
  panel.append(next);
}
$("endless").onclick=()=>{location.hash="endless";};
function quality(verdict){return verdict?.stats?.reduce((sum,stat)=>sum+stat.score,0)??0;}
function chip(name){
  const entry=entryFor(name), el=document.createElement("span");
  el.className="option-value fallacy-chip";el.dataset.points=entry?.points??0;
  el.textContent=name;if(entry)el.title=tierFor(entry.points)+" · "+entry.points+" pts";return el;
}
function heading(label){const el=document.createElement("h3");el.textContent=label;return el;}
function note(label,text){
  const row=document.createElement("section"),body=document.createElement("p");
  row.className="review-note";body.textContent=text;row.append(heading(label),body);return row;
}
function makeBars(stats){
  const group=document.createElement("div");group.className="stat-grid";
  for(const {label,score} of stats){
    const row=document.createElement("div"),meter=document.createElement("meter"),value=document.createElement("b");
    meter.min=0;meter.max=5;meter.value=score;meter.setAttribute("aria-label",label);
    value.textContent=score+"/5";row.append(label,value,meter);group.append(row);
  }
  return group;
}
function drawIndex(){
  const q=normalize($("search").value);$("defs").replaceChildren();
  for(const entry of catalog.filter(e=>[e.name,...e.aliases].some(v=>normalize(v).includes(q)))){
    const dt=document.createElement("dt"),dd=document.createElement("dd");dt.append(chip(entry.name));dd.textContent=entry.definition;$("defs").append(dt,dd);
  }
  if(!$("defs").children.length)$("defs").textContent="No matching entries.";
}
$("index").onclick=()=>{$("search").value="";drawIndex();$("library").showModal();$("search").focus();};
$("close").onclick=()=>$("library").close();$("search").oninput=drawIndex;
const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)");
function fileLeaf(hit){
  const rare=state.award===35,impact=$("impact");
  impact.dataset.points=state.award;impact.dataset.kind=rare?"rare":hit?"hit":"miss";
  impact.querySelector("b").textContent=rare?"PINPOINT!":hit?"COUNTER!":"???";
  impact.querySelector("small").textContent=rare?"RARE  +35":hit?"+"+state.award:"MISSED!";
  clearTimeout(impactTimer);impact.hidden=false;
  impactTimer=setTimeout(()=>{impact.hidden=true;},rare?1380:980);
  fx(hit?"gasp":"miss");burst(hit,rare);
  if(!reducedMotion.matches){const target=hit?$("points"):document.querySelector(".passage");target.animate(hit?[{scale:"1.45",color:rare?"#ff5252":"#ffdf45"},{scale:"1",color:"inherit"}]:[{translate:"-5px"},{translate:"4px"},{translate:"-2px"},{translate:"0"}],{duration:hit?520:260,easing:"ease-out"}); }
  if(hit)reward(state.award,state.streak);
}
function burst(hit,rare){
  if(reducedMotion.matches)return;
  for(let i=0;i<(rare?18:8);i++){const p=document.createElement("i");p.className="counter-spark";p.textContent=hit?(rare?"✦":"◆"):"?";p.style.color=hit?(rare?"#ff5252":"#ffe55d"):"#ff5968";document.body.append(p);const angle=i*2.4;const dist=70+Math.random()*100;p.animate([{opacity:1,transform:"scale(.65)"},{opacity:0,transform:"translate("+Math.cos(angle)*dist+"px,"+Math.sin(angle)*dist+"px) rotate("+i*14+"deg) scale(1.2)"}],{duration:700+i*17,easing:"ease-out"}).onfinish=()=>p.remove();}
}
function turnPage(){stopVoice();clearTimeout(impactTimer);$("impact").hidden=true;fx("paper");}
showPhase();

const icons={
  home:["...##...","..####..",".######.","##....##",".######.",".##..##.",".##..##.",".######."],
  index:[".######.","##......","########","##....##","##.##.##","##....##","##....##",".#######"],
  sound:["...#....","..##.#..",".###..#.","####.#.#","####.#.#",".###..#.","..##.#..","...#...."]
};
for(const icon of document.querySelectorAll("canvas.icon")){
  icon.width=icon.height=64;
  const pen=icon.getContext("2d");pen.scale(8,8);pen.fillStyle="#c7c7c7";
  icons[icon.dataset.icon].forEach((row,y)=>[...row].forEach((pixel,x)=>{if(pixel==="#")pen.fillRect(x,y,1,1);}));
}

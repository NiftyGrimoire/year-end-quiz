import {configured,validRoom,newRoomId,audienceLink,hostRoom,watchRoom} from "./firebase-sync.js?v=20261227-olympics";
import {KEY,initialState,startShow,restoreState,normalize,customAnswerId,possibleSubmission,validateScore,selectedQuestion,changeQuestion,applyAnswer,undo,nextTeam,publicState} from "./game.js?v=20261227-olympics";
const root=document.querySelector("#app");
const params=new URLSearchParams(location.search);
const audience=params.get("view")==="audience";
const remoteAudience=audience&&params.has("room");
const ROOM=KEY+":room";
let room=readRoom(),sync=null,syncStatus="Local session",syncBusy=false;
function readRoom(){try{const id=localStorage.getItem(ROOM);return validRoom(id)?id:null}catch{return null}}
function liveState(){return {...publicState(state,selectedQuestion(state,questions)),focus:state.focus}}
function status(message){syncStatus=message;const el=document.querySelector("#sync-status");if(el)el.textContent=message;}
async function connectHost(){
 if(syncBusy||sync)return;syncBusy=true;status("Connecting…");
 const id=room??newRoomId();
 try{sync=await hostRoom(id,liveState(),status);room=id;localStorage.setItem(ROOM,id);status("Room connected");await sync.publish(liveState());}
 catch(e){sync?.disconnect();sync=null;status("Connection failed: "+e.message);}
 finally{syncBusy=false;renderHost()}
}
function disconnectHost(){sync?.disconnect();sync=null;room=null;localStorage.removeItem(ROOM);status("Local session");renderHost()}
const LIVE=KEY+":live";
const channel=typeof BroadcastChannel!=="undefined"?new BroadcastChannel("low-score-show"):null;
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
const layouts={open:"Open answer",picture:"Picture round",classification:"Classification",clues:"Clues & answers",possible:"Possible answers"};
let state,questions=[],pick=null,query="",manual="",entry="",toast="",lastStamp=0,animation=0;
function save(){
  localStorage.setItem(KEY,JSON.stringify(state));
  const live=liveState();
  if(sync)sync.publish(live).catch(e=>status("Sync failed: "+e.message));
  localStorage.setItem(LIVE,JSON.stringify(live));channel?.postMessage(live);
}
function flash(msg){toast=msg;const el=document.querySelector("#notice");if(el){el.textContent=msg;el.hidden=false}}
function set(next){state=next;save();renderHost()}
function clearPick(){pick=null;query="";manual="";entry=""}
function teamCards(s,host=false){
  return s.teams.map(t=>`<div class="team ${t.id===s.activeTeam?"active":""} ${t.active?"":"out"}">${host?`<button class="team-select" data-team="${esc(t.id)}" ${t.active?"":"disabled"}><span>${esc(t.name)}</span><strong>${t.total}</strong></button><div class="team-tools"><button data-rename="${esc(t.id)}">Rename</button><button data-toggle="${esc(t.id)}">${t.active?"Out":"Restore"}</button></div>`:`<span>${esc(t.name)}</span><strong>${t.total}</strong>`}</div>`).join("")
}
function hostRow(a,q){
 const used=state.reveals.some(r=>r.answerId===a.id);
 return `<button class="answer-row ${pick===a.id?"chosen":""}" data-pick="${esc(a.id)}" ${used?"disabled":""}><span class="answer-copy"><b>${a.tile?esc(a.tile)+" · ":""}${esc(a.answer)}</b><small>${esc(q.type==="possible"?(a.correct?"Valid · ":"Decoy · ")+a.detail:a.clue||a.detail||"")}</small></span><span class="score-chip ${a.score===0?"zero":""}">${used?"USED":a.score===null?"TBD":a.score}</span></button>`;
}
function renderAnswers(){
 const q=selectedQuestion(state,questions),el=document.querySelector("#answers");
 if(!el)return;
 const items=q.answers.filter(a=>!query||normalize([a.answer,a.detail,a.clue,a.tile].join(" ")).includes(normalize(query)));
 el.innerHTML=items.length?items.map(a=>hostRow(a,q)).join(""):'<p class="empty">No matching answers. Try another search.</p>';
 document.querySelector("#answer-count").textContent=items.length+" / "+q.answers.length;
}
function renderHost(){
 const q=selectedQuestion(state,questions),chosen=q.answers.find(a=>a.id===pick),index=questions.indexOf(q);
 const active=state.teams.find(t=>t.id===state.activeTeam),result=state.last;
 const pending=q.answers.some(a=>a.score===null),intro=state.phase==="intro";
 root.innerHTML=`<div class="host-shell">
 <header class="topbar"><div class="brand"><span class="brand-mark">0</span><div><strong>WASHED</strong><small>THE 2026 QUIZ SHOW</small></div></div><div class="top-actions"><span class="live-label"><i></i> Host console</span><button id="audience" class="primary">Open audience view ↗</button></div></header>
 <div class="workspace"><aside class="sidebar"><div class="section-label">QUESTION BANK <span>${questions.length}</span></div><nav>${questions.map((item,i)=>`<button data-q="${esc(item.id)}" class="question-nav ${item.id===q.id?"selected":""}"><span class="q-num">${String(item.practice?0:i).padStart(2,"0")}</span><span><b>${esc(item.title)}</b><small>${item.practice?"Practice":layouts[item.type]} · ${item.answers.length}</small></span></button>`).join("")}</nav><div class="side-bottom"><button id="reset" class="ghost">Reset show</button><span>Local session · autosaved</span></div></aside>
 <main class="host-main"><section class="room-panel" aria-label="Phone control"><div><strong>Cross-device audience</strong><p id="sync-status" role="status">${esc(syncStatus)}</p></div><div class="room-actions">${sync?`<button id="copy-room" class="primary">Copy audience link</button><button id="disconnect-room">Disconnect room</button>`:configured?`<button id="connect-room" class="primary" ${syncBusy?"disabled":""}>${room?"Reconnect room":"Create room"}</button>`:`<span>Firebase setup required</span>`}</div>${sync?`<label class="room-link">Open this link on the projector<input id="room-url" readonly value="${esc(audienceLink(location.href,room))}"></label>`:""}</section>${intro?`<section class="intro-control"><div><strong>Opening title on air</strong><p>The audience cannot see the first question yet. Set up teams, then start the show.</p></div><button id="start-show" class="primary">Start show →</button></section>`:""}<div class="question-header"><div class="eyebrow">${q.practice?"PRACTICE / QUESTION 0":`ROUND ${state.round} &nbsp; / &nbsp; QUESTION ${index}`} <span class="tag">${layouts[q.type]}</span></div><h1>${esc(q.title)}</h1><p>${esc(q.prompt)}</p><details class="question-notes"><summary>Question bank notes</summary><p>${esc(q.notes)}</p></details><div class="question-tools"><button id="previous" ${index===0?"disabled":""}>← Previous</button><button id="next-question" ${index===questions.length-1?"disabled":""}>${q.practice?"Begin real quiz →":"Next question →"}</button><button id="reveal-key" ${state.all||intro?"disabled":""}>Reveal answer key</button></div></div>
 ${q.practice?'<div class="warning">Practice question · demonstration scores only. Points reset when you begin the real quiz.</div>':""}
 ${pending?'<div class="warning">Scores pending — enter a confirmed value for each correct answer. Picture assets may still need adding.</div>':""}
 <section class="panel answer-panel"><div class="panel-header"><div><h2>Answer key</h2><p>Private to the host · choose an answer to score it</p></div><span id="answer-count"></span></div><input id="search" type="search" placeholder="Search answers, clues or tiles…" value="${esc(query)}" aria-label="Search answer key"><div id="answers" class="answer-list"></div></section>
 <section class="panel submission"><div class="panel-header"><div><h2>Score answer</h2><p>${active?esc(active.name)+" is answering":"No active team selected"}</p></div></div><div class="selected-box">${chosen?`<strong>${esc(chosen.answer)}</strong><span>${esc(q.type==="possible"?(chosen.correct?"Valid · ":"Decoy · ")+chosen.detail:chosen.clue||chosen.detail||"")}</span>`:q.practice?"Select a listed fruit, or enter another verified culinary fruit and its demo score.":q.allowCustomAnswer?"Select a listed game, or enter a separately verified 2026 IGN review and its score.":"Select an accepted answer or record a wrong answer."}</div><div class="form-row">${q.type==="possible"?"":`<label>Given answer (optional)<input id="given" value="${esc(entry)}" placeholder="Contestant’s wording"></label>`}<label>Points<input id="points" type="number" min="0" max="100" step="1" ${q.type==="possible"&&chosen?.correct===false?"disabled":""} value="${esc(manual!==""?manual:chosen?.score??"")}" placeholder="0–100"></label></div><div class="submit-row"><button id="correct" class="primary" ${(!chosen&&!q.practice&&!q.allowCustomAnswer)||!active?.active||state.all||intro?"disabled":""}>${q.type==="possible"?"Reveal selection":"Reveal correct answer"}</button>${q.type==="possible"?"":`<button id="wrong" class="danger" ${!active?.active||state.all||intro?"disabled":""}>Wrong · 100</button>`}<button id="clear-pick">Clear</button></div><p id="notice" class="notice" ${toast?"":"hidden"}>${esc(toast)}</p></section>
 </main><aside class="control-side"><section class="panel on-air"><div class="section-label">AUDIENCE STATUS</div><div class="air-status"><i></i> ${intro?"TITLE SCREEN":state.all?"ANSWER KEY":state.phase==="result"?"RESULT":"QUESTION"}</div><div class="mini-score ${result?.score===0?"zero":""}">${result?result.score:"—"}</div><div class="mini-caption">${intro?"Ready to begin":result?esc(result.text):"Waiting for an answer"}</div><div class="mini-caption">${result?esc(result.teamName):"Lower is better"}</div><button id="next-team" class="primary wide" ${intro?"disabled":""}>Next team →</button><button id="undo" class="wide" ${state.history.length&&(!q.practice||state.history.at(-1).qid==="q0")?"":"disabled"}>Undo last score</button></section>
 <section class="panel"><div class="panel-header compact"><h2>Teams</h2><button id="add-team">+ Add</button></div><div class="team-list">${teamCards(state,true)}</div><button id="new-round" class="wide" ${intro||q.practice?"disabled":""}>Advance round</button><label class="switch"><input type="checkbox" id="sound" ${state.sound?"checked":""}> Play reveal sounds</label></section>
 </aside></div></div>`;
 renderAnswers();
}
function tone(score){
 if(!state.sound)return;
 try{const a=new (window.AudioContext||window.webkitAudioContext)();[0,0.17,0.34,0.52].forEach((start,i)=>{const o=a.createOscillator(),g=a.createGain();o.type="sine";o.frequency.value=score===0?[392,523,659,784][i]:[440,390,340,score===100?155:260][i];g.gain.setValueAtTime(.09,a.currentTime+start);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+start+.28);o.connect(g).connect(a.destination);o.start(a.currentTime+start);o.stop(a.currentTime+start+.3)});setTimeout(()=>a.close(),1200)}catch{}
}
function answer(correct){
 const q=selectedQuestion(state,questions),a=q.answers.find(x=>x.id===pick),v=document.querySelector("#points").value;
 if(q.type==="possible"){try{if(a?.correct&&!validateScore(v))throw new Error("Enter an integer score from 0 to 100.");const next=applyAnswer(state,possibleSubmission(q,a,v));clearPick();toast="";set({...next,focus:null});tone(next.last.score)}catch(e){flash(e.message)}return}
 const customId=correct&&!a?customAnswerId(q,entry):null;
 if(correct&&((!a&&!customId&&!(q.practice&&entry.trim()))||!validateScore(v))){flash(q.practice?"Select or enter a fruit and a score from 0 to 100.":q.allowCustomAnswer?"Select a game or enter a verified reviewed title, and enter a score from 0 to 100.":"Choose an answer and enter a score from 0 to 100.");return}
 try{
  const newState=applyAnswer(state,{answerId:a?.id??customId??null,text:entry.trim()||(correct?a.answer:"Incorrect answer"),score:correct?Number(v):100,correct});
  clearPick();toast="";set({...newState,focus:null});tone(newState.last.score)
 }catch(e){flash(e.message)}
}
function selectQ(id){clearPick();toast="";set({...changeQuestion(state,id),focus:null})}
function handleHostClick(e){
 const b=e.target.closest("button");if(!b||b.disabled)return;
 const {q,pick:p,team,rename,toggle}=b.dataset;
 if(q){selectQ(q);return}
 if(p){pick=p;manual="";toast="";set({...state,focus:p});return}
 if(team){clearPick();set({...state,activeTeam:team,phase:state.phase==="intro"?"intro":"question",last:null,focus:null});return}
 if(rename){const t=state.teams.find(t=>t.id===rename);const n=prompt("Team name",t.name)?.trim();if(n)set({...state,teams:state.teams.map(t=>t.id===rename?{...t,name:n.slice(0,40)}:t)});return}
 if(toggle){const teams=state.teams.map(t=>t.id===toggle?{...t,active:!t.active}:t);const activeTeam=teams.some(t=>t.id===state.activeTeam&&t.active)?state.activeTeam:teams.find(t=>t.active)?.id??null;set({...state,teams,activeTeam});return}
 switch(b.id){
 case "start-show":clearPick();toast="";set(startShow(state));break;
 case "audience":window.open(audienceLink(location.href,sync?room:null),"lowScoreAudience","popup,width=1200,height=800");break;
 case "connect-room":connectHost();break;
 case "disconnect-room":disconnectHost();break;
 case "copy-room":{const url=audienceLink(location.href,room);navigator.clipboard.writeText(url).then(()=>status("Audience link copied")).catch(()=>{document.querySelector("#room-url")?.select();status("Select and copy the audience link.")});break;}
 case "previous":case "next-question":{const i=questions.findIndex(q=>q.id===state.qid)+(b.id==="previous"?-1:1);if(questions[i])selectQ(questions[i].id);break}
 case "reveal-key":clearPick();set({...state,all:true,phase:"key",last:null,focus:null});break;
 case "correct":answer(true);break;
 case "wrong":answer(false);break;
 case "clear-pick":clearPick();set({...state,focus:null});break;
 case "next-team":clearPick();toast="";set({...nextTeam(state),focus:null});break;
 case "undo":clearPick();toast="";set({...undo(state),focus:null});break;
 case "add-team":{const name=prompt("New team name","Team "+(state.teams.length+1))?.trim();if(name)set({...state,teams:[...state.teams,{id:crypto.randomUUID(),name:name.slice(0,40),total:0,active:true}]});break}
 case "new-round":clearPick();set({...state,round:state.round+1,phase:"question",last:null,focus:null});break;
 case "reset":if(confirm("Reset all team scores and show progress?")){clearPick();toast="";set(initialState(questions))}break;
 }
}
function renderIntro(s){
 if(animation)cancelAnimationFrame(animation);
 root.innerHTML=`<div class="intro-stage"><button id="full" class="intro-full" aria-label="Fullscreen" title="Fullscreen">⤢</button><div class="intro-orbit" aria-hidden="true"></div><main class="intro-hero"><div class="intro-year">2026 YEAR-END QUIZ</div><h1 class="intro-wordmark">WASHED<span aria-hidden="true">.</span></h1><p class="intro-tagline">Lowest score wins.</p></main><footer class="intro-footer">${s?"Waiting for the host to start":"Open the host console to begin"}</footer></div>`;
 document.querySelector("#full").addEventListener("click",()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{}));
}
function renderAudience(s){
 if(!s?.question||s.phase==="intro"){renderIntro(s);return}
 const q=s.question, r=s.last, active=s.teams.find(t=>t.id===s.activeTeam), phase=s.all?"key":s.phase, actual=r?.score??100;
 const isNew=r&&r.stamp!==lastStamp&&phase==="result";if(isNew)lastStamp=r.stamp;
 const animating=isNew && r.correct && !matchMedia("(prefers-reduced-motion: reduce)").matches; const preReveal=animating?{...s,teams:s.teams.map(t=>t.id===r.teamId?{...t,total:t.total-r.score}:t)}:s; const tiles=q.tiles.map(t=>{const used=s.reveals.find(r=>r.answerId===t.id);return `<div class="tile ${used?"used":""} ${s.focus===t.id?"focus":""}"><span class="tile-id">${esc(t.tile)}</span>${used?`<strong>${esc(used.text)}</strong><span class="tile-score">${used.score}</span>`:q.type==="picture"?(t.image?`<img alt="Picture ${esc(t.tile)}" referrerpolicy="no-referrer" decoding="async" src="${esc(t.image)}">`:'<div class="picture-placeholder">Image pending</div>'):`<p>${esc(t.clue)}</p>`}</div>`}).join("");
 const key=q.answers.map(a=>`<div class="key-item"><span>${a.tile?esc(a.tile)+" · ":""}${esc(a.answer)}</span><strong class="${q.type==="possible"&&a.correct===false?"decoy-score":""}">${q.type==="possible"&&a.correct===false?"✗ ":""}${a.score??"—"}</strong></div>`).join("");
 root.innerHTML=`<div class="stage"><header class="stage-top"><div class="brand"><span class="brand-mark">0</span><strong>WASHED</strong></div><span class="stage-round">${q.practice?"PRACTICE · QUESTION 0":`ROUND ${s.round}`}</span><button id="full" title="Fullscreen">⤢</button></header>
 <main class="stage-main ${phase==="result"?"show-result":""}"><div class="stage-content"><div class="stage-label">${esc(layouts[q.type])}</div><h1>${esc(q.title)}</h1><p class="stage-prompt">${esc(q.prompt)}</p>
 ${phase==="result"&&r?`<div class="result-name">${esc(r.teamName)}</div><div class="result-answer">${esc(r.text)}</div><div class="verdict ${r.correct?"":"incorrect"}">${r.correct?"CORRECT ANSWER":"INCORRECT ANSWER"}</div>${q.type==="possible"&&r.detail?`<p class="result-detail">${esc(r.detail)}</p>`:""}`:phase==="key"?`<div class="key-grid">${key}</div>`:q.type==="open"?`<div class="turn-label">${esc(active?.name??"")}</div><div class="revealed-answers">${s.reveals.map(a=>`<div>${esc(a.text)} <b>${a.score}</b></div>`).join("")}</div>`:`<div class="tiles ${q.type==="picture"?"pictures":q.type==="possible"?"possible-tiles":""}">${tiles}</div>${q.choices?`<div class="choices">${q.choices.map(c=>`<span>${esc(c)}</span>`).join("")}</div>`:""}`}
 </div>${phase==="result"&&r?`<div class="score-display"><div class="meter-label">ANSWER SCORE</div><div class="meter"><div class="meter-fill" id="fill"></div><div class="meter-lines"></div><strong id="big-score">${isNew?100:actual}</strong></div><div id="meter-result" class="meter-result"></div></div>`:""}</main>
 <footer class="stage-footer"><div class="team-list stage-teams">${teamCards(preReveal)}</div><div class="stage-note">LOWEST SCORE WINS</div></footer></div>`;
 if(animation)cancelAnimationFrame(animation);
 if(r&&phase==="result"){const fill=document.querySelector("#fill"),number=document.querySelector("#big-score"),label=document.querySelector("#meter-result");
  function paint(v){number.textContent=Math.round(v);fill.style.height=v+"%";fill.style.background=v===0?"#55f6d1":v===100?"#ff7a89":"#37d8fa"}
  function finish(){paint(actual);label.textContent=actual===0&&r.correct?"ZERO!":r.correct?"POINTS":"100 POINTS";label.classList.toggle("zero",actual===0);document.querySelector(".stage-teams").innerHTML=teamCards(s)}
  if(animating){
    // A short suspense beat, then a longer fall for rarer answers.
    const hold=650, duration=4200+(100-actual)*34;
    const start=performance.now();
    const step=now=>{
      const f=Math.max(0,Math.min(1,(now-start-hold)/duration));
      if(f>=1){finish();return}
      const v=100-(100-actual)*(1-Math.pow(1-f,1.8));
      paint(v);
      // Keep the final number hidden until the reveal has actually ended.
      number.textContent=Math.min(100,Math.max(actual+1,Math.ceil(v)));
      animation=requestAnimationFrame(step)
    };
    paint(100);animation=requestAnimationFrame(step)
  }else finish();
 }
 document.querySelector("#full")?.addEventListener("click",()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{}));
}
if(remoteAudience){
 renderIntro(null);
 const footer=()=>document.querySelector(".intro-footer");
 const audienceStatus=msg=>{const el=footer();if(el)el.textContent=msg;};
 watchRoom(params.get("room"),s=>{renderAudience(s);if(!s)audienceStatus("Waiting for the phone host to connect");},msg=>{if(msg!=="Connected")audienceStatus(msg);}).catch(e=>audienceStatus(e.message));
}else if(audience){
 renderAudience(read(LIVE));
 channel?.addEventListener("message",e=>renderAudience(e.data));
 addEventListener("storage",e=>{if(e.key===LIVE&&!channel)renderAudience(read(LIVE))});
}else{
 try{
  const data=await fetch("questions.json?v=20261227-olympics",{cache:"no-cache"}).then(r=>{if(!r.ok)throw new Error("Question bank unavailable");return r.json()});questions=data.questions;
  state=restoreState(read(KEY)||initialState(questions));if(!questions.some(q=>q.id===state.qid))state=initialState(questions);
  save();renderHost();if(room&&configured)connectHost();root.addEventListener("click",handleHostClick);
  root.addEventListener("input",e=>{if(e.target.id==="search"){query=e.target.value;renderAnswers()}else if(e.target.id==="given")entry=e.target.value;else if(e.target.id==="points")manual=e.target.value});
  root.addEventListener("change",e=>{if(e.target.id==="sound"){state={...state,sound:e.target.checked};save()}});
 }catch(e){root.innerHTML='<div class="waiting"><h1>Unable to load quiz</h1><p>'+esc(e.message)+'</p><p>Start the local server using node server.mjs.</p></div>'}
}


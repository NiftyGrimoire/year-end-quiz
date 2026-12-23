export const KEY = "low-score-show:v1";
export function initialState(questions) {
  return { qid: questions[0]?.id ?? "", teams:[{id:"a",name:"Team A",total:0,active:true},{id:"b",name:"Team B",total:0,active:true},{id:"c",name:"Team C",total:0,active:true}], activeTeam:"a", phase:"intro", started:false, reveals:[], history:[], last:null, all:false, round:1, sound:false };
}
export function normalize(s) {return String(s).toLowerCase().normalize("NFKD").replace(/\p{Diacritic}/gu,"").replace(/[^a-z0-9]+/g," ").trim()}
export function validateScore(value) {return value !== null && value !== "" && Number.isInteger(Number(value)) && Number(value)>=0 && Number(value)<=100}
export function selectedQuestion(state, questions) {return questions.find(q=>q.id===state.qid)??questions[0]}
export function startShow(state) {return {...state,started:true,phase:"question",last:null,focus:null}}
export function restoreState(state) {
  if (state.started!==undefined)return state;
  const fresh=state.phase==="question"&&state.round===1&&state.qid==="q1"&&!state.history?.length&&!state.reveals?.length&&state.teams.every(t=>t.total===0);
  return {...state,started:!fresh,phase:fresh?"intro":state.phase};
}
export function changeQuestion(state, qid) {
  return {...state,qid,phase:state.phase==="intro"?"intro":"question",reveals:[],last:null,all:false};
}
export function applyAnswer(state,{answerId=null,text,score,correct=true}) {
  if (state.phase==="intro") throw new Error("Start the show before scoring an answer.");
  if (!validateScore(score)) throw new Error("Enter an integer score between 0 and 100.");
  if (state.all) throw new Error("The answer key is already revealed. Choose another question.");
  const team=state.teams.find(t=>t.id===state.activeTeam && t.active);
  if (!team) throw new Error("Select an active team.");
  if (answerId && state.reveals.some(r=>r.answerId===answerId)) throw new Error("That answer or tile has already been used.");
  const before={qid:state.qid,teams:state.teams,activeTeam:state.activeTeam,phase:state.phase,reveals:state.reveals,last:state.last,all:state.all,round:state.round};
  const result={answerId,text:String(text).trim()||"No answer",score:correct?Number(score):100,correct,teamId:team.id,teamName:team.name,stamp:Date.now()};
  return {...state,teams:state.teams.map(t=>t.id===team.id?{...t,total:t.total+result.score}:t),reveals:[...state.reveals,result],last:result,phase:"result",history:[...state.history,before].slice(-100)}
}
export function undo(state) {if (!state.history.length)return state;return {...state,...state.history.at(-1),history:state.history.slice(0,-1)}}
export function nextTeam(state) {const active=state.teams.filter(t=>t.active);if(!active.length)return state;let i=active.findIndex(t=>t.id===state.activeTeam);return {...state,activeTeam:active[(i+1)%active.length].id,phase:state.phase==="intro"?"intro":"question",last:null}}
export function publicState(state,q) {
  return {qid:state.qid,teams:state.teams,activeTeam:state.activeTeam,phase:state.phase,reveals:state.reveals,last:state.last,all:state.all,round:state.round,sound:state.sound,
    question:state.phase==="intro"?null:{id:q.id,title:q.title,prompt:q.prompt,type:q.type,choices:q.choices,tiles:q.type==="open"?[]:q.answers.map(a=>({id:a.id,tile:a.tile,clue:q.type==="picture"?null:a.clue,image:a.image??null})),answers:state.all?q.answers.map(({id,tile,answer,score})=>({id,tile,answer,score})):[]}};
}

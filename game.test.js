import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {initialState,startShow,restoreState,applyAnswer,undo,nextTeam,publicState,changeQuestion,validateScore,customAnswerId,possibleSubmission} from "./game.js";
const {questions}=JSON.parse(fs.readFileSync(new URL("./questions.json",import.meta.url),"utf8").replace(/^\uFEFF/,""));
test("all 13 questions imported with unique answer IDs and valid scores",()=>{
 assert.equal(questions.length,13);
 assert.equal(questions.reduce((sum,q)=>sum+q.answers.length,0),679);
 const ids=new Set();
 for(const q of questions){for(const a of q.answers){assert.ok(!ids.has(a.id));ids.add(a.id);assert.ok(a.score===null||validateScore(a.score))}}
});
test("correct, zero, incorrect, repeated, undo and next team",()=>{
 const start=startShow(changeQuestion(initialState(questions),"q1"));
 const first=applyAnswer(start,{answerId:"q1-1",text:"United States",score:90});
 assert.equal(first.teams[0].total,90);assert.equal(first.last.score,90);
 assert.throws(()=>applyAnswer(first,{answerId:"q1-1",text:"United States",score:90}));
 const second=nextTeam(first);
 assert.equal(second.activeTeam,"b");
 const zero=applyAnswer(second,{answerId:"q1-48",text:"Jordan",score:0});
 assert.equal(zero.teams[1].total,0);
 const wrong=applyAnswer(nextTeam(zero),{text:"Wrong",score:0,correct:false});
 assert.equal(wrong.teams[2].total,100);assert.equal(wrong.last.score,100);
 assert.equal(undo(wrong).teams[2].total,0);
});
test("public state conceals unrevealed answer keys and picture descriptions",()=>{
 const s=startShow(initialState(questions));
 const q=questions.find(q=>q.id==="q10");const view=publicState(changeQuestion(s,q.id),q);
 assert.equal(view.question.answers.length,0);
 assert.equal(view.question.tiles[0].clue,null);
 assert.ok(!JSON.stringify(view).includes(q.answers[0].answer));
 assert.equal(publicState({...s,all:true},questions.find(q=>q.id==="q1")).question.answers.length,48);
});
test("invalid values are rejected and question change keeps scores",()=>{
 for(const n of [null,"",-1,101,2.5,"x"])assert.equal(validateScore(n),false);
 const s=applyAnswer(startShow(changeQuestion(initialState(questions),"q1")),{text:"Answer",score:12});
 assert.equal(changeQuestion(s,"q2").teams[0].total,12);
 assert.equal(changeQuestion(s,"q2").reveals.length,0);
});

test("title screen hides questions until host starts; setup does not start the show",()=>{
 const s=initialState(questions);
 assert.equal(s.phase,"intro");
 assert.equal(publicState(s,questions[0]).question,null);
 assert.equal(changeQuestion(s,"q2").phase,"intro");
 assert.equal(nextTeam(s).phase,"intro");
 assert.throws(()=>applyAnswer(s,{text:"Answer",score:1}),/Start the show/);
 const started=startShow(changeQuestion(s,"q2"));
 assert.equal(started.phase,"question");
 assert.equal(started.qid,"q2");
 assert.equal(publicState(started,questions.find(q=>q.id==="q2")).question.id,"q2");
 assert.equal(restoreState(started),started);
 const legacy={...s,started:undefined,phase:"question"};
 assert.equal(restoreState(legacy).phase,"intro");
 assert.equal(restoreState({...legacy,round:2}).phase,"question");
});

test("question zero is first, and practice points never affect official totals",()=>{
 const s=startShow(initialState(questions));
 assert.equal(s.qid,"q0");
 assert.equal(questions[0].title,"Name a fruit");
 assert.equal(questions[0].answers.length,45);
 assert.ok(questions[0].answers.some(a=>a.answer==="Apple"&&a.score===79));
 assert.ok(questions[0].answers.some(a=>a.score===0));
 assert.ok(!questions.some(q=>q.id==="q7"));
 assert.equal(publicState(s,questions[0]).question.practice,true);
 const demo=applyAnswer(s,{answerId:"q0-1",text:"Apple",score:79});
 assert.equal(demo.teams[0].total,79);
 const demoWrong=applyAnswer(nextTeam(demo),{text:"Carrot",score:100,correct:false});
 const game=changeQuestion(demoWrong,"q1");
 assert.deepEqual(game.teams.map(t=>t.total),[0,0,0]);
 assert.equal(game.history.length,0);
 assert.equal(game.reveals.length,0);
 const played=applyAnswer(game,{answerId:"q1-1",text:"United States",score:90});
 const returned=changeQuestion(played,"q0");
 assert.equal(undo(returned),returned);
 const again=applyAnswer(returned,{answerId:"q0-2",text:"Banana",score:74});
 assert.deepEqual(changeQuestion(again,"q1").teams.map(t=>t.total),played.teams.map(t=>t.total));
});

test("expanded quiz pools, proxies and final rounds are complete",()=>{
 const q=id=>questions.find(question=>question.id===id);
 assert.equal(q("q2").answers.length,55);
 assert.ok(q("q2").answers.every(a=>Number(a.detail)>=100));
 assert.equal(q("q2").answers[0].score,90);
 assert.equal(q("q2").answers.at(-1).score,0);
 assert.equal(q("q3").answers.length,50);
 assert.equal(q("q3").answers[0].score,90);
 assert.equal(q("q3").answers.at(-1).score,0);
 assert.ok(q("q3").answers.every(a=>Number(a.detail.split(" · ").at(-1))>=290.1));
 assert.equal(q("q6").answers.length,179);
 assert.ok(q("q6").answers.some(a=>a.answer==="Overgeared"&&a.detail.includes("Tempal")));
 assert.equal(q("q6").answers.filter(a=>a.score===0).length,27);
 for(const id of ["q2","q3","q6","q10","q11","q12"]){
  assert.ok(q(id).answers.every(a=>Number.isInteger(a.score)&&a.score>=0&&a.score<=90));
  assert.equal(new Set(q(id).answers.map(a=>a.answer.toLowerCase())).size,id==="q11"?4:q(id).answers.length);
 }
 assert.deepEqual(q("q11").answers.map(a=>a.score),[10,45,70,35,75,50,80,65,85,90,60,20]);
 assert.deepEqual(q("q12").answers.map(a=>a.score),[90,90,60,65,68,71,69,71,39,1,38,0]);
 assert.ok(q("q10").answers.find(a=>a.id==="q10-11").detail.includes("World Cup connection"));
});


test("interactive rounds are spread out and Olympic events cover all disciplines",()=>{
 const q=questions.find(q=>q.id==="q4");
 assert.equal(q.answers.length,30);
 assert.equal(new Set(q.answers.map(a=>a.answer)).size,30);
 assert.equal(new Set(q.answers.map(a=>a.detail.split(" · ")[0])).size,16);
 assert.equal(q.answers.filter(a=>a.answer.startsWith("Snowboarding — ")).length,5);
 assert.ok(q.answers.every(a=>Number.isInteger(a.score)&&a.score>=0&&a.score<=90));
 assert.equal(q.answers.filter(a=>a.answer.startsWith("Freestyle skiing — ")).length,6);
 assert.ok(q.answers.find(a=>a.answer==="Speed skating").detail.includes("500 m"));
 assert.ok(q.answers.find(a=>a.answer==="Speed skating").detail.includes("10000 m"));
 assert.ok(q.answers.find(a=>a.answer==="Snowboarding — Snowboard cross").detail.includes("Team snowboard cross"));
 assert.ok(q.answers.find(a=>a.answer==="Freestyle skiing — Moguls").detail.includes("Dual moguls"));
 assert.ok(q.answers.some(a=>a.score===0));
 assert.equal(q.answers.filter(a=>a.answer.startsWith("Alpine skiing — ")).length,3);
 assert.ok(q.answers.find(a=>a.id==="q4-event-6").detail.includes("giant slalom; Super-G"));
 assert.deepEqual(questions.map((q,i)=>q.type!=="open"?i:null).filter(i=>i!==null),[4,7,9,11]);
});


test("IGN accepts all verified review scores and supports deduplicated host overrides",()=>{
 const q=questions.find(q=>q.id==="q5");
 assert.equal(q.answers.length,143);
 assert.equal(new Set(q.answers.map(a=>a.answer.toLowerCase())).size,143);
 assert.ok(q.answers.some(a=>a.detail.includes("4/10")));
 assert.ok(q.answers.some(a=>a.detail.includes("10/10")));
 assert.equal(customAnswerId(q,"CRIMSON DESERT"),q.answers.find(a=>a.answer==="Crimson Desert").id);
 assert.equal(customAnswerId(q,""),null);
 assert.equal(customAnswerId(questions.find(q=>q.id==="q4"),"Test"),null);
 const id=customAnswerId(q,"Unlisted verified game");
 assert.equal(id,customAnswerId(q," Unlisted Verified Game! "));
 let s=startShow(changeQuestion(initialState(questions),"q5"));
 s=applyAnswer(s,{answerId:id,text:"Unlisted verified game",score:0});
 assert.throws(()=>applyAnswer(nextTeam(s),{answerId:id,text:"Unlisted Verified Game!",score:0}),/already been used/);
});


test("possible answers conceal validity and force incorrect choices to 100",()=>{
 const q=questions.find(x=>x.id==="q13");assert.equal(q.type,"possible");assert.equal(q.answers.filter(a=>a.correct).length,8);assert.equal(q.answers.filter(a=>!a.correct).length,6);
 assert.ok(q.answers.every(a=>a.correct?a.score>=0&&a.score<=90:a.score===100));
 const s=startShow(changeQuestion(initialState(questions),q.id));const view=publicState(s,q);
 assert.equal(view.question.tiles.length,14);assert.equal(view.question.answers.length,0);assert.ok(view.question.tiles.every(a=>!("correct" in a)&&!("score" in a)&&!("detail" in a)));
 const wrong=q.answers.find(a=>!a.correct);const right=q.answers.find(a=>a.correct);
 const result=applyAnswer(s,possibleSubmission(q,wrong,0));assert.equal(result.last.correct,false);assert.equal(result.last.score,100);assert.equal(publicState(result,q).last.detail,wrong.detail);
 const next=applyAnswer(nextTeam(result),possibleSubmission(q,right,right.score));assert.equal(next.last.correct,true);assert.equal(next.last.score,right.score);assert.equal(publicState({...next,all:true},q).question.answers.length,14);
 assert.throws(()=>possibleSubmission(q,null,0));assert.throws(()=>applyAnswer(nextTeam(result),possibleSubmission(q,wrong,5)),/already been used/);
});

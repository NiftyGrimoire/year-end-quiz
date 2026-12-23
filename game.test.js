import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {initialState,startShow,restoreState,applyAnswer,undo,nextTeam,publicState,changeQuestion,validateScore} from "./game.js";
const {questions}=JSON.parse(fs.readFileSync(new URL("./questions.json",import.meta.url),"utf8").replace(/^\uFEFF/,""));
test("all 13 questions imported with unique answer IDs and valid scores",()=>{
 assert.equal(questions.length,13);
 assert.equal(questions.reduce((sum,q)=>sum+q.answers.length,0),488);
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
 assert.equal(publicState(s,questions[0]).question.practice,true);
 const demo=applyAnswer(s,{answerId:"q0-1",text:"Red",score:79});
 assert.equal(demo.teams[0].total,79);
 const demoWrong=applyAnswer(nextTeam(demo),{text:"Not a color",score:100,correct:false});
 const game=changeQuestion(demoWrong,"q1");
 assert.deepEqual(game.teams.map(t=>t.total),[0,0,0]);
 assert.equal(game.history.length,0);
 assert.equal(game.reveals.length,0);
 const played=applyAnswer(game,{answerId:"q1-1",text:"United States",score:90});
 const returned=changeQuestion(played,"q0");
 assert.equal(undo(returned),returned);
 const again=applyAnswer(returned,{answerId:"q0-2",text:"Blue",score:74});
 assert.deepEqual(changeQuestion(again,"q1").teams.map(t=>t.total),played.teams.map(t=>t.total));
});

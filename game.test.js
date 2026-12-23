import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {initialState,applyAnswer,undo,nextTeam,publicState,changeQuestion,validateScore} from "./game.js";
const {questions}=JSON.parse(fs.readFileSync(new URL("./questions.json",import.meta.url),"utf8").replace(/^\uFEFF/,""));
test("all 12 questions imported with unique answer IDs and valid scores",()=>{
 assert.equal(questions.length,12);
 assert.equal(questions.reduce((sum,q)=>sum+q.answers.length,0),454);
 const ids=new Set();
 for(const q of questions){for(const a of q.answers){assert.ok(!ids.has(a.id));ids.add(a.id);assert.ok(a.score===null||validateScore(a.score))}}
});
test("correct, zero, incorrect, repeated, undo and next team",()=>{
 const start=initialState(questions);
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
 const s=initialState(questions);
 const q=questions[9];const view=publicState(changeQuestion(s,q.id),q);
 assert.equal(view.question.answers.length,0);
 assert.equal(view.question.tiles[0].clue,null);
 assert.ok(!JSON.stringify(view).includes(q.answers[0].answer));
 assert.equal(publicState({...s,all:true},questions[0]).question.answers.length,48);
});
test("invalid values are rejected and question change keeps scores",()=>{
 for(const n of [null,"",-1,101,2.5,"x"])assert.equal(validateScore(n),false);
 const s=applyAnswer(initialState(questions),{text:"Answer",score:12});
 assert.equal(changeQuestion(s,"q2").teams[0].total,12);
 assert.equal(changeQuestion(s,"q2").reveals.length,0);
});

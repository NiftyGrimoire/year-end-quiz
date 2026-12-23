import test from "node:test";
import assert from "node:assert/strict";
import {webcrypto} from "node:crypto";
import {validRoom,newRoomId,audienceLink,configured} from "./firebase-sync.js";
if(!globalThis.crypto)globalThis.crypto=webcrypto;
test("rooms use unguessable 128-bit IDs with strict URL-safe validation",()=>{
 const a=newRoomId(),b=newRoomId();
 assert.ok(validRoom(a));assert.notEqual(a,b);
 for(const s of ["",undefined,"abc","../rooms","A".repeat(32),"a".repeat(33)])assert.equal(validRoom(s),false);
});
test("audience links retain the deployment path and contain no write credential",()=>{
 const id="a".repeat(32);
 assert.equal(audienceLink("https://niftygrimoire.github.io/year-end-quiz/?old=1#test",id),"https://niftygrimoire.github.io/year-end-quiz/?view=audience&room="+id);
 assert.equal(audienceLink("https://niftygrimoire.github.io/year-end-quiz/",null),"https://niftygrimoire.github.io/year-end-quiz/?view=audience");
});

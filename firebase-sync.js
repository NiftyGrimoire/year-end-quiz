import {firebaseConfig} from "./firebase-config.js?v=20261223-q0";

export const configured=Boolean(firebaseConfig?.apiKey && firebaseConfig?.databaseURL);
export const validRoom=id=>typeof id==="string" && /^[a-f0-9]{32}$/.test(id);
export function newRoomId(){
 return [...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,"0")).join("");
}
export function audienceLink(url,room){
 const target=new URL(url);target.search="";target.hash="";
 target.searchParams.set("view","audience");
 if(room)target.searchParams.set("room",room);
 return target.href;
}
let service;
async function connect(){
 if(!configured)throw new Error("Firebase is not configured yet.");
 if(!service)service=(async()=>{
  const base="https://www.gstatic.com/firebasejs/10.12.5/";
  const [appSDK,authSDK,dbSDK]=await Promise.all([import(base+"firebase-app.js"),import(base+"firebase-auth.js"),import(base+"firebase-database.js")]);
  const app=appSDK.initializeApp(firebaseConfig);
  const auth=authSDK.getAuth(app);
  await auth.authStateReady();
  const user=auth.currentUser??(await authSDK.signInAnonymously(auth)).user;
  return {db:dbSDK.getDatabase(app),uid:user.uid,...dbSDK};
 })().catch(e=>{service=null;throw e});
 return service;
}
export async function hostRoom(room,live,onStatus){
 const s=await connect(), ref=s.ref(s.db,"rooms/"+room);
 const snapshot=await s.get(ref);
 if(snapshot.exists() && snapshot.val().owner!==s.uid)throw new Error("This room belongs to a different host.");
 await s.set(ref,{owner:s.uid,live:JSON.stringify(live)});
 const stop=s.onValue(s.ref(s.db,".info/connected"),snap=>onStatus(snap.val()?"Connected":"Reconnecting"));
 let closed=false;
 return {
  publish:async live=>{if(!closed)await s.set(s.child(ref,"live"),JSON.stringify(live))},
  disconnect:()=>{closed=true;stop()}
 };
}
export async function watchRoom(room,onLive,onStatus){
 if(!validRoom(room))throw new Error("Invalid room link.");
 const s=await connect();
 let last;
 const stop=s.onValue(s.ref(s.db,".info/connected"),snap=>onStatus(snap.val()?"Connected":"Reconnecting"));
 const unwatch=s.onValue(s.ref(s.db,"rooms/"+room+"/live"),snap=>{
  const raw=snap.val();if(raw===last)return;last=raw;
  if(typeof raw!=="string"){onLive(null);return}
  try{onLive(JSON.parse(raw))}catch{onStatus("Invalid room data")}
 },err=>onStatus(err.message));
 return ()=>{stop();unwatch()};
}

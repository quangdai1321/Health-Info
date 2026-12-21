// Run node demo/build.mjs first. All credentials and panels here are synthetic.
import {test} from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {mkdtempSync,readFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {once} from "node:events";
import {clinic} from "../demo/mini/store.mjs";
import {station} from "../demo/mini/start.mjs";
import engine from "../demo/mini/engine.cjs";

const password = randomUUID();
const login = (id,code,pass=password) => ({action:"login",id,code,password:pass});
const denied = (status,fn) => assert.throws(fn,error => error.status === status);
const panel = {text:"GLU 7.123 mmol/L [4-6]\nU-NIT Âm tính",consent:true,confirmed:true};

test("Gate setup, limit attempts and expire the active session and unlocked service",() => {
  let now = Date.now();
  const store = clinic(":memory:",engine,() => now);
  const run = store.run;
  denied(401,() => run({action:"home"}));
  for (let i=0;i<5;i++) denied(401,() => run(login("QTV","wrong")));
  denied(429,() => run(login("QTV",store.bootstrap())));
  now += 61000;
  denied(400,() => run(login("QTV",store.bootstrap(),"short")));
  const {token} = run(login("QTV",store.bootstrap()));
  assert.equal(store.bootstrap(),"");
  const invite = run({action:"invite",role:"review"},token);
  now += 299000;
  assert.ok(run({action:"session"},token).live);
  now += 1000;
  denied(401,() => run({action:"home"},token));
  now += 300001;
  denied(401,() => run(login(invite.id,invite.code)));
  now += 1200000;
  assert.equal(run({action:"stage"}).stage,"locked");
  store.close();
});

test("Only the creator and assigned reviewer can open a panel and perform their own steps",t => {
  const root = mkdtempSync(join(tmpdir(),"healthinfo-mini-"));
  const file = join(root,"mini.sqlite");
  let store = clinic(file,engine);
  t.after(() => {store.close(); rmSync(root,{recursive:true,force:true});});
  let token;
  const act = (action,fields={}) => store.run({action,...fields},token);
  function enter(id,code) { token = store.run(login(id,code)).token; }
  const admin = () => enter("QTV");
  enter("QTV",store.bootstrap());
  const clerk = act("invite",{role:"intake"});
  const reviewer = act("invite",{role:"review"});
  const other = act("invite",{role:"review"});
  const old = token;
  enter(reviewer.id,reviewer.code);
  denied(401,() => store.run({action:"home"},old));
  denied(401,() => enter(reviewer.id,reviewer.code));
  enter(clerk.id,clerk.code);
  denied(403,() => act("invite",{role:"review"}));
  const input = {...panel,reviewer:reviewer.id,owner:"FAKE"};
  denied(400,() => act("create",{...input,consent:false}));
  denied(400,() => act("create",{...input,confirmed:false}));
  denied(400,() => act("create",{...input,text:panel.text+"\nCCCD: 010203040506"}));
  denied(400,() => act("create",{...input,reviewer:clerk.id}));
  const c = act("create",input);
  assert.equal(c.owner,clerk.id);
  const target = {ref:c.id,version:1,confirmed:true};
  denied(403,() => act("approve",target));
  assert.equal(act("home").cases[0].items,undefined);
  enter(other.id,other.code);
  assert.deepEqual(act("home").cases,[]);
  denied(403,() => act("view",target));
  denied(403,() => act("approve",target));
  enter(reviewer.id);
  assert.equal(act("view",target).items.length,2);
  denied(403,() => act("withdraw",target));
  denied(400,() => act("approve",{...target,confirmed:false}));
  act("return",{...target,reason:"unit"});
  enter(clerk.id);
  denied(409,() => act("resubmit",{...target,...panel}));
  act("resubmit",{...target,version:2,...panel});
  enter(reviewer.id);
  act("approve",{...target,version:3,by:"FAKE"});
  assert.equal(act("view",target).decision.by,reviewer.id);
  admin();
  denied(403,() => act("view",target));
  const result = act("home");
  assert.ok(!JSON.stringify(result).includes("7.123"));
  assert.ok(!JSON.stringify(result).includes(password));
  for (const event of ["consent","view","denied","return","resubmit","approve"]) {
    assert.ok(result.events.some(e => e.event === event));
  }
  act("toggle",{ref:reviewer.id,enabled:false});
  denied(401,() => enter(reviewer.id));
  act("seal");
  assert.equal(act("stage").stage,"locked");
  store.close();
  const bytes = readFileSync(file);
  for (const text of [password,c.id,reviewer.id,"7.123",clerk.code]) assert.ok(!bytes.includes(text));
  store = clinic(file,engine);
  denied(401,() => store.run(login("QTV",undefined,randomUUID())));
  admin();
  act("toggle",{ref:reviewer.id,enabled:true});
  enter(reviewer.id);
  assert.equal(act("view",target).status,"approved");
  enter(clerk.id);
  act("withdraw",{...target,version:4});
  denied(403,() => act("view",target));
  enter(reviewer.id);
  denied(403,() => act("view",target));
  assert.deepEqual(act("home").cases,[]);
});

test("Serve only loopback assets and require a same-origin JSON request",async t => {
  const {server,bootstrap} = station(":memory:");
  server.listen(0,"127.0.0.1");
  await once(server,"listening");
  t.after(() => server.close());
  const origin = "http://127.0.0.1:"+server.address().port;
  const index = await fetch(origin);
  assert.equal(index.status,200);
  assert.equal(index.headers.get("cache-control"),"no-store");
  assert.match(index.headers.get("content-security-policy"),/frame-ancestors 'none'/);
  for (const path of ["/mini.sqlite","/store.mjs","/engine.cjs","/api","/?test"]) {
    assert.equal((await fetch(origin+path)).status,403);
  }
  const post = (headers,body) => fetch(origin+"/api",{method:"POST",headers,body});
  const headers = {origin,"content-type":"application/json"};
  const data = JSON.stringify(login("QTV",bootstrap()));
  for (const wrong of [{...headers,origin:"https://health-info-demo.vercel.app"}, {origin},{}]) {
    assert.equal((await post(wrong,data)).status,403);
  }
  assert.equal((await post(headers,"x".repeat(65537))).status,413);
  assert.equal((await post(headers,"{}")).status,401);
  assert.equal((await post(headers,data)).status,200);
});

test("QTV profile stays private and password rotation preserves assignments and encrypted records",t => {
  const folder = mkdtempSync(join(tmpdir(),"healthinfo-account-"));
  const file = join(folder,"test.sqlite");
  let store = clinic(file,engine);
  t.after(() => {store.close(); rmSync(folder,{recursive:true,force:true});});
  let token;
  const enter = (id,code,pass) => { token = store.run(login(id,code,pass)).token; };
  const act = (action,fields={}) => store.run({action,...fields},token);
  enter("QTV",store.bootstrap());
  const clerk = act("invite",{role:"intake"});
  const reviewer = act("invite",{role:"review"});
  const profile = {displayName:"Quản trị Mẫu",facility:"Cơ sở A & B"};
  const next = randomUUID();
  const rotate = {currentPassword:password,password:next,confirmPassword:next};
  assert.equal(act("home").profile.displayName,"");
  denied(400,() => act("updateProfile",{...profile,displayName:"<script>"}));
  denied(400,() => act("updateProfile",{...profile,facility:"0123456789"}));
  act("updateProfile",{...profile,id:"NV-999",role:"intake",enabled:false});
  assert.equal(act("home").profile.facility,profile.facility);
  enter(reviewer.id,reviewer.code);
  assert.equal(act("home").profile,undefined);
  denied(403,() => act("updateProfile",profile));
  denied(403,() => act("changePassword",rotate));
  enter(clerk.id,clerk.code);
  assert.ok(!JSON.stringify(act("home")).includes(profile.displayName));
  denied(403,() => act("updateProfile",profile));
  denied(403,() => act("changePassword",rotate));
  const {id:ref} = act("create",{...panel,reviewer:reviewer.id});
  enter("QTV");
  denied(400,() => act("changePassword",{...rotate,confirmPassword:"different"}));
  denied(400,() => act("changePassword",{...rotate,currentPassword:randomUUID()}));
  denied(400,() => act("changePassword",{...rotate,password:"abc",confirmPassword:"abc"}));
  denied(400,() => act("changePassword",{...rotate,password,confirmPassword:password}));
  assert.equal(act("home").profile.passwordChanged,undefined);
  assert.equal(act("changePassword",rotate).stage,"locked");
  denied(401,() => act("session"));
  denied(401,() => enter("QTV"));
  store.close();
  const bytes = readFileSync(file);
  for (const secret of [profile.displayName,profile.facility,password,next]) assert.ok(!bytes.includes(secret));
  store = clinic(file,engine);
  enter("QTV",undefined,next);
  const account = act("home");
  assert.equal(account.profile.displayName,profile.displayName);
  assert.ok(account.profile.passwordChanged && account.profile.createdAt && account.profile.lastLogin);
  assert.deepEqual(account.events.filter(e => e.event === "passwordChanged").map(e => e.actor),["QTV"]);
  for (const secret of [profile.displayName,profile.facility,password,next]) {
    assert.ok(!JSON.stringify(account.events).includes(secret));
  }
  act("updateProfile",{displayName:"",facility:""});
  assert.equal(act("home").profile.facility,"");
  enter(reviewer.id);
  assert.equal(act("view",{ref}).items[0].value,"7.123 mmol/L");
});

test("A conflicting password update cannot overwrite a newer copy of the vault",t => {
  const folder = mkdtempSync(join(tmpdir(),"healthinfo-conflict-"));
  const file = join(folder,"test.sqlite");
  const writer = clinic(file,engine);
  const {token} = writer.run(login("QTV",writer.bootstrap()));
  const active = clinic(file,engine);
  t.after(() => {writer.close(); active.close(); rmSync(folder,{recursive:true,force:true});});
  const current = active.run(login("QTV")).token;
  active.run({action:"updateProfile",displayName:"Demo",facility:"PK"},current);
  const next = randomUUID();
  denied(409,() => writer.run({action:"changePassword",currentPassword:password,password:next,confirmPassword:next},token));
  assert.equal(writer.run({action:"stage"}).stage,"locked");
  active.run({action:"seal"},current);
  const again = active.run(login("QTV")).token;
  assert.equal(active.run({action:"home"},again).profile.displayName,"Demo");
});

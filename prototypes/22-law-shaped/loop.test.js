const test = require("node:test");
const assert = require("node:assert");
const B = require("./loop-bot.js");

const POWERS = (process.env.LOOP_POWERS ?? "weight-tide,solidity-spread").split(",");

function loop(power) {
const bot=B.boot(power);
const t=(name,f)=>{try{f();}catch(error){error.message=`${name}: ${error.message}`;throw error;}};
const h=()=>B.hero(bot);
const refine=(station,id)=>{B.home(bot); B.make(bot,id,bot[station]);};
const build=(id)=>{B.home(bot); B.make(bot,id,bot.bench); bot[id]=B.place(bot,id); B.step(bot,B.still,5);};
const unknown=(...ids)=>{for(const id of ids) assert.ok(!RECIPES.knows(h(),id),id+" is known too soon");};
const put=(id,at,from)=>{B.go(bot,from.x,from.y); B.act(bot,{do:"hold",id}); const r=B.act(bot,{do:"place",x:at.x,y:at.y,angle:0}); if(!r.ok) throw new Error("place "+id+" "+r.why);};
t("bench",()=>{unknown("campfire","sawbench","rack","loom","kiln","anvil","glassworks","relicTable"); B.gather(bot,"wood",6,{from:MAP.home}); B.home(bot); B.make(bot,"bench");});
t("stock up",()=>{B.gather(bot,"wood",60,{from:MAP.home}); B.gather(bot,"stone",30,{from:{x:3700,y:6500}});});
t("build at home",()=>{
  B.home(bot); bot.bench=B.place(bot,"bench"); B.step(bot,B.still,5);
  unknown("raft","trailMeal","sawPlanks");
  build("sawbench"); build("rack");
});
t("campfire",()=>{B.gather(bot,"wood",4,{from:MAP.home}); B.gather(bot,"stone",2,{from:{x:3700,y:6500}}); B.home(bot); B.make(bot,"campfire",bot.bench); bot.fire=B.place(bot,"campfire");});
t("raft",()=>{
  B.gather(bot,"wood",10,{from:MAP.home}); refine("sawbench","sawPlanks");
  B.gather(bot,"wood",5,{from:MAP.home});
  B.home(bot); B.make(bot,"raft",bot.sawbench);
});
t("trail meal",()=>{
  B.gather(bot,"fish",5,{from:MAP.start}); refine("rack","dryFish");
  B.gather(bot,"food",5,{from:{x:2300,y:4400}});
  B.home(bot); B.make(bot,"trailMeal",bot.fire);
});
t("fish trap",()=>{
  B.gather(bot,"wood",6,{from:MAP.home}); B.gather(bot,"food",1,{from:{x:2300,y:4400}}); B.home(bot);
  B.make(bot,"fishtrap",bot.bench);
});
t("cross lake",()=>{
  const x=6900, y=MAP.shore(x)+60; put("raft",{x,y},{x,y:y-140});
  const raft=B.everything(bot,"raft").at(-1); B.walk(bot,raft,4,8); B.act(bot,{do:"grab"});
  B.walk(bot,MAP.lake.island,30,MAP.lake.island.r-60);
  if(!h().firsts["crossed stillwater"]) throw new Error("no island "+Math.round(h().x)+","+Math.round(h().y));
});
t("reeds+pearls",()=>{
  unknown("loom","springboard");
  B.gather(bot,"reeds",10,{from:MAP.lake.island,options:{raft:true}});
});
t("spring stone",()=>{
  const {island}=MAP.lake, deep={x:island.x,y:island.y-520}, shallow={x:island.x,y:island.y-470};
  B.hop(bot,shallow.x,shallow.y,2); B.act(bot,{do:"hold",id:"fishtrap"});
  const r=B.act(bot,{do:"place",x:deep.x,y:deep.y,angle:0}); if(!r.ok) throw new Error("trap "+r.why);
  const trap=B.everything(bot,"fishtrap").at(-1);
  for(let i=0;i<60*120&&!B.held(bot,"spring-stone");i++) B.step(bot);
  if(!B.held(bot,"spring-stone")) throw new Error("no stone; trap "+Math.round(Math.hypot(trap.x-island.x,trap.y-island.y))+" hero "+Math.round(Math.hypot(h().x-island.x,h().y-island.y))+" away "+trap.away);
});
t("ferry home",()=>{ const [a,b]=OUTLANDS.stillwater.shortcut.ends; B.hop(bot,b.x+90,b.y); B.walk(bot,b,8,10); B.step(bot,B.still,120); if(Math.hypot(h().x-a.x,h().y-a.y)>120) throw new Error("no ferry "+h().x+" "+h().y); });
t("springboard",()=>{
  B.gather(bot,"wood",8,{from:MAP.home}); build("loom");
  B.gather(bot,"wood",5,{from:MAP.home}); refine("loom","weaveCloth");
  B.gather(bot,"wood",5,{from:MAP.home});
  B.home(bot); B.make(bot,"springboard",bot.loom);
});
t("climb shelf",()=>{
  unknown("kiln","ridgeBoots");
  const y=1500, edge=MAP.shelfEdge(y); put("springboard",{x:edge+90,y},{x:edge+220,y});
  for(let n=0;n<24&&!h().firsts["crossed highshelf"];n++){ B.hop(bot,edge+220,y,5+n*37); B.walk(bot,{x:edge-200,y},2.5,20); B.step(bot,B.still,90); }
  if(!h().firsts["crossed highshelf"]) throw new Error("no shelf "+Math.round(h().x)+","+Math.round(h().y)+" edge "+edge);
  B.gather(bot,"cloud-wool",12,{from:h(),options:{raft:true}});
});
t("hoist gift",()=>{
  const bale=B.wakeAt(bot,B.nearestThing(bot,"bale",h()));
  for(let n=0;n<90&&!B.held(bot,"cloud-hoist");n++){ if(MAP.isShelf(bale.x,bale.y)){ B.hop(bot,bale.x-55,bale.y,2); B.walk(bot,{x:bale.x+60,y:bale.y},0.8,5);} else B.step(bot,B.still,60); }
  if(!B.held(bot,"cloud-hoist")) throw new Error("no hoist; bale "+Math.round(bale.x)+","+Math.round(bale.y)+" hero "+Math.round(h().x));
});

t("down off the shelf",()=>{ B.walk(bot,{x:1150,y:h().y},8,30); B.step(bot,B.still,120); if(MAP.isShelf(h().x,h().y)||h().z>40) throw new Error("stuck up "+h().x); });
t("vane",()=>{
  B.gather(bot,"stone",10,{from:{x:3700,y:6500}}); build("kiln");
  B.gather(bot,"stone",5,{from:{x:9300,y:6400}}); refine("kiln","fireBrick");
  B.gather(bot,"ore",5,{from:{x:9300,y:1400}});
  B.home(bot); B.make(bot,"ridgeBoots",bot.kiln);
  unknown("anvil","seamLantern");
  B.go(bot,10900,2000); B.walk(bot,{x:11500,y:1900},15,30);
  if(!h().firsts["crossed galeridge"]) throw new Error("no gale "+h().x+","+h().y);
  B.gather(bot,"sky-iron",4,{from:h()});
  const v=B.wakeAt(bot,B.nearestThing(bot,"stuckvane",h())); 
  const at=B.beside(v,70); B.hop(bot,at.x,at.y);
  for(let i=0;i<60*300&&!B.held(bot,"wind-vane");i++){ B.strike(bot,v,i); if(Math.hypot(h().x-v.x,h().y-v.y)>130) B.hop(bot,at.x,at.y,1); }
  if(!B.held(bot,"wind-vane")) throw new Error("no vane "+v.worked);
});
t("hollows",()=>{
  B.gather(bot,"stone",10,{from:{x:3700,y:6500}}); build("anvil");
  B.gather(bot,"ore",5,{from:{x:9300,y:1400}});
  B.gather(bot,"food",5,{from:{x:2300,y:4400}});
  B.home(bot); B.make(bot,"seamLantern",bot.anvil);
  unknown("glassworks","wardPost");
  B.go(bot,CRACK[0].x-80,CRACK[0].y); B.walk(bot,CRACK[0],4,6); B.step(bot,B.still,120);
  if(!MAP.isHollow(h().x,h().y)) throw new Error("not through "+h().x);
  B.gather(bot,"glow-shard",4,{from:h(),tries:8});
  const heart=B.wakeAt(bot,B.nearestThing(bot,"glowheart",h()));
  B.hop(bot,CRACK[1].x+80,7250,60);
  B.walk(bot,heart,12,30);
  if(!h().bearing) throw new Error("not bearing "+h().x+","+h().y);
  B.walk(bot,{x:CRACK[1].x+60,y:7250},12,20); B.walk(bot,CRACK[1],4,6); B.step(bot,B.still,120);
  if(!B.held(bot,"glowstone")) throw new Error("no glowstone "+h().x+","+h().y);
});
t("wild",()=>{
  B.gather(bot,"stone",10,{from:{x:3700,y:6500}}); build("glassworks");
  B.gather(bot,"ore",5,{from:{x:9300,y:1400}});
  B.gather(bot,"wood",5,{from:MAP.home});
  B.home(bot); B.make(bot,"wardPost",bot.glassworks);
  unknown("relicTable");
  B.go(bot,3850,1100); B.walk(bot,{x:3850,y:600},8,20);
  if(!h().firsts["crossed deepwild"]) throw new Error("no wild "+h().x+","+h().y);
  B.gather(bot,"relics",3,{from:h(),tries:6});
  bot.peaceful=false; 
  for(let i=0;i<60*400&&B.held(bot,"hides")<2;i++){
    const foe=nearestTo(h(),bot.world.bodies.filter(b=>b.isHostile&&!b.gone&&MAP.isWild(b.x,b.y)));
    if(foe&&Math.hypot(foe.x-h().x,foe.y-h().y)<700){ B.strike(bot,foe,i,i%200===199); if(foe.gone) B.sweep(bot,{x:foe.x,y:foe.y}); }
    else { B.step(bot); if(i%600===0) B.hop(bot,3000+(i/600%3)*700,500,1); }
  }
  if(B.held(bot,"hides")<2) throw new Error("no hides");
  bot.peaceful=true;
});
t("relic table",()=>{ B.gather(bot,"wood",8,{from:MAP.home}); build("relicTable"); B.go(bot,3850,600); });
t("den",()=>{
  const den=B.wakeAt(bot,B.nearestThing(bot,"den",h()));
  const at={x:DEN.at.x,y:DEN.at.y+80}; B.hop(bot,at.x,at.y);
  for(let i=0;i<900&&!den.attackUntil;i++) B.strike(bot,den,i,den.ghost&&i%90===0);
  if(!den.attackUntil) throw new Error("no attack");
  for(let i=0;i<60*160&&den.attackUntil;i++){
    const foe=nearestTo(h(),bot.world.bodies.filter(b=>b.isDenFoe&&!b.gone));
    if(foe) B.strike(bot,foe,i,i%200===199); else B.step(bot);
    if(Math.hypot(h().x-DEN.at.x,h().y-DEN.at.y)>600) B.hop(bot,at.x,at.y,1);
  }
});

t("use every gift",()=>{
  const c={x:2600,y:6000};
  B.home(bot);
  const near=(a,dx,dy)=>B.hop(bot,a.x+dx,a.y+dy,3);
  const must=(what)=>{const r=B.act(bot,{do:what}); if(!r.ok) throw new Error(what+": "+r.why);};
  near({x:(bot.sawbench.x+bot.kiln.x)/2,y:(bot.sawbench.y+bot.kiln.y)/2},0,0);
  const mid={x:2400,y:6750};   // two stations close together, for the channel
  for(const [k,dx] of [["rack",-120],["loom",120]]){ const s=bot[k]; near(s,0,70); must("take"); B.act(bot,{do:"hold",id:k}); B.hop(bot,mid.x+dx,mid.y+90,2); const r=B.act(bot,{do:"place",x:mid.x+dx,y:mid.y,angle:0}); if(!r.ok) throw new Error(k+" "+r.why); bot[k]=B.everything(bot,k).at(-1); }
  near(mid,0,0); must("lay");
  near(mid,0,-120); must("mount");
  near(c,150,150); must("glow");
  near(c,-150,150); must("settle");
 
  B.hop(bot,MAP.shelfEdge(1700)+60,1700,3); must("rig");
  B.walk(bot,{x:MAP.shelfEdge(1700)+60,y:1700},1,4); B.step(bot,B.still,30);
});
t("save and load",()=>{
  const saved=JSON.parse(JSON.stringify(bot.world.save()));
  const again=new Valley(findPower(power),{random:makeRandom(2),save:saved});
  const before=h(), after=again.hero;
  for(const k of ["pack","stores","kit","looks","worn","firsts","skills"]) assert.deepStrictEqual(after[k],before[k],k);
  assert.deepStrictEqual(again.save().things.map(t=>t.kind).sort(), saved.things.map(t=>t.kind).sort());
});
}

for (const power of POWERS)
  test(`${power} can play the whole loop from an empty pack`, () => loop(`${power}-cone-none-rush`));

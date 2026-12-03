function voxMat(hex,emis){const k=hex+'|'+(emis||0);if(MATCACHE[k])return MATCACHE[k];
  const m=new THREE.MeshLambertMaterial({color:hex});if(emis){m.emissive=new THREE.Color(hex);m.emissiveIntensity=emis;}return MATCACHE[k]=m;}
function vox(g,w,h,d,x,y,z,hex,emis){const m=new THREE.Mesh(UNITBOX,voxMat(hex,emis));m.scale.set(w,h,d);m.position.set(x,y,z);m.castShadow=true;g.add(m);return m;}
function buildPlayerModel(){const g=new THREE.Group();
  const legL=new THREE.Group(),legR=new THREE.Group();legL.position.set(-.13,.78,0);legR.position.set(.13,.78,0);
  vox(legL,.2,.72,.22,0,-.36,0,0x3a3f4a);vox(legL,.22,.14,.26,0,-.7,.02,0x2a2018);
  vox(legR,.2,.72,.22,0,-.36,0,0x3a3f4a);vox(legR,.22,.14,.26,0,-.7,.02,0x2a2018);g.add(legL);g.add(legR);
  vox(g,.5,.62,.3,0,1.1,0,0xa83a16);vox(g,.54,.2,.34,0,1.32,0,0xff7a29);
  const armL=new THREE.Group(),armR=new THREE.Group();armL.position.set(-.34,1.36,0);armR.position.set(.34,1.36,0);
  vox(armL,.16,.56,.18,0,-.26,0,0x8a4a26);vox(armR,.16,.56,.18,0,-.26,0,0x8a4a26);g.add(armL);g.add(armR);
  const head=new THREE.Group();head.position.set(0,1.62,0);
  vox(head,.4,.4,.4,0,.1,0,0xe8b88a);vox(head,.44,.18,.44,0,.26,0,0x5e3e22);
  vox(head,.08,.08,.02,-.1,.12,-.21,0x2a2018);vox(head,.08,.08,.02,.1,.12,-.21,0x2a2018);g.add(head);
  g.userData={legL,legR,armL,armR,head};return g;}
function applyQuality(){if(!R.renderer)return;const dpr=window.devicePixelRatio||1;
  /* Perf: high quality is capped at 1x device pixels. The old 1.5x tier rendered 2.25× the
     pixels of 1x — on retina laptops that alone halved the framerate ("super laggy"). */
  R.renderer.setPixelRatio([Math.min(dpr,.75),Math.min(dpr,1),Math.min(dpr,1)][S.quality]);
  R.renderer.setSize(innerWidth,innerHeight);
  R.renderer.shadowMap.enabled=S.quality>0;R.sun.castShadow=S.quality>0;
  const size=S.quality===2?2048:1024;
  if(R.sun.shadow.mapSize.x!==size){R.sun.shadow.mapSize.set(size,size);if(R.sun.shadow.map){R.sun.shadow.map.dispose();R.sun.shadow.map=null;}}
  P.cap=[110,190,240][S.quality];} /* no scene-wide needsUpdate: it forced a shader recompile of every chunk mesh on each change */
let resizeT=null;
function resize3D(){if(!R.renderer)return;
  clearTimeout(resizeT);resizeT=setTimeout(()=>{ /* debounce: raw per-event quality rebuilds made dragging the window hitch hard */
    R.camera.aspect=innerWidth/innerHeight;R.camera.updateProjectionMatrix();applyQuality();setupHudCanvases();},150);}

/* ---------------- particles ---------------- */
const P={mesh:null,list:[],cap:240,dummy:null};
function initParticles(){P.dummy=new THREE.Object3D();
  P.mesh=new THREE.InstancedMesh(UNITBOX,new THREE.MeshBasicMaterial({color:0xffffff}),240);
  P.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);P.mesh.frustumCulled=false;P.mesh.count=0;
  if(P.mesh.setColorAt){P.mesh.setColorAt(0,_pc);if(P.mesh.instanceColor)P.mesh.instanceColor.needsUpdate=true;}
  R.scene.add(P.mesh);}
function pSpawn(x,y,z,vx,vy,vz,life,size,r,g,b,grav){if(P.list.length>=P.cap)return;P.list.push({x,y,z,vx,vy,vz,life,max:life,size,r,g,b,grav:grav==null?14:grav});}
function pBurst(x,y,z,col,n,spd,size){for(let i=0;i<n;i++){const a=rnd()*TAU,e=rnd()*Math.PI-Math.PI/2,s=(spd||3)*(.4+rnd()*.8);
  pSpawn(x,y,z,Math.cos(a)*Math.cos(e)*s,Math.abs(Math.sin(e))*s+1.5,Math.sin(a)*Math.cos(e)*s,.5+rnd()*.5,(size||.09)*(.7+rnd()*.7),col[0],col[1],col[2]);}}
function pUpdate(dt){const L=P.list;
  for(let i=L.length-1;i>=0;i--){const p=L[i];p.life-=dt;if(p.life<=0){L[i]=L[L.length-1];L.pop();continue;}
    p.vy-=p.grav*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
    if(p.grav>0){const gb=getBlock(Math.floor(p.x),Math.floor(p.y-.05),Math.floor(p.z));if(gb&&B[gb].solid){p.y=Math.floor(p.y-.05)+1.06;p.vy*=-.3;p.vx*=.7;p.vz*=.7;}}}
  const n=Math.min(L.length,P.cap);
  for(let i=0;i<n;i++){const p=L[i],t=p.life/p.max,s=p.size*(.3+t*.7);
    P.dummy.position.set(p.x,p.y,p.z);P.dummy.scale.set(s,s,s);P.dummy.rotation.set(p.life*3,p.life*4,0);P.dummy.updateMatrix();
    P.mesh.setMatrixAt(i,P.dummy.matrix);if(P.mesh.setColorAt)P.mesh.setColorAt(i,_pc.setRGB(p.r,p.g,p.b));}
  P.mesh.count=n;P.mesh.instanceMatrix.needsUpdate=true;if(P.mesh.instanceColor)P.mesh.instanceColor.needsUpdate=true;}

/* ---------------- inventory ---------------- */
const INV={slots:new Array(36).fill(null),sel:0,carry:null};
function maxStack(id){return ITEMS[id]?ITEMS[id].stack:64;}
function invCount(id){let n=0;for(const s of INV.slots)if(s&&s.id===id)n+=s.n;return n;}
function invAdd(id,n){if(!ITEMS[id])return n;const max=maxStack(id);
  for(const s of INV.slots){if(s&&s.id===id&&s.n<max){const mv=Math.min(max-s.n,n);s.n+=mv;n-=mv;if(!n)return 0;}}
  for(let i=0;i<36;i++){if(!INV.slots[i]){const mv=Math.min(max,n);INV.slots[i]={id,n:mv};n-=mv;if(!n)return 0;}}return n;}
function invRemove(id,n){for(let i=35;i>=0;i--){const s=INV.slots[i];if(s&&s.id===id){const mv=Math.min(s.n,n);s.n-=mv;n-=mv;if(!s.n)INV.slots[i]=null;if(!n)return true;}}return n===0;}
function give(id,n,silent){const left=invAdd(id,n);
  if(left>0){spawnDrop(PL.pos.x,PL.pos.y+1,PL.pos.z,id,left);toast('Satchel full','Some items dropped at your feet.',ART.urls[id]);}
  if(!silent&&n-left>0)pickupFeed(id,n-left);renderInv();}
function moveRegion(i){const s=INV.slots[i];if(!s)return;const rng=i<9?[9,36]:[0,9],max=maxStack(s.id);
  for(let j=rng[0];j<rng[1];j++){const t=INV.slots[j];if(t&&t.id===s.id&&t.n<max){const mv=Math.min(max-t.n,s.n);t.n+=mv;s.n-=mv;if(!s.n){INV.slots[i]=null;renderInv();return;}}}
  for(let j=rng[0];j<rng[1];j++){if(!INV.slots[j]){INV.slots[j]=s;INV.slots[i]=null;break;}}renderInv();}
function invClick(i,btn,shift){const s=INV.slots[i],c=INV.carry;
  if(shift&&!c){if(s)moveRegion(i);return;}
  if(btn===2){
    if(!c&&s&&s.n>1){const take=Math.ceil(s.n/2);INV.carry={id:s.id,n:take};s.n-=take;if(!s.n)INV.slots[i]=null;}
    else if(c){if(!s){INV.slots[i]={id:c.id,n:1};c.n--;}else if(s.id===c.id&&s.n<maxStack(s.id)){s.n++;c.n--;}
      if(INV.carry&&!INV.carry.n)INV.carry=null;}}
  else{if(!c){if(s){INV.carry=s;INV.slots[i]=null;}}
    else{if(!s){INV.slots[i]=c;INV.carry=null;}
      else if(s.id===c.id){const mv=Math.min(maxStack(s.id)-s.n,c.n);s.n+=mv;c.n-=mv;if(!c.n)INV.carry=null;}
      else{INV.slots[i]=c;INV.carry=s;}}}
  A.sfxThrottled('ui');renderInv();}
function returnCarry(){if(INV.carry){const left=invAdd(INV.carry.id,INV.carry.n);if(left>0)spawnDrop(PL.pos.x,PL.pos.y+1.2,PL.pos.z,INV.carry.id,left);INV.carry=null;renderInv();}}
function nearForge(){let ok=false;W.lights.forEach(L=>{if(L.type===2){const dx=L.x-PL.pos.x,dz=L.z-PL.pos.z,dy=L.y-PL.pos.y;if(dx*dx+dy*dy+dz*dz<25)ok=true;}});return ok;}
function canCraft(r){if(r.forge&&!nearForge())return false;return r.ins.every(([id,n])=>invCount(id)>=n);}
function craft(r){if(!canCraft(r))return;r.ins.forEach(([id,n])=>invRemove(id,n));give(r.out[0],r.out[1],true);
  A.sfx('craft');pickupFeed(r.out[0],r.out[1]);
  if(r.out[0]===109)objEvent('stonepick',1);if(r.out[0]===104)objEvent('heart',1);if(r.out[0]===111)objEvent('blade',1);
  renderInv();renderCraft();}

/* ---------------- entities ---------------- */
const ENTS=[];let WREN=null,ODO=null,BOSS=null;
function entBase(type,x,y,z,w,h){return{type,pos:{x,y,z},vel:{x:0,y:0,z:0},w,h,hp:4,maxHp:4,yaw:rnd()*TAU,onGround:false,blocked:false,t:rnd()*10,atkCd:0,flashT:0,dead:false,group:null,parts:null,wantMove:false,fleeT:0,burnT:0};}
function moveAxis(e,axis,amt){if(!amt)return;e.pos[axis]+=amt;
  const x0=Math.floor(e.pos.x-e.w),x1=Math.floor(e.pos.x+e.w-1e-7),y0=Math.floor(e.pos.y),y1=Math.floor(e.pos.y+e.h-1e-7),z0=Math.floor(e.pos.z-e.w),z1=Math.floor(e.pos.z+e.w-1e-7);
  let cv=null;
  for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++){
    const id=getBlock(x,y,z);if(!id||!B[id].solid)continue;
    const c=axis==='x'?(amt>0?x-e.w-.001:x+1+e.w+.001):axis==='z'?(amt>0?z-e.w-.001:z+1+e.w+.001):(amt>0?y-e.h-.001:y+1+.001);
    if(cv===null||(amt>0?c<cv:c>cv))cv=c;}
  if(cv!==null){e.pos[axis]=cv;if(axis==='y'){if(amt<0){e.onGround=true;e.impact=-e.vel.y;}e.vel.y=0;}else{e.vel[axis]=0;e.blocked=true;}}}
function collideEnt(e,dt){e.onGround=false;e.blocked=false;moveAxis(e,'y',e.vel.y*dt);moveAxis(e,'x',e.vel.x*dt);moveAxis(e,'z',e.vel.z*dt);}
function makeAnimal(kind,x,y,z){const e=entBase(kind,x,y,z,.32,kind==='hog'?.7:.55);e.hp=e.maxHp=4;const g=new THREE.Group();
  if(kind==='hog'){vox(g,.7,.5,.95,0,.5,0,0x6a4a2e);vox(g,.5,.42,.4,0,.62,-.6,0x7a5636);vox(g,.22,.16,.14,0,.55,-.82,0xc48a7a);
    vox(g,.08,.08,.02,-.14,.72,-.79,0x1a1410);vox(g,.08,.08,.02,.14,.72,-.79,0x1a1410);
    e.parts={legL:vox(g,.16,.3,.16,-.22,.15,-.3,0x4a3420),legR:vox(g,.16,.3,.16,.22,.15,-.3,0x4a3420),legL2:vox(g,.16,.3,.16,-.22,.15,.3,0x4a3420),legR2:vox(g,.16,.3,.16,.22,.15,.3,0x4a3420)};}
  else{vox(g,.44,.4,.5,0,.42,0,0xe8e4d8);vox(g,.3,.28,.28,0,.68,-.3,0xf4f0e6);vox(g,.1,.08,.16,0,.64,-.48,0xff8a3c);
    vox(g,.06,.06,.02,-.09,.72,-.44,0x1a1410);vox(g,.06,.06,.02,.09,.72,-.44,0x1a1410);vox(g,.5,.06,.3,0,.62,.1,0xffb347);
    e.parts={legL:vox(g,.08,.22,.08,-.1,.11,0,0xc9862a),legR:vox(g,.08,.22,.08,.1,.11,0,0xc9862a)};}
  e.group=g;R.scene.add(g);ENTS.push(e);return e;}
function makeHollow(x,y,z,day){const e=entBase('hollow',x,y,z,.32,1.85);
  e.hp=e.maxHp=6+Math.floor(day/2)+(S.diff===2?2:0);e.dmg=2+Math.floor(day/3)+(S.diff===2?1:0);const g=new THREE.Group();
  vox(g,.46,.6,.28,0,1.12,0,0x3a4148);vox(g,.2,.3,.3,0,1.05,0,0xff7a29,.7);
  e.parts={legL:vox(g,.18,.78,.2,-.13,.4,0,0x2c3238),legR:vox(g,.18,.78,.2,.13,.4,0,0x2c3238),armL:vox(g,.14,.6,.16,-.32,1.2,0,0x333a42),armR:vox(g,.14,.6,.16,.32,1.2,0,0x333a42),head:vox(g,.4,.4,.4,0,1.66,0,0x454d56)};
  vox(g,.09,.07,.02,-.1,1.68,-.21,0xffb347,1);vox(g,.09,.07,.02,.1,1.68,-.21,0xffb347,1);
  e.group=g;R.scene.add(g);ENTS.push(e);return e;}
function makeBoss(x,y,z){const e=entBase('boss',x,y,z,.75,3.3);
  e.hp=e.maxHp=S.diff===0?40:60;e.dmg=S.diff===2?4:3;e.stompCd=2;e.summonCd=8;e.windup=0;e.leash={x:W.pos.beacon.x,z:W.pos.beacon.z};const g=new THREE.Group();
  vox(g,1.15,1.3,.7,0,1.85,0,0x2c3238);vox(g,.5,.7,.72,0,1.75,0,0xb07cff,.55);
  e.parts={legL:vox(g,.4,1.2,.45,-.35,.6,0,0x23282e),legR:vox(g,.4,1.2,.45,.35,.6,0,0x23282e),armL:vox(g,.34,1.3,.4,-.85,2,0,0x333a42),armR:vox(g,.34,1.3,.4,.85,2,0,0x333a42),head:vox(g,.85,.8,.8,0,3,0,0x3a4148)};
  vox(g,.2,.14,.04,-.22,3.05,-.42,0xb07cff,1);vox(g,.2,.14,.04,.22,3.05,-.42,0xb07cff,1);vox(g,.95,.22,.95,0,3.48,0,0xc9a24a,.35);
  [[-.35,-.35],[.35,-.35],[-.35,.35],[.35,.35],[0,0]].forEach(p=>vox(g,.16,.34,.16,p[0],3.68,p[1],0xffd166,.5));
  e.group=g;R.scene.add(g);ENTS.push(e);BOSS=e;$('bossbar').classList.remove('hidden');$('boss-fill').style.width='100%';return e;}
function makeNPC(kind,x,y,z){const e=entBase('npc',x,y,z,.3,1.8);e.kind=kind;e.hp=e.maxHp=999;const g=new THREE.Group();
  if(kind==='wren'){vox(g,.42,.55,.26,0,1.05,0,0x4a7a4a);vox(g,.46,.16,.3,0,1.26,0,0xff7a29);
    e.parts={legL:vox(g,.16,.72,.18,-.11,.38,0,0x3a3f4a),legR:vox(g,.16,.72,.18,.11,.38,0,0x3a3f4a),head:new THREE.Group()};
    const hd=e.parts.head;hd.position.set(0,1.58,0);vox(hd,.36,.36,.36,0,.08,0,0xe8b88a);vox(hd,.42,.2,.42,0,.24,0,0x2e4a2e);vox(hd,.4,.12,.1,0,.12,.19,0xa85a2e);
    vox(hd,.07,.07,.02,-.09,.08,-.19,0x2a2018);vox(hd,.07,.07,.02,.09,.08,-.19,0x2a2018);g.add(hd);}
  else{vox(g,.5,.6,.3,0,1.05,0,0x6a5436);vox(g,.54,.14,.34,0,.86,0,0x4a3a26);
    e.parts={legL:vox(g,.18,.72,.2,-.12,.38,0,0x3a3026),legR:vox(g,.18,.72,.2,.12,.38,0,0x3a3026),head:new THREE.Group()};
    const hd=e.parts.head;hd.position.set(0,1.6,0);vox(hd,.38,.38,.38,0,.08,0,0xd8a878);vox(hd,.44,.16,.44,0,.28,0,0x4a3a26);vox(hd,.42,.1,.06,0,.12,-.2,0xc9a24a);
    vox(hd,.12,.1,.04,-.1,.12,-.22,0x7fe3ff,.6);vox(hd,.12,.1,.04,.1,.12,-.22,0x7fe3ff,.6);vox(hd,.34,.2,.1,0,-.08,-.18,0x9aa0a7);g.add(hd);}
  e.group=g;R.scene.add(g);ENTS.push(e);return e;}
function spawnNPCs(){WREN=makeNPC('wren',W.pos.camp.x-.5,W.pos.camp.y+1,W.pos.camp.z+2.5);WREN.yaw=Math.PI*.8;
  ODO=makeNPC('odo',W.pos.odo.x,W.pos.odo.y+1,W.pos.odo.z-.5);ODO.yaw=Math.PI;}
function removeEnt(e){e.dead=true;if(e.group)R.scene.remove(e.group);const i=ENTS.indexOf(e);if(i>=0)ENTS.splice(i,1);if(e===BOSS){BOSS=null;$('bossbar').classList.add('hidden');}}
function flashEnt(e){e.flashT=.09;e.group.traverse(o=>{if(o.isMesh&&!o.userData.om){o.userData.om=o.material;o.material=FLASHMAT;}});}
function unflashEnt(e){e.group.traverse(o=>{if(o.isMesh&&o.userData.om){o.material=o.userData.om;o.userData.om=null;}});}
function damageEnt(e,dmg,kx,kz){if(e.type==='npc'||e.dead)return;e.hp-=dmg;flashEnt(e);
  e.vel.x+=kx*6;e.vel.z+=kz*6;e.vel.y=Math.max(e.vel.y,3.5);A.sfxThrottled('hit');
  pBurst(e.pos.x,e.pos.y+e.h*.6,e.pos.z,[.7,.3,.25],6,3,.07);
  if(e.type==='hog'||e.type==='bird')e.fleeT=5;
  if(e===BOSS)$('boss-fill').style.width=Math.max(0,e.hp/e.maxHp*100)+'%';
  if(e.hp<=0)killEnt(e);}
function killEnt(e){if(e.dead)return;A.sfx('die');pBurst(e.pos.x,e.pos.y+e.h*.5,e.pos.z,[.45,.45,.5],16,4,.1);
  if(e.type==='hollow'){G.stats.felled++;spawnDrop(e.pos.x,e.pos.y+.8,e.pos.z,103,1+(rnd()<.4?1:0));if(rnd()<.25)spawnDrop(e.pos.x,e.pos.y+.8,e.pos.z,101,1);}
  else if(e.type==='hog'||e.type==='bird'){spawnDrop(e.pos.x,e.pos.y+.6,e.pos.z,106,1+(rnd()<.5?1:0));}
  else if(e.type==='boss'){G.stats.felled++;spawnDrop(e.pos.x,e.pos.y+1,e.pos.z,112,1);spawnDrop(e.pos.x,e.pos.y+1,e.pos.z,103,10);
    pBurst(e.pos.x,e.pos.y+2,e.pos.z,[1,.82,.4],40,7,.14);A.sfx('roar');G.flags.bossDown=true;objEvent('king',1);shake(.8);
    setTimeout(()=>{if(G.state==='playing')showWin();},1600);saveGame(true);}
  removeEnt(e);}
function entInCone(ox,oy,oz,dx,dy,dz,reach){let best=null,bd=1e9;
  for(const e of ENTS){if(e.type==='npc'||e.dead)continue;
    const ex=e.pos.x-ox,ey=e.pos.y+e.h*.55-oy,ez=e.pos.z-oz,d=Math.sqrt(ex*ex+ey*ey+ez*ez);
    if(d>reach||d>bd||d<.001)continue;if((ex*dx+ey*dy+ez*dz)/d<.82)continue;
    const hit=rayVoxel(ox,oy,oz,dx,dy,dz,d);if(hit&&hit.dist<d-.4)continue;best=e;bd=d;}
  return best;}
function spawnManager(dt){G.spawnT=(G.spawnT||0)-dt;if(G.spawnT>0)return;G.spawnT=1.5;
  if(S.diff===0)for(let i=ENTS.length-1;i>=0;i--)if(ENTS[i].type==='hollow')removeEnt(ENTS[i]);
  let animals=0,hollows=0;for(const e of ENTS){if(e.type==='hog'||e.type==='bird')animals++;else if(e.type==='hollow')hollows++;}
  const maxR=W.radius*16-6;
  function ringPos(r0,r1){const a=rnd()*TAU,r=r0+rnd()*Math.max(1,Math.min(r1-r0,maxR-r0)),x=PL.pos.x+Math.cos(a)*r,z=PL.pos.z+Math.sin(a)*r;
    if(!chunkAt(Math.floor(x),Math.floor(z)))return null;return{x,z,y:groundTop(x,z)};}
  if(animals<5&&rnd()<.6){const p=ringPos(16,32);if(p&&p.y>SEA+1){const b=biomeAt(Math.floor(p.x),Math.floor(p.z),heightAt(Math.floor(p.x),Math.floor(p.z)));
    if(b!=='desert')makeAnimal(b==='forest'&&rnd()<.5?'bird':'hog',p.x,p.y,p.z);}}
  if(isNight()&&S.diff>0){const cap=Math.min(3+G.day+(S.diff===2?3:0),S.diff===2?12:9);
    if(hollows<cap){const p=ringPos(22,36);if(p&&p.y>SEA){let safe=false;
      W.lights.forEach(L=>{const dx=L.x-p.x,dz=L.z-p.z;if(dx*dx+dz*dz<64)safe=true;});
      const dcx=p.x-W.pos.camp.x,dcz=p.z-W.pos.camp.z;if(dcx*dcx+dcz*dcz<144)safe=true;
      if(!safe){makeHollow(p.x,p.y,p.z,G.day);if(rnd()<.3)A.sfx('groan');}}}}
  const farD=(W.radius*16+14)*(W.radius*16+14);
  for(let i=ENTS.length-1;i>=0;i--){const e=ENTS[i];if(e.type==='npc'||e.type==='boss')continue;
    const dx=e.pos.x-PL.pos.x,dz=e.pos.z-PL.pos.z;if(dx*dx+dz*dz>farD)removeEnt(e);}
  if(G.flags.beaconLit&&!G.flags.bossDown&&!BOSS&&!G.bossSpawned){const dx=PL.pos.x-W.pos.beacon.x,dz=PL.pos.z-W.pos.beacon.z;
    if(dx*dx+dz*dz<2300){G.bossSpawned=true;spawnBossAtBeacon(false);}}}
function updateEnts(dt){for(const e of ENTS.slice()){if(e.dead)continue;e.t+=dt;
  if(e.flashT>0){e.flashT-=dt;if(e.flashT<=0)unflashEnt(e);}
  if(e.type==='npc'){e.vel.y-=22*dt;collideEnt(e,dt);
    const dx=PL.pos.x-e.pos.x,dz=PL.pos.z-e.pos.z,d=Math.sqrt(dx*dx+dz*dz);
    if(d<6&&e.parts.head)e.parts.head.rotation.y=clamp(Math.atan2(-dx,-dz)-e.yaw,-1,1);
    e.group.position.set(e.pos.x,e.pos.y+Math.sin(e.t*2)*.02,e.pos.z);e.group.rotation.y=e.yaw;continue;}
  const dx=PL.pos.x-e.pos.x,dz=PL.pos.z-e.pos.z,dist=Math.sqrt(dx*dx+dz*dz)||.001;
  let speed=0,tx=0,tz=0;e.wantMove=false;
  if(e.type==='hog'||e.type==='bird'){
    if(e.fleeT>0){e.fleeT-=dt;speed=4.4;tx=-dx/dist;tz=-dz/dist;e.wantMove=true;}
    else{e.wanderT=(e.wanderT||0)-dt;if(e.wanderT<=0){e.wanderT=2+rnd()*4;e.wa=rnd()*TAU;e.moving=rnd()<.6;}
      if(e.moving){speed=e.type==='bird'?1.6:1.2;tx=Math.cos(e.wa);tz=Math.sin(e.wa);e.wantMove=true;if(e.type==='bird'&&e.onGround&&rnd()<.02)e.vel.y=5;}}
    e.vel.x=lerp(e.vel.x,tx*speed,dt*6);e.vel.z=lerp(e.vel.z,tz*speed,dt*6);if(e.wantMove)e.yaw=Math.atan2(-tx,-tz);}
  else if(e.type==='hollow'){
    if(!isNight()){e.burnT+=dt;if(rnd()<.3)pSpawn(e.pos.x+rnd()*.6-.3,e.pos.y+1+rnd(),e.pos.z+rnd()*.6-.3,0,2,0,.5,.08,1,.55,.15,-2);
      if(e.burnT>2.5){killEnt(e);continue;}}
    if(dist<26){speed=2.6+(S.diff===2?.4:0);tx=dx/dist;tz=dz/dist;e.wantMove=true;e.atkCd-=dt;
      if(dist<1.7&&e.atkCd<=0){e.atkCd=1.3;damagePlayer(e.dmg,'Slain by a Hollow',dx/dist,dz/dist);A.sfx('groan');}}
    else{e.wanderT=(e.wanderT||0)-dt;if(e.wanderT<=0){e.wanderT=3+rnd()*3;e.wa=rnd()*TAU;}speed=.8;tx=Math.cos(e.wa);tz=Math.sin(e.wa);e.wantMove=true;}
    e.vel.x=lerp(e.vel.x,tx*speed,dt*5);e.vel.z=lerp(e.vel.z,tz*speed,dt*5);e.yaw=Math.atan2(-tx,-tz);
    if(rnd()<dt*.06)A.sfx('groan');}
  else if(e.type==='boss'){
    const lx=e.pos.x-e.leash.x,lz=e.pos.z-e.leash.z,ld=Math.sqrt(lx*lx+lz*lz)||.001;e.stompCd-=dt;e.summonCd-=dt;
    if(ld>70){tx=-lx/ld;tz=-lz/ld;speed=3;e.wantMove=true;e.hp=Math.min(e.maxHp,e.hp+dt);$('boss-fill').style.width=(e.hp/e.maxHp*100)+'%';}
    else if(e.windup>0){e.windup-=dt;e.group.scale.setScalar(1+Math.sin((.7-e.windup)*9)*.06);
      if(e.windup<=0){e.group.scale.setScalar(1);A.sfx('stomp');shake(.55);pBurst(e.pos.x,e.pos.y+.3,e.pos.z,[.6,.5,.7],26,6,.12);
        if(dist<4.2)damagePlayer(e.dmg,'Crushed by the Hollow King',dx/dist,dz/dist,7);}}
    else{if(dist>2.6){speed=2.3;tx=dx/dist;tz=dz/dist;e.wantMove=true;}
      if(dist<3.4&&e.stompCd<=0){e.stompCd=3.5;e.windup=.7;A.sfx('groan');}}
    if(e.summonCd<=0){e.summonCd=12;let n=0;for(const o of ENTS)if(o.type==='hollow')n++;
      if(n<10){for(let i=0;i<2;i++){const a=rnd()*TAU,sx=e.pos.x+Math.cos(a)*3,sz=e.pos.z+Math.sin(a)*3;makeHollow(sx,groundTop(sx,sz),sz,G.day);}
        A.sfx('roar');pBurst(e.pos.x,e.pos.y+2,e.pos.z,[.7,.48,1],20,5,.1);}}
    e.vel.x=lerp(e.vel.x,tx*speed,dt*3);e.vel.z=lerp(e.vel.z,tz*speed,dt*3);if(e.wantMove)e.yaw=Math.atan2(-tx,-tz);}
  e.vel.y-=(e.type==='boss'?26:22)*dt;e.vel.y=Math.max(e.vel.y,-38);collideEnt(e,dt);
  if(e.blocked&&e.onGround&&e.wantMove)e.vel.y=8.4;
  e.group.position.set(e.pos.x,e.pos.y,e.pos.z);e.group.rotation.y=e.yaw;
  const mv=Math.sqrt(e.vel.x*e.vel.x+e.vel.z*e.vel.z),sw=Math.sin(e.t*9)*clamp(mv*.28,0,.7);
  if(e.parts){if(e.parts.legL)e.parts.legL.rotation.x=sw;if(e.parts.legR)e.parts.legR.rotation.x=-sw;
    if(e.parts.legL2)e.parts.legL2.rotation.x=-sw;if(e.parts.legR2)e.parts.legR2.rotation.x=sw;
    if(e.parts.armL)e.parts.armL.rotation.x=e.type==='hollow'?-1.2+sw*.2:-sw;
    if(e.parts.armR)e.parts.armR.rotation.x=e.type==='hollow'?-1.2-sw*.2:sw;}}}
function spawnBossAtBeacon(fresh){const b=W.pos.beacon;makeBoss(b.x+5,groundTop(b.x+5,b.z),b.z);G.bossSpawned=true;A.sfx('roar');shake(.7);
  if(fresh){banner('THE HOLLOW KING','Something wearing a crown has answered.');toast('The Hollow King answers','Defeat him to wake the world.',ART.urls[112]);}
  else toast('The Hollow King stirs','He waits at the beacon.',ART.urls[112]);}

/* ---------------- drops ---------------- */
const DROPS=[],DROPTEX={},DROPMAT={};
function dropTex(id){if(DROPTEX[id])return DROPTEX[id];const t=new THREE.CanvasTexture(ART.icons[id]);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestFilter;return DROPTEX[id]=t;}
function dropMat(id){if(DROPMAT[id])return DROPMAT[id];return DROPMAT[id]=new THREE.SpriteMaterial({map:dropTex(id),transparent:true,alphaTest:.1});}
function spawnDrop(x,y,z,id,n){if(!ITEMS[id]||n<=0)return;
  for(const d of DROPS){if(d.id===id&&Math.abs(d.pos.x-x)<1.5&&Math.abs(d.pos.z-z)<1.5&&Math.abs(d.pos.y-y)<2){d.n+=n;return;}}
  if(DROPS.length>64){const old=DROPS.shift();R.scene.remove(old.spr);}
  if(MP.on)try{MP.ch.postMessage({t:'drop',from:MP.pid,d:[Math.round(x*10)/10,Math.round(y*10)/10,Math.round(z*10)/10,id|0,n|0]});}catch(e){}
  const spr=new THREE.Sprite(dropMat(id));spr.scale.set(.38,.38,1);R.scene.add(spr);
  DROPS.push({id,n,pos:{x,y,z},vel:{x:rnd()*2-1,y:3+rnd()*2,z:rnd()*2-1},age:0,spr,t:rnd()*TAU});}
function updateDrops(dt){for(let i=DROPS.length-1;i>=0;i--){const d=DROPS[i];d.age+=dt;d.t+=dt;
  if(d.age>120){R.scene.remove(d.spr);DROPS.splice(i,1);continue;}
  if(!chunkAt(Math.floor(d.pos.x),Math.floor(d.pos.z)))continue;
  const dx=PL.pos.x-d.pos.x,dy=PL.pos.y+1-d.pos.y,dz=PL.pos.z-d.pos.z,dist=Math.sqrt(dx*dx+dy*dy+dz*dz)||.001;
  if(dist<2.4&&d.age>.5){d.vel.x+=dx/dist*26*dt;d.vel.y+=dy/dist*26*dt;d.vel.z+=dz/dist*26*dt;
    if(dist<.85){const left=invAdd(d.id,d.n);if(left<d.n){pickupFeed(d.id,d.n-left);A.sfx('pickup');renderInv();}
      if(left===0){R.scene.remove(d.spr);DROPS.splice(i,1);continue;}d.n=left;d.age=-2;}}
  else{d.vel.y-=16*dt;d.vel.x*=.98;d.vel.z*=.98;}
  d.pos.x+=d.vel.x*dt;d.pos.y+=d.vel.y*dt;d.pos.z+=d.vel.z*dt;
  const below=getBlock(Math.floor(d.pos.x),Math.floor(d.pos.y-.15),Math.floor(d.pos.z));
  if(below&&B[below].solid&&d.vel.y<0){d.pos.y=Math.floor(d.pos.y-.15)+1.15;d.vel.y*=-.3;d.vel.x*=.6;d.vel.z*=.6;}
  d.spr.position.set(d.pos.x,d.pos.y+Math.sin(d.t*3)*.06,d.pos.z);}}

/* ---------------- player ---------------- */
const PL={pos:{x:0,y:30,z:0},vel:{x:0,y:0,z:0},w:.3,h:1.8,yaw:0,pitch:0,hp:20,hunger:20,stam:100,breath:10,onGround:false,impact:0,jumps:0,coyote:0,jbuf:0,dashT:0,dashCd:0,glide:false,sneak:false,sprint:false,mineT:0,mineKey:null,eatT:0,atkCd:0,placeCd:0,iFrames:0,regenT:0,starveT:0,hungerT:0,stamDelay:0,bobPhase:0,landDip:0,swingT:0,vmEquip:0,inWater:false,headUnder:false,wasGround:false,stepT:0,deathCause:''};
const INPUT={f:0,b:0,l:0,r:0,jump:false,jumpHeld:false,mine:false,place:false,sprint:false,sneak:false,joy:{x:0,y:0},lookDX:0,lookDY:0};
let shakeAmt=0;function shake(a){shakeAmt=Math.max(shakeAmt,a);}
function resetPlayer(fresh){PL.pos={x:W.pos.camp.x+2.5,y:W.pos.camp.y+2,z:W.pos.camp.z-1.5};PL.vel={x:0,y:0,z:0};
  PL.yaw=Math.atan2(-(W.pos.camp.x+1-PL.pos.x),-(W.pos.camp.z-PL.pos.z));PL.pitch=0;
  PL.hp=20;PL.hunger=20;PL.stam=100;PL.breath=10;PL.jumps=0;PL.dashT=0;PL.dashCd=0;PL.mineT=0;PL.eatT=0;PL.iFrames=0;
  INV.slots.fill(null);INV.carry=null;INV.sel=0;if(fresh){invAdd(105,4);invAdd(15,2);}renderInv();renderStats();}
function forwardVec(){const cp=Math.cos(PL.pitch);return[-Math.sin(PL.yaw)*cp,Math.sin(PL.pitch),-Math.cos(PL.yaw)*cp];}
function supportUnder(){const y=Math.floor(PL.pos.y-.06);
  for(let x=Math.floor(PL.pos.x-PL.w);x<=Math.floor(PL.pos.x+PL.w);x++)for(let z=Math.floor(PL.pos.z-PL.w);z<=Math.floor(PL.pos.z+PL.w);z++){const id=getBlock(x,y,z);if(id&&B[id].solid)return true;}return false;}
function physStep(dt){const p=PL;p.wasGround=p.onGround;
  const sens=S.sens/100*.0023;
  p.yaw-=INPUT.lookDX*sens;p.pitch-=INPUT.lookDY*sens*(S.invert?-1:1);INPUT.lookDX=0;INPUT.lookDY=0;
  if(KEYS.ArrowLeft)p.yaw+=2.2*dt;if(KEYS.ArrowRight)p.yaw-=2.2*dt;
  if(KEYS.ArrowUp)p.pitch+=1.6*dt*(S.invert?-1:1);if(KEYS.ArrowDown)p.pitch-=1.6*dt*(S.invert?-1:1);
  p.pitch=clamp(p.pitch,-1.55,1.55);
  const feet=getBlock(Math.floor(p.pos.x),Math.floor(p.pos.y+.3),Math.floor(p.pos.z)),eyeB=getBlock(Math.floor(p.pos.x),Math.floor(p.pos.y+1.55),Math.floor(p.pos.z));
  const wasWater=p.inWater;p.inWater=feet===10;p.headUnder=eyeB===10;
  if(p.inWater&&!wasWater&&p.vel.y<-5)A.sfx('splash');
  A.under(p.headUnder);$('underwater').style.opacity=p.headUnder?1:0;
  if(p.headUnder){p.breath-=dt;if(p.breath<0){p.breath=0;p.drownT=(p.drownT||0)+dt;if(p.drownT>1){p.drownT=0;damagePlayer(2,'Drowned in the deep',0,0,0);}}
    if(rnd()<dt*3)pSpawn(p.pos.x,p.pos.y+1.5,p.pos.z,0,1.5,0,.8,.05,.6,.8,1,-3);}
  else{p.breath=Math.min(10,p.breath+dt*3);p.drownT=0;}
  renderBreath();
  let mx=(INPUT.f-INPUT.b)+INPUT.joy.y,mz=(INPUT.r-INPUT.l)+INPUT.joy.x;
  const ml=Math.sqrt(mx*mx+mz*mz);if(ml>1){mx/=ml;mz/=ml;}
  const sy=Math.sin(p.yaw),cy=Math.cos(p.yaw),wx=-sy*mx+cy*mz,wz=-cy*mx-sy*mz;
  p.sneak=INPUT.sneak;p.sprint=INPUT.sprint&&ml>0&&!p.sneak&&p.stam>1;
  const speed=p.sneak?1.8:p.sprint?6.2:4.3,accel=p.onGround?40:p.inWater?20:12,sp=p.inWater?3:speed;
  p.vel.x=lerp(p.vel.x,wx*sp,clamp(accel*dt/Math.max(sp,1),0,1));p.vel.z=lerp(p.vel.z,wz*sp,clamp(accel*dt/Math.max(sp,1),0,1));
  if(ml===0&&p.onGround){p.vel.x*=Math.max(0,1-12*dt);p.vel.z*=Math.max(0,1-12*dt);}
  p.dashCd=Math.max(0,p.dashCd-dt);
  if(p.dashT>0){p.dashT-=dt;if(rnd()<.8)pSpawn(p.pos.x,p.pos.y+.9+rnd()*.6,p.pos.z,-p.vel.x*.1,0,-p.vel.z*.1,.3,.07,.6,.85,1,0);}
  let drain=0;if(p.sprint)drain+=6;if(p.glide)drain+=10;
  if(drain>0){p.stam=Math.max(0,p.stam-drain*dt);p.stamDelay=.6;}else{p.stamDelay-=dt;if(p.stamDelay<=0)p.stam=Math.min(100,p.stam+14*dt);}
  p.jbuf=Math.max(0,p.jbuf-dt);p.coyote=p.onGround?.1:Math.max(0,p.coyote-dt);
  if(INPUT.jump){p.jbuf=.12;INPUT.jump=false;}
  if(p.jbuf>0){
    if(p.onGround||p.coyote>0){p.vel.y=8.2;p.jumps=1;p.jbuf=0;p.coyote=0;A.sfx('jump');}
    else if(p.inWater)p.vel.y=4;
    else if(p.jumps<2&&p.stam>=20){p.vel.y=7.5;p.jumps=2;p.jbuf=0;p.stam-=20;p.stamDelay=.6;A.sfx('djump');
      for(let i=0;i<10;i++){const a=i/10*TAU;pSpawn(p.pos.x+Math.cos(a)*.4,p.pos.y+.2,p.pos.z+Math.sin(a)*.4,Math.cos(a)*2,-1,Math.sin(a)*2,.4,.06,.8,.9,1,2);}}}
  p.glide=INPUT.jumpHeld&&!p.onGround&&p.vel.y<0&&!p.inWater&&p.stam>0&&p.jumps>0;
  if(p.inWater){p.vel.y-=6*dt;p.vel.y=clamp(p.vel.y,-3,3.5);if(INPUT.jumpHeld)p.vel.y=Math.min(3.2,p.vel.y+16*dt);}
  else{p.vel.y-=22*dt;if(p.glide){p.vel.y=Math.max(p.vel.y,-2.4);if(rnd()<.4)pSpawn(p.pos.x+(rnd()-.5)*.8,p.pos.y+.5,p.pos.z+(rnd()-.5)*.8,-p.vel.x*.3,-.5,-p.vel.z*.3,.3,.04,.85,.9,1,0);}p.vel.y=Math.max(p.vel.y,-42);}
  const px0=p.pos.x,pz0=p.pos.z;collideEnt(p,dt);
  if(p.sneak&&p.wasGround&&!p.inWater&&!supportUnder()){p.pos.x=px0;p.pos.z=pz0;p.vel.x=0;p.vel.z=0;}
  if(p.onGround){p.jumps=0;
    if(!p.wasGround&&p.impact>3){A.sfx('land',clamp(p.impact*.02,.05,.3));p.landDip=Math.min(.3,p.impact*.015);
      if(p.impact>13&&!p.inWater)damagePlayer(Math.round((p.impact-13)*.7),'The fall was long',0,0,0);
      if(p.impact>6)for(let i=0;i<6;i++)pSpawn(p.pos.x+(rnd()-.5)*.6,p.pos.y+.05,p.pos.z+(rnd()-.5)*.6,(rnd()-.5)*2,1,(rnd()-.5)*2,.4,.06,.6,.55,.45);}}
  const hs=Math.sqrt(p.vel.x*p.vel.x+p.vel.z*p.vel.z);
  if(p.onGround&&hs>1){p.stepT-=dt*hs;if(p.stepT<=0){p.stepT=2.1;
    const gb=getBlock(Math.floor(p.pos.x),Math.floor(p.pos.y-.3),Math.floor(p.pos.z));
    A.sfx('step',gb===4?500:gb===3||gb===5?1500:gb===6||gb===20?2200:gb===9||gb===7?700:900);}}
  G.stats.dist+=hs*dt;
  p.hungerT+=dt*(p.sprint?2.2:1);
  if(p.hungerT>45){p.hungerT=0;p.hunger=Math.max(0,p.hunger-1);renderStats();}
  if(p.hunger>=14&&p.hp<20){p.regenT+=dt;if(p.regenT>5){p.regenT=0;p.hp=Math.min(20,p.hp+1);p.hunger=Math.max(0,p.hunger-1);renderStats();}}
  if(p.hunger<=0){p.starveT+=dt;if(p.starveT>4){p.starveT=0;if(S.diff>0||p.hp>1)damagePlayer(1,'Starved under an empty sky',0,0,0);}}
  p.iFrames=Math.max(0,p.iFrames-dt);
  updateActions(dt);W.center.x=p.pos.x;W.center.z=p.pos.z;}
function updateActions(dt){const p=PL;p.atkCd=Math.max(0,p.atkCd-dt);p.placeCd=Math.max(0,p.placeCd-dt);
  const eye={x:p.pos.x,y:p.pos.y+(p.sneak?1.45:1.62),z:p.pos.z},f=forwardVec();
  const hit=rayVoxel(eye.x,eye.y,eye.z,f[0],f[1],f[2],5),ent=entInCone(eye.x,eye.y,eye.z,f[0],f[1],f[2],3.4);
  if(hit){R.highlight.visible=true;R.highlight.position.set(hit.x+.5,hit.y+.5,hit.z+.5);}else R.highlight.visible=false;
  let hint='';
  if(hit){const d=B[hit.id],sel=INV.slots[INV.sel],tool=sel?ITEMS[sel.id].tool:null;
    if(d.hard<0)hint=hit.id===18?'Beacon Core — RMB with an Emberheart':d.n+' · unbreakable';
    else if(d.tier>0&&(!tool||tool.tier<d.tier))hint=d.n+' · needs a better pick';else hint=d.n;}
  $('target-hint').textContent=hint;
  let prompt=null;
  for(const n of[WREN,ODO]){if(!n)continue;const dx=n.pos.x-p.pos.x,dz=n.pos.z-p.pos.z;
    if(dx*dx+dz*dz<9){prompt=n.kind==='wren'?'<b>F</b> Talk to Wren':'<b>F</b> Barter with Odo';break;}}
  if(hit&&hit.id===18&&!prompt){
    if(G.flags.beaconLit)prompt=G.flags.bossDown?'The beacon burns gold':'The beacon burns — he is coming';
    else if(INV.slots[INV.sel]&&INV.slots[INV.sel].id===104)prompt='<b>RMB</b> Light the beacon';
    else prompt='The beacon sleeps — it wants an Emberheart';}
  const ie=$('interact');if(prompt){ie.innerHTML=prompt;ie.classList.remove('hidden');}else ie.classList.add('hidden');
  if(INPUT.mine){
    if(ent){if(p.atkCd<=0){p.atkCd=.38;p.swingT=1;const sel=INV.slots[INV.sel],dmg=sel&&ITEMS[sel.id].tool?ITEMS[sel.id].tool.dmg:1;
      const dx=ent.pos.x-p.pos.x,dz=ent.pos.z-p.pos.z,d=Math.sqrt(dx*dx+dz*dz)||1;damageEnt(ent,dmg,dx/d,dz/d);}}
    else if(hit&&B[hit.id].hard>=0){const d=B[hit.id],sel=INV.slots[INV.sel],tool=sel?ITEMS[sel.id].tool:null;
      if(d.tier>0&&(!tool||tool.tier<d.tier)){p.mineT=0;p.mineKey=null;}
      else{const key=hit.x+','+hit.y+','+hit.z;if(p.mineKey!==key){p.mineKey=key;p.mineT=0;}
        p.mineT+=dt/(d.hard/(tool?tool.speed:1));p.swingT=Math.max(p.swingT,.6);
        p.tickT=(p.tickT||0)-dt;if(p.tickT<=0){p.tickT=.22;A.sfxThrottled('tick');const col=ART.avg[d.t[1]];
          pSpawn(hit.x+.5-f[0]*.5,hit.y+.5,hit.z+.5-f[2]*.5,(rnd()-.5)*2,2,(rnd()-.5)*2,.4,.06,col[0],col[1],col[2]);}
        R.crack.visible=true;R.crack.position.set(hit.x+.5,hit.y+.5,hit.z+.5);R.crack.material.map=R.crackTex[Math.min(3,Math.floor(p.mineT*4))];
        if(p.mineT>=1){breakBlock(hit);p.mineT=0;p.mineKey=null;}}}
    else{p.mineT=0;p.mineKey=null;if(p.atkCd<=0){p.atkCd=.4;p.swingT=1;}}
  }else{p.mineT=0;p.mineKey=null;}
  R.crack.visible=INPUT.mine&&p.mineKey!==null&&p.mineT>0;
  $('mine-ring').style.strokeDashoffset=113-clamp(p.mineT,0,1)*113;
  const sel=INV.slots[INV.sel],item=sel?ITEMS[sel.id]:null;
  if(INPUT.place){
    if(hit&&hit.id===18&&!G.flags.beaconLit&&sel&&sel.id===104){INPUT.place=false;lightBeacon();}
    else if(item&&item.heal&&item.kind==='Medicine'){INPUT.place=false;
      if(p.hp<20){invRemove(sel.id,1);p.hp=Math.min(20,p.hp+item.heal);A.sfx('heal');renderStats();renderInv();p.swingT=1;
        for(let i=0;i<8;i++)pSpawn(p.pos.x+(rnd()-.5)*.6,p.pos.y+1+rnd()*.8,p.pos.z+(rnd()-.5)*.6,0,1.5,0,.6,.06,.55,.85,.4,-2);}
      else flashHint('Already hale.');}
    else if(item&&item.food){
      if(p.hunger<20){p.eatT+=dt;p.swingT=Math.max(p.swingT,.4);p.eatTick=(p.eatTick||0)-dt;
        if(p.eatTick<=0){p.eatTick=.2;A.sfxThrottled('eat');pSpawn(p.pos.x+f[0]*.5,p.pos.y+1.3,p.pos.z+f[2]*.5,rnd()-.5,1,rnd()-.5,.4,.05,.8,.4,.3);}
        if(p.eatT>=.8){p.eatT=0;invRemove(sel.id,1);p.hunger=Math.min(20,p.hunger+item.food);if(item.heal)p.hp=Math.min(20,p.hp+item.heal);renderStats();renderInv();A.sfx('heal');}}
      else{INPUT.place=false;flashHint('Already sated.');}}
    else if(item&&item.place&&hit&&p.placeCd<=0){
      const nx=hit.x+hit.face[0],ny=hit.y+hit.face[1],nz=hit.z+hit.face[2];
      if(hit.face[0]||hit.face[1]||hit.face[2]){const cur=getBlock(nx,ny,nz);
        if((cur===0||cur===10||cur===21)&&ny>0&&ny<H){const bd=B[item.place];let ok=true;
          if(bd.solid){if(nx+1>p.pos.x-p.w&&nx<p.pos.x+p.w&&ny+1>p.pos.y&&ny<p.pos.y+p.h&&nz+1>p.pos.z-p.w&&nz<p.pos.z+p.w)ok=false;
            if(ok)for(const e of ENTS){if(e.type==='bird')continue;
              if(nx+1>e.pos.x-e.w&&nx<e.pos.x+e.w&&ny+1>e.pos.y&&ny<e.pos.y+e.h&&nz+1>e.pos.z-e.w&&nz<e.pos.z+e.w){ok=false;break;}}}
          if((item.place===15||item.place===16)&&!B[getBlock(nx,ny-1,nz)].solid){ok=false;flashHint('Needs solid ground below.');}
          if(ok){setBlock(nx,ny,nz,item.place,true);invRemove(sel.id,1);G.stats.placed++;p.placeCd=.22;p.swingT=1;
            A.sfx(item.place===15||item.place===16?'torch':'place');renderInv();if(item.place===15)objEvent('torch',1);
            const col=ART.avg[bd.t[1]];pBurst(nx+.5,ny+.5,nz+.5,col,5,2,.06);
            mpFX(nx+.5,ny+.5,nz+.5,col,item.place===15||item.place===16?'torch':'place',true);}}}
      INPUT.place=false;}
    else INPUT.place=false;
  }else p.eatT=0;}
function breakBlock(hit){const d=B[hit.id];setBlock(hit.x,hit.y,hit.z,0,true);G.stats.mined++;
  A.sfx('break');const col=ART.avg[d.t[1]];pBurst(hit.x+.5,hit.y+.5,hit.z+.5,col,14,3.5,.09);
  mpFX(hit.x+.5,hit.y+.5,hit.z+.5,col,'break',false);
  let drops=d.drop;
  if(drops==='leaves')drops=rnd()<.12?[[100,1]]:rnd()<.1?[[105,1]]:[];
  else if(drops==='coal')drops=[[101,1+(rnd()<.4?1:0)]];
  else if(drops==='ember')drops=[[103,1+(rnd()<.5?1:0)]];
  else if(drops==='tuft')drops=rnd()<.6?[[115,1]]:[];
  else if(drops==='bush')drops=[[105,2+(rnd()<.5?1:0)]];
  if(drops)for(const[id,n]of drops)spawnDrop(hit.x+.5,hit.y+.5,hit.z+.5,id,n);
  if(hit.id===7)objEvent('logs',1);
  const above=getBlock(hit.x,hit.y+1,hit.z);
  if(above===15||above===16||above===21||above===22){setBlock(hit.x,hit.y+1,hit.z,0,true);
    const ad=B[above];if(ad.drop&&Array.isArray(ad.drop))for(const[id,n]of ad.drop)spawnDrop(hit.x+.5,hit.y+1.5,hit.z+.5,id,n);
    if(above===22)spawnDrop(hit.x+.5,hit.y+1.5,hit.z+.5,105,2);}}
function lightBeacon(){invRemove(104,1);G.flags.beaconLit=true;objEvent('beacon',1);renderInv();A.sfx('beacon');shake(.5);
  const b=W.pos.beacon;R.beam.visible=R.beam2.visible=true;R.beam.material.opacity=.3;R.beam2.material.opacity=.1;
  banner('THE BEACON WAKES','Its light spills across the horizon…');
  for(let i=0;i<40;i++)pSpawn(b.x+.5,b.y+1+i*.3,b.z+.5,(rnd()-.5)*3,3+rnd()*3,(rnd()-.5)*3,1,.1,1,.82,.4,-2);
  setTimeout(()=>{if(G.state==='playing'||G.state==='paused')spawnBossAtBeacon(true);},2200);saveGame(true);}
function damagePlayer(dmg,cause,kx,kz,kb){const p=PL;if(p.iFrames>0||G.state!=='playing')return;
  p.hp-=dmg;p.iFrames=.8;p.deathCause=cause;
  if(kx||kz){p.vel.x+=kx*(kb||6);p.vel.z+=kz*(kb||6);p.vel.y=Math.max(p.vel.y,4);}
  A.sfx('hurt');shake(.35);renderStats();
  const hf=$('hearts');hf.classList.remove('shake');void hf.offsetWidth;hf.classList.add('shake');
  const df=$('dmg-flash');df.style.transition='none';df.style.opacity=.9;requestAnimationFrame(()=>{df.style.transition='opacity .5s';df.style.opacity=0;});
  if(p.hp<=0){p.hp=0;renderStats();die();}}
function die(){G.state='dead';exitLock();$('death-cause').textContent=PL.deathCause||'The dark took you.';
  $('screen-death').classList.remove('hidden');$('hud').classList.add('hidden');$('touch-ui').classList.add('hidden');saveGame(true);}
function respawn(){PL.hp=20;PL.hunger=Math.max(10,PL.hunger);PL.stam=100;PL.breath=10;PL.iFrames=3;PL.vel={x:0,y:0,z:0};
  PL.pos={x:W.pos.camp.x+2.5,y:W.pos.camp.y+2,z:W.pos.camp.z-1.5};
  for(let i=ENTS.length-1;i>=0;i--){const e=ENTS[i];if(e.type!=='hollow')continue;const dx=e.pos.x-W.pos.camp.x,dz=e.pos.z-W.pos.camp.z;if(dx*dx+dz*dz<600)removeEnt(e);}
  $('screen-death').classList.add('hidden');G.state='playing';$('hud').classList.remove('hidden');
  if(IS_TOUCH)$('touch-ui').classList.remove('hidden');else requestLock();
  renderStats();toast('Back at camp','Wren patched you up. The satchel is safe.',ART.urls[105]);}

/* ---------------- objectives ---------------- */
function objEvent(key,n){G.counters[key]=(G.counters[key]||0)+n;objCheck();}
function objCheck(){while(G.objIdx<OBJS.length){const o=OBJS[G.objIdx];
  if((G.counters[o.key]||0)>=o.need){G.objIdx++;A.sfx('fanfare');
    banner('OBJECTIVE COMPLETE — '+o.title.toUpperCase(),o.reward.length?'Reward: '+o.reward.map(([id,n])=>n+'× '+ITEMS[id].n).join(' · '):'The way is open.');
    for(const[id,n]of o.reward)give(id,n,true);renderInv();saveGame(true);
    if(G.objIdx>=OBJS.length)break;}else break;}objHUD();}
function objHUD(){const o=OBJS[G.objIdx];
  if(!o){$('obj-num').textContent='∞';$('obj-title').textContent='Free Roam';$('obj-desc').textContent='The land is yours — keep walking, it never ends.';$('obj-bar').style.width='100%';$('obj-count').textContent='';return;}
  const n=Math.min(o.need,G.counters[o.key]||0);
  $('obj-num').textContent=String(G.objIdx+1).padStart(2,'0')+' / 08';$('obj-title').textContent=o.title;$('obj-desc').textContent=o.desc;
  $('obj-bar').style.width=(n/o.need*100)+'%';$('obj-count').textContent=o.need>1?n+'/'+o.need:'';}
function currentTarget(){if(G.objIdx>=OBJS.length)return null;const t=OBJS[G.objIdx].target;
  if(t==='camp')return{x:W.pos.camp.x,z:W.pos.camp.z,label:'Camp'};
  if(t==='odo')return{x:W.pos.odo.x,z:W.pos.odo.z,label:'Odo'};
  if(t==='beacon')return{x:W.pos.beacon.x,z:W.pos.beacon.z,label:'Beacon'};
  if(t==='boss')return BOSS?{x:BOSS.pos.x,z:BOSS.pos.z,label:'The King'}:{x:W.pos.beacon.x,z:W.pos.beacon.z,label:'Beacon'};
  return null;}

/* ---------------- time & sky ---------------- */
function isNight(){return Math.sin(G.t*TAU)<-.06;}
const SKYKEYS=[[0,[.35,.45,.72],[1,.62,.38],.35,.4],[.08,[.3,.62,.92],[.75,.88,1],1,.7],[.25,[.29,.62,.91],[.74,.89,1],1.15,.75],[.42,[.32,.55,.85],[.85,.8,.85],.9,.65],[.5,[.3,.24,.45],[1,.45,.3],.35,.4],[.56,[.06,.08,.18],[.1,.13,.24],.05,.16],[.75,[.03,.04,.1],[.05,.07,.15],.03,.12],[.94,[.05,.06,.14],[.08,.1,.2],.04,.14],[1,[.35,.45,.72],[1,.62,.38],.35,.4]];
function skyLerp(t){let a=SKYKEYS[0],b=SKYKEYS[SKYKEYS.length-1];
  for(let i=0;i<SKYKEYS.length-1;i++)if(t>=SKYKEYS[i][0]&&t<=SKYKEYS[i+1][0]){a=SKYKEYS[i];b=SKYKEYS[i+1];break;}
  const f=(t-a[0])/Math.max(1e-6,b[0]-a[0]);
  return{top:[lerp(a[1][0],b[1][0],f),lerp(a[1][1],b[1][1],f),lerp(a[1][2],b[1][2],f)],bot:[lerp(a[2][0],b[2][0],f),lerp(a[2][1],b[2][1],f),lerp(a[2][2],b[2][2],f)],sun:lerp(a[3],b[3],f),hemi:lerp(a[4],b[4],f)};}
let prevNight=false;
function updateTime(dt){const night=isNight();G.t+=dt/DAY_LEN*(night?1.8:1);
  if(G.t>=1){G.t-=1;G.day++;if(G.played)toast('Day '+G.day,'You survived the night.',ART.urls[103]);saveGame(true);}
  if(night&&!prevNight&&G.played){banner('ECLIPSE','The Hollows stir. Stay near the light.');A.sfx('groan');showHint('night','<b>Hollows stalk the dark.</b> Torches keep them away — or outrun them until dawn.');}
  if(!night&&prevNight&&G.played)banner('DAYBREAK','The Hollows burn. The wilds are yours again.');
  prevNight=night;}
function applySky(){const k=skyLerp(G.t),night=isNight(),uw=PL.headUnder&&G.state==='playing';
  if(uw){R.skyU.top.value.setRGB(.08,.22,.38);R.skyU.bot.value.setRGB(.1,.28,.44);R.scene.fog.color.setRGB(.1,.28,.44);R.scene.fog.near=2;R.scene.fog.far=22;}
  else{R.skyU.top.value.setRGB(k.top[0],k.top[1],k.top[2]);R.skyU.bot.value.setRGB(k.bot[0],k.bot[1],k.bot[2]);
    R.scene.fog.color.setRGB(k.bot[0],k.bot[1],k.bot[2]);const far=W.radius*16*.95;R.scene.fog.near=far*.5;R.scene.fog.far=far;}
  R.scene.background=R.scene.fog.color;
  const elev=Math.sin(G.t*TAU);R.sun.intensity=uw?.1:k.sun;R.hemi.intensity=uw?.3:k.hemi;R.amb.intensity=night?.09:.14;
  const warm=clamp(1-Math.abs(elev)*2.5,0,1);R.sun.color.setRGB(1,lerp(.95,.75,warm),lerp(.83,.5,warm));
  if(night)R.sun.color.setRGB(.5,.6,.9);
  const a=G.t*TAU,sd=[Math.cos(a),Math.sin(a),.25],len=Math.sqrt(sd[0]*sd[0]+sd[1]*sd[1]+sd[2]*sd[2]);
  const cx=R.camera.position.x,cy=R.camera.position.y,cz=R.camera.position.z;
  R.sunSpr.position.set(cx+sd[0]/len*350,cy+sd[1]/len*350,cz+sd[2]/len*350);
  R.moonSpr.position.set(cx-sd[0]/len*350,cy-sd[1]/len*350,cz-sd[2]/len*350);
  R.sunSpr.material.opacity=clamp(elev*4+.4,0,1);R.moonSpr.material.opacity=clamp(-elev*4+.3,0,.95);R.stars.material.opacity=clamp(-elev*3,0,.9);
  R.skyMesh.position.copy(R.camera.position);R.stars.position.copy(R.camera.position);R.stars.rotation.y=G.t*TAU*.3;
  const ld=night?[-sd[0],-sd[1],.25]:sd;
  R.sun.position.set(PL.pos.x+ld[0]*80,PL.pos.y+Math.abs(ld[1])*80+20,PL.pos.z+ld[2]*80);
  R.sun.target.position.set(PL.pos.x,PL.pos.y,PL.pos.z);R.sun.target.updateMatrixWorld();
  R.waterTex.offset.x=(performance.now()*.00004)%1;R.waterTex.offset.y=(performance.now()*.00002)%1;
  const t=performance.now()*.001;
  for(let i=0;i<R.cloudData.length;i++){const c=R.cloudData[i];
    const x=((c.x+t*c.sp)%320+320)%320-160+Math.floor(PL.pos.x/320)*320,z=((c.z%320)+320)%320-160+Math.floor(PL.pos.z/320)*320;
    P.dummy.position.set(x,78+(i%5)*1.5,z);P.dummy.scale.set(c.s,1.2,c.d);P.dummy.rotation.set(0,0,0);P.dummy.updateMatrix();R.clouds.setMatrixAt(i,P.dummy.matrix);}
  /* (Re)enable clouds only now that every instance has a real matrix — before this ran, the
     mesh rendered 26 identity-matrix cubes stacked at the world origin, occluding the terrain. */
  R.clouds.count=R.cloudData.length;R.clouds.visible=true;
  R.clouds.instanceMatrix.needsUpdate=true;R.clouds.material.opacity=night?.25:.78;
  const b=W.pos.beacon;
  if(G.flags.beaconLit){R.beam.visible=R.beam2.visible=true;R.beam.position.set(b.x+.5,b.y+65,b.z+.5);R.beam2.position.copy(R.beam.position);
    const col=G.flags.bossDown?0xffd166:0xb07cff;R.beam.material.color.setHex(col);R.beam2.material.color.setHex(col);R.beam.material.opacity=.26+Math.sin(t*2)*.06;
    if(rnd()<.3)pSpawn(b.x+.5+(rnd()-.5)*.8,b.y+2+rnd()*20,b.z+.5+(rnd()-.5)*.8,0,4,0,1,.08,G.flags.bossDown?1:.7,.8,G.flags.bossDown?.4:1,-1);}
  else{R.beam.visible=true;R.beam2.visible=false;R.beam.position.set(b.x+.5,b.y+65,b.z+.5);R.beam.material.color.setHex(0xb07cff);R.beam.material.opacity=.07+Math.sin(t*1.5)*.03;}}
let lightTimer=0;
function updateLightPool(dt){lightTimer-=dt;const near=[];
  W.lights.forEach(L=>{const dx=L.x-PL.pos.x,dy=L.y-PL.pos.y,dz=L.z-PL.pos.z,d2=dx*dx+dy*dy+dz*dz;if(d2<1764)near.push({L,d2});});
  near.sort((a,b)=>a.d2-b.d2);
  if(lightTimer<=0){lightTimer=.4;
    for(let i=0;i<R.lightPool.length;i++){const lp=R.lightPool[i];
      if(i<near.length){const{L}=near[i];lp.position.set(L.x+.5,L.y+.6,L.z+.5);
        const cfg={1:[0xff9a3c,1.1,9],2:[0xff7a29,1.5,12],3:[G.flags.beaconLit?0xffd166:0xb07cff,G.flags.beaconLit?2.4:1.2,20],4:[0xffb347,1.2,10]}[L.type]||[0xff9a3c,1,9];
        lp.color.setHex(cfg[0]);lp.userData.base=cfg[1];lp.distance=cfg[2];}else lp.userData.base=0;}
    for(let i=0;i<R.glowPool.length;i++){const g=R.glowPool[i];
      if(i<near.length){const{L}=near[i];g.visible=true;g.position.set(L.x+.5,L.y+(L.type===1?.55:.4),L.z+.5);
        g.userData.s=L.type===3?3.4:L.type===2?2.2:1.4;g.material.color.setHex(L.type===3?(G.flags.beaconLit?0xffd166:0xb07cff):0xffb347);}else g.visible=false;}}
  const t=performance.now()*.001;
  R.lightPool.forEach((lp,i)=>{lp.intensity=(lp.userData.base||0)*(.88+Math.sin(t*11+i*2.7)*.12);});
  R.glowPool.forEach((g,i)=>{if(g.visible){const s=g.userData.s*(.9+Math.sin(t*9+i)*.1);g.scale.set(s,s,1);}});
  G.fireT=(G.fireT||0)-dt;
  if(G.fireT<=0){G.fireT=.14;for(let i=0;i<Math.min(4,near.length);i++){const{L}=near[i];
    if(L.type===1||L.type===2)pSpawn(L.x+.5+(rnd()-.5)*.3,L.y+(L.type===1?.6:.35),L.z+.5+(rnd()-.5)*.3,(rnd()-.5)*.4,1.2+rnd(),(rnd()-.5)*.4,.5+rnd()*.4,.05,1,.55+rnd()*.3,.15,-3);}}
  return near.length>0;}

/* ---------------- camera & viewmodel ---------------- */
function updateCamera(dt){const p=PL,eyeY=p.pos.y+(p.sneak?1.45:1.62),hs=Math.sqrt(p.vel.x*p.vel.x+p.vel.z*p.vel.z);
  if(p.onGround&&hs>.5)p.bobPhase+=hs*dt*1.55;
  const bobA=S.bob?clamp(hs*.012,0,.055):0;p.landDip=Math.max(0,p.landDip-dt*1.4);shakeAmt=Math.max(0,shakeAmt-dt*2.2);
  const shx=(rnd()-.5)*shakeAmt*.3,shy=(rnd()-.5)*shakeAmt*.3;
  R.camera.fov=lerp(R.camera.fov,S.fov+(p.sprint?6:0)+(p.dashT>0?12:0)+(p.glide?4:0),dt*8);R.camera.updateProjectionMatrix();
  const f=forwardVec();
  if(S.third){const back=rayVoxel(p.pos.x,eyeY,p.pos.z,-f[0],-f[1],-f[2],4.2),dist=back?Math.max(.6,back.dist-.3):4.2;
    R.camera.position.set(p.pos.x-f[0]*dist+shx,eyeY-f[1]*dist+.3+shy,p.pos.z-f[2]*dist);
    R.camera.lookAt(p.pos.x+f[0]*5,eyeY+f[1]*5,p.pos.z+f[2]*5);
    R.playerModel.visible=true;R.viewmodel.visible=false;
    const pm=R.playerModel;pm.position.set(p.pos.x,p.pos.y,p.pos.z);pm.rotation.y=p.yaw;
    const sw=Math.sin(p.bobPhase*2)*clamp(hs*.16,0,.65),u=pm.userData;
    u.legL.rotation.x=sw;u.legR.rotation.x=-sw;u.armL.rotation.x=-sw*.7;
    u.armR.rotation.x=p.swingT>0?-1.8+Math.sin((1-p.swingT)*Math.PI)*1.2:sw*.7;u.head.rotation.x=-p.pitch*.6;}
  else{R.camera.position.set(p.pos.x+Math.cos(p.bobPhase)*bobA+shx,eyeY+Math.sin(p.bobPhase*2)*bobA*1.4-p.landDip+shy,p.pos.z);
    R.camera.rotation.set(p.pitch,p.yaw,p.glide?-.06:Math.cos(p.bobPhase)*bobA*.4);
    R.playerModel.visible=false;R.viewmodel.visible=G.state==='playing'&&!G.modal;}
  p.swingT=Math.max(0,p.swingT-dt*3.5);
  const sw=Math.sin((1-p.swingT)*Math.PI)*(p.swingT>0?1:0);
  R.viewmodel.position.set(.58+Math.cos(p.bobPhase)*bobA*.6,-.56+Math.sin(p.bobPhase*2)*bobA*.6-sw*.16,-.95-sw*.22);
  R.viewmodel.rotation.set(-sw*1.1,sw*.3,0);
  if(p.vmEquip>0){p.vmEquip-=dt*4;R.viewmodel.position.y-=p.vmEquip*.4;}}
function refreshViewmodel(){const vm=R.viewmodel;while(vm.children.length)vm.remove(vm.children[0]);
  const s=INV.slots[INV.sel];PL.vmEquip=1;
  if(!s){const hand=new THREE.Mesh(UNITBOX,voxMat(0xe8b88a));hand.scale.set(.18,.18,.4);hand.position.set(0,-.05,0);hand.rotation.x=.4;vm.add(hand);return;}
  const item=ITEMS[s.id];
  if(item.place){let g=R.vmCubeCache[s.id];
    if(!g){g=new THREE.BufferGeometry();const d=B[item.place],pp=[],nn=[],uu=[],cc=[],ii=[];
      for(let fi=0;fi<6;fi++){const f=FACES[fi],base=pp.length/3,uv=tileUV(fi===2?d.t[0]:fi===3?d.t[2]:d.t[1]);
        for(let k=0;k<4;k++){const c=f.c[k];pp.push(c[0]-.5,c[1]-.5,c[2]-.5);nn.push(f.d[0],f.d[1],f.d[2]);uu.push(k%2?uv[2]:uv[0],k<2?uv[1]:uv[3]);cc.push(f.sh,f.sh,f.sh);}
        ii.push(base,base+1,base+2,base+2,base+1,base+3);}
      g.setAttribute('position',new THREE.Float32BufferAttribute(pp,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));
      g.setAttribute('uv',new THREE.Float32BufferAttribute(uu,2));g.setAttribute('color',new THREE.Float32BufferAttribute(cc,3));g.setIndex(ii);R.vmCubeCache[s.id]=g;}
    const m=new THREE.Mesh(g,R.matO);m.scale.setScalar(.42);m.rotation.set(.15,.6,0);vm.add(m);}
  else{let mat=R.vmIconMats[s.id];if(!mat)mat=R.vmIconMats[s.id]=new THREE.MeshBasicMaterial({map:dropTex(s.id),transparent:true,alphaTest:.1,side:THREE.DoubleSide});
    const pl=new THREE.Mesh(R.vmPlane,mat);pl.rotation.set(0,-.5,.3);vm.add(pl);}}

/* ---------------- HUD ---------------- */
const HUDC={};
function setupHudCanvases(){const dpr=Math.min(window.devicePixelRatio||1,2);
  for(const id of['compass','minimap','clockdial']){const c=$(id);
    const cw=id==='compass'?(innerWidth<760?210:280):id==='minimap'?(innerWidth<760?92:132):30;
    const ch=id==='compass'?(innerWidth<760?28:34):cw;
    c.width=cw*dpr;c.height=ch*dpr;c.style.width=cw+'px';c.style.height=ch+'px';HUDC[id]={ctx:c.getContext('2d'),w:cw,h:ch,dpr};}}
function renderStats(){const hearts=$('hearts'),hunger=$('hunger');
  if(!hearts.children.length)for(let i=0;i<10;i++){const a=document.createElement('img');a.draggable=false;hearts.appendChild(a);const b=document.createElement('img');b.draggable=false;hunger.appendChild(b);}
  for(let i=0;i<10;i++){const v=PL.hp-i*2;hearts.children[i].src=v>=2?ART.ui.hF:v>=1?ART.ui.hH:ART.ui.hE;
    const hv=PL.hunger-i*2;hunger.children[i].src=hv>=2?ART.ui.fF:hv>=1?ART.ui.fH:ART.ui.fE;}
  $('lowhp').style.opacity=PL.hp<=6?.4:0;}
function renderBreath(){const b=$('breath');
  if(PL.headUnder||PL.breath<10){b.classList.remove('hidden');const n=Math.ceil(PL.breath);
    if(b.children.length!==10)for(let i=0;i<10;i++){const img=document.createElement('img');img.src=ART.ui.bubbleURL;b.appendChild(img);}
    for(let i=0;i<10;i++)b.children[i].style.opacity=i<n?1:.15;}
  else b.classList.add('hidden');}
function renderHotbar(){const hb=$('hotbar');
  if(!hb.children.length)for(let i=0;i<9;i++){const d=document.createElement('div');d.className='slot';
    d.innerHTML='<img draggable="false" style="display:none"><span class="n"></span><span class="k">'+(i+1)+'</span>';
    d.addEventListener('pointerdown',e=>{e.stopPropagation();selectSlot(i);});hb.appendChild(d);}
  for(let i=0;i<9;i++){const d=hb.children[i],s=INV.slots[i];d.classList.toggle('sel',i===INV.sel);
    const img=d.children[0];if(s){img.src=ART.urls[s.id];img.style.display='';d.children[1].textContent=s.n>1?s.n:'';}else{img.style.display='none';d.children[1].textContent='';}}}
let itemNameT=null;
function selectSlot(i){if(i===INV.sel)return;INV.sel=i;renderHotbar();renderInv();refreshViewmodel();A.sfxThrottled('ui');
  const s=INV.slots[i],el=$('item-name');if(s){el.textContent=ITEMS[s.id].n;el.style.opacity=1;clearTimeout(itemNameT);itemNameT=setTimeout(()=>el.style.opacity=0,1200);}}
function pickupFeed(id,n){const f=$('pickup-feed'),d=document.createElement('div');d.className='pickup';
  const img=document.createElement('img');img.src=ART.urls[id];d.appendChild(img);d.appendChild(document.createTextNode('+'+n+' '+ITEMS[id].n));f.appendChild(d);
  while(f.children.length>3)f.removeChild(f.firstChild);setTimeout(()=>{if(d.parentNode)d.parentNode.removeChild(d);},1400);}
function toast(title,sub,icon){const t=$('toasts'),d=document.createElement('div');d.className='toast panel';
  if(icon){const img=document.createElement('img');img.src=icon;d.appendChild(img);}
  const tx=document.createElement('div'),tt=document.createElement('div');tt.className='tt';tt.textContent=title;tx.appendChild(tt);
  if(sub){const ts=document.createElement('div');ts.className='ts';ts.textContent=sub;tx.appendChild(ts);}
  d.appendChild(tx);t.appendChild(d);while(t.children.length>4)t.removeChild(t.firstChild);
  setTimeout(()=>{if(d.parentNode)d.parentNode.removeChild(d);},3600);}
let bannerBusy=false;
function banner(title,sub){if(bannerBusy)return;bannerBusy=true;$('banner-title').textContent=title;$('banner-sub').textContent=sub;
  const b=$('event-banner');b.classList.remove('show');void b.offsetWidth;b.classList.add('show');setTimeout(()=>bannerBusy=false,3700);}
function flashHint(msg){const el=$('target-hint');el.textContent=msg;el.style.color='var(--ember2)';setTimeout(()=>el.style.color='',900);}
function showHint(key,html,dur){if(G.hints[key])return;G.hints[key]=true;const h=$('hint-card');h.innerHTML=html;h.classList.remove('hidden');setTimeout(()=>h.classList.add('hidden'),dur||7000);}
function drawCompass(){const c=HUDC.compass;if(!c)return;const x=c.ctx;x.setTransform(c.dpr,0,0,c.dpr,0,0);x.clearRect(0,0,c.w,c.h);
  const heading=((-PL.yaw*180/Math.PI)%360+360)%360,ppd=c.w/120;
  x.font='700 11px "Space Grotesk",sans-serif';x.textAlign='center';
  for(let d=-75;d<=75;d+=15){const deg=Math.round((heading+d)/15)*15,off=(deg-heading)*ppd+c.w/2;
    if(off<4||off>c.w-4)continue;const norm=((deg%360)+360)%360;
    if(norm%90===0){x.fillStyle=norm===0?'#ff7a29':'#ece5d3';x.fillText(['N','E','S','W'][norm/90],off,14);x.fillRect(off-.5,19,1,8);}
    else{x.fillStyle='#546474';x.fillRect(off-.5,22,1,5);}}
  const tgt=currentTarget();
  if(tgt){const dx=tgt.x-PL.pos.x,dz=tgt.z-PL.pos.z,bearing=Math.atan2(dx,-dz)*180/Math.PI,delta=((bearing-heading+540)%360)-180,off=clamp(delta*ppd+c.w/2,8,c.w-8);
    x.fillStyle=G.objIdx===7?'#b07cff':'#ffb347';x.save();x.translate(off,26);x.rotate(Math.PI/4);x.fillRect(-3.5,-3.5,7,7);x.restore();
    $('compass-dist').textContent='◈ '+Math.round(Math.sqrt(dx*dx+dz*dz))+'m — '+tgt.label;}
  else $('compass-dist').textContent='◈ the open wilds';}
function drawClock(){const c=HUDC.clockdial;if(!c)return;const x=c.ctx;x.setTransform(c.dpr,0,0,c.dpr,0,0);x.clearRect(0,0,30,30);
  x.strokeStyle='#33404f';x.lineWidth=2;x.beginPath();x.arc(15,15,12,0,TAU);x.stroke();
  x.strokeStyle=isNight()?'#3a3a6a':'#6a5a2e';x.beginPath();x.arc(15,15,12,-Math.PI/2,Math.PI/2);x.stroke();
  const a=G.t*TAU-Math.PI/2;x.fillStyle=isNight()?'#b07cff':'#ffd166';x.beginPath();x.arc(15+Math.cos(a)*12,15+Math.sin(a)*12,3.4,0,TAU);x.fill();}
function terrainRGB(x,z){const h=heightAt(x,z),b=biomeAt(x,z,h);let r,g,bl;
  if(h<SEA){if(b==='snow'){r=185;g=212;bl=226;}else{const d=clamp((SEA-h)/10,0,1);r=lerp(63,26,d);g=lerp(127,63,d);bl=lerp(174,99,d);}}
  else if(h>44){r=141;g=147;bl=154;}else if(h<=SEA+1&&b!=='snow'){r=216;g=205;bl=150;}
  else if(b==='desert'){r=214;g=189;bl=116;}else if(b==='snow'){r=221;g=230;bl=236;}
  else if(b==='forest'){r=74;g=125;bl=56;if(hash2(x,z,55)%5===0){r*=.8;g*=.8;bl*=.8;}}else{r=121;g=160;bl=75;}
  const hill=clamp((h-heightAt(x-2,z))*.05,-.2,.2),shade=(.82+h/H*.35)*(1+hill);
  return[clamp(r*shade,0,255),clamp(g*shade,0,255),clamp(bl*shade,0,255)];}
const MM={cache:null,cx:1e9,cz:1e9};
function drawMinimap(){const c=HUDC.minimap;if(!c||!G.minimap)return;const x=c.ctx,px_=Math.floor(PL.pos.x),pz=Math.floor(PL.pos.z);
  if(!MM.cache||Math.abs(px_-MM.cx)>8||Math.abs(pz-MM.cz)>8){MM.cx=px_;MM.cz=pz;
    const n=48,cv=mkC(n,n),cx2=cv.getContext('2d'),img=cx2.createImageData(n,n);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){const[r,g,b]=terrainRGB(px_+(i-n/2)*2,pz+(j-n/2)*2),o=(j*n+i)*4;img.data[o]=r;img.data[o+1]=g;img.data[o+2]=b;img.data[o+3]=255;}
    cx2.putImageData(img,0,0);MM.cache=cv;}
  x.setTransform(c.dpr,0,0,c.dpr,0,0);x.clearRect(0,0,c.w,c.h);
  x.save();x.beginPath();x.arc(c.w/2,c.h/2,c.w/2,0,TAU);x.clip();x.translate(c.w/2,c.h/2);x.rotate(PL.yaw);
  const scale=c.w/96;x.imageSmoothingEnabled=false;
  x.drawImage(MM.cache,-(PL.pos.x-MM.cx)*scale-48*scale,-(PL.pos.z-MM.cz)*scale-48*scale,96*scale,96*scale);
  function dot(wx,wz,col,s){const dx=(wx-PL.pos.x)*scale,dz=(wz-PL.pos.z)*scale;if(dx*dx+dz*dz>(c.w/2-4)*(c.w/2-4))return;x.fillStyle=col;x.fillRect(dx-s/2,dz-s/2,s,s);}
  dot(W.pos.camp.x,W.pos.camp.z,'#ff7a29',5);dot(W.pos.odo.x,W.pos.odo.z,'#ffd166',5);dot(W.pos.beacon.x,W.pos.beacon.z,G.flags.beaconLit?'#ffd166':'#b07cff',5);
  for(const e of ENTS){if(e.type==='hollow')dot(e.pos.x,e.pos.z,'#ff5d5d',3);else if(e.type==='boss')dot(e.pos.x,e.pos.z,'#ff5da2',6);else if(e.type==='hog'||e.type==='bird')dot(e.pos.x,e.pos.z,'#8fd45e',2.5);}
  x.restore();x.fillStyle='#ece5d3';x.save();x.translate(c.w/2,c.h/2);x.beginPath();x.moveTo(0,-6);x.lineTo(4.5,5);x.lineTo(0,2.5);x.lineTo(-4.5,5);x.closePath();x.fill();x.restore();
  x.font='700 9px "Space Grotesk"';x.textAlign='center';x.fillStyle='#ff7a29';
  x.fillText('N',c.w/2+Math.sin(PL.yaw)*(c.w/2-8),c.h/2-Math.cos(PL.yaw)*(c.w/2-8)+3);}
const MAP={cx:0,cz:0,span:240,terrain:null,needs:true,drag:null,lastRender:0};
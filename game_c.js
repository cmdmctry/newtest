function mapRenderTerrain(){const wrap=$('map-wrap'),w=wrap.clientWidth,h=wrap.clientHeight;if(w<10||h<10)return;
  const res=Math.min(170,Math.max(80,Math.floor(Math.min(w,h)/3))),cv=mkC(res,res),x=cv.getContext('2d'),img=x.createImageData(res,res),asp=w/h;
  for(let j=0;j<res;j++)for(let i=0;i<res;i++){const wx=MAP.cx+(i/res-.5)*MAP.span*asp,wz=MAP.cz+(j/res-.5)*MAP.span,[r,g,b]=terrainRGB(Math.floor(wx),Math.floor(wz)),o=(j*res+i)*4;
    img.data[o]=r;img.data[o+1]=g;img.data[o+2]=b;img.data[o+3]=255;}
  x.putImageData(img,0,0);MAP.terrain=cv;MAP.needs=false;MAP.lastRender=performance.now();}
function drawWorldMap(){const c=$('map-canvas'),wrap=$('map-wrap'),dpr=Math.min(window.devicePixelRatio||1,2),w=wrap.clientWidth,h=wrap.clientHeight;
  if(c.width!==Math.floor(w*dpr)||c.height!==Math.floor(h*dpr)){c.width=Math.floor(w*dpr);c.height=Math.floor(h*dpr);MAP.needs=true;}
  if(MAP.needs&&performance.now()-MAP.lastRender>120)mapRenderTerrain();
  const x=c.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);x.fillStyle='#0a121c';x.fillRect(0,0,w,h);
  if(MAP.terrain){x.imageSmoothingEnabled=false;x.drawImage(MAP.terrain,0,0,w,h);}
  const asp=w/h,sx=w/(MAP.span*asp),sz=h/MAP.span;
  function toMap(wx,wz){return[(wx-MAP.cx)*sx+w/2,(wz-MAP.cz)*sz+h/2];}
  x.strokeStyle='rgba(95,201,255,.07)';x.lineWidth=1;const grid=MAP.span>400?64:32;
  for(let gx=Math.floor((MAP.cx-MAP.span*asp/2)/grid)*grid;gx<MAP.cx+MAP.span*asp/2;gx+=grid){const[mx]=toMap(gx,0);x.beginPath();x.moveTo(mx,0);x.lineTo(mx,h);x.stroke();}
  for(let gz=Math.floor((MAP.cz-MAP.span/2)/grid)*grid;gz<MAP.cz+MAP.span/2;gz+=grid){const[,my]=toMap(0,gz);x.beginPath();x.moveTo(0,my);x.lineTo(w,my);x.stroke();}
  const t=performance.now()*.001;
  function marker(wx,wz,col,label,shape){const[mx,my]=toMap(wx,wz);if(mx<-20||mx>w+20||my<-20||my>h+20)return;
    x.fillStyle=col;x.strokeStyle='rgba(5,8,12,.8)';x.lineWidth=2;
    if(shape==='diamond'){x.save();x.translate(mx,my);x.rotate(Math.PI/4);x.fillRect(-5,-5,10,10);x.strokeRect(-5,-5,10,10);x.restore();}
    else{x.beginPath();x.arc(mx,my,5,0,TAU);x.fill();x.stroke();}
    if(label){x.font='700 10px "Space Grotesk"';x.textAlign='center';x.fillStyle='rgba(5,8,12,.85)';x.fillText(label,mx+1,my-8);x.fillStyle=col;x.fillText(label,mx,my-9);}}
  for(const p of W.pos.ruins)marker(p.x,p.z,'#8d939a','Ruin');
  marker(W.pos.camp.x,W.pos.camp.z,'#ff7a29','Camp','diamond');marker(W.pos.odo.x,W.pos.odo.z,'#ffd166','Odo');
  marker(W.pos.beacon.x,W.pos.beacon.z,G.flags.beaconLit?'#ffd166':'#b07cff','Beacon','diamond');
  for(const e of ENTS){if(e.type==='hollow')marker(e.pos.x,e.pos.z,'#ff5d5d');else if(e.type==='boss')marker(e.pos.x,e.pos.z,'#ff5da2','THE KING','diamond');else if(e.type==='hog'||e.type==='bird')marker(e.pos.x,e.pos.z,'#8fd45e');}
  const tgt=currentTarget();if(tgt){const[mx,my]=toMap(tgt.x,tgt.z);x.strokeStyle='rgba(255,179,71,'+(.5+Math.sin(t*3)*.3)+')';x.lineWidth=2;x.beginPath();x.arc(mx,my,11+Math.sin(t*3)*2,0,TAU);x.stroke();}
  const[mx,my]=toMap(PL.pos.x,PL.pos.z);x.save();x.translate(mx,my);x.rotate(-PL.yaw);
  x.fillStyle='#ece5d3';x.strokeStyle='rgba(5,8,12,.9)';x.lineWidth=2;x.beginPath();x.moveTo(0,-9);x.lineTo(6,7);x.lineTo(0,3.5);x.lineTo(-6,7);x.closePath();x.fill();x.stroke();x.restore();
  $('map-centre').textContent='CENTRE '+Math.round(MAP.cx)+', '+Math.round(MAP.cz);$('map-span').textContent='SPAN '+Math.round(MAP.span);}
function buildMapSide(){const ways=$('map-ways');ways.innerHTML='';
  const list=[['You','#ece5d3',()=>({x:PL.pos.x,z:PL.pos.z})],['Camp','#ff7a29',()=>W.pos.camp],['Odo the Tinker','#ffd166',()=>W.pos.odo],['Ancient Beacon','#b07cff',()=>W.pos.beacon]];
  W.pos.ruins.forEach((p,i)=>list.push(['Ruin '+(i+1),'#8d939a',()=>p]));
  if(BOSS)list.push(['The Hollow King','#ff5da2',()=>BOSS.pos]);
  for(const[name,col,get]of list){const b=document.createElement('button');b.className='way';
    const i=document.createElement('i');i.style.background=col;b.appendChild(i);b.appendChild(document.createTextNode(name));
    const sp=document.createElement('span');b.appendChild(sp);
    b.addEventListener('click',()=>{const p=get();MAP.cx=p.x;MAP.cz=p.z;MAP.needs=true;A.sfxThrottled('ui');});
    b._upd=()=>{const p=get();sp.textContent=Math.round(Math.sqrt((p.x-PL.pos.x)**2+(p.z-PL.pos.z)**2))+'m';};ways.appendChild(b);}
  const leg=$('map-legend');leg.innerHTML='';
  for(const[n,c]of[['You','#ece5d3'],['Objective','#ffb347'],['NPC','#ffd166'],['Animal','#8fd45e'],['Hostile','#ff5d5d'],['Boss','#ff5da2'],['Beacon','#b07cff'],['Landmark','#8d939a'],['Water','#2e6f9e'],['Forest','#4a7d38'],['Desert','#d6bd74'],['Snow','#dde6ec']]){
    const d=document.createElement('div');d.className='leg';const i=document.createElement('i');i.style.background=c;d.appendChild(i);d.appendChild(document.createTextNode(n));leg.appendChild(d);}}

/* ---------------- screens ---------------- */
function renderInv(){renderHotbar();
  for(const[gid,a,b]of[['inv-grid',9,36],['inv-hotbar',0,9]]){const g=$(gid);if(!g)continue;
    if(!g.children.length)for(let i=a;i<b;i++){const d=document.createElement('div');d.className='slot';
      d.innerHTML='<img draggable="false" style="display:none"><span class="n"></span>'+(i<9?'<span class="k">'+(i+1)+'</span>':'');bindSlot(d,i);g.appendChild(d);}
    for(let j=0;j<g.children.length;j++){const i=a+j,d=g.children[j],s=INV.slots[i];if(i<9)d.classList.toggle('sel',i===INV.sel);
      const img=d.children[0];if(s){img.src=ART.urls[s.id];img.style.display='';d.children[1].textContent=s.n>1?s.n:'';}else{img.style.display='none';d.children[1].textContent='';}}}
  const cg=$('carry');
  if(INV.carry&&G.modal==='satchel'){cg.classList.remove('hidden');$('carry-img').src=ART.urls[INV.carry.id];$('carry-n').textContent=INV.carry.n>1?INV.carry.n:'';}else cg.classList.add('hidden');
  if(G.modal==='satchel')renderCraft();if(G.modal==='barter')renderBarter();}
function bindSlot(d,i){let lpTimer=null,lpFired=false,downT=0;
  d.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();
    if(e.pointerType==='touch'){downT=performance.now();lpFired=false;lpTimer=setTimeout(()=>{lpFired=true;invClick(i,2,false);},420);}
    else invClick(i,e.button===2?2:0,e.shiftKey);});
  d.addEventListener('pointerup',e=>{if(e.pointerType==='touch'){clearTimeout(lpTimer);if(!lpFired&&performance.now()-downT<420)invClick(i,0,false);}});
  d.addEventListener('pointercancel',()=>clearTimeout(lpTimer));
  d.addEventListener('pointerenter',e=>{if(e.pointerType==='touch'||INV.carry)return;const s=INV.slots[i];if(!s)return;
    const it=ITEMS[s.id],tt=$('tooltip');tt.innerHTML='';
    const tn=document.createElement('div');tn.className='tn';tn.textContent=it.n;tt.appendChild(tn);
    const tk=document.createElement('div');tk.className='tk';tk.textContent=it.kind+(it.tool?' · tier '+it.tool.tier+' · '+it.tool.dmg+' dmg':'');tt.appendChild(tk);
    const td=document.createElement('div');td.className='td';td.textContent=it.d;tt.appendChild(td);tt.classList.remove('hidden');
    const r=d.getBoundingClientRect();tt.style.left=clamp(r.left,8,innerWidth-240)+'px';tt.style.top=(r.top>90?r.top-tt.offsetHeight-8:r.bottom+8)+'px';});
  d.addEventListener('pointerleave',()=>$('tooltip').classList.add('hidden'));}
function renderCraft(){const list=$('craft-list'),forge=nearForge(),badge=$('forge-badge');
  badge.textContent=forge?'FORGE READY':'NO FORGE NEARBY';badge.classList.toggle('ok',forge);
  if(!list.children.length)RECIPES.forEach(r=>{const d=document.createElement('div');d.className='recipe';
    const img=document.createElement('img');img.className='rout';img.src=ART.urls[r.out[0]];img.draggable=false;d.appendChild(img);
    const info=document.createElement('div');info.className='rinfo';
    const nm=document.createElement('div');nm.className='rname';nm.textContent=ITEMS[r.out[0]].n;
    const em=document.createElement('em');em.textContent='×'+r.out[1];nm.appendChild(em);info.appendChild(nm);
    const ins=document.createElement('div');ins.className='rins';
    r.ins.forEach(([id,n])=>{const chip=document.createElement('span');chip.className='rin';const ci=document.createElement('img');ci.src=ART.urls[id];ci.draggable=false;chip.appendChild(ci);
      chip.appendChild(document.createTextNode(''));chip._id=id;chip._n=n;ins.appendChild(chip);});
    info.appendChild(ins);
    if(r.forge){const f=document.createElement('div');f.className='rforge';f.textContent='REQUIRES FORGE (CAMPFIRE)';info.appendChild(f);}
    d.appendChild(info);
    const btn=document.createElement('button');btn.className='btn small primary';btn.textContent='Craft';btn.addEventListener('click',()=>craft(r));d.appendChild(btn);
    d._btn=btn;list.appendChild(d);});
  for(const d of list.children){const r=d._r||RECIPES[[...list.children].indexOf(d)];d._btn.disabled=!canCraft(r);d.classList.toggle('locked',!!r.forge&&!forge);
    d.querySelectorAll('.rin').forEach(chip=>{const have=invCount(chip._id);chip.lastChild.textContent=have+'/'+chip._n;chip.classList.toggle('miss',have<chip._n);});}}
function renderBarter(){$('barter-n').textContent=invCount(103);const list=$('barter-list');
  if(!list.children.length){
    function sec(t){const d=document.createElement('div');d.className='trade-sec';d.textContent=t;list.appendChild(d);}
    sec('BUY · SPEND EMBERS');
    TRADES.buy.forEach(o=>{const d=document.createElement('div');d.className='trade';
      const img=document.createElement('img');img.src=ART.urls[o.get[0]];img.draggable=false;d.appendChild(img);
      const info=document.createElement('div');info.className='tinfo';
      const nm=document.createElement('div');nm.className='tname';nm.textContent=o.get[1]+'× '+ITEMS[o.get[0]].n;info.appendChild(nm);
      const sub=document.createElement('div');sub.className='tsub';sub.textContent=o.cost+' ember'+(o.cost>1?'s':'');info.appendChild(sub);d.appendChild(info);
      const btn=document.createElement('button');btn.className='btn small primary';btn.textContent='Trade';
      btn.addEventListener('click',()=>{if(invCount(103)<o.cost)return;invRemove(103,o.cost);give(o.get[0],o.get[1],true);A.sfxThrottled('coin');pickupFeed(o.get[0],o.get[1]);objEvent('trade',1);renderBarter();renderInv();});
      d.appendChild(btn);d._btn=btn;d._cost=o.cost;d._mode='buy';list.appendChild(d);});
    sec('SELL · EARN EMBERS');
    TRADES.sell.forEach(o=>{const d=document.createElement('div');d.className='trade';
      const img=document.createElement('img');img.src=ART.urls[o.give[0]];img.draggable=false;d.appendChild(img);
      const info=document.createElement('div');info.className='tinfo';
      const nm=document.createElement('div');nm.className='tname';nm.textContent='Sell '+o.give[1]+'× '+ITEMS[o.give[0]].n;info.appendChild(nm);
      const sub=document.createElement('div');sub.className='tsub';sub.textContent='→ '+o.get+' ember'+(o.get>1?'s':'');info.appendChild(sub);d.appendChild(info);
      const btn=document.createElement('button');btn.className='btn small';btn.textContent='Sell';
      btn.addEventListener('click',()=>{if(invCount(o.give[0])<o.give[1])return;invRemove(o.give[0],o.give[1]);give(103,o.get,true);A.sfxThrottled('coin');pickupFeed(103,o.get);objEvent('trade',1);renderBarter();renderInv();});
      d.appendChild(btn);d._btn=btn;d._o=o;d._mode='sell';list.appendChild(d);});}
  for(const d of list.children){if(!d._btn)continue;d._btn.disabled=d._mode==='buy'?invCount(103)<d._cost:invCount(d._o.give[0])<d._o.give[1];}}
const DLG={lines:[],idx:0,chars:0,done:false};
function openDialogue(npc){G.modal='dialogue';exitLock();
  DLG.lines=G.objIdx>=OBJS.length?WREN_LINES[8]:(WREN_LINES[G.objIdx]||WREN_LINES[0]);DLG.idx=0;DLG.chars=0;DLG.done=false;
  const pc=$('dlg-portrait'),x=pc.getContext('2d');x.imageSmoothingEnabled=false;x.clearRect(0,0,16,16);x.drawImage(ART.portraits[npc.kind]||ART.portraits.wren,0,0);
  $('dlg-name').textContent=npc.kind==='wren'?'Wren':'Odo';$('dlg-text').textContent='';$('dialogue').classList.remove('hidden');A.sfxThrottled('ui');}
function advanceDialogue(){if(!DLG.done){DLG.chars=DLG.lines[DLG.idx].length;DLG.done=true;$('dlg-text').textContent=DLG.lines[DLG.idx];return;}
  DLG.idx++;DLG.chars=0;DLG.done=false;if(DLG.idx>=DLG.lines.length){closeModal();return;}A.sfxThrottled('ui');}
function updateDialogue(dt){if(G.modal!=='dialogue'||DLG.done)return;DLG.chars+=dt*46;const line=DLG.lines[DLG.idx];
  if(DLG.chars>=line.length){DLG.chars=line.length;DLG.done=true;}$('dlg-text').textContent=line.slice(0,Math.floor(DLG.chars));}
const SCREENS={pause:'screen-pause',satchel:'screen-satchel',map:'screen-map',barter:'screen-barter',dialogue:'dialogue'};
function openModal(name){if(G.state!=='playing'&&name!=='map')return;if(G.modal)closeModal(true);
  returnCarry();G.modal=name;exitLock();$(SCREENS[name]).classList.remove('hidden');
  if(name==='satchel'){renderInv();renderCraft();showHint('satchel','<b>Shift-click</b> moves stacks to your hotbar. Right-click splits.',5000);}
  if(name==='barter')renderBarter();
  if(name==='map'){MAP.cx=PL.pos.x;MAP.cz=PL.pos.z;MAP.needs=true;buildMapSide();$('map-seed').textContent='SEED '+G.seedText;}
  if(name==='pause'){updatePauseStats();syncSettingsUI();}A.sfxThrottled('ui');}
function closeModal(silent){if(!G.modal)return;returnCarry();$('tooltip').classList.add('hidden');
  $(SCREENS[G.modal]).classList.add('hidden');G.modal=null;if(!silent&&G.state==='playing'&&!IS_TOUCH&&!MP.view)requestLock();}
function updatePauseStats(){$('pause-seed').textContent='SEED '+G.seedText+' · DAY '+G.day;
  $('stat-days').textContent=G.day;$('stat-time').textContent=fmtTime(G.playtime);$('stat-mined').textContent=G.stats.mined;
  $('stat-placed').textContent=G.stats.placed;$('stat-felled').textContent=G.stats.felled;$('stat-dist').textContent=Math.round(G.stats.dist)+'m';}
function syncSettingsUI(){$('set-render').value=S.render;$('set-render-v').textContent=S.render;$('set-quality').value=S.quality;
  $('set-fov').value=S.fov;$('set-fov-v').textContent=S.fov;$('set-sens').value=S.sens;$('set-sens-v').textContent=S.sens;
  $('set-vol').value=S.vol;$('set-vol-v').textContent=S.vol;$('set-diff').value=S.diff;
  $('set-invert').checked=S.invert;$('set-bob').checked=S.bob;$('set-third').checked=S.third;}
function showWin(){G.state='win';exitLock();$('hud').classList.add('hidden');$('touch-ui').classList.add('hidden');
  const ws=$('win-stats');ws.innerHTML='';
  for(const[v,l]of[[G.day,'Days'],[G.stats.mined,'Blocks mined'],[G.stats.felled,'Hollows felled'],[fmtTime(G.playtime),'Time played']]){
    const d=document.createElement('div');d.className='pstat';const b=document.createElement('b');b.textContent=v;const s=document.createElement('span');s.textContent=l;d.appendChild(b);d.appendChild(s);ws.appendChild(d);}
  $('screen-win').classList.remove('hidden');A.sfx('fanfare');saveGame(true);}

/* ---------------- save ---------------- */
const SAVE_KEY='emberfall.save.v2';
function readSave(){try{const raw=localStorage.getItem(SAVE_KEY);if(!raw)return null;const o=JSON.parse(raw);if(!o||o.v!==2||typeof o.seedText!=='string')return null;return o;}catch(e){return null;}}
function saveGame(silent){if(!G.played||G.state==='loading'||G.state==='boot')return;
  try{returnCarry();const edits={};let total=0;
    W.edits.forEach((m,k)=>{const arr=[];m.forEach((id,idx)=>{arr.push([idx,id]);total++;});edits[k]=arr;});
    if(total>60000){if(!silent)toast('World too large to save','Too many edits — save skipped.',null);return;}
    localStorage.setItem(SAVE_KEY,JSON.stringify({v:2,seedText:G.seedText,day:G.day,t:G.t,playtime:G.playtime,objIdx:G.objIdx,counters:G.counters,flags:G.flags,stats:G.stats,hints:G.hints,
      player:{x:PL.pos.x,y:PL.pos.y,z:PL.pos.z,yaw:PL.yaw,pitch:PL.pitch,hp:PL.hp,hunger:PL.hunger,stam:PL.stam},
      inv:INV.slots.map(s=>s?[s.id,s.n]:0),sel:INV.sel,edits,minimap:G.minimap}));
    if(!silent){toast('World saved','Day '+G.day+' · seed '+G.seedText,ART.urls[16]);A.sfx('save');}
    updateTitleUI();}catch(e){console.warn('save failed',e);if(!silent)toast('Save failed','Storage unavailable in this browser.',null);}}
function applySave(o){G.day=clamp(o.day|0||1,1,9999);G.t=clamp(+o.t||.06,0,.999);G.playtime=clamp(+o.playtime||0,0,1e7);
  G.objIdx=clamp(o.objIdx|0||0,0,OBJS.length);G.counters={};if(o.counters)for(const k in o.counters)G.counters[k]=clamp(o.counters[k]|0,0,99999);
  G.flags={beaconLit:!!(o.flags&&o.flags.beaconLit),bossDown:!!(o.flags&&o.flags.bossDown)};
  G.stats={mined:0,placed:0,felled:0,dist:0};if(o.stats)for(const k in G.stats)G.stats[k]=clamp(+o.stats[k]||0,0,1e8);
  G.hints=o.hints&&typeof o.hints==='object'?o.hints:{};G.minimap=o.minimap!==false;
  if(o.edits)for(const k in o.edits){if(!/^-?\d+,-?\d+$/.test(k))continue;const arr=o.edits[k];if(!Array.isArray(arr))continue;const m=new Map();
    for(const pair of arr){if(!Array.isArray(pair))continue;const idx=pair[0]|0,id=pair[1]|0;if(idx>=0&&idx<CS*CS*H&&id>=0&&id<B.length)m.set(idx,id);}
    if(m.size)W.edits.set(k,m);}
  resetPlayer(false);
  if(o.player){const p=o.player;PL.pos.x=clamp(+p.x||0,-1e6,1e6);PL.pos.y=clamp(+p.y||30,1,H+8);PL.pos.z=clamp(+p.z||0,-1e6,1e6);
    PL.yaw=+p.yaw||0;PL.pitch=clamp(+p.pitch||0,-1.55,1.55);PL.hp=clamp(p.hp|0||20,1,20);PL.hunger=clamp(p.hunger|0||20,0,20);PL.stam=clamp(p.stam|0||100,0,100);}
  if(Array.isArray(o.inv))for(let i=0;i<36;i++){const s=o.inv[i];if(Array.isArray(s)&&ITEMS[s[0]])INV.slots[i]={id:s[0]|0,n:clamp(s[1]|0||1,1,maxStack(s[0]|0))};}
  INV.sel=clamp(o.sel|0||0,0,8);renderInv();renderStats();objHUD();refreshViewmodel();}
function updateTitleUI(){const sv=readSave(),btn=$('btn-continue');
  if(sv){btn.disabled=false;$('cont-meta').textContent='Day '+(sv.day|0)+' · '+sv.seedText+' · '+fmtTime(sv.playtime||0)+' played';$('title-warn').classList.remove('hidden');}
  else{btn.disabled=true;$('cont-meta').textContent='no saved world yet';$('title-warn').classList.add('hidden');}}

/* ---------------- flow ---------------- */
function randomSeed(){const words=['EMBER','ASH','HOLLOW','WREN','DUNE','FROST','MOSS','CROWN','BEACON','KINDLE'];return words[irnd(words.length)]+'-'+(100+irnd(900));}
function resetWorld(seedText){
  W.chunks.forEach((ch,k)=>unloadChunk(k));W.chunks.clear();W.edits.clear();W.lights.clear();W.genQ=[];W.meshQ.clear();
  for(let i=ENTS.length-1;i>=0;i--)removeEnt(ENTS[i]);
  for(const d of DROPS)R.scene.remove(d.spr);DROPS.length=0;P.list.length=0;P.mesh.count=0;
  BOSS=null;G.bossSpawned=false;$('bossbar').classList.add('hidden');
  if(MP.peers.size){MP.peers.forEach(mpFreePeer);MP.peers.clear();}
  if(MP.chat.length){MP.chat.length=0;}renderMpChat();syncMpUI();
  G.seedText=String(seedText||randomSeed()).slice(0,24);G.seed=xmur3(G.seedText)();clearHCache();/* height/biome caches are seed-pure — must drop on new world */
  G.day=1;G.t=.06;G.playtime=0;G.objIdx=0;G.counters={};G.flags={};G.stats={mined:0,placed:0,felled:0,dist:0};G.hints={};
  findPositions();spawnNPCs();MM.cache=null;MAP.terrain=null;MAP.needs=true;
  W.center.x=W.pos.camp.x;W.center.z=W.pos.camp.z;R.beam.visible=R.beam2.visible=false;}
function initialLoad(cb){G.state='loading';G.loadingCB=cb;
  $('screen-loading').classList.remove('hidden');$('screen-title').classList.add('hidden');
  $('load-stage').textContent='streaming chunks · seed '+G.seedText;streamWorld();
  const Rd=W.radius;let n=0;for(let dx=-Rd;dx<=Rd;dx++)for(let dz=-Rd;dz<=Rd;dz++)if(dx*dx+dz*dz<=(Rd+.5)*(Rd+.5))n++;
  G.loadTotal=n*2;G.loadDone=0;}
function enterWorld(fromSave){const sv=fromSave?readSave():null,seed=sv?sv.seedText:($('seed-input').value.trim()||randomSeed());
  resetWorld(seed);if(sv)applySave(sv);else{resetPlayer(true);objHUD();refreshViewmodel();}
  $('seed-input').value=G.seedText;W.center.x=PL.pos.x;W.center.z=PL.pos.z;
  initialLoad(()=>{G.state='playing';G.played=true;
    $('screen-loading').classList.add('hidden');$('hud').classList.remove('hidden');document.body.classList.add('in-game');
    $('btn-minimap').classList.toggle('on',G.minimap);$('btn-minimap').textContent=G.minimap?'MAP ON':'MAP OFF';$('minimap-wrap').style.display=G.minimap?'':'none';
    W.center.x=PL.pos.x;W.center.z=PL.pos.z;if(!sv)PL.pos.y=groundTop(PL.pos.x,PL.pos.z)+.1;
    renderStats();renderHotbar();objHUD();A.init();A.resume();
    if(IS_TOUCH)$('touch-ui').classList.remove('hidden');else requestLock();
    if(!sv){toast('Wren waves from the campfire','Press F to talk. The compass diamond guides you.',ART.urls[105]);
      showHint('move','<b>WASD</b> to move · mouse to look · <b>Space</b> to jump. Hold Space while falling to glide.',8000);}
    else toast('World restored','Day '+G.day+' · the fire never went out.',ART.urls[16]);
    if(MP.joinArmed){MP.joinArmed=false;mpLeave(true);mpJoin(MP.rid);} /* re-handshake now that the world seed exists */
    saveGame(true);});}
function quitToTitle(){saveGame(true);closeModal(true);exitLock();G.state='title';G.played=false;
  $('hud').classList.add('hidden');$('touch-ui').classList.add('hidden');$('lock-hint').classList.add('hidden');
  $('screen-death').classList.add('hidden');$('screen-win').classList.add('hidden');document.body.classList.remove('in-game');
  $('screen-title').classList.remove('hidden');updateTitleUI();W.center.x=W.pos.camp.x;W.center.z=W.pos.camp.z;}

/* ---------------- input ---------------- */
const KEYS={};
let locked=false,fallbackLook=false,dragLook=null,suppressUnlock=false;
function requestLock(){if(IS_TOUCH||G.state!=='playing'||G.modal)return;
  try{const p=$('gl').requestPointerLock&&$('gl').requestPointerLock();if(p&&p.catch)p.catch(()=>{fallbackLook=true;$('lock-hint').classList.add('hidden');});}catch(e){fallbackLook=true;}
  setTimeout(()=>{if(!locked&&!IS_TOUCH&&G.state==='playing'&&!G.modal)$('lock-hint').classList.toggle('hidden',fallbackLook);},350);}
function exitLock(){suppressUnlock=true;try{if(document.pointerLockElement)document.exitPointerLock();}catch(e){}setTimeout(()=>suppressUnlock=false,120);}
function initInput(){
  document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===$('gl');
    if(locked){$('lock-hint').classList.add('hidden');fallbackLook=false;}
    else if(G.state==='playing'&&!G.modal&&!IS_TOUCH&&!suppressUnlock&&!fallbackLook)openModal('pause');});
  document.addEventListener('pointerlockerror',()=>{fallbackLook=true;$('lock-hint').classList.add('hidden');toast('Pointer lock unavailable','Drag with the mouse to look around.',null);});
  document.addEventListener('mousemove',e=>{if(G.state!=='playing'||G.modal)return;
    if(locked){INPUT.lookDX+=e.movementX;INPUT.lookDY+=e.movementY;}
    else if(fallbackLook&&dragLook){INPUT.lookDX+=e.movementX*1.2;INPUT.lookDY+=e.movementY*1.2;
      dragLook.moved+=Math.abs(e.movementX)+Math.abs(e.movementY);if(dragLook.moved>8)INPUT.mine=false;}});
  $('gl').addEventListener('mousedown',e=>{if(G.state!=='playing'||G.modal)return;A.init();A.resume();
    if(!locked&&!IS_TOUCH){if(fallbackLook){if(e.button===0){dragLook={moved:0,t:performance.now()};INPUT.mine=true;}else if(e.button===2)INPUT.place=true;return;}requestLock();return;}
    if(e.button===0)INPUT.mine=true;else if(e.button===2)INPUT.place=true;});
  document.addEventListener('mouseup',e=>{
    if(e.button===0){if(dragLook&&dragLook.moved<8&&performance.now()-dragLook.t<200&&fallbackLook)PL.mineT+=.3;INPUT.mine=false;dragLook=null;}
    if(e.button===2)INPUT.place=false;});
  document.addEventListener('contextmenu',e=>{if(e.target.tagName!=='INPUT')e.preventDefault();});
  document.addEventListener('wheel',e=>{if(G.state==='playing'&&!G.modal){e.preventDefault();selectSlot((INV.sel+(e.deltaY>0?1:-1)+9)%9);}},{passive:false});
  document.addEventListener('keydown',e=>{
    if(e.target&&(e.target.tagName==='INPUT'||e.target.tagName==='SELECT'||e.target.tagName==='TEXTAREA')){if(e.key==='Enter'&&e.target.id==='seed-input')$('btn-enter').click();return;}
    const k=e.code;KEYS[k]=true;
    if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(k))e.preventDefault();
    if(e.repeat)return;
    if(MP.view)return; /* lobby screen owns the keyboard while open (its own handler handles Esc) */
    if(k==='KeyT'&&MP.on&&G.state==='playing'&&!G.modal){e.preventDefault();showMpView(true);const ci=$('mp-chatin');if(ci)ci.focus();return;}
    if(k==='Escape'){if(G.modal)closeModal();else if(G.state==='playing')openModal('pause');return;}
    if(G.modal==='dialogue'&&(k==='KeyF'||k==='Enter'||k==='Space')){advanceDialogue();return;}
    if(G.modal){if(k==='KeyE'&&G.modal==='satchel')closeModal();else if(k==='KeyM'&&G.modal==='map')closeModal();
      else if(k==='KeyF'&&G.modal==='barter')closeModal();else if(/^Digit[1-9]$/.test(k))selectSlot(+k.slice(5)-1);return;}
    if(G.state!=='playing')return;
    switch(k){
      case 'KeyW':INPUT.f=1;break;case 'KeyS':INPUT.b=1;break;case 'KeyA':INPUT.l=1;break;case 'KeyD':INPUT.r=1;break;
      case 'Space':INPUT.jump=true;INPUT.jumpHeld=true;break;
      case 'ShiftLeft':case 'ShiftRight':INPUT.sprint=true;break;
      case 'KeyC':INPUT.sneak=!INPUT.sneak;break;
      case 'KeyQ':if(PL.dashCd<=0&&PL.stam>=25){PL.dashT=.16;PL.dashCd=2;PL.stam-=25;PL.stamDelay=.6;
        let dx=(INPUT.f-INPUT.b)+INPUT.joy.y,dz=(INPUT.r-INPUT.l)+INPUT.joy.x;if(!dx&&!dz)dx=1;
        const sy=Math.sin(PL.yaw),cy=Math.cos(PL.yaw),ml=Math.sqrt(dx*dx+dz*dz);
        PL.vel.x=(-sy*dx+cy*dz)/ml*13;PL.vel.z=(-cy*dx-sy*dz)/ml*13;PL.vel.y*=.3;A.sfx('dash');
        showHint('dash','<b>Q</b> dashes · double-tap <b>Space</b> jumps again · hold <b>Space</b> to glide.',6000);}break;
      case 'KeyE':openModal('satchel');break;
      case 'KeyM':openModal('map');break;
      case 'KeyV':S.third=!S.third;saveSettings();syncSettingsUI();break;
      case 'KeyF':{let best=null,bd=9;for(const n of[WREN,ODO]){if(!n)continue;const dx=n.pos.x-PL.pos.x,dz=n.pos.z-PL.pos.z,d2=dx*dx+dz*dz;if(d2<bd){bd=d2;best=n;}}
        if(best){if(best.kind==='wren')openDialogue(best);else openModal('barter');}}break;
      default:if(/^Digit[1-9]$/.test(k))selectSlot(+k.slice(5)-1);}});
  document.addEventListener('keyup',e=>{KEYS[e.code]=false;
    if(MP.view)return; /* lobby open: ignore key-release game toggles (stays in sync via blur reset) */
    switch(e.code){case 'KeyW':INPUT.f=0;break;case 'KeyS':INPUT.b=0;break;case 'KeyA':INPUT.l=0;break;case 'KeyD':INPUT.r=0;break;
      case 'Space':INPUT.jumpHeld=false;break;case 'ShiftLeft':case 'ShiftRight':INPUT.sprint=false;break;}});
  window.addEventListener('blur',()=>{if(MP.view)showMpView(false);
    for(const k in KEYS)KEYS[k]=false;INPUT.f=INPUT.b=INPUT.l=INPUT.r=0;INPUT.mine=INPUT.place=INPUT.jumpHeld=INPUT.sprint=false;INPUT.jump=false;PL.glide=false;
    if(G.state==='playing'&&!G.modal&&!IS_TOUCH)openModal('pause');});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){saveGame(true);if(G.state==='playing'&&!G.modal)openModal('pause');}});
  window.addEventListener('beforeunload',()=>saveGame(true));
  window.addEventListener('resize',resize3D);
  document.addEventListener('pointerdown',function once(){A.init();A.resume();document.removeEventListener('pointerdown',once);});
  initTouch();}
function initTouch(){if(!IS_TOUCH)return;
  const joy=$('joy-base'),stick=$('joy-stick');let joyId=null;
  function joyMove(e){const r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;
    const m=Math.sqrt(dx*dx+dy*dy),max=40;if(m>max){dx=dx/m*max;dy=dy/m*max;}
    stick.style.transform='translate('+dx+'px,'+dy+'px)';INPUT.joy.x=dx/max;INPUT.joy.y=-dy/max;}
  joy.addEventListener('pointerdown',e=>{e.preventDefault();joyId=e.pointerId;joy.setPointerCapture(joyId);joyMove(e);});
  joy.addEventListener('pointermove',e=>{if(e.pointerId===joyId)joyMove(e);});
  function joyEnd(e){if(e.pointerId!==joyId)return;joyId=null;INPUT.joy.x=INPUT.joy.y=0;stick.style.transform='';}
  joy.addEventListener('pointerup',joyEnd);joy.addEventListener('pointercancel',joyEnd);
  let lookId=null,lx=0,ly=0;const canvas=$('gl');
  canvas.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'||G.state!=='playing'||G.modal)return;if(lookId===null){lookId=e.pointerId;lx=e.clientX;ly=e.clientY;}});
  canvas.addEventListener('pointermove',e=>{if(e.pointerId!==lookId)return;INPUT.lookDX+=(e.clientX-lx)*2.2;INPUT.lookDY+=(e.clientY-ly)*2.2;lx=e.clientX;ly=e.clientY;});
  function lookEnd(e){if(e.pointerId===lookId)lookId=null;}
  canvas.addEventListener('pointerup',lookEnd);canvas.addEventListener('pointercancel',lookEnd);
  function hold(id,on,off){const el=$(id);
    el.addEventListener('pointerdown',e=>{e.preventDefault();el.setPointerCapture(e.pointerId);el.classList.add('held');on(e);});
    const end=e=>{el.classList.remove('held');off&&off(e);};el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);}
  hold('t-jump',()=>{INPUT.jump=true;INPUT.jumpHeld=true;},()=>INPUT.jumpHeld=false);
  hold('t-mine',()=>INPUT.mine=true,()=>INPUT.mine=false);
  hold('t-place',()=>INPUT.place=true,()=>INPUT.place=false);
  hold('t-dash',()=>document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyQ'})));
  $('t-sprint').addEventListener('pointerdown',e=>{e.preventDefault();INPUT.sprint=!INPUT.sprint;$('t-sprint').classList.toggle('held',INPUT.sprint);});
  hold('t-bag',()=>{if(G.modal==='satchel')closeModal();else openModal('satchel');});
  hold('t-map',()=>{if(G.modal==='map')closeModal();else openModal('map');});
  hold('t-talk',()=>{if(G.modal==='dialogue')advanceDialogue();else document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyF'}));});}

/* ---------------- UI wiring ---------------- */
function initUI(){initMpGuards();
  const te=$('title-embers');
  for(let i=0;i<14;i++){const s=document.createElement('i');s.style.left=(4+rnd()*92)+'%';s.style.setProperty('--sway',(rnd()*120-60)+'px');
    s.style.animationDuration=(6+rnd()*8)+'s';s.style.animationDelay=(rnd()*9)+'s';s.style.width=s.style.height=(3+rnd()*4)+'px';te.appendChild(s);}
  $('seed-input').value=randomSeed();
  $('btn-dice').addEventListener('click',()=>{$('seed-input').value=randomSeed();A.sfxThrottled('ui');});
  $('btn-enter').addEventListener('click',()=>{if(G.state!=='title')return;A.init();A.resume();enterWorld(false);});
  $('btn-continue').addEventListener('click',()=>{if(G.state!=='title'||!readSave())return;A.init();A.resume();enterWorld(true);});
  const ab=$('btn-audio');ab.classList.remove('hidden');ab.classList.toggle('muted',S.muted);
  ab.addEventListener('click',()=>{A.init();A.resume();S.muted=!S.muted;ab.classList.toggle('muted',S.muted);A.setVol();saveSettings();});
  $('btn-resume').addEventListener('click',()=>closeModal());
  $('btn-resume-x').addEventListener('click',()=>closeModal());
  $('btn-pause-hud').addEventListener('click',()=>{if(G.state==='playing')openModal('pause');});
  $('btn-pause-map').addEventListener('click',()=>{closeModal(true);openModal('map');});
  $('btn-save').addEventListener('click',()=>saveGame(false));
  $('btn-quit').addEventListener('click',quitToTitle);
  const bindRange=(id,vid,fn)=>$(id).addEventListener('input',e=>{const v=+e.target.value;if(vid)$(vid).textContent=v;fn(v);saveSettings();});
  bindRange('set-render','set-render-v',v=>{S.render=clamp(v|0,2,7);W.radius=S.render;streamWorld();});
  bindRange('set-fov','set-fov-v',v=>S.fov=v);
  bindRange('set-sens','set-sens-v',v=>S.sens=v);
  bindRange('set-vol','set-vol-v',v=>{S.vol=v;A.setVol();});
  $('set-quality').addEventListener('change',e=>{S.quality=+e.target.value;applyQuality();saveSettings();});
  $('set-diff').addEventListener('change',e=>{S.diff=+e.target.value;saveSettings();});
  $('set-invert').addEventListener('change',e=>{S.invert=e.target.checked;saveSettings();});
  $('set-bob').addEventListener('change',e=>{S.bob=e.target.checked;saveSettings();});
  $('set-third').addEventListener('change',e=>{S.third=e.target.checked;saveSettings();});
  $('btn-close-satchel').addEventListener('click',()=>closeModal());
  $('btn-barter-close').addEventListener('click',()=>closeModal());
  $('btn-minimap').addEventListener('click',()=>{G.minimap=!G.minimap;$('btn-minimap').classList.toggle('on',G.minimap);
    $('btn-minimap').textContent=G.minimap?'MAP ON':'MAP OFF';$('minimap-wrap').style.display=G.minimap?'':'none';A.sfxThrottled('ui');});
  $('btn-map-close').addEventListener('click',()=>closeModal());
  $('btn-zoom-in').addEventListener('click',()=>{MAP.span=clamp(MAP.span/1.3,60,900);MAP.needs=true;A.sfxThrottled('ui');});
  $('btn-zoom-out').addEventListener('click',()=>{MAP.span=clamp(MAP.span*1.3,60,900);MAP.needs=true;A.sfxThrottled('ui');});
  $('btn-map-home').addEventListener('click',()=>{MAP.cx=0;MAP.cz=0;MAP.needs=true;A.sfxThrottled('ui');});
  const mw=$('map-wrap');
  mw.addEventListener('pointerdown',e=>{mw.setPointerCapture(e.pointerId);MAP.drag={x:e.clientX,y:e.clientY,cx:MAP.cx,cz:MAP.cz,moved:0};});
  mw.addEventListener('pointermove',e=>{if(!MAP.drag)return;const r=mw.getBoundingClientRect(),asp=r.width/r.height,dx=e.clientX-MAP.drag.x,dy=e.clientY-MAP.drag.y;
    MAP.drag.moved+=Math.abs(dx)+Math.abs(dy);MAP.cx=MAP.drag.cx-dx/r.width*MAP.span*asp;MAP.cz=MAP.drag.cz-dy/r.height*MAP.span;MAP.needs=true;});
  mw.addEventListener('pointerup',e=>{if(MAP.drag&&MAP.drag.moved<6){const r=mw.getBoundingClientRect(),asp=r.width/r.height;
    MAP.cx=MAP.drag.cx+(e.clientX-r.left-r.width/2)/r.width*MAP.span*asp;MAP.cz=MAP.drag.cz+(e.clientY-r.top-r.height/2)/r.height*MAP.span;MAP.needs=true;}MAP.drag=null;});
  mw.addEventListener('pointercancel',()=>MAP.drag=null);
  mw.addEventListener('wheel',e=>{e.preventDefault();MAP.span=clamp(MAP.span*(e.deltaY>0?1.15:1/1.15),60,900);MAP.needs=true;},{passive:false});
  $('dialogue').addEventListener('click',advanceDialogue);
  $('btn-respawn').addEventListener('click',respawn);
  $('btn-death-quit').addEventListener('click',quitToTitle);
  $('btn-keep').addEventListener('click',()=>{$('screen-win').classList.add('hidden');G.state='playing';$('hud').classList.remove('hidden');
    if(IS_TOUCH)$('touch-ui').classList.remove('hidden');else requestLock();toast('The open wilds','The beacon burns gold. Keep walking.',ART.urls[112]);});
  $('btn-newworld').addEventListener('click',()=>{$('screen-win').classList.add('hidden');quitToTitle();$('seed-input').value=randomSeed();});
  document.addEventListener('pointermove',e=>{const cg=$('carry');if(!cg.classList.contains('hidden')){cg.style.left=e.clientX+'px';cg.style.top=(e.clientY-14)+'px';}});
  updateTitleUI();}

/* ---------------- main loop ---------------- */
let lastT=performance.now(),acc=0,fpsEMA=60,hudT=0,saveT=0,perfT=0,cineT=0;
const STEP=1/60;
function frame(now){requestAnimationFrame(frame);
  const dt=clamp((now-lastT)/1000,0,.1);lastT=now;fpsEMA=lerp(fpsEMA,1/Math.max(dt,1e-4),.06);
  const simActive=G.state==='playing'&&!G.modal;
  streamWorld();processQueues(G.state==='loading'?10:simActive?4:6);
  if(G.state==='loading'){const pct=clamp(G.loadDone/Math.max(1,G.loadTotal),0,1);
    $('load-bar').style.width=(pct*100)+'%';$('load-pct').textContent=Math.round(pct*100)+'%';drawLoadFlame(now);
    if(!W.genQ.length&&!W.meshQ.size&&G.loadingCB){const cb=G.loadingCB;G.loadingCB=null;cb();}}
  if(G.state==='title'){cineT+=dt*.05;const c=W.pos.camp;
    R.camera.position.set(c.x+Math.cos(cineT)*13,c.y+7+Math.sin(cineT*.47)*1.5,c.z+Math.sin(cineT)*13);
    R.camera.lookAt(c.x+1,c.y+1.5,c.z);
    R.viewmodel.visible=false;R.playerModel.visible=false;R.highlight.visible=false;R.crack.visible=false;
    PL.pos.x=c.x+2.5;PL.pos.y=c.y+1;PL.pos.z=c.z-1.5;
    updateTime(dt*.25);const fire=updateLightPool(dt);
    A.update(dt,{night:isNight(),glide:false,boss:false,fire,playing:false});
    pUpdate(dt);applySky();R.renderer.render(R.scene,R.camera);return;} /* NPCs are hidden on the title screen — skip their AI entirely */
  if(simActive){G.playtime+=dt;acc+=dt;let steps=0;
    while(acc>=STEP&&steps<5){physStep(STEP);acc-=STEP;steps++;}if(steps===5)acc=0;
    updateTime(dt);updateEnts(dt);updateDrops(dt);spawnManager(dt);
    const fire=updateLightPool(dt);A.update(dt,{night:isNight(),glide:PL.glide,boss:!!BOSS,fire,playing:true});pUpdate(dt);
    saveT+=dt;if(saveT>25){saveT=0;saveGame(true);}
    if(fpsEMA<28){G.lowFpsT+=dt;if(G.lowFpsT>6&&S.quality>0&&G.autoQual<2){G.autoQual++;G.lowFpsT=0;S.quality--;applyQuality();syncSettingsUI();saveSettings();
      toast('Performance guard','Quality lowered to keep things smooth. Adjust it in Pause.',null);}}else G.lowFpsT=Math.max(0,G.lowFpsT-dt);
    hudT-=dt;perfT-=dt;if(MP.on){mpPublish(now);mpUpdatePeers(dt);}
    if(perfT<=0){perfT=.5;$('stamina-fill').style.width=PL.stam+'%';$('dash-pip').classList.toggle('ready',PL.dashCd<=0);$('dash-fill').style.height=((1-PL.dashCd/2)*100)+'%';}
    $('lowhp').style.opacity=PL.hp<=6?.35+Math.sin(now*.006)*.18:0;
    if(perfT<=0){$('fps').textContent=Math.round(fpsEMA);$('coords').textContent=Math.floor(PL.pos.x)+', '+Math.floor(PL.pos.z);
      $('day-num').textContent='Day '+G.day;const t=G.t;$('time-label').textContent=t<.04?'Dawn':t<.2?'Morning':t<.3?'Midday':t<.46?'Afternoon':t<.54?'Dusk':'Night';}
    if(hudT<=0){hudT=.25;drawMinimap();drawClock();mpUpdatePeersUI();drawCompass();if(G.modal==='map')for(const b of $('map-ways').children)b._upd&&b._upd();}
  }else{A.update(dt,{night:isNight(),glide:false,boss:!!BOSS,fire:false,playing:false});
    if(G.modal==='dialogue')updateDialogue(dt);pUpdate(dt*.3);}
  if(G.modal==='map')drawWorldMap();
  if(G.state==='playing'||G.state==='dead'||G.state==='win')updateCamera(dt);
  applySky();R.renderer.render(R.scene,R.camera);}
function drawLoadFlame(now){const x=$('load-flame').getContext('2d');x.clearRect(0,0,16,16);const t=now*.008;
  for(let j=0;j<10;j++){const w=3+Math.sin(t+j*.8)*1.5+(10-j)*.4;
    for(let i=0;i<Math.ceil(w);i++){const fx=8-w/2+i,fy=13-j,heat=j/10;
      x.fillStyle=heat>.7?'#fff2d4':heat>.4?'#ffd166':heat>.15?'#ff7a29':'#a83a16';
      if(Math.sin(t*1.7+i*3+j*5)>-.7)x.fillRect(Math.round(fx),fy,1,1);}}
  x.fillStyle='#5e3e22';x.fillRect(4,14,8,2);}


/* ================= multiplayer (same-origin rooms via BroadcastChannel) ================= */
/* MP lives on its own: state, transport and UI are namespaced here so the game core only
   talks to it through mpJoin/mpLeave/mpPublish/mpUpdatePeers/mpBroadcastBlock/mpFX. */
const MP={on:false,rid:null,pid:null,name:'wanderer',ch:null,peers:new Map(),lastPub:0,lastChat:0,rcv:{n:0,t:0},blk:{n:0,t:0},chat:[],view:false,joinArmed:false};
const MP_TTL=9000,MP_MAXPEERS=8,MP_RATE=40,MP_CHAT_CD=700;
const MP_SND=new Set(['break','place','torch']); /* only these remote fx sounds are allowed */
(function(){let s='';for(let i=0;i<16;i++)s+='abcdefghijklmnopqrstuvwxyz0123456789'[irnd(36)];MP.pid=s;})();
function mpColor(name){let h=0;for(let i=0;i<name.length;i++)h=Math.imul(31,h+name.charCodeAt(i))|0;return 'hsl('+((h>>>1)%360)+' 78% 62%)';}
function mpSafeName(s){return String(s==null?'':s).replace(/[^\w \-.'!@?]/g,'').trim().slice(0,16)||'wanderer';}
function mpSafeChat(s){return String(s==null?'':s).replace(/[^\x20-\x7e]/g,' ').trim().slice(0,96);}
function mpNewKey(){const b=new Uint8Array(8);try{crypto.getRandomValues(b);}catch(e){for(let i=0;i<8;i++)b[i]=irnd(256);}
  const A='ABCDEFGHJKMNPQRSTUVWXYZ23456789';let k='';for(let i=0;i<8;i++)k+=A[b[i]%A.length];return 'EMBER-'+k.slice(0,4)+'-'+k.slice(4);}
function mpMakeModel(colorHex){const g=new THREE.Group();
  const legL=new THREE.Group(),legR=new THREE.Group();legL.position.set(-.13,.78,0);legR.position.set(.13,.78,0);
  vox(legL,.2,.72,.22,0,-.36,0,0x2f343d);vox(legR,.2,.72,.22,0,-.36,0,0x2f343d);g.add(legL);g.add(legR);
  vox(g,.5,.62,.3,0,1.1,0,colorHex);
  const armL=new THREE.Group(),armR=new THREE.Group();armL.position.set(-.34,1.36,0);armR.position.set(.34,1.36,0);
  vox(armL,.16,.56,.18,0,-.26,0,0x8a4a26);vox(armR,.16,.56,.18,0,-.26,0,0x8a4a26);g.add(armL);g.add(armR);
  const head=new THREE.Group();head.position.set(0,1.62,0);
  vox(head,.4,.4,.4,0,.1,0,0xe8b88a);vox(head,.44,.18,.44,0,.26,0,0x5e3e22);g.add(head);
  g.userData={legL,legR,armL,armR,head};return g;}
function mpMakeLabel(text,colorCss){const c=mkC(160,40),x=c.getContext('2d');x.font='bold 24px sans-serif';
  const w=Math.min(150,x.measureText(text).width+16);x.fillStyle='rgba(8,12,18,.72)';
  if(x.roundRect){x.beginPath();x.roundRect((160-w)/2,4,w,30,7);x.fill();x.strokeStyle=colorCss;x.lineWidth=2;x.stroke();}
  else{x.fillRect((160-w)/2,4,w,30);}
  x.fillStyle='#ece5d3';x.textAlign='center';x.textBaseline='middle';x.fillText(text,80,20,148);
  const tex=new THREE.CanvasTexture(c);if('colorSpace'in tex)tex.colorSpace=THREE.SRGBColorSpace;
  const spr=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:false,fog:false}));spr.scale.set(1.6,.4,1);return spr;}
function mpFreePeer(p){if(p.group){R.scene.remove(p.group);p.group.traverse(o=>{if(o.material)o.material.dispose();});}
  if(p.label&&p.label.material){p.label.material.map=null;p.label.material.dispose();}
  if(p.tex)p.tex.dispose();
  p.group=null;p.label=null;p.tex=null;}
function mpRemovePeer(id){const p=MP.peers.get(id);if(!p)return;MP.peers.delete(id);mpFreePeer(p);syncMpCount();}
function mpLeave(silent){if(!MP.on)return;try{MP.ch.postMessage({t:'bye',from:MP.pid});MP.ch.close();}catch(e){}
  MP.on=false;MP.rid=null;MP.ch=null;MP.joinArmed=false;for(const id of[...MP.peers.keys()])mpRemovePeer(id);MP.chat.length=0;renderMpChat();
  if(!silent)toast('Multiplayer off','You left the room.',ART.urls[16]);syncMpUI();}
function mpJoin(key){key=String(key==null?'':key).trim().toUpperCase().replace(/[^A-Z0-9\-]/g,'').slice(0,32);
  if(!/^[A-Z0-9][A-Z0-9\-]{2,31}$/.test(key)){toast('Invalid room key','Use letters, digits and dashes (3-32 chars).',null);return false;}
  if(!window.BroadcastChannel){toast('Unsupported','This browser has no channel support for rooms.',null);return false;}
  mpLeave(true);
  try{MP.ch=new BroadcastChannel('emberfall.room.v1.'+key);}catch(e){toast('Unsupported','Could not open the room channel.',null);return false;}
  MP.rid=key;MP.on=true;
  MP.ch.onmessage=ev=>{const d=ev.data;if(!d||typeof d!=='object'||typeof d.from!=='string'||d.from===MP.pid)return;
    const now=performance.now();if(now-MP.rcv.t>1000){MP.rcv.t=now;MP.rcv.n=0;}
    if(++MP.rcv.n>MP_RATE){try{MP.ch.close();}catch(e){}MP.on=false;MP.rid=null;MP.ch=null;
      for(const id of[...MP.peers.keys()])mpRemovePeer(id);
      toast('Room closed','Message flood detected — you were disconnected.',null);syncMpUI();return;}
    mpHandle(d);};
  MP.ch.postMessage({t:'hello',from:MP.pid,nm:MP.name,seed:(G.state==='playing'||G.state==='dead'||G.state==='win')?G.seedText:($('seed-input').value.trim().slice(0,24)||'')});
  if(G.state!=='playing')MP.joinArmed=true;
  mpLog(MP.name,'joined the room · seed '+((G.state==='playing'||G.state==='dead'||G.state==='win')?G.seedText:($('seed-input').value.trim().slice(0,24)||'—')));
  toast('Joined room '+key,G.state==='playing'?'Press T to chat with the room.':'Set the matching seed, then Enter the World.',ART.urls[105]);syncMpUI();return true;}
function mpHandle(d){switch(d.t){
  case 'hello':{const inWorld=G.state==='playing'||G.state==='dead'||G.state==='win';
    const seedIn=inWorld?G.seedText:(MP.rid?($('seed-input').value.trim().slice(0,24)||''):'');
    if(seedIn&&typeof d.seed==='string'&&d.seed&&d.seed!==seedIn){MP.ch.postMessage({t:'reject',from:MP.pid,to:d.from});return;}
    mpLog(mpSafeName(d.nm),'joined the room'+(d.seed?' · seed '+String(d.seed).slice(0,24):''));
    mpTouch(d.from,d.nm);const sel=INV.slots[INV.sel];
    MP.ch.postMessage({t:'state',from:MP.pid,nm:MP.name,seed:G.seedText,
      p:[PL.pos.x,PL.pos.y,PL.pos.z,PL.yaw],inv:sel?sel.id:0});break;}
  case 'reject':{if(d.to===MP.pid){try{MP.ch.close();}catch(e){}MP.on=false;MP.rid=null;MP.ch=null;
      for(const id of[...MP.peers.keys()])mpRemovePeer(id);
      toast('Different worlds','That room runs another seed — enter a world with the same seed first.',null);syncMpUI();}break;}
  case 'state':case 'pos':{const p=mpTouch(d.from,d.nm);if(!p)return;
    const a=d.p;if(Array.isArray(a)&&a.length>=4&&a.every(v=>typeof v==='number'&&isFinite(v)&&Math.abs(v)<1e6)){p.tx=a[0];p.ty=a[1];p.tz=a[2];p.tyaw=a[3];}
    if(typeof d.inv==='number'&&d.inv>=0&&d.inv<B.length)p.item=d.inv|0;break;}
  case 'bye':{const p=MP.peers.get(d.from);mpLog(p?p.nm:'explorer','left the room');mpRemovePeer(d.from);break;}
  case 'block':{if(!Array.isArray(d.b)||d.b.length!==4||!d.b.every(v=>typeof v==='number'&&isFinite(v)))return;
    const[x,y,z,id]=d.b.map(v=>v|0);
    if(y<1||y>=H||id<0||id>=B.length||Math.abs(x)>1e6||Math.abs(z)>1e6)return;
    /* Only accept edits near the peer's own avatar — not the local player's position.
       (A peer standing anywhere in the room can still edit there, which is intended.) */
    const p=MP.peers.get(d.from);const rx=p?p.tx:PL.pos.x,rz=p?p.tz:PL.pos.z;
    if(Math.abs(x-rx)>24||Math.abs(z-rz)>24)return;
    /* Flood guard: cap world edits at 12/s per room or a spamming tab could remesh chunks nonstop. */
    const bn=performance.now();if(bn-MP.blk.t>1000){MP.blk.t=bn;MP.blk.n=0;}
    if(++MP.blk.n>12)return;
    setBlock(x,y,z,id,false,true);break;}
  case 'drop':{if(!Array.isArray(d.d)||d.d.length!==5||!d.d.every(v=>typeof v==='number'&&isFinite(v)))return;
    const[x,y,z,id,n]=d.d;
    if(id<=0||id>=ITEMS.length||n<1||n>99||Math.abs(x-PL.pos.x)>96||Math.abs(z-PL.pos.z)>96||y<0||y>H)return;
    spawnDrop(x,y,z,id,n);break;}
  case 'fx':{if(!Array.isArray(d.f)||d.f.length!==6||!d.f.every(v=>typeof v==='number'&&isFinite(v)))return;
    if(Math.abs(d.f[0]-PL.pos.x)>96||Math.abs(d.f[2]-PL.pos.z)>96)return;
    const[x,y,z,r,g,b]=d.f;pBurst(x,y,z,[clamp(r,0,1),clamp(g,0,1),clamp(b,0,1)],4,2.5,.08);
    /* Remote sounds are untrusted input: whitelist + per-type throttle + quiet gain, so a
       spamming tab can't flood the WebAudio graph or blast the player's ears. */
    if(MP_SND.has(d.s))A.sfxThrottled(d.s);break;}
  case 'chat':{const txt=mpSafeChat(d.m);if(!txt)return;const nm=mpSafeName(d.nm);
    mpLog(nm,txt);renderMpChat();
    const p=MP.peers.get(d.from);if(p&&p.label)p.label.material.opacity=1;break;}}}
function mpTouch(id,nm){if(typeof id!=='string'||!/^[a-z0-9]{1,24}$/.test(id))return null;
  let p=MP.peers.get(id);if(!p){if(MP.peers.size>=MP_MAXPEERS)return null;
    nm=mpSafeName(nm);const col=new THREE.Color(mpColor(nm));
    p={id,nm,tx:PL.pos.x,ty:PL.pos.y,tz:PL.pos.z,gy:null,tyaw:0,item:0,_tile:-1,last:performance.now(),group:null,label:null,tex:null};
    p.group=mpMakeModel(col.getHex());p.tex=p.group.userData.head.children[0].material.map;
    p.label=mpMakeLabel(nm,mpColor(nm));p.label.position.y=2.35;p.group.add(p.label);p.group.visible=false;
    const y=groundTop(PL.pos.x,PL.pos.z)+.1;p.group.position.set(PL.pos.x,y,PL.pos.z);p.gy=y;
    R.scene.add(p.group);MP.peers.set(id,p);syncMpCount();}
  p.last=performance.now();return p;}
function mpPublish(now){if(!MP.on||G.state!=='playing')return;
  if(now-MP.lastPub>=100){MP.lastPub=now;const sel=INV.slots[INV.sel];
    MP.ch.postMessage({t:'pos',from:MP.pid,nm:MP.name,p:[PL.pos.x,PL.pos.y,PL.pos.z,PL.yaw],inv:sel?sel.id:0});}}
function mpSendChat(raw){if(!MP.on)return false;
  const now=performance.now();if(now-MP.lastChat<MP_CHAT_CD){flashHint('Slow down — chat is on cooldown.');return false;}
  MP.lastChat=now;const txt=mpSafeChat(raw);if(!txt)return false;
  try{MP.ch.postMessage({t:'chat',from:MP.pid,nm:MP.name,m:txt});}catch(e){return false;}
  mpLog(MP.name,txt);renderMpChat();A.sfxThrottled('ui');return true;}
function mpBroadcastBlock(x,y,z,id){if(!MP.on)return;try{MP.ch.postMessage({t:'block',from:MP.pid,b:[x,y,z,id]});}catch(e){}}
function mpFX(x,y,z,col,sound,snd){if(!MP.on)return;
  try{MP.ch.postMessage({t:'fx',from:MP.pid,f:[x,y,z,+col[0]||0,+col[1]||0,+col[2]||0],s:snd?sound:null});}catch(e){}}
/* Global guards that must exist even before initMP() runs (it's defined later in this file):
   hide the floating ROOM chip while the lobby screen owns the view, and release pointer lock
   deterministically when the lobby opens over a live game. */
function initMpGuards(){
  const st=document.getElementById('mp-hud');if(st&&MP.view)st.style.visibility='hidden';
  window.addEventListener('emberfall-mpview',e=>{if(st)st.style.visibility=e.detail?'hidden':'';});}
function mpUpdatePeers(dt){const now=performance.now();
  for(const[id,p]of[...MP.peers]){if(now-p.last>MP_TTL){mpRemovePeer(id);continue;}
    const g=p.group;if(!g)continue;
    const dx=p.tx-g.position.x,dz=p.tz-g.position.z,d2=dx*dx+dz*dz;
    const near=d2<8100;g.visible=near;
    if(!near){if(d2>25600){g.position.set(p.tx,isFinite(p.ty)?p.ty:g.position.y,p.tz);g.rotation.y=p.tyaw;}continue;}
    const k=Math.min(1,dt*10);g.position.x+=dx*k;g.position.z+=dz*k;
    if(typeof p.ty==='number'&&isFinite(p.ty)){if(p.gy==null)p.gy=g.position.y;p.gy+=(p.ty-p.gy)*k;g.position.y=p.gy;}
    const da=((p.tyaw-g.rotation.y+Math.PI)%TAU+TAU)%TAU-Math.PI;g.rotation.y+=da*Math.min(1,dt*12);
    const mv=Math.sqrt(dx*dx+dz*dz),sw=Math.sin(now*.006+id.charCodeAt(0))*clamp(mv*.3,0,.6),u=g.userData;
    u.legL.rotation.x=sw;u.legR.rotation.x=-sw;u.armL.rotation.x=-sw*.7;
    if(p.item&&p.tex){const bk=B[p.item],want=bk&&bk.t?bk.t[0]:-1;
      if(want>0&&ART.tiles[want]&&p._tile!==want){p._tile=want;p.tex.image=ART.tiles[want];p.tex.needsUpdate=true;}}
    if(p.label)p.label.material.opacity=Math.max(0,p.label.material.opacity-dt*.15);}}
function syncMpCount(){const c=$('mp-count');if(!c)return;
  c.textContent=MP.on?(MP.peers.size+' explorer'+(MP.peers.size===1?'':'s')+' in room'):'not connected';}
function mpUpdatePeersUI(){const L=$('mp-list');if(!L)return;
  if(!MP.on){L.innerHTML='<div class="mp-note">Join or create a room to see who is exploring.</div>';syncMpCount();return;}
  let html='';for(const p of MP.peers.values()){const dd=Math.hypot(p.tx-PL.pos.x,p.tz-PL.pos.z)|0;
    html+='<div class="mp-p"><span class="mp-dot" style="background:'+mpColor(p.nm)+'"></span><span class="mp-nm">'+p.nm+'</span><span class="mp-d">'+dd+'m</span></div>';}
  L.innerHTML=html||'<div class="mp-note">No one connected yet — share the room key.</div>';
  syncMpCount();}
function mpLog(nm,txt){nm=mpSafeName(nm);txt=mpSafeChat(txt);if(!txt)return;
  MP.chat.push({nm,txt,c:mpColor(nm)});if(MP.chat.length>60)MP.chat.shift();
  const log=$('mp-chatlog');if(!log)return;
  const d=document.createElement('div');d.className='cmsg';
  const b=document.createElement('b');b.style.color=mpColor(nm);b.textContent=nm+':';d.appendChild(b);
  d.appendChild(document.createTextNode(txt));log.appendChild(d);
  while(log.children.length>60)log.removeChild(log.firstChild);
  log.scrollTop=log.scrollHeight;renderMpChat();}
function renderMpChat(){const f=$('pickup-feed');if(!f)return;
  for(const el of[...f.querySelectorAll('.mpmsg')])el.remove();
  const recent=MP.chat.slice(-4);
  for(const c of recent){const d=document.createElement('div');d.className='pickup mpmsg';
    const b=document.createElement('b');b.style.color=c.c;b.textContent=c.nm+': ';d.appendChild(b);
    d.appendChild(document.createTextNode(c.txt));f.appendChild(d);}}
function syncMpUI(){const joined=MP.on,inGame=G.state==='playing';
  const bm=$('btn-mp');if(bm){bm.textContent=joined?'LEAVE ROOM':'ROOM';bm.classList.toggle('on',joined);}
  $('mp-leave').classList.toggle('hidden',!joined);$('mp-keyrow').classList.toggle('hidden',!joined);
  $('mp-enterworld').classList.toggle('hidden',!(joined&&G.state==='title'));
  $('mp-tiphint').classList.toggle('hidden',!inGame);
  if(joined)$('mp-keyval').textContent=MP.rid;
  const mm=$('multi-meta');if(mm)mm.textContent=joined?'in room '+MP.rid:'play with others · same browser';
  const st=$('mp-status');if(st)st.textContent=!window.BroadcastChannel?
    'This browser has no channel support, so rooms are unavailable.':(joined?
      ('Connected to '+MP.rid+'. Open this page in another tab or window on this machine, join with the same key and the same world seed.'):
      'Rooms run over a same-origin channel: everyone joining must open this page in another tab/window of this browser and use the same room key and world seed.');
  const log=$('mp-chatlog');if(log&&!log.children.length)log.innerHTML='<div class="cempty">No messages yet.</div>';
  syncMpCount();mpUpdatePeersUI();}
function showMpView(show){MP.view=show==null?!MP.view:!!show;
  try{window.dispatchEvent(new CustomEvent('emberfall-mpview',{detail:MP.view}));}catch(e){}
  const sc=$('screen-mp');if(!sc)return;
  if(MP.view){if(G.modal)closeModal(true);
    if(G.state==='playing'){exitLock();$('hud').classList.add('hidden');if(IS_TOUCH)$('touch-ui').classList.add('hidden');}
    sc.classList.remove('hidden');
    $('mp-name').value=MP.name;$('mp-room').value=MP.rid||$('mp-room').value;
    syncMpUI();A.sfxThrottled('ui');}
  else{sc.classList.add('hidden');
    if(G.state==='playing'){$('hud').classList.remove('hidden');if(IS_TOUCH)$('touch-ui').classList.remove('hidden');else requestLock();}
    A.sfxThrottled('ui');}}
function initMP(){try{MP.name=mpSafeName(localStorage.getItem('emberfall.mp.name'));}catch(e){}
  $('btn-multi').addEventListener('click',()=>{A.init();A.resume();showMpView(true);});
  $('btn-mp').addEventListener('click',()=>{if(MP.on){mpLeave();return;}showMpView(true);});
  $('mp-close').addEventListener('click',()=>showMpView(false));
  $('mp-new').addEventListener('click',()=>{$('mp-room').value=mpNewKey();A.sfxThrottled('ui');});
  $('mp-join').addEventListener('click',()=>{MP.name=mpSafeName($('mp-name').value);
    try{localStorage.setItem('emberfall.mp.name',MP.name);}catch(e){}
    if(mpJoin($('mp-room').value)&&G.state!=='playing')$('seed-input').focus();});
  $('mp-enterworld').addEventListener('click',()=>{if(G.state!=='title')return;
    A.init();A.resume();showMpView(false);enterWorld(false);});
  $('mp-leave').addEventListener('click',()=>mpLeave());
  $('mp-copy').addEventListener('click',async()=>{if(!MP.rid)return;
    try{await navigator.clipboard.writeText(MP.rid);toast('Copied','Room key on your clipboard.',null);}
    catch(e){toast('Copy blocked','Select the key text and copy manually.',null);}});
  $('mp-chatform').addEventListener('submit',e=>{e.preventDefault();
    const inp=$('mp-chatin');if(mpSendChat(inp.value)){inp.value='';}inp.focus();});
  document.addEventListener('keydown',e=>{if(!MP.view)return;
    if(e.key==='Escape'){e.preventDefault();showMpView(false);}});
  window.addEventListener('pagehide',()=>{if(MP.on)try{MP.ch.postMessage({t:'bye',from:MP.pid});}catch(e){}});
  syncMpUI();}

/* ---------------- boot ---------------- */
function boot(){
  if(!window.THREE)throw new Error('THREE missing after load');
  THREE=window.THREE;
  UNITBOX=new THREE.BoxGeometry(1,1,1);
  FLASHMAT=new THREE.MeshBasicMaterial({color:0xffffff});
  _pc=new THREE.Color(1,1,1);
  loadSettings();buildArt();
  /* Fail loudly (visible message) instead of a blank/transparent world if art gen breaks */
  if(!ART.atlas||!ART.tiles.length||ART.tiles.length<TILE_COUNT){showError('Texture atlas failed to build ('+ART.tiles.length+'/'+TILE_COUNT+' tiles). Reload the page.');return;}
  init3D();initParticles();initUI();initInput();initMP();setupHudCanvases();
  W.radius=S.render;
  const sv=readSave();
  resetWorld(sv?sv.seedText:($('seed-input').value||randomSeed()));
  $('seed-input').value=G.seedText;
  renderStats();renderHotbar();objHUD();
  window.__emberBooted=true;
  initialLoad(()=>{G.state='title';$('screen-loading').classList.add('hidden');$('screen-title').classList.remove('hidden');updateTitleUI();});
  requestAnimationFrame(frame);}
window.__EMBER_BOOT__=boot;


'use strict';
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const rnd=Math.random;
const irnd=n=>Math.floor(rnd()*n);
const TAU=Math.PI*2;
let THREE=null,UNITBOX=null,FLASHMAT=null,_pc=null;
function showError(m){window.__emberFail(m);}
function xmur3(str){let h=1779033703^str.length;for(let i=0;i<str.length;i++){h=Math.imul(h^str.charCodeAt(i),3432918353);h=h<<13|h>>>19;}return function(){h=Math.imul(h^(h>>>16),2246822507);h=Math.imul(h^(h>>>13),3266489909);return (h^=h>>>16)>>>0;};}
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function fmtTime(s){s=Math.floor(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?h+':'+String(m).padStart(2,'0'):m+':'+String(s%60).padStart(2,'0');}

const H=64,SEA=21,CS=16,DAY_LEN=480;
const G={state:'boot',modal:null,seed:1,seedText:'',day:1,t:.06,playtime:0,objIdx:0,counters:{},flags:{},stats:{mined:0,placed:0,felled:0,dist:0},hints:{},minimap:true,bossSpawned:false,autoQual:0,lowFpsT:0,played:false,loadingCB:null,loadTotal:1,loadDone:0};
const S={render:5,quality:2,fov:78,sens:100,vol:70,invert:false,bob:true,third:false,diff:1,muted:false};
const IS_TOUCH=window.matchMedia?matchMedia('(pointer:coarse)').matches:('ontouchstart'in window);
function loadSettings(){try{const raw=localStorage.getItem('emberfall.settings.v2');if(raw){const o=JSON.parse(raw);
  S.render=clamp(o.render|0||5,2,7);S.quality=clamp(o.quality==null?2:o.quality|0,0,2);S.fov=clamp(o.fov|0||78,60,100);
  S.sens=clamp(o.sens|0||100,30,200);S.vol=clamp(o.vol==null?70:o.vol|0,0,100);S.diff=clamp(o.diff==null?1:o.diff|0,0,2);
  S.invert=!!o.invert;S.bob=o.bob!==false;S.third=!!o.third;S.muted=!!o.muted;}}catch(e){}
  if(IS_TOUCH){S.render=Math.min(S.render,3);S.quality=Math.min(S.quality,1);}}
function saveSettings(){try{localStorage.setItem('emberfall.settings.v2',JSON.stringify(S));}catch(e){}}

const B=[];
/* Tile atlas index (must match buildArt() tile order):
   0 grass top · 1 grass side · 2 dirt · 3 stone · 4 sand · 5 sandstone · 6 snow top · 7 snowy side
   8 log side · 9 log top · 10 leaves · 11 planks · 12 water · 13 coal ore · 14 iron ore · 15 ember ore
   16 bedrock · 17 torch · 18 campfire top · 19 campfire side · 20 runestone · 21 beacon top
   22 cactus side · 23 cactus top · 24 ice · 25 wild grass · 26 berry bush · 27 emberlamp
   t = [topTile, sideTile, bottomTile]; every entry is clamped to the real tile count in defB. */
const TILE_COUNT=28;
function defB(id,o){const b=B[id]=Object.assign({n:'?',t:[0,0,0],solid:true,trans:false,cross:false,box:null,hard:1,tier:0,drop:null,light:0,emis:0,tint:false},o);
  const t=b.t;for(let i=0;i<3;i++){const v=t[i]|0;t[i]=(v>=0&&v<TILE_COUNT)?v:0;}}
defB(0,{n:'Air',solid:false,trans:true,hard:-1});
defB(1,{n:'Grass',t:[0,1,2],hard:.55,drop:[[2,1]],tint:true});
defB(2,{n:'Dirt',t:[2,2,2],hard:.45,drop:[[2,1]]});
defB(3,{n:'Stone',t:[3,3,3],hard:1.7,tier:1,drop:[[3,1]]});
defB(4,{n:'Sand',t:[4,4,4],hard:.4,drop:[[4,1]]});
defB(5,{n:'Sandstone',t:[5,5,5],hard:1.3,tier:0,drop:[[5,1]]});
defB(6,{n:'Snowy Grass',t:[6,7,2],hard:.5,drop:[[6,1]]});
defB(7,{n:'Oak Log',t:[9,8,9],hard:1.05,drop:[[7,1]]});
defB(8,{n:'Leaves',t:[10,10,10],hard:.16,trans:true,tint:true,drop:'leaves'});
defB(9,{n:'Planks',t:[11,11,11],hard:.9,drop:[[9,1]]});
defB(10,{n:'Water',t:[12,12,12],solid:false,trans:true,hard:-1});
defB(11,{n:'Coal Ore',t:[13,13,13],hard:2,tier:1,drop:'coal'});
defB(12,{n:'Iron Ore',t:[14,14,14],hard:2.6,tier:2,drop:[[102,1]]});
defB(13,{n:'Ember Ore',t:[15,15,15],hard:3.2,tier:3,emis:.55,drop:'ember'});
defB(14,{n:'Bedrock',t:[16,16,16],hard:-1});
defB(15,{n:'Torch',t:[17,17,17],solid:false,trans:true,box:[.42,0,.42,.58,.62,.58],hard:.08,light:1,emis:1,drop:[[15,1]]});
defB(16,{n:'Campfire',t:[18,19,19],solid:false,trans:true,box:[.08,0,.08,.92,.34,.92],hard:.3,light:2,emis:.95,drop:[[16,1]]});
defB(17,{n:'Runestone',t:[20,20,20],hard:-1});
defB(18,{n:'Beacon Core',t:[21,21,20],hard:-1,light:3,emis:1});
defB(19,{n:'Cactus',t:[23,22,23],hard:.5,drop:[[19,1]]});
defB(20,{n:'Ice',t:[24,24,24],hard:.5,drop:[[20,1]]});
defB(21,{n:'Wild Grass',t:[25,25,25],solid:false,trans:true,cross:true,hard:.05,drop:'tuft'});
defB(22,{n:'Berry Bush',t:[26,26,26],solid:false,trans:true,hard:.15,drop:'bush'});
defB(23,{n:'Emberlamp',t:[27,27,27],hard:.3,light:4,emis:1,drop:[[23,1]]});
const ITEMS={};
function defI(id,o){ITEMS[id]=Object.assign({n:'?',d:'',stack:64,place:0,food:0,heal:0,tool:null,kind:'Material'},o);}
for(let i=1;i<B.length;i++){if(i===10||i===14||i===17||i===18)continue;defI(i,{n:B[i].n,place:i,kind:'Block',d:i===15?'A little wall of light. Hollows keep their distance.':i===16?'Counts as a forge. Cooks food, warms camps.':i===23?'Odo\'s brass lantern. Bright and stubborn.':i===22?'Break it for berries.':i===21?'Wild fiber for salves.':'Place it. Shape the world.'});}
defI(100,{n:'Stick',d:'The beginning of every tool.'});
defI(101,{n:'Coal',d:'Dark fuel. Torches and forging.'});
defI(102,{n:'Iron Chunk',d:'Heavy, honest metal.'});
defI(103,{n:'Ember',d:'Warm currency. Odo loves these.',kind:'Currency'});
defI(104,{n:'Emberheart',d:'A bottled sunrise. The beacon remembers it.',kind:'Relic'});
defI(105,{n:'Berries',food:3,d:'Tart. Restores 3 hunger.',kind:'Food'});
defI(106,{n:'Raw Meat',food:2,d:'Better cooked over a fire.',kind:'Food'});
defI(107,{n:'Cooked Meat',food:8,heal:2,d:'Restores 8 hunger and 2 health.',kind:'Food'});
defI(108,{n:'Wooden Pick',tool:{tier:1,speed:2.2,dmg:2},stack:1,d:'Mines stone and coal.',kind:'Tool'});
defI(109,{n:'Stone Pick',tool:{tier:2,speed:3.6,dmg:3},stack:1,d:'Mines iron. Forged at a fire.',kind:'Tool'});
defI(110,{n:'Iron Pick',tool:{tier:3,speed:5.5,dmg:4},stack:1,d:'Bites ember ore deep below.',kind:'Tool'});
defI(111,{n:'Ember Blade',tool:{tier:3,speed:1.6,dmg:6},stack:1,d:'The only thing the King fears. 6 damage.',kind:'Weapon'});
defI(112,{n:'Hollow Crown',stack:1,d:'Proof the world woke. It hums faintly.',kind:'Trophy'});
defI(113,{n:'Berry Salve',heal:8,d:'Right-click to heal 8 health.',kind:'Medicine'});
defI(115,{n:'Fiber',d:'Twisted grass. Salve stock.'});
const RECIPES=[
  {out:[9,4],ins:[[7,1]]},{out:[100,4],ins:[[9,2]]},{out:[15,4],ins:[[100,1],[101,1]]},
  {out:[16,1],ins:[[7,3],[100,2]]},{out:[108,1],ins:[[9,3],[100,2]]},
  {out:[109,1],ins:[[3,3],[100,2]],forge:1},{out:[110,1],ins:[[102,3],[100,2]],forge:1},
  {out:[104,1],ins:[[103,5],[101,1]],forge:1},{out:[111,1],ins:[[104,2],[102,1],[100,1]],forge:1},
  {out:[113,1],ins:[[115,3],[105,2]]},{out:[107,2],ins:[[106,1],[101,1]],forge:1}
];
const TRADES={buy:[{get:[107,1],cost:2},{get:[102,1],cost:4},{get:[23,1],cost:3},{get:[113,1],cost:2},{get:[15,4],cost:1}],
  sell:[{give:[105,4],get:1},{give:[106,2],get:1},{give:[101,3],get:2},{give:[115,6],get:1}]};
const OBJS=[
  {key:'logs',title:'Kindling',desc:'Chop 6 logs from the forest.',need:6,target:'camp',reward:[[15,2],[103,2]]},
  {key:'stonepick',title:'Stonework',desc:'Craft a Stone Pick at a forge — any campfire will do.',need:1,target:'camp',reward:[[103,3]]},
  {key:'torch',title:'Hearthlight',desc:'Place 4 torches. Light is a wall the Hollows cannot cross.',need:4,target:null,reward:[[113,1],[103,2]]},
  {key:'trade',title:'The Tinker',desc:'Find Odo at the Sunken Arch in the dunes and make a trade.',need:1,target:'odo',reward:[[103,3]]},
  {key:'heart',title:'Emberheart',desc:'Forge an iron pick, delve for embers, then forge an Emberheart.',need:1,target:'camp',reward:[[102,2]]},
  {key:'blade',title:'Crownsteel',desc:'Forge the Ember Blade: 2 hearts, an iron chunk, a stick.',need:1,target:'camp',reward:[[103,3]]},
  {key:'beacon',title:'The Beacon',desc:'Carry an Emberheart to the ancient beacon and press RMB on its core.',need:1,target:'beacon',reward:[]},
  {key:'king',title:'The Hollow King',desc:'Something wearing a crown has answered. End it.',need:1,target:'boss',reward:[]}
];
const WREN_LINES=[
  ["You're awake! Good. The fire kept the Hollows off you.","This world broke a long time ago. The beacon out in the wilds still remembers how to heal it.","Start small — chop six logs. Hold left-click on the trunk. I'll keep the kettle on."],
  ["The campfire counts as a forge. Open your satchel with E and craft a Stone Pick.","Stone needs a pick. Hands are for waving."],
  ["Craft torches from sticks and coal, then place four around the wilds.","Light is a wall the Hollows can't cross. Remember that when the sun goes down."],
  ["Odo set up his stall at the Sunken Arch, out in the dunes. Follow the diamond on your compass.","He trades in embers. Everything glitters to him."],
  ["Ember ore sleeps deep — below the caves' bones. You'll want an iron pick first.","Five embers and a coal make a heart. The forge knows the song."],
  ["Two hearts, an iron chunk, a stick. The Ember Blade.","It's the only thing the King fears. Don't go without it."],
  ["The ancient beacon stands past the trees. Carry a heart to it and press right-click on the core.","Light it, and he will come. Be ready."],
  ["Aim for the crown. Dodge the stomp — when he rears back, run.","I'll be right here. Come back and tell me how it ended."],
  ["You did it. The light's back — feel how the air changed?","The world's still endless. Go walk it, wanderer."]
];

/* ---------------- art ---------------- */
const ART={tiles:[],atlas:null,icons:{},urls:{},avg:[],portraits:{},ui:{}};
function mkC(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function px(rows,pal,scale){scale=scale||2;const w=rows[0].length,h=rows.length,c=mkC(w*scale,h*scale),x=c.getContext('2d');
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const ch=rows[j][i];if(!ch||ch==='.'||ch===' ')continue;x.fillStyle=pal[ch]||'#f0f';x.fillRect(i*scale,j*scale,scale,scale);}return c;}
function buildArt(){
  const T=[],R=mulberry32(1337);
  function tile(fn){const c=mkC(16,16),x=c.getContext('2d');fn(x);T.push(c);}
  function base(x,col){x.fillStyle=col;x.fillRect(0,0,16,16);}
  function speck(x,cols,n){for(let i=0;i<n;i++){x.fillStyle=cols[Math.floor(R()*cols.length)];x.fillRect(Math.floor(R()*16),Math.floor(R()*16),1+(R()<.3?1:0),1);}}
  tile(x=>{base(x,'#7cb356');speck(x,['#8fc468','#6da34a','#98cf72','#659a44'],70);});
  tile(x=>{base(x,'#8a5f3c');speck(x,['#9a6f48','#7a5233','#a5794f'],55);x.fillStyle='#7cb356';x.fillRect(0,0,16,3);x.fillStyle='#6da34a';for(let i=0;i<16;i+=2)x.fillRect(i,3,1,1+(R()<.5?1:0));});
  tile(x=>{base(x,'#8a5f3c');speck(x,['#9a6f48','#7a5233','#a5794f','#6e4a2c'],70);});
  tile(x=>{base(x,'#8d939a');speck(x,['#9aa0a7','#7c828a','#a5abb2','#747a82'],65);x.fillStyle='#6b7178';x.fillRect(2,5,4,1);x.fillRect(9,10,5,1);x.fillRect(5,13,3,1);});
  tile(x=>{base(x,'#d8c07a');speck(x,['#e2cd8c','#c9b06a','#eeda9e'],60);});
  tile(x=>{base(x,'#d0b76e');for(let j=0;j<16;j+=4){x.fillStyle='#bfa55c';x.fillRect(0,j,16,1);}speck(x,['#dcc47e','#c4ab66'],40);});
  tile(x=>{base(x,'#eef4f8');speck(x,['#ffffff','#dde8f0','#cfdde8'],55);});
  tile(x=>{base(x,'#8a5f3c');speck(x,['#9a6f48','#7a5233'],45);x.fillStyle='#eef4f8';x.fillRect(0,0,16,4);x.fillStyle='#dde8f0';for(let i=0;i<16;i+=3)x.fillRect(i,4,1,1);});
  tile(x=>{base(x,'#6e4a2a');for(let i=0;i<16;i+=3){x.fillStyle=i%2?'#5e3e22':'#7d5632';x.fillRect(i,0,2,16);}speck(x,['#54371e','#8a6038'],25);});
  tile(x=>{base(x,'#8a6038');x.strokeStyle='#6e4a2a';for(let r=1;r<8;r+=2)x.strokeRect(r+.5,r+.5,15-r*2,15-r*2);x.fillStyle='#5e3e22';x.fillRect(7,7,2,2);});
  /* Leaves used to punch ~14 random 1px holes covering ~5% of the tile. With NearestFilter +
     mipmaps, distant leaves averaged those clear pixels' alpha under the .5 discard threshold —
     entire tree canopies dissolved into "transparent/not loaded" blocks. Holes are now deliberate
     edge gaps only (classic MC leaf silhouette) and fully opaque inside. */
  tile(x=>{base(x,'#4e8f3a');speck(x,['#5da346','#417c30','#6bb254','#38702a'],80);const eh=[[2,0],[7,0],[12,0],[0,2],[15,5],[0,9],[15,12],[4,15],[10,15]];for(const p of eh)x.clearRect(p[0],p[1],1,1);});
  tile(x=>{base(x,'#a07840');for(let j=0;j<16;j+=4){x.fillStyle='#8a6432';x.fillRect(0,j,16,1);}x.fillStyle='#8a6432';x.fillRect(4,0,1,4);x.fillRect(11,4,1,4);x.fillRect(6,8,1,4);x.fillRect(13,12,1,4);speck(x,['#ac8448','#946c38'],30);});
  tile(x=>{base(x,'#3f7fae');speck(x,['#4a8cbd','#356f9c','#5b9bcb'],50);x.fillStyle='#6fb0d8';x.fillRect(1,3,4,1);x.fillRect(8,7,5,1);x.fillRect(3,12,4,1);});
  function ore(x,col,col2){base(x,'#8d939a');speck(x,['#9aa0a7','#7c828a'],45);for(let i=0;i<5;i++){const a=1+Math.floor(R()*12),b=1+Math.floor(R()*12);x.fillStyle=col;x.fillRect(a,b,3,2);x.fillRect(a+1,b-1,1,1);x.fillStyle=col2;x.fillRect(a+1,b,1,1);}}
  tile(x=>ore(x,'#2a2e33','#4a5058'));tile(x=>ore(x,'#d8b28a','#f0d0aa'));tile(x=>ore(x,'#ff7a29','#ffd166'));
  tile(x=>{base(x,'#23282e');speck(x,['#181c21','#31373f','#0f1216','#3a414b'],90);});
  tile(x=>{x.clearRect(0,0,16,16);x.fillStyle='#8a5a2e';x.fillRect(7,6,2,10);x.fillStyle='#6e4522';x.fillRect(8,6,1,10);x.fillStyle='#ff7a29';x.fillRect(6,2,4,4);x.fillStyle='#ffd166';x.fillRect(7,3,2,2);x.fillStyle='#fff2d4';x.fillRect(7,3,1,1);});
  tile(x=>{base(x,'#5e3e22');x.fillStyle='#8a5a2e';x.fillRect(0,6,16,3);x.fillRect(6,0,3,16);x.fillStyle='#ff7a29';x.fillRect(5,5,6,6);x.fillStyle='#ffd166';x.fillRect(6,6,4,4);x.fillStyle='#fff2d4';x.fillRect(7,7,2,2);});
  tile(x=>{base(x,'#5e3e22');x.fillStyle='#8a5a2e';x.fillRect(0,7,16,4);x.fillStyle='#4a3018';x.fillRect(0,11,16,2);x.fillStyle='#ff7a29';x.fillRect(2,3,3,4);x.fillRect(10,2,3,5);x.fillStyle='#ffd166';x.fillRect(3,4,1,2);x.fillRect(11,3,1,2);});
  tile(x=>{base(x,'#2e3f4a');speck(x,['#27363f','#374a56','#22303a'],55);x.fillStyle='#b07cff';x.fillRect(7,3,2,10);x.fillRect(4,6,8,2);x.fillRect(5,11,2,2);x.fillRect(9,11,2,2);x.fillStyle='#d4b8ff';x.fillRect(7,6,2,2);});
  tile(x=>{base(x,'#2e3f4a');x.fillStyle='#ffd166';x.fillRect(4,4,8,8);x.fillStyle='#fff2d4';x.fillRect(6,6,4,4);x.fillStyle='#ff7a29';x.fillRect(4,4,8,1);x.fillRect(4,11,8,1);x.fillRect(4,4,1,8);x.fillRect(11,4,1,8);});
  tile(x=>{base(x,'#4f8f3a');for(let i=0;i<16;i+=4){x.fillStyle='#417c30';x.fillRect(i,0,1,16);}x.fillStyle='#8fc468';for(let i=0;i<8;i++)x.fillRect(1+Math.floor(R()*14),Math.floor(R()*16),1,1);});
  tile(x=>{base(x,'#5da346');x.fillStyle='#417c30';x.fillRect(0,0,16,1);x.fillRect(0,15,16,1);x.fillRect(0,0,1,16);x.fillRect(15,0,1,16);speck(x,['#6bb254','#4e8f3a'],25);});
  tile(x=>{base(x,'#a8cfe0');speck(x,['#c4e2ee','#8fbcd2','#ffffff'],45);x.fillStyle='#d8eef6';x.fillRect(2,3,5,1);x.fillRect(8,9,6,1);});
  tile(x=>{x.clearRect(0,0,16,16);x.fillStyle='#6da34a';[[3,7],[6,4],[9,6],[12,8]].forEach(p=>{x.fillRect(p[0],p[1],1,16-p[1]);x.fillRect(p[0]+(R()<.5?1:-1),p[1]+2,1,3);});x.fillStyle='#8fc468';x.fillRect(6,4,1,3);x.fillRect(9,6,1,2);});
  tile(x=>{base(x,'#417c30');speck(x,['#4e8f3a','#38702a','#5da346'],70);for(let i=0;i<10;i++)x.clearRect(Math.floor(R()*16),Math.floor(R()*16),1,1);x.fillStyle='#e04848';[[3,4],[9,3],[6,9],[12,8],[4,12]].forEach(p=>x.fillRect(p[0],p[1],2,2));x.fillStyle='#ff8a8a';x.fillRect(3,4,1,1);x.fillRect(9,3,1,1);});
  tile(x=>{base(x,'#3a3026');x.fillStyle='#c9a24a';x.fillRect(1,1,14,2);x.fillRect(1,13,14,2);x.fillRect(1,1,2,14);x.fillRect(13,1,2,14);x.fillStyle='#ffb347';x.fillRect(4,4,8,8);x.fillStyle='#ffe9c4';x.fillRect(6,6,4,4);});
  if(T.length!==TILE_COUNT)console.warn('buildArt: expected '+TILE_COUNT+' tiles, got '+T.length);
  ART.tiles=T;
  /* Atlas sized from the real tile count (was hard-coded 128x64 = 32 slots while only 28
     tiles existed, and every t[] index was shifted past its tile → transparent/wrong faces). */
  /* Atlas layout MUST be a square grid whose pixel size is a power of two (grid 8 → 128×128).
     A non-square grid desyncs tileUV's u/v texel sizes (bleeding → transparent faces), and a
     non-POT canvas silently loses mipmapping in WebGL1 (shimmer + washed-out alpha at distance). */
  const ACOLS=8,AROWS=Math.max(ACOLS,Math.ceil(T.length/ACOLS)),AW=ACOLS*16,AH=AROWS*16;
  const APOT=Math.max(64,(1<<Math.ceil(Math.log2(Math.max(AW,AH)))));
  const atlas=mkC(APOT,APOT),ax=atlas.getContext('2d');ax.imageSmoothingEnabled=false;
  T.forEach((c,i)=>ax.drawImage(c,(i%ACOLS)*16,Math.floor(i/ACOLS)*16));ART.atlas=atlas;ART.aw=APOT;ART.ah=APOT;ART.grid=ACOLS;
  T.forEach((c,i)=>{const d=c.getContext('2d').getImageData(0,0,16,16).data;let r=0,g=0,b=0,n=0;for(let j=0;j<d.length;j+=4){if(d[j+3]>100){r+=d[j];g+=d[j+1];b+=d[j+2];n++;}}n=n||1;ART.avg[i]=[r/n/255,g/n/255,b/n/255];});
  const pickRows=["....hHHHHHh.....","...hHHHHHHHh....","..hHH.....HHh...","..hH.......Hh...","..h....Ss...h...",".......Ss.......","......Ss........","......Ss........",".....Ss.........",".....Ss.........","....Ss..........","....Ss..........","...Ss...........","...Ss...........","..Ss............","................"];
  const sprites={};
  sprites[100]=px(["................","................","............sS..","...........sS...","..........sS....",".........sS.....","........sS......",".......sS.......","......sS........",".....sS.........","....sS..........","...sS...........","..sS............","..S.............","................","................"],{s:'#8a5a2e',S:'#6e4522'});
  sprites[101]=px(["................","................",".....cccc.......","....cCCCCc......","...cCCggCCc.....","...cCgCCgCc.....","..cCCCCCCcCc....","..cCgCCCCCcc....","..cCCCCgCCCc....","...cCCCCCCc.....","...ccCCCCcc.....","....cccccc......","................","................","................","................"],{c:'#1e2226',C:'#2e343a',g:'#565e66'});
  sprites[102]=px(["................","................","................","................","....iiiiiiii....","...iIIIIIIIIi...","..iIIwwIIIIIIi..","..iIwIIIIIIIIi..","..iIIIIIIIIIIi..","..iiiiiiiiiiii..","................","................","................","................","................","................"],{i:'#8a8478',I:'#d8d2c4',w:'#f4f0e6'});
  sprites[103]=px(["................","................",".......ee.......","......eEEe......",".....eEEEEe.....","....eEEwwEEe....","....eEwEEwEe....","....eEEEEEEe....",".....eEEEEe.....","......eEEe......",".......ee.......","................","................","................","................","................"],{e:'#a83a16',E:'#ff7a29',w:'#ffd166'});
  sprites[104]=px(["................","...ee....ee.....","..eEEe..eEEe....",".eEwwEeeEwwEe...",".eEwEEEEEEwEe...",".eEEEEEEEEEEe...","..eEEEEEEEEe....","...eEEEEEEe.....","....eEEEEe......",".....eEEe.......","......ee........","................","................","................","................","................"],{e:'#a83a16',E:'#ff7a29',w:'#fff2d4'});
  sprites[105]=px(["................","......gg........",".....gGg........","....rr.g........","...rRRr.rr......","...rRrrrRRr.....","....rr.rRrr.....","...rr...rr......","..rRRr..........","..rRrr..........","...rr...........","................","................","................","................","................"],{r:'#a83232',R:'#e04848',g:'#417c30',G:'#5da346'});
  const meatRows=["................","................","......pppp......",".....pPPPPp.....","....pPPwwPPp....","....pPwPPwPp....","....pPPPPPPp....",".....pPPPPp.....","......pppp......",".......bb.......",".......bb.......","......bBBb......","......bBBb......",".......bb.......","................","................"];
  sprites[106]=px(meatRows,{p:'#c46a6a',P:'#e89898',w:'#f8c8c8',b:'#d8d2c4',B:'#f4f0e6'});
  sprites[107]=px(meatRows,{p:'#7a4a26',P:'#a86a38',w:'#c98a4e',b:'#d8d2c4',B:'#f4f0e6'});
  sprites[108]=px(pickRows,{H:'#a06a38',h:'#7a4c26',s:'#8a5a2e',S:'#6e4522'});
  sprites[109]=px(pickRows,{H:'#8d939a',h:'#6b7178',s:'#8a5a2e',S:'#6e4522'});
  sprites[110]=px(pickRows,{H:'#d8d2c4',h:'#a8a294',s:'#8a5a2e',S:'#6e4522'});
  sprites[111]=px(["............bB..","...........bBB..","..........bBB...",".........bBB....","........bBB.....",".......bBB......","..g...bBB.......","..gg.bBB........","...ggBB.........","...ggg..........","..hggg..........",".hh.g...........","hh..............","h...............","................","................"],{b:'#ffe9c4',B:'#ff7a29',g:'#c9a24a',h:'#6e4522'});
  sprites[112]=px(["................","................","..g....g....g...","..g...ggg...g...","..gg..gGg..gg...","..gGg.gGg.gGg...","..gGGgGGGgGGg...","..gGGGGGGGGGg...","..gGrGGgGGrGg...","..gGGGGGGGGGg...","..ggggggggggg...","................","................","................","................","................"],{g:'#c9a24a',G:'#ffd166',r:'#ff4b2e'});
  sprites[113]=px(["................","................","......cc........","......cc........",".....jjjj.......","....jJJJJj......","....jJggJj......","....jJggJj......","....jJJJJj......","....jJJJJj......",".....jjjj.......","................","................","................","................","................"],{c:'#8a5a2e',j:'#3a5a4a',J:'#5a8a6a',g:'#8fd45e'});
  sprites[115]=px(["................","................","...f...f........","..fFf.fFf..f....","..fFf.fFf.fFf...","...f...f..fFf...","..fFf.fFf..f....","..fFf.fFf.fFf...","...f...f..fFf...","..fFf.fFf..f....","...f...f...f....","................","................","................","................","................"],{f:'#417c30',F:'#8fc468'});
  function shade(c,f){const o=mkC(16,16),x=o.getContext('2d');x.drawImage(c,0,0);x.globalCompositeOperation='source-atop';x.fillStyle='rgba(0,0,0,'+(1-f)+')';x.fillRect(0,0,16,16);return o;}
  function blockIcon(id){const d=B[id],c=mkC(32,32),x=c.getContext('2d');x.imageSmoothingEnabled=false;
    if(d.cross||d.box){x.drawImage(ART.tiles[d.t[1]],4,4,24,24);return c;}
    const top=ART.tiles[d.t[0]],side=ART.tiles[d.t[1]];
    x.save();x.setTransform(1,.5,-1,.5,16,2);x.drawImage(top,0,0,16,16,0,0,12,12);x.restore();
    x.save();x.setTransform(1,.5,0,1,4,8);x.drawImage(shade(side,.72),0,0,16,16,0,0,12,14);x.restore();
    x.save();x.setTransform(1,-.5,0,1,16,14);x.drawImage(shade(side,.5),0,0,16,16,0,0,12,14);x.restore();
    x.setTransform(1,0,0,1,0,0);return c;}
  for(const id in ITEMS){const i=+id;ART.icons[i]=ITEMS[i].place?blockIcon(ITEMS[i].place):(sprites[i]||sprites[103]);ART.urls[i]=ART.icons[i].toDataURL();}
  ART.ui.bubbleURL=px(["..bbbb..",".bBBBBb.","bBWBBBBb","bBBBBBBb","bBBBBBBb",".bBBBBb.","..bbbb..","........"],{b:'#2e6f9e',B:'#5fc9ff',W:'#d4f0ff'},2).toDataURL();
  const heartImg=(rows,pal)=>px(rows,pal,2).toDataURL();
  const heartRows=[".rr...rr.","rRRr.rRRr","rRWRRRRRr","rRRRRRRRr",".rRRRRRr.","..rRRRr..","...rRr...","....r....","........."];
  const halfHeart=r=>r.split('').map((ch,i)=>i>4&&ch!=='.'?'d':ch).join('');
  ART.ui.heartF=px(heartRows,{r:'#a83232',R:'#ff5d5d',W:'#ffb8b8'},2);
  ART.ui.heartH=px(heartRows.map(halfHeart),{r:'#a83232',R:'#ff5d5d',W:'#ffb8b8',d:'#3a2a2e'},2);
  ART.ui.heartE=px(heartRows,{r:'#2a2024',R:'#3a2a2e',W:'#4a363c'},2);
  ART.ui.hF=heartImg(heartRows,{r:'#a83232',R:'#ff5d5d',W:'#ffb8b8'});
  ART.ui.hH=heartImg(heartRows.map(halfHeart),{r:'#a83232',R:'#ff5d5d',W:'#ffb8b8',d:'#3a2a2e'});
  ART.ui.hE=heartImg(heartRows,{r:'#2a2024',R:'#3a2a2e',W:'#4a363c'});
  const foodRows=["....mmm..","...mMMMm.","...mMWMm.","...mMMMm.","....mmm..","...b.....","..bB.....","..bBb....","...bb...."];
  ART.ui.foodF=px(foodRows,{m:'#7a4a26',M:'#a86a38',W:'#c98a4e',b:'#d8d2c4',B:'#f4f0e6'},2);
  ART.ui.foodH=px(foodRows.map(halfFood=>halfFood.split('').map((ch,i)=>i>4&&ch!=='.'?'d':ch).join('')),{m:'#7a4a26',M:'#a86a38',W:'#c98a4e',b:'#d8d2c4',B:'#f4f0e6',d:'#332a24'},2);
  ART.ui.foodE=px(foodRows,{m:'#2a2420',M:'#332a24',W:'#3d332c',b:'#3a3630',B:'#443f38'},2);
  ART.ui.fF=heartImg(foodRows,{m:'#7a4a26',M:'#a86a38',W:'#c98a4e',b:'#d8d2c4',B:'#f4f0e6'});
  ART.ui.fH=heartImg(foodRows.map(r=>r.split('').map((ch,i)=>i>4&&ch!=='.'?'d':ch).join('')),{m:'#7a4a26',M:'#a86a38',W:'#c98a4e',b:'#d8d2c4',B:'#f4f0e6',d:'#332a24'});
  ART.ui.fE=heartImg(foodRows,{m:'#2a2420',M:'#332a24',W:'#3d332c',b:'#3a3630',B:'#443f38'});
  ART.ui.bubble=px(["..bbbb..",".bBBBBb.","bBWBBBBb","bBBBBBBb","bBBBBBBb",".bBBBBb.","..bbbb..","........"],{b:'#2e6f9e',B:'#5fc9ff',W:'#d4f0ff'},2);
  ART.ui.skull=px(["..wwwwww..",".wwwwwwww.","wwwwwwwwww","wwddwwddww","wwddwwddww","wwwwwwwwww",".wwwddwww.",".wwwwwwww.","..w.ww.w..","..w.ww.w.."],{w:'#e8e4d8',d:'#1a1418'},6);
  ART.ui.crown=sprites[112];
  ART.portraits.wren=px(["....hhhhhhhh....","..hhHHHHHHHHhh..",".hhHHHHHHHHHHhh.",".hHHaaaaaaaaHHh.",".hHaffffffffaHh.",".hHaffffffffaHh.",".hHfEffffffEfHh.",".hHffffffffffHh.",".hHffffmmffffHh.","..hHffffffffHh..","..hhHffffffHhh..","...ssssssssss...","..sSSSSSSSSSSs..","..sSSssssssSSs..","..ss........ss..","................"],{h:'#2e4a2e',H:'#4a7a4a',a:'#a85a2e',f:'#e8b88a',E:'#2a2018',m:'#c47a5a',s:'#a83a16',S:'#ff7a29'});
  ART.portraits.odo=px(["....bbbbbbbb....","...bBBBBBBBBb...","..bBBBBBBBBBBb..","..gggggggggggg..","..gLLgffffgLLg..","..gLLgffffgLLg..","..ggggffffgggg..","...ffffffffff...","...wffffffffw...","..wwwwwwwwwwww..","..wwWwwwwwwWww..","..wwwwwwwwwwww..","...wwwwwwwwww...","....wwwwwwww....","................","................"],{b:'#4a3a26',B:'#6a5436',g:'#c9a24a',L:'#7fe3ff',f:'#d8a878',w:'#9aa0a7',W:'#c4cad2'});
  const fav=document.createElement('link');fav.rel='icon';fav.href=ART.urls[103];document.head.appendChild(fav);
  $('feat-i1').src=ART.urls[109];$('feat-i2').src=ART.urls[16];$('feat-i3').src=ART.urls[112];
  $('death-icon').src=ART.ui.skull.toDataURL();$('win-icon').src=ART.ui.crown.toDataURL();
  $('barter-face').src=ART.portraits.odo.toDataURL();$('barter-ember-i').src=ART.urls[103];
}

/* ---------------- audio ---------------- */
const A={ctx:null,master:null,lp:null,noiseBuf:null,ready:false,timers:{bird:0,cricket:0,fire:0},loops:{wind:null,glide:null,night:null,boss:null,_:0,last:0},
init(){if(this.ready)return;try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
  this.ctx=new C();const c=this.ctx;
  this.master=c.createGain();this.master.gain.value=S.muted?0:S.vol/100*.9;
  this.lp=c.createBiquadFilter();this.lp.type='lowpass';this.lp.frequency.value=19000;
  const comp=c.createDynamicsCompressor();comp.threshold.value=-18;comp.ratio.value=6;
  this.master.connect(this.lp);this.lp.connect(comp);comp.connect(c.destination);
  const len=c.sampleRate,buf=c.createBuffer(1,len,c.sampleRate),d=buf.getChannelData(0);
  for(let i=0;i<len;i++)d[i]=Math.random()*2-1;this.noiseBuf=buf;this.ready=true;this.startLoops();}catch(e){console.warn('audio unavailable',e);}},
resume(){if(this.ctx&&this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});},
setVol(){if(this.master)this.master.gain.setTargetAtTime(S.muted?0:S.vol/100*.9,this.ctx.currentTime,.05);},
tone(f,dur,type,g,slide,delay){if(!this.ready)return;const c=this.ctx,t=c.currentTime+(delay||0);
  const o=c.createOscillator(),gn=c.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);
  if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,slide),t+dur);
  gn.gain.setValueAtTime(0,t);gn.gain.linearRampToValueAtTime(g||.15,t+.008);gn.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(gn);gn.connect(this.master);o.start(t);o.stop(t+dur+.05);o.onended=()=>{o.disconnect();gn.disconnect();};},
noise(dur,freq,g,q,type,delay){if(!this.ready)return;const c=this.ctx,t=c.currentTime+(delay||0);
  const s=c.createBufferSource();s.buffer=this.noiseBuf;s.loop=true;
  const f=c.createBiquadFilter();f.type=type||'bandpass';f.frequency.value=freq;f.Q.value=q||1;
  const gn=c.createGain();gn.gain.setValueAtTime(0,t);gn.gain.linearRampToValueAtTime(g||.2,t+.01);gn.gain.exponentialRampToValueAtTime(.0001,t+dur);
  s.connect(f);f.connect(gn);gn.connect(this.master);s.start(t);s.stop(t+dur+.05);s.onended=()=>{s.disconnect();f.disconnect();gn.disconnect();};},
startLoops(){const c=this.ctx;
  const mk=(freq,q,type)=>{const s=c.createBufferSource();s.buffer=this.noiseBuf;s.loop=true;const f=c.createBiquadFilter();f.type=type||'bandpass';f.frequency.value=freq;f.Q.value=q;const g=c.createGain();g.gain.value=0;s.connect(f);f.connect(g);g.connect(this.master);s.start();return{g,f,s};};
  this.loops.wind=mk(420,.6);this.loops.glide=mk(900,.8,'lowpass');
  const drone=(f1,f2)=>{const o1=c.createOscillator(),o2=c.createOscillator(),fl=c.createBiquadFilter(),g=c.createGain();
    o1.type='sawtooth';o2.type='sawtooth';o1.frequency.value=f1;o2.frequency.value=f2;fl.type='lowpass';fl.frequency.value=260;g.gain.value=0;
    o1.connect(fl);o2.connect(fl);fl.connect(g);g.connect(this.master);o1.start();o2.start();return g;};
  this.loops.night=drone(55,55.7);this.loops.boss=drone(41,62.3);},
under(on){if(this.ready)this.lp.frequency.setTargetAtTime(on?750:19000,this.ctx.currentTime,.15);},
sfxThrottled(name,a){const now=performance.now();const last=this.loops._[name]||0;if(now-last<45)return;(this.loops._)[name]=now;this.sfx(name,a);},
update(dt,env){if(!this.ready)return;if(env.playing)this.resume();const t=this.ctx.currentTime;
  this.loops.wind.g.gain.setTargetAtTime((env.night?.05:.032)*(1+Math.sin(t*.4)*.35),t,.4);
  this.loops.glide.g.gain.setTargetAtTime(env.glide?.11:0,t,.1);
  this.loops.night.gain.setTargetAtTime(env.night?.045:0,t,1.2);
  this.loops.boss.gain.setTargetAtTime(env.boss?.07:0,t,.8);
  this.timers.bird-=dt;this.timers.cricket-=dt;this.timers.fire-=dt;
  if(this.timers.bird<=0){this.timers.bird=4+rnd()*6;if(!env.night&&env.playing){const f=2000+rnd()*1200;this.tone(f,.06,'sine',.05,f*1.3);this.tone(f*1.15,.05,'sine',.04,f*.9,.09);}}
  if(this.timers.cricket<=0){this.timers.cricket=2+rnd()*4;if(env.night&&env.playing)for(let i=0;i<3;i++)this.tone(4200,.02,'sine',.022,4200,i*.07);}
  if(this.timers.fire<=0){this.timers.fire=.25+rnd()*.7;if(env.fire&&env.playing)this.noise(.03,2200+rnd()*1500,.045,2);}},
sfx(name,a){if(!this.ready)return;switch(name){
  case 'ui':this.tone(440,.05,'square',.06);break;
  case 'step':this.noise(.06,a||900,.09,1.2);break;
  case 'tick':this.noise(.04,1300,.09,2);break;
  case 'break':this.noise(.16,700,.26,1);this.tone(170,.1,'triangle',.14,90);break;
  case 'place':this.tone(140,.08,'triangle',.2,110);this.noise(.04,900,.1,1);break;
  case 'jump':this.tone(280,.1,'sine',.09,380);break;
  case 'djump':this.tone(360,.09,'sine',.1,520);this.tone(520,.08,'sine',.07,700,.05);break;
  case 'land':this.noise(.09,320,clamp(a||.15,.05,.3),1,'lowpass');break;
  case 'dash':this.noise(.28,650,.22,.7);this.tone(200,.2,'sine',.06,90);break;
  case 'eat':this.noise(.05,650,.14,1.5);break;
  case 'heal':this.tone(520,.12,'sine',.1,780);this.tone(780,.14,'sine',.08,1040,.09);break;
  case 'hurt':this.tone(110,.16,'sawtooth',.24,70);this.noise(.13,260,.18,1,'lowpass');break;
  case 'hit':this.tone(220,.05,'square',.14,160);this.noise(.04,1100,.1,1.5);break;
  case 'die':this.noise(.22,480,.2,1);this.tone(160,.2,'triangle',.12,70);break;
  case 'groan':this.tone(65+rnd()*25,.55,'sawtooth',.09,48);this.noise(.4,180,.06,1,'lowpass');break;
  case 'pickup':this.tone(660,.06,'sine',.09);this.tone(880,.06,'sine',.08,880,.05);break;
  case 'craft':this.tone(520,.07,'triangle',.13);this.tone(780,.1,'triangle',.11,780,.07);this.noise(.05,2400,.06,3);break;
  case 'coin':this.tone(880,.06,'square',.07);this.tone(1320,.09,'square',.06,1320,.06);break;
  case 'fanfare':[523,659,784,1047].forEach((f,i)=>this.tone(f,.14,'triangle',.14,f,i*.09));break;
  case 'roar':this.tone(55,1.1,'sawtooth',.3,36);this.noise(.9,140,.24,1,'lowpass');break;
  case 'beacon':this.tone(220,1.4,'sine',.16,880);[440,554,659].forEach((f,i)=>this.tone(f,1.2,'triangle',.07,f,i*.15));break;
  case 'stomp':this.noise(.3,120,.32,1,'lowpass');this.tone(60,.3,'sine',.28,38);break;
  case 'torch':this.noise(.2,1800,.1,1);break;
  case 'splash':this.noise(.25,900,.16,1);break;
  case 'save':this.tone(660,.06,'sine',.07);this.tone(990,.08,'sine',.06,990,.07);break;
}}};

/* ---------------- world ---------------- */
const W={chunks:new Map(),edits:new Map(),lights:new Map(),pos:null,genQ:[],meshQ:new Set(),radius:5,center:{x:0,z:0}};
/* heightAt/biomeAt are pure functions of (x,z,G.seed): memoize them. Chunk gen, meshing,
   minimap and mob AI hammered these with ~24 hash lookups per call — the cache removes the
   single biggest CPU cost in the game. Cleared whenever G.seed changes. */
const HCache=new Map(),BCache=new Map();
function clearHCache(){HCache.clear();BCache.clear();}
function hash2(x,z,s){let h=Math.imul(x,374761393)+Math.imul(z,668265263)+Math.imul(G.seed^(s||0),974634211);h=Math.imul(h^(h>>>13),1274126177);return (h^(h>>>16))>>>0;}
function hash3(x,y,z,s){let h=Math.imul(x,374761393)+Math.imul(y,2246822519)+Math.imul(z,668265263)+Math.imul(G.seed^(s||0),974634211);h=Math.imul(h^(h>>>13),1274126177);return (h^(h>>>16))>>>0;}
function vn2(x,z,s){const xi=Math.floor(x),zi=Math.floor(z),xf=x-xi,zf=z-zi,u=xf*xf*(3-2*xf),v=zf*zf*(3-2*zf);
  const a=(hash2(xi,zi,s)&1023)/1023,b=(hash2(xi+1,zi,s)&1023)/1023,c=(hash2(xi,zi+1,s)&1023)/1023,d=(hash2(xi+1,zi+1,s)&1023)/1023;
  return lerp(lerp(a,b,u),lerp(c,d,u),v)*2-1;}
function fbm2(x,z,oct,s){let a=0,amp=1,f=1,tot=0;for(let i=0;i<oct;i++){a+=vn2(x*f,z*f,(s||0)+i*77)*amp;tot+=amp;amp*=.5;f*=2;}return a/tot;}
function vn3(x,y,z,s){const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),xf=x-xi,yf=y-yi,zf=z-zi;
  const u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),w=zf*zf*(3-2*zf);
  function h(i,j,k){return (hash3(xi+i,yi+j,zi+k,s)&1023)/1023;}
  return lerp(lerp(lerp(h(0,0,0),h(1,0,0),u),lerp(h(0,1,0),h(1,1,0),u),v),lerp(lerp(h(0,0,1),h(1,0,1),u),lerp(h(0,1,1),h(1,1,1),u),v),w)*2-1;}
function heightAt(x,z){const ck=x+','+z,hc=HCache.get(ck);if(hc!==undefined)return hc;
  const e=fbm2(x*.0065,z*.0065,4,0),m=fbm2(x*.0021+533,z*.0021-911,3,9),mt=Math.max(0,m-.15)*2.2;
  const h=clamp(Math.floor(24+e*9+mt*(14+fbm2(x*.02,z*.02,2,31)*6)),4,H-9);
  if(HCache.size>60000)HCache.clear(); /* bounded: a full clear is cheap vs unbounded memory */
  HCache.set(ck,h);return h;}
function biomeAt(x,z,h){const ck=x+','+z,bc=BCache.get(ck);if(bc!==undefined)return bc;
  const temp=fbm2(x*.0016+777,z*.0016+31,2,51)-(h-24)*.012,moist=fbm2(x*.0019-401,z*.0019+613,2,77);
  const b=temp<-.28?'snow':temp>.3&&moist<.05?'desert':moist>.08?'forest':'plains';
  if(BCache.size>60000)BCache.clear();
  BCache.set(ck,b);return b;}
function treeAt(x,z){const h=heightAt(x,z);if(h<=SEA+1)return null;const b=biomeAt(x,z,h),r=hash2(x,z,777);
  if(W.pos){for(const k of['camp','odo','beacon']){const p=W.pos[k];if(Math.abs(x-p.x)<7&&Math.abs(z-p.z)<7)return null;}
    for(const p of W.pos.ruins)if(Math.abs(x-p.x)<5&&Math.abs(z-p.z)<5)return null;}
  if(b==='forest'&&r%19===0)return{type:'oak',h:4+r%3};
  if(b==='plains'&&r%53===0)return{type:'oak',h:4+r%2};
  if(b==='snow'&&r%29===0)return{type:'spruce',h:5+r%3};
  if(b==='desert'&&r%61===0)return{type:'cactus',h:2+r%2};
  return null;}
function findPositions(){
  function spiral(r0,r1,step,test){for(let r=r0;r<=r1;r+=step){const n=Math.max(8,Math.floor(r*.9));
    for(let i=0;i<n;i++){const a=i/n*TAU+r*.13,x=Math.round(Math.cos(a)*r),z=Math.round(Math.sin(a)*r),h=heightAt(x,z);if(test(x,z,h))return{x,z,y:h};}}return null;}
  let camp=spiral(0,220,3,(x,z,h)=>h>SEA+1&&h<=38&&(biomeAt(x,z,h)==='plains'||biomeAt(x,z,h)==='forest')&&Math.abs(heightAt(x+2,z)-h)<=1&&Math.abs(heightAt(x,z+2)-h)<=1);
  if(!camp)camp={x:0,z:0,y:Math.max(heightAt(0,0),SEA+2)};
  let beacon=spiral(90,240,5,(x,z,h)=>{if(h<=SEA+2)return false;const b=biomeAt(x,z,h);return(b==='snow'||b==='forest')&&Math.abs(heightAt(x+3,z)-h)<=2&&Math.abs(heightAt(x,z+3)-h)<=2;});
  if(!beacon)beacon={x:120,z:40,y:Math.max(heightAt(120,40),SEA+2)};
  let odo=spiral(55,260,4,(x,z,h)=>h>SEA+1&&biomeAt(x,z,h)==='desert'&&Math.abs(heightAt(x+2,z)-h)<=1);
  if(!odo)odo={x:-80,z:60,y:Math.max(heightAt(-80,60),SEA+2)};
  const ruins=[],rr=mulberry32(G.seed^0x51ab);
  for(let i=0;i<4;i++){const a=rr()*TAU,r=40+rr()*90,x=Math.round(Math.cos(a)*r),z=Math.round(Math.sin(a)*r),h=heightAt(x,z);if(h>SEA+1)ruins.push({x,z,y:h});}
  W.pos={camp,beacon,odo,ruins};}
function wkey(cx,cz){return cx+','+cz;}
function chunkAt(x,z){return W.chunks.get(wkey(x>>4,z>>4));}
function getBlock(x,y,z){if(y<0)return 14;if(y>=H)return 0;const c=chunkAt(x,z);if(!c||!c.data)return 3;return c.data[(x&15)+(z&15)*16+y*256];}
function lightKey(x,y,z){return x+','+y+','+z;}
function setBlock(x,y,z,id,byPlayer,remote){if(y<1||y>=H)return false;const c=chunkAt(x,z);if(!c||!c.data)return false;
  const idx=(x&15)+(z&15)*16+y*256,old=c.data[idx];if(old===id)return false;c.data[idx]=id;
  if(B[old]&&B[old].light)W.lights.delete(lightKey(x,y,z));if(B[id]&&B[id].light)W.lights.set(lightKey(x,y,z),{x,y,z,type:B[id].light,id});
  if(byPlayer){const k=wkey(x>>4,z>>4);let m=W.edits.get(k);if(!m){m=new Map();W.edits.set(k,m);}m.set(idx,id);}
  const hi=(x&15)+(z&15)*16,wasTop=c.hmap[hi];let top=0;
  if(B[id]&&B[id].solid){top=y;} /* placed a solid block */
  else if(y!==wasTop){top=wasTop;} /* edited below/above the surface: surface unchanged */
  else{for(let yy=H-1;yy>=0;yy--){const b=c.data[(x&15)+(z&15)*16+yy*256];if(b&&B[b].solid){top=yy;break;}}} /* broke the surface block: rescan only then */
  c.hmap[hi]=top;
  const lc=(B[old]&&B[old].light)||(B[id]&&B[id].light);
  for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
    if(!lc&&dx&&dz)continue;
    if(!lc){const lx=x&15,lz=z&15;if(dx<0&&lx>0||dx>0&&lx<15||dz<0&&lz>0||dz>0&&lz<15)continue;}
    const nk=wkey((x>>4)+dx,(z>>4)+dz);if(W.chunks.has(nk))W.meshQ.add(nk);}
  if(byPlayer&&!remote&&MP.on)mpBroadcastBlock(x,y,z,id);
  return true;}
function genChunk(cx,cz){
  const data=new Uint8Array(CS*CS*H),hmap=new Uint8Array(256),x0=cx*16,z0=cz*16;
  const set=(x,y,z,id)=>{const lx=x-x0,lz=z-z0;if(lx<0||lx>15||lz<0||lz>15||y<1||y>=H)return;data[lx+lz*16+y*256]=id;};
  const get=(x,y,z)=>{const lx=x-x0,lz=z-z0;if(lx<0||lx>15||lz<0||lz>15||y<0||y>=H)return 0;return data[lx+lz*16+y*256];};
  for(let lz=0;lz<16;lz++)for(let lx=0;lx<16;lx++){
    const x=x0+lx,z=z0+lz,h=heightAt(x,z),b=biomeAt(x,z,h);
    data[lx+lz*16]=14;if(hash2(x,z,5)%2===0)data[lx+lz*16+256]=14;
    for(let y=1;y<=h;y++){let id=3;
      if(y===h)id=b==='desert'?4:b==='snow'?6:(h<=SEA+1?4:1);
      else if(y>h-3)id=b==='desert'?4:2;
      else if(b==='desert'&&y>h-5)id=5;
      else{const r=hash3(x,y,z,13);if(y<40&&r%97<4)id=11;else if(y<26&&r%131<3)id=12;else if(y<15&&r%173<2)id=13;}
      data[lx+lz*16+y*256]=id;}
    if(h>SEA+1){for(let y=2;y<h-2;y++){const c=vn3(x*.075,y*.09,z*.075,29)+vn3(x*.15+9,y*.18,z*.15-7,37)*.5;if(c>.62)data[lx+lz*16+y*256]=0;}
      if(vn3(x*.09,h*.11,z*.09,41)>.8)for(let y=Math.max(2,h-4);y<=h;y++)data[lx+lz*16+y*256]=0;}
    for(let y=h+1;y<=SEA;y++)if(!data[lx+lz*16+y*256])data[lx+lz*16+y*256]=10;
    if(b==='snow'&&data[lx+lz*16+SEA*256]===10)data[lx+lz*16+SEA*256]=20;
    if(data[lx+lz*16+h*256]===1&&!data[lx+lz*16+(h+1)*256]&&!treeAt(x,z)){const r=hash2(x,z,313);
      if(b==='forest'&&r%31===0)data[lx+lz*16+(h+1)*256]=22;else if(r%7===0)data[lx+lz*16+(h+1)*256]=21;}}
  for(let z=z0-3;z<z0+19;z++)for(let x=x0-3;x<x0+19;x++){
    const t=treeAt(x,z);if(!t)continue;const h=heightAt(x,z);
    if(t.type==='cactus'){for(let y=1;y<=t.h;y++)set(x,h+y,z,19);continue;}
    for(let y=1;y<=t.h;y++)set(x,h+y,z,7);
    const top=h+t.h;
    if(t.type==='oak'){for(let dy=-1;dy<=1;dy++)for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++){
      if(Math.abs(dx)+Math.abs(dz)+Math.abs(dy)>3||(dx===0&&dz===0&&dy<=0))continue;
      if(!get(x+dx,top+dy,z+dz))set(x+dx,top+dy,z+dz,8);}
      if(!get(x,top+2,z))set(x,top+2,z,8);}
    else{for(let dy=-2;dy<=2;dy++){const r=dy<0?2:dy<2?1:0;for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++){
      if(Math.abs(dx)+Math.abs(dz)>r+1||(dx===0&&dz===0&&dy<=0))continue;
      if(!get(x+dx,top+dy,z+dz))set(x+dx,top+dy,z+dz,8);}}}}
  stampStructures(set,x0,z0);
  const em=W.edits.get(wkey(cx,cz));if(em)em.forEach((id,idx)=>{if(idx>=0&&idx<data.length&&id<B.length)data[idx]=id;});
  const lights=[];
  for(let lz=0;lz<16;lz++)for(let lx=0;lx<16;lx++){let top=0;for(let y=H-1;y>=0;y--){const id=data[lx+lz*16+y*256];if(id&&B[id].solid){top=y;break;}}hmap[lx+lz*16]=top;}
  for(let y=1;y<H;y++)for(let lz=0;lz<16;lz++)for(let lx=0;lx<16;lx++){const id=data[lx+lz*16+y*256];
    if(id&&B[id].light){const k=lightKey(x0+lx,y,z0+lz);W.lights.set(k,{x:x0+lx,y,z:z0+lz,type:B[id].light,id});lights.push(k);}}
  return{cx,cz,data,hmap,lights,meshes:{}};}
function stampStructures(set,x0,z0){
  const P=W.pos;
  function near(p,m){return p.x+m>=x0&&p.x-m<x0+16&&p.z+m>=z0&&p.z-m<z0+16;}
  function flat(px_,pz_,y,r,topId,under){for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++){
    set(px_+dx,y,pz_+dz,topId);for(let dy=1;dy<=8;dy++)set(px_+dx,y+dy,pz_+dz,0);
    for(let dy=1;dy<=3;dy++){const b=y-dy;if(b>0)set(px_+dx,b,pz_+dz,under);}}}
  if(near(P.camp,8)){const{x,z,y}=P.camp;flat(x,z,y,4,1,2);set(x+1,y+1,z,16);
    for(let dx=-3;dx<=-1;dx++)for(let dz=-3;dz<=-1;dz++)set(x+dx,y,z+dz,9);
    [[-3,-3],[-1,-3],[-3,-1],[-1,-1]].forEach(c=>{set(x+c[0],y+1,z+c[1],7);set(x+c[0],y+2,z+c[1],7);});
    for(let dx=-3;dx<=-1;dx++)for(let dz=-3;dz<=-1;dz++)set(x+dx,y+3,z+dz,9);
    set(x-1,y+4,z-1,15);set(x+3,y+1,z+2,7);set(x+3,y+2,z+2,15);}
  if(near(P.beacon,8)){const{x,z,y}=P.beacon;
    for(let dx=-4;dx<=4;dx++)for(let dz=-4;dz<=4;dz++)if(dx*dx+dz*dz<=20)flat(x+dx,z+dz,y,0,17,3);
    [[-3,-3],[3,-3],[-3,3],[3,3]].forEach(c=>{for(let dy=1;dy<=3;dy++)set(x+c[0],y+dy,z+c[1],17);set(x+c[0],y+4,z+c[1],23);});
    set(x,y+1,z,18);}
  if(near(P.odo,7)){const{x,z,y}=P.odo;flat(x,z,y,3,9,2);
    [[-2,-2],[2,-2]].forEach(c=>{for(let dy=1;dy<=2;dy++)set(x+c[0],y+dy,z+c[1],7);});
    for(let dx=-2;dx<=2;dx++)for(let dz=-3;dz<=-1;dz++)set(x+dx,y+3,z+dz,9);
    set(x-2,y+3,z-2,23);set(x+3,y+1,z+2,16);}
  for(const p of P.ruins){if(!near(p,4))continue;const r=mulberry32(hash2(p.x,p.z,99));
    for(let i=0;i<10;i++){if(r()<.35)continue;const a=i/10*TAU,dx=Math.round(Math.cos(a)*2.5),dz=Math.round(Math.sin(a)*2.5),hh=heightAt(p.x+dx,p.z+dz);
      set(p.x+dx,hh+1,p.z+dz,17);if(r()<.3)set(p.x+dx,hh+2,p.z+dz,17);}}}
const FACES=[
  {d:[1,0,0],c:[[1,0,1],[1,0,0],[1,1,1],[1,1,0]],sh:.72},{d:[-1,0,0],c:[[0,0,0],[0,0,1],[0,1,0],[0,1,1]],sh:.72},
  {d:[0,1,0],c:[[0,1,1],[1,1,1],[0,1,0],[1,1,0]],sh:1},{d:[0,-1,0],c:[[0,0,0],[1,0,0],[0,0,1],[1,0,1]],sh:.5},
  {d:[0,0,1],c:[[0,0,1],[1,0,1],[0,1,1],[1,1,1]],sh:.84},{d:[0,0,-1],c:[[1,0,0],[0,0,0],[1,1,0],[0,1,0]],sh:.84}];
const AO_L=[.5,.7,.85,1];
/* Half-texel inset prevents atlas bleeding; UVs derive from the real atlas size (ART.aw/ah)
     so tiles never sample past the canvas edge (which read as transparent black). */
function tileUV(i){i|=0;if(!(i>=0))i=0;if(i>=TILE_COUNT)i%=TILE_COUNT; /* never sample empty atlas slots */
  const g=ART.grid||8,ts=16*(ART.aw||512)/(g*16),aw=ART.aw||512,ah=ART.ah||512,h=ts*.5; /* half-texel inset */
  const col=i%g,row=Math.floor(i/g);
  return[(col*ts+h)/aw,1-((row+1)*ts-h)/ah,((col+1)*ts-h)/aw,1-(row*ts+h)/ah];}
function buildChunkMesh(ch){
  const{cx,cz,data,hmap}=ch,x0=cx*16,z0=cz*16,nb={};
  for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){if(!dx&&!dz)continue;nb[dx+','+dz]=W.chunks.get(wkey(cx+dx,cz+dz));}
  function nget(x,y,z){if(y<0)return 14;if(y>=H)return 0;const lx=x-x0,lz=z-z0;
    if(lx>=0&&lx<16&&lz>=0&&lz<16)return data[lx+lz*16+y*256];
    const nc=nb[(lx>>4)+','+(lz>>4)];if(!nc||!nc.data)return -1;return nc.data[(x&15)+(z&15)*16+y*256];}
  function nsky(x,y,z){const lx=x-x0,lz=z-z0;let hm;
    if(lx>=0&&lx<16&&lz>=0&&lz<16)hm=hmap[lx+lz*16];else{const nc=nb[(lx>>4)+','+(lz>>4)];hm=nc&&nc.data?nc.hmap[(x&15)+(z&15)*16]:y;}
    const d=hm-y;return d<=0?1:Math.max(.28,1-d*.09);}
  function solidAt(x,y,z){const id=nget(x,y,z);return id>0&&B[id].solid;}
  const nearLights=[];W.lights.forEach(L=>{if(L.x>x0-10&&L.x<x0+26&&L.z>z0-10&&L.z<z0+26)nearLights.push(L);});
  /* Face-culling lookup: a neighbour chunk that hasn't generated yet returns -1 from nget, and
     the old code SKIPPED those faces entirely — so every chunk boundary rendered as holes /
     transparent blocks until a resmesh pass ran. Treat "unknown" like air (emit the face):
     worst case is one hidden extra quad, never a see-through world. */
  function cullAt(x,y,z){const id=nget(x,y,z);return id>=0&&id!==0&&!(B[id]&&B[id].trans);}
  const bk={o:{p:[],n:[],u:[],c:[],i:[]},c:{p:[],n:[],u:[],c:[],i:[]},w:{p:[],n:[],u:[],c:[],i:[]}};
  const tintCache={};
  function tintAt(x,z){const k=x+','+z;if(tintCache[k])return tintCache[k];const b=biomeAt(x,z,heightAt(x,z));
    return tintCache[k]=b==='forest'?[.82,1.04,.85]:b==='plains'?[1.06,1,.72]:[1,1,1];}
  function emitFace(key,x,y,z,f,tile,sky,tint,emis,vary){
    const b=bk[key],base=b.p.length/3,uv=tileUV(tile),ao=[0,0,0,0],d=f.d,ax=d[0]?0:d[1]?1:2,u=(ax+1)%3,v=(ax+2)%3;
    for(let k=0;k<4;k++){const c=f.c[k],su=c[u]?1:-1,sv=c[v]?1:-1,bx=x+d[0],by=y+d[1],bz=z+d[2],o1=[0,0,0],o2=[0,0,0];
      o1[u]=su;o2[v]=sv;
      const s1=solidAt(bx+o1[0],by+o1[1],bz+o1[2])?1:0,s2=solidAt(bx+o2[0],by+o2[1],bz+o2[2])?1:0,co=solidAt(bx+o1[0]+o2[0],by+o1[1]+o2[1],bz+o1[2]+o2[2])?1:0;
      ao[k]=(s1&&s2)?0:3-(s1+s2+co);}
    for(let k=0;k<4;k++){const c=f.c[k],vx=x+c[0],vy=y+c[1],vz=z+c[2];
      b.p.push(vx,vy,vz);b.n.push(d[0],d[1],d[2]);b.u.push(k%2?uv[2]:uv[0],k<2?uv[1]:uv[3]);
      const lum=f.sh*AO_L[ao[k]]*sky*vary;let r=lum*tint[0],g=lum*tint[1],bl=lum*tint[2];
      if(emis>0){r=Math.max(r,emis);g=Math.max(g,emis*.92);bl=Math.max(bl,emis*.8);}
      for(const L of nearLights){const dx=vx-(L.x+.5),dy=vy-(L.y+.5),dz=vz-(L.z+.5),dist=Math.sqrt(dx*dx+dy*dy+dz*dz);
        if(dist<9){const w=(1-dist/9)*(1-dist/9)*1.1;r+=w;g+=w*.6;bl+=w*.26;}}
      b.c.push(Math.min(1,r),Math.min(1,g),Math.min(1,bl));}
    if(ao[0]+ao[3]>ao[1]+ao[2])b.i.push(base,base+1,base+3,base,base+3,base+2);else b.i.push(base,base+1,base+2,base+2,base+1,base+3);}
  function emitBox(x,y,z,id,tiles,emis){const b=bk.c,box=B[id].box;
    for(let fi=0;fi<6;fi++){const f=FACES[fi],base=b.p.length/3,uv=tileUV(tiles[fi===2?0:fi===3?2:1]);
      for(let k=0;k<4;k++){const c=f.c[k];
        b.p.push(x+box[0]+c[0]*(box[3]-box[0]),y+box[1]+c[1]*(box[4]-box[1]),z+box[2]+c[2]*(box[5]-box[2]));
        b.n.push(f.d[0],f.d[1],f.d[2]);b.u.push(k%2?uv[2]:uv[0],k<2?uv[1]:uv[3]);
        let r=emis,g=emis*.9,bl=emis*.75;
        for(const L of nearLights){const dx=x-L.x,dy=y-L.y,dz=z-L.z,dist=Math.sqrt(dx*dx+dy*dy+dz*dz);if(dist<9){const w=(1-dist/9)*(1-dist/9);r+=w;g+=w*.6;bl+=w*.26;}}
        b.c.push(Math.min(1,r),Math.min(1,g),Math.min(1,bl));}
      b.i.push(base,base+1,base+2,base+2,base+1,base+3);}}
  function emitCross(x,y,z,tile,sky,tint){const b=bk.c,uv=tileUV(tile);
    for(const q of[[[.15,.15],[.85,.85]],[[.85,.15],[.15,.85]]]){const base=b.p.length/3;
      const pts=[[q[0][0],0,q[0][1]],[q[1][0],0,q[1][1]],[q[0][0],1,q[0][1]],[q[1][0],1,q[1][1]]];
      for(let k=0;k<4;k++){b.p.push(x+pts[k][0],y+pts[k][1],z+pts[k][2]);b.n.push(0,1,0);b.u.push(k%2?uv[2]:uv[0],k<2?uv[1]:uv[3]);
        const l=sky*.95;b.c.push(l*tint[0],l*tint[1],l*tint[2]);}
      b.i.push(base,base+1,base+2,base+2,base+1,base+3);}}
  for(let y=0;y<H;y++)for(let lz=0;lz<16;lz++)for(let lx=0;lx<16;lx++){
    const id=data[lx+lz*16+y*256];if(!id)continue;const def=B[id],x=x0+lx,z=z0+lz,vary=.96+(hash3(x,y,z,3)%7)*.012;
    if(def.cross){emitCross(x,y,z,def.t[1],nsky(x,y,z),def.tint?tintAt(x,z):[1,1,1]);continue;}
    if(def.box){emitBox(x,y,z,id,def.t,def.emis||.4);continue;}
    if(id===10){const above=nget(x,y+1,z);
      if(above!==10&&above!==20){const b=bk.w,base=b.p.length/3,uv=tileUV(12),sky=nsky(x,y+1,z);
        for(const[k,p]of[[0,[0,.88,1]],[1,[1,.88,1]],[2,[0,.88,0]],[3,[1,.88,0]]]){b.p.push(x+p[0],y+p[1],z+p[2]);b.n.push(0,1,0);b.u.push(k%2?uv[2]:uv[0],k<2?uv[1]:uv[3]);b.c.push(sky,sky,sky);}
        b.i.push(base,base+1,base+2,base+2,base+1,base+3);}
      for(const fi of[0,1,4,5]){const f=FACES[fi];if(nget(x+f.d[0],y,z+f.d[2])!==0)continue;
        const b=bk.w,base=b.p.length/3,uv=tileUV(12),sky=nsky(x+f.d[0],y,z+f.d[2]);
        for(let k=0;k<4;k++){const c=f.c[k];b.p.push(x+c[0],y+c[1]*.88,z+c[2]);b.n.push(f.d[0],0,f.d[2]);b.u.push(k%2?uv[2]:uv[0],k<2?uv[1]:uv[3]);b.c.push(sky*.85,sky*.85,sky*.9);}
        b.i.push(base,base+1,base+2,base+2,base+1,base+3);}
      continue;}
    const key=def.trans?'c':'o',tint=def.tint?tintAt(x,z):[1,1,1];
    for(let fi=0;fi<6;fi++){const f=FACES[fi],nx=x+f.d[0],ny=y+f.d[1],nz=z+f.d[2];
      if(cullAt(nx,ny,nz))continue; /* hidden by an opaque neighbour only */
      emitFace(key,x,y,z,f,fi===2?def.t[0]:fi===3?def.t[2]:def.t[1],nsky(nx,ny,nz),tint,def.emis,vary);}}
  const old=ch.meshes;ch.meshes={};
  for(const k of['o','c','w']){const b=bk[k];if(!b.i.length)continue;
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(b.c,3));
    g.setIndex(b.i);g.computeBoundingSphere();
    const m=new THREE.Mesh(g,k==='o'?R.matO:k==='c'?R.matC:R.matW);
    m.position.set(x0,0,z0);m.castShadow=k!=='w';m.receiveShadow=true;m.matrixAutoUpdate=false;m.updateMatrix();
    R.scene.add(m);ch.meshes[k]=m;}
  for(const k in old){R.scene.remove(old[k]);old[k].geometry.dispose();}}
function unloadChunk(k){const ch=W.chunks.get(k);if(!ch)return;
  for(const mk in ch.meshes){R.scene.remove(ch.meshes[mk]);ch.meshes[mk].geometry.dispose();}
  ch.lights.forEach(lk=>W.lights.delete(lk));W.chunks.delete(k);W.meshQ.delete(k);}
function streamWorld(){
  const cx=Math.floor(W.center.x)>>4,cz=Math.floor(W.center.z)>>4,Rd=W.radius,need=[];
  for(let dx=-Rd;dx<=Rd;dx++)for(let dz=-Rd;dz<=Rd;dz++){if(dx*dx+dz*dz>(Rd+.5)*(Rd+.5))continue;
    const k=wkey(cx+dx,cz+dz);if(!W.chunks.has(k))need.push({cx:cx+dx,cz:cz+dz,d:dx*dx+dz*dz,k});}
  need.sort((a,b)=>a.d-b.d);
  const have=new Set(W.genQ.map(q=>q.k));
  for(const n of need)if(!have.has(n.k)){W.genQ.push(n);have.add(n.k);}
  W.genQ=W.genQ.filter(q=>{const dx=q.cx-cx,dz=q.cz-cz;return dx*dx+dz*dz<=(Rd+1)*(Rd+1);});
  const far=(Rd+2)*(Rd+2);
  W.chunks.forEach((ch,k)=>{const dx=ch.cx-cx,dz=ch.cz-cz;if(dx*dx+dz*dz>far)unloadChunk(k);});}
function processQueues(budget){
  const t0=performance.now();
  while(W.genQ.length&&performance.now()-t0<budget){
    const q=W.genQ.shift();if(W.chunks.has(q.k))continue;
    W.chunks.set(q.k,genChunk(q.cx,q.cz));W.meshQ.add(q.k);
    for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]]){const nk=wkey(q.cx+dx,q.cz+dz);if(W.chunks.has(nk))W.meshQ.add(nk);}
    if(G.state==='loading')G.loadDone++;}
  while(W.meshQ.size&&performance.now()-t0<budget){
    const k=W.meshQ.values().next().value;W.meshQ.delete(k);
    const ch=W.chunks.get(k);if(ch&&ch.data){buildChunkMesh(ch);if(G.state==='loading')G.loadDone++;}}}
function rayVoxel(ox,oy,oz,dx,dy,dz,maxDist){
  let x=Math.floor(ox),y=Math.floor(oy),z=Math.floor(oz);
  const stx=dx>0?1:-1,sty=dy>0?1:-1,stz=dz>0?1:-1,tdx=Math.abs(1/dx),tdy=Math.abs(1/dy),tdz=Math.abs(1/dz);
  let tmx=dx!==0?(dx>0?x+1-ox:ox-x)*tdx:Infinity,tmy=dy!==0?(dy>0?y+1-oy:oy-y)*tdy:Infinity,tmz=dz!==0?(dz>0?z+1-oz:oz-z)*tdz:Infinity;
  let face=[0,0,0],t=0;
  for(let i=0;i<160;i++){if(t>maxDist)return null;const id=getBlock(x,y,z);
    if(id&&id!==10)return{x,y,z,id,face,dist:t};
    if(tmx<tmy&&tmx<tmz){x+=stx;t=tmx;tmx+=tdx;face=[-stx,0,0];}
    else if(tmy<tmz){y+=sty;t=tmy;tmy+=tdy;face=[0,-sty,0];}
    else{z+=stz;t=tmz;tmz+=tdz;face=[0,0,-stz];}}
  return null;}
function groundTop(x,z){const h=heightAt(x,z);for(let y=Math.min(H-2,h+8);y>0;y--){const b=getBlock(Math.floor(x),y,Math.floor(z));if(b&&B[b].solid)return y+1;}return h+1;}

/* ---------------- 3D ---------------- */
const R={renderer:null,scene:null,camera:null,sun:null,hemi:null,amb:null,skyMesh:null,skyU:null,stars:null,sunSpr:null,moonSpr:null,clouds:null,cloudData:[],beam:null,beam2:null,matO:null,matC:null,matW:null,waterTex:null,highlight:null,crack:null,crackTex:[],lightPool:[],glowPool:[],viewmodel:null,playerModel:null,vmCubeCache:{},vmPlane:null,vmIconMats:{}};
function init3D(){
  /* logarithmicDepthBuffer was the REAL cause of "transparent blocks": it disables three.js's
     depth-prepass and rewrites fragment depth, which corrupts alphaTest cutout sorting so whole
     faces (leaves, torches, grass) render fully see-through. It also costs fill-rate (lag).
     A 0.1–1000 near/far range needs no log buffer at all. */
  R.renderer=new THREE.WebGLRenderer({canvas:$('gl'),antialias:false,powerPreference:'high-performance',logarithmicDepthBuffer:false});
  R.renderer.setSize(innerWidth,innerHeight);
  if('outputColorSpace'in R.renderer)R.renderer.outputColorSpace=THREE.SRGBColorSpace;R.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  R.scene=new THREE.Scene();R.scene.background=new THREE.Color(0x7ec8ff);R.scene.fog=new THREE.Fog(0xbfe3ff,30,90);
  R.camera=new THREE.PerspectiveCamera(clamp(S.fov,60,100),innerWidth/innerHeight,.1,700);R.camera.rotation.order='YXZ';R.scene.add(R.camera);
  R.hemi=new THREE.HemisphereLight(0xbfd8ff,0x6a5a44,.7);R.scene.add(R.hemi);
  R.amb=new THREE.AmbientLight(0x404860,.14);R.scene.add(R.amb);
  R.sun=new THREE.DirectionalLight(0xfff2d4,1.1);R.sun.castShadow=true;
  Object.assign(R.sun.shadow.camera,{left:-38,right:38,top:38,bottom:-38,near:1,far:200});
  R.sun.shadow.bias=-.0006;R.sun.shadow.normalBias=.03;R.sun.shadow.camera.updateProjectionMatrix();
  R.scene.add(R.sun);R.scene.add(R.sun.target);
  R.skyU={top:{value:new THREE.Color(0x4a9fe8)},bot:{value:new THREE.Color(0xbfe3ff)}};
  R.skyMesh=new THREE.Mesh(new THREE.SphereGeometry(420,20,12),new THREE.ShaderMaterial({uniforms:R.skyU,side:THREE.BackSide,depthWrite:false,fog:false,
    vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'uniform vec3 top;uniform vec3 bot;varying vec3 vP;void main(){float h=normalize(vP).y;gl_FragColor=vec4(mix(bot,top,pow(max(h,0.0),0.65)),1.0);}'}));
  R.skyMesh.renderOrder=-2;R.skyMesh.frustumCulled=false;R.scene.add(R.skyMesh);
  const sp=[],sr=mulberry32(42);for(let i=0;i<550;i++){const a=sr()*TAU,e=sr()*Math.PI*.48+.03;sp.push(Math.cos(a)*Math.cos(e)*390,Math.sin(e)*390,Math.sin(a)*Math.cos(e)*390);}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));
  R.stars=new THREE.Points(sg,new THREE.PointsMaterial({color:0xdfe8ff,size:1.6,sizeAttenuation:false,transparent:true,opacity:0,depthWrite:false,fog:false}));
  R.stars.renderOrder=-1;R.stars.frustumCulled=false;R.scene.add(R.stars);
  function radialTex(inner,outer){const c=mkC(64,64),x=c.getContext('2d'),g=x.createRadialGradient(32,32,4,32,32,30);
    g.addColorStop(0,inner);g.addColorStop(.4,outer);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);}
  R.sunSpr=new THREE.Sprite(new THREE.SpriteMaterial({map:radialTex('rgba(255,244,214,1)','rgba(255,180,80,.55)'),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));
  R.sunSpr.scale.set(60,60,1);R.scene.add(R.sunSpr);
  const mc=mkC(32,32),mx=mc.getContext('2d');mx.fillStyle='#e8ecf4';mx.beginPath();mx.arc(16,16,12,0,TAU);mx.fill();
  mx.fillStyle='#c4ccdc';[[10,10,3],[20,14,2],[13,20,2.5],[21,21,1.5]].forEach(p=>{mx.beginPath();mx.arc(p[0],p[1],p[2],0,TAU);mx.fill();});
  R.moonSpr=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(mc),transparent:true,depthWrite:false,fog:false}));
  R.moonSpr.scale.set(22,22,1);R.scene.add(R.moonSpr);
  /* BUG FIX (majority of blocks invisible): these two InstancedMeshes were never given an
     instance matrix, so all 26 instances sat at the ORIGIN as a single 1×1×1 white cube —
     permanently in view of every camera angle. Being transparent + depthWrite-less, they were
     painted OVER the middle of the screen every frame, washing out / hiding most terrain
     ("blocks don't load / are transparent") and costing full-screen alpha blending (lag).
     Clouds are actually drawn per-frame by pUpdate via setMatrixAt, so count starts at 0. */
  R.clouds=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshLambertMaterial({color:0xffffff,transparent:true,opacity:.78}),26);
  R.clouds.count=0;R.clouds.frustumCulled=false;R.clouds.visible=false;R.scene.add(R.clouds);
  const cr=mulberry32(7);for(let i=0;i<26;i++)R.cloudData.push({x:cr()*320-160,z:cr()*320-160,s:10+cr()*16,d:6+cr()*10,sp:.6+cr()*.8});
  /* CRITICAL FIX (transparent / "not loading" blocks): the atlas canvas built in buildArt() is
     now a SQUARE power-of-two canvas (128×128, 8×8 slot grid). Previously it was 128×64:
     WebGL1 refuses mipmaps for NPOT textures, so three.js silently dropped generateMipmaps and
     fell back to bilinear LINEAR sampling — every block face shimmered at distance, and the
     clear-cut foliage tiles (leaves/torch/grass/bush) averaged their alpha below the discard
     threshold and rendered fully transparent. With true NearestMipmap mipmapping restored,
     alphaTest .5 gives crisp, stable cutouts that never wash out. */
  const atlasTex=new THREE.CanvasTexture(ART.atlas);atlasTex.magFilter=THREE.NearestFilter;
  atlasTex.generateMipmaps=true;atlasTex.minFilter=THREE.NearestMipmapLinearFilter;
  if(atlasTex.anisotropy!==undefined)atlasTex.anisotropy=Math.min(4,R.renderer.capabilities.getMaxAnisotropy());
  atlasTex.wrapS=atlasTex.wrapT=THREE.ClampToEdgeWrapping; /* never tile/wrap outside real tiles */
  if('colorSpace'in atlasTex)atlasTex.colorSpace=THREE.SRGBColorSpace; /* correct gamma for canvas art */
  R.matO=new THREE.MeshLambertMaterial({map:atlasTex,vertexColors:true});
  /* Cutout material (leaves/torch/bush/grass): alphaTest .5 with depthWrite ON. The old
     depthWrite:false + renderOrder:3 combo made transparent foliage sort against the sky and
     each other every frame — massive overdraw (lag) AND self-erasing faces that read as
     "blocks not loading". alpha-tested cutouts are depth-safe; no blending order needed. */
  /* ROOT CAUSE of "blocks not loading / transparent": `transparent:true` here. alphaTest alone
     discards the hole pixels (leaves/torch/grass/bush) while keeping the mesh in the OPAQUE
     render queue with correct depth. Adding transparent:true instead routes cutout meshes through
     the TRANSPARENT queue — sorted back-to-front per frame — so foliage quads erase each other's
     faces and anything drawn behind them shows straight through ("invisible blocks"), plus a big
     overdraw cost ("lag"). No blending is actually wanted here, so it must be false. */
  R.matC=new THREE.MeshLambertMaterial({map:atlasTex,vertexColors:true,transparent:false,alphaTest:.5,depthWrite:true,side:THREE.DoubleSide});
  const wc=mkC(32,32);wc.getContext('2d').drawImage(ART.tiles[12],0,0,32,32);
  R.waterTex=new THREE.CanvasTexture(wc);R.waterTex.wrapS=R.waterTex.wrapT=THREE.RepeatWrapping;R.waterTex.magFilter=THREE.NearestFilter;R.waterTex.minFilter=THREE.NearestFilter;
  R.matW=new THREE.MeshLambertMaterial({map:R.waterTex,vertexColors:true,transparent:true,opacity:.72,depthWrite:false});
  R.highlight=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.002,1.002,1.002)),new THREE.LineBasicMaterial({color:0xff7a29,transparent:true,opacity:.85}));
  R.highlight.visible=false;R.scene.add(R.highlight);
  for(let s=0;s<4;s++){const c=mkC(16,16),x=c.getContext('2d');x.strokeStyle='rgba(10,8,6,.9)';const rr=mulberry32(100+s);
    for(let l=0;l<3+s*3;l++){x.beginPath();let a=8,b=8;x.moveTo(a,b);for(let st=0;st<3+s;st++){a+=rr()*6-3;b+=rr()*6-3;x.lineTo(a,b);}x.stroke();}
    const t=new THREE.CanvasTexture(c);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestFilter;R.crackTex.push(t);}
  R.crack=new THREE.Mesh(new THREE.BoxGeometry(1.004,1.004,1.004),new THREE.MeshBasicMaterial({map:R.crackTex[0],transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
  R.crack.visible=false;R.scene.add(R.crack);
  R.beam=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,130,8,1,true),new THREE.MeshBasicMaterial({color:0xb07cff,transparent:true,opacity:.16,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));
  R.beam2=new THREE.Mesh(new THREE.CylinderGeometry(1.4,1.4,130,8,1,true),new THREE.MeshBasicMaterial({color:0xb07cff,transparent:true,opacity:.06,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));
  R.beam.visible=R.beam2.visible=false;R.scene.add(R.beam);R.scene.add(R.beam2);
  for(let i=0;i<6;i++){const L=new THREE.PointLight(0xff9a3c,0,10,2);R.scene.add(L);R.lightPool.push(L);}
  const glowTex=radialTex('rgba(255,200,120,.9)','rgba(255,120,40,.35)');
  for(let i=0;i<18;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));s.visible=false;R.scene.add(s);R.glowPool.push(s);}
  R.viewmodel=new THREE.Group();R.camera.add(R.viewmodel);R.vmPlane=new THREE.PlaneGeometry(.55,.55);
  R.playerModel=buildPlayerModel();R.playerModel.visible=false;R.scene.add(R.playerModel);
  $('gl').addEventListener('webglcontextlost',e=>{e.preventDefault();showError('The graphics context was lost. Reload to reforge the world.');});
  applyQuality();}
const MATCACHE={};
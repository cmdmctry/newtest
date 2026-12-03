
(function(){
  var failed=false, wd;
  window.__emberBooted=false;
  window.__emberFail=function(msg){
    if(failed)return; failed=true; clearTimeout(wd);
    var l=document.getElementById('screen-loading'); if(l)l.classList.add('hidden');
    var t=document.getElementById('screen-title'); if(t)t.classList.add('hidden');
    document.getElementById('err-msg').textContent=String((msg&&msg.message)||msg||'Unknown error');
    document.getElementById('screen-error').classList.remove('hidden');
  };
  window.addEventListener('error',function(e){
    if(!window.__emberBooted)window.__emberFail(e.message||'Script error');
    else console.error(e.error||e.message);
  });
  window.addEventListener('unhandledrejection',function(e){
    console.error(e.reason);
    if(!window.__emberBooted)window.__emberFail((e.reason&&e.reason.message)||e.reason||'Async boot failure');
  });
  wd=setTimeout(function(){if(!window.__emberBooted)window.__emberFail('Startup timed out. A CDN may be blocked — check your connection and reload.');},30000);
  document.getElementById('btn-reload').addEventListener('click',function(){location.reload();});
  var urls=[
    'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',
    'https://unpkg.com/three@0.128.0/build/three.min.js',
    'https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js'
  ], i=0;
  function next(){
    if(failed)return;
    if(i>=urls.length){window.__emberFail('Could not load the 3D engine from any CDN. Check your connection and reload.');return;}
    var st=document.getElementById('load-stage'); if(st)st.textContent='loading engine · source '+(i+1)+'/'+urls.length;
    var s=document.createElement('script'); s.src=urls[i++];
    s.onload=function(){
      if(failed)return;
      if(!window.THREE){next();return;}
      if(typeof window.__EMBER_BOOT__!=='function'){window.__emberFail('Game script failed to initialize (see console).');return;}
      try{window.__EMBER_BOOT__();}catch(e){console.error(e);window.__emberFail('Boot failure: '+(e.message||e));}
    };
    s.onerror=next;
    document.head.appendChild(s);
  }
  next();
})();

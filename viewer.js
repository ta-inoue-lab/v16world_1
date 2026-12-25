'use strict';
(async()=>{
 const $=id=>document.getElementById(id), canvas=$('canvas'), cover=$('cover');
 const manifest={"engine":"engine.js","runtime":{"bytes":32012415,"parts":[["data/runtime-000-fa18585a2d8d.js",4194304,"fa18585a2d8daa7806f004ba93e202bf3eac341c3639372dbf0fe75c7469ce49"],["data/runtime-001-9efeeacc692b.js",4194304,"9efeeacc692bc18c13c3d92baa700a940fdd7ca7f0def1131296934c9f3e31d4"],["data/runtime-002-0a9c218aa680.js",4194304,"0a9c218aa6801c9ba357df8e014a87c1e1842e1c97b771202f4cb2623f496809"],["data/runtime-003-18f3754fe769.js",4194304,"18f3754fe76997687a19c95513842b1a711b25d069fe8753f5cafaf419068a48"],["data/runtime-004-7278247316bb.js",4194304,"7278247316bb9fe1d886fb9572430cdc44af799791bedb34c20a64fe5d832941"],["data/runtime-005-57c239b28fb9.js",4194304,"57c239b28fb911e507bf4ee35228dc4affd6a1eedeac7702dc23988708187661"],["data/runtime-006-4e8d803f3670.js",4194304,"4e8d803f3670a8b8ddd8be3725175a0647c3ad7a797ffb15f0e49e273dd145c0"],["data/runtime-007-30a0fe1abfd9.js",2652287,"30a0fe1abfd933acb2c7bb23da5610652a85b72d0b93577ebc18e742f095d0a9"]]},"scene":{"bytes":19838352,"parts":[["data/town-000-58ed18397e8b.js",4194304,"58ed18397e8b5c117d10b606b305bcfeb0ae35418ab885d75988eb100485d22b"],["data/town-001-a3b3e27a658c.js",4194304,"a3b3e27a658c71b02a0f3f34d93c3767db02ec391bf68c6f733995541e1dd437"],["data/town-002-616093ab6b65.js",4194304,"616093ab6b658a54ecb7584157001979912617898008ba2fe708393db726f60e"],["data/town-003-9071e4b35889.js",4194304,"9071e4b35889510704fc13574f9ba4661f4b4d10caf2761ca0865859e1f2701f"],["data/town-004-e364d52aaca2.js",3061136,"e364d52aaca2485cb7a6aca41a0435e4cd2c2c571953a095d9802b81d651c27a"]]}};
 let stopped=false, done=0, total=manifest.scene.bytes+manifest.runtime.bytes;
 const show=(s,n)=>{if(!stopped){$('step').textContent=s;$('pct').textContent=n+'%';$('fill').style.width=n+'%'}};
 function fail(e){
  if(stopped)return;
  stopped=true;cover.hidden=false;$('pct').textContent='';$('step').textContent=String(e.message||e);
  $('retry').hidden=false;$('retry').onclick=()=>location.reload();console.error(e);
 }
 canvas.addEventListener('webglcontextlost',()=>fail('WebGL が停止しました。他のタブを閉じ、再度開いてください。'));
 window.addEventListener('unhandledrejection',e=>fail(e.reason||'起動エラー'));
 function script(file){
  return new Promise((ok,bad)=>{
   let s=document.createElement('script');s.src=file;
   s.onload=()=>{s.remove();ok()};
   s.onerror=()=>{s.remove();bad(Error(file+' を開けません。ZIP 全体を展開し、フォルダ構成を保ってください。'))};
   document.head.append(s);
  });
 }
 async function read(m,label){
  const out=new Uint8Array(m.bytes);
  let offset=0;
  for(let [file,size,hash] of m.parts){
   await script(file);
   let s=window.fpData;delete window.fpData;
   if(typeof s!=='string')throw Error(file+' のデータがありません');
   let bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(s):Uint8Array.from(atob(s),x=>x.charCodeAt(0));
   s=null;
   const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
   const block=new Uint8Array(await new Response(stream).arrayBuffer());
   if(block.length!==size)throw Error(file+' のサイズが一致しません');
   if(globalThis.crypto?.subtle){
    const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',block));
    if(Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('')!==hash)throw Error(file+' が別の版と混在しています');
   }
   out.set(block,offset);offset+=size;done+=size;
   show(label,Math.floor(90*done/total));
  }
  if(offset!==m.bytes)throw Error('ワールドデータが不足しています');
  return out;
 }
 try{
  if(!window.WebAssembly||!window.DecompressionStream||!document.createElement('canvas').getContext('webgl2'))throw Error('WebGL 2 と WebAssembly を有効にした最新版の Chrome または Edge で開いてください。');
  show('Loading engine',0);
  await script(manifest.engine);
  let wasm=await read(manifest.runtime,'Loading engine');
  window.fpRuntime=()=>Promise.resolve(new Response(wasm,{headers:{'Content-Type':'application/wasm'}}));
  const app=new Engine({canvas,executable:'index',canvasResizePolicy:2,focusCanvas:true,persistentPaths:[],args:['--main-pack','index.pck','--audio-driver','Dummy'],onPrintError:msg=>console.error(msg)});
  await app.init('index');
  delete window.fpRuntime;wasm=null;
  await app.preloadFile(await read(manifest.scene,'Loading streets and buildings'),'index.pck');
  show('Building district',95);
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  await app.start();
  await new Promise((res,rej)=>{const t=performance.now();function check(){if(window.townControls.ready)return res();if(performance.now()-t>40000)return rej(Error('起動できませんでした。WebGL 2 を確認してください。'));requestAnimationFrame(check)}check()});show('Opening map',100);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!stopped){cover.hidden=true;canvas.focus()}}));
 }catch(e){fail(e)}
})();

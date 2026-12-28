(function(){
'use strict';
function bind(viewer,stage,toolbar,status){
 if(!viewer||!stage||!toolbar)return;
 var button=document.getElementById('assetWalkthroughToggle');
 if(!button){button=document.createElement('button');button.type='button';button.id='assetWalkthroughToggle';button.title='Masuk Walkthrough';button.setAttribute('aria-label','Masuk Walkthrough');button.textContent='🚶';toolbar.appendChild(button);}
 var panel=document.getElementById('assetWalkthroughControls');
 if(!panel){
  panel=document.createElement('div');panel.id='assetWalkthroughControls';panel.setAttribute('aria-label','Kontrol berjalan virtual');
  panel.innerHTML='<div class="tk-walk-look-hint">Geser model untuk melihat sekeliling</div><div class="tk-walk-pad"><button type="button" data-walk="forward" aria-label="Maju">▲</button><button type="button" data-walk="strafeLeft" aria-label="Ke kiri">◀</button><button type="button" data-walk="back" aria-label="Mundur">▼</button><button type="button" data-walk="strafeRight" aria-label="Ke kanan">▶</button></div><div class="tk-walk-turn"><button type="button" data-walk="turnLeft" aria-label="Putar kiri">↶</button><button type="button" data-walk="turnRight" aria-label="Putar kanan">↷</button></div>';
  stage.appendChild(panel);
 }
 if(stage.dataset.walkBound==='true'){button.onclick=function(){if(button.getAttribute('aria-pressed')==='true'){viewer.stopWalkthrough();panel.classList.remove('tk-active');stage.classList.remove('tk-walking');button.setAttribute('aria-pressed','false');button.title='Masuk Walkthrough';button.textContent='🚶';setStatus('Walkthrough selesai. Kamera 3D kembali ke tampilan sebelumnya.');}else{var result=viewer.startWalkthrough();if(result.ok){panel.classList.add('tk-active');stage.classList.add('tk-walking');button.setAttribute('aria-pressed','true');button.title='Keluar Walkthrough';button.textContent='✕';setStatus(result.message);}else setStatus(result.message);}};return;}
 var active=false,canvas=viewer.canvas,pointer=null;
 var style=document.getElementById('assetWalkthroughStyles');
 if(!style){style=document.createElement('style');style.id='assetWalkthroughStyles';style.textContent='#assetWalkthroughControls{display:none;position:absolute;z-index:5;left:10px;right:10px;bottom:48px;align-items:flex-end;justify-content:space-between;gap:12px;pointer-events:none}#assetWalkthroughControls.tk-active{display:flex}#assetWalkthroughControls button{pointer-events:auto;touch-action:none;user-select:none;width:48px;height:48px;border:1px solid #d7e1e9;border-radius:14px;background:#17232ddd;color:#fff;font-size:22px;font-weight:700;box-shadow:0 2px 8px #0006}#assetWalkthroughControls button:active,#assetWalkthroughControls button.tk-held{background:#3278a8}#assetWalkthroughControls .tk-walk-pad{display:grid;grid-template-columns:repeat(3,48px);grid-template-rows:repeat(2,48px);gap:5px}#assetWalkthroughControls [data-walk=forward]{grid-column:2;grid-row:1}#assetWalkthroughControls [data-walk=strafeLeft]{grid-column:1;grid-row:2}#assetWalkthroughControls [data-walk=back]{grid-column:2;grid-row:2}#assetWalkthroughControls [data-walk=strafeRight]{grid-column:3;grid-row:2}#assetWalkthroughControls .tk-walk-turn{display:flex;gap:6px}.tk-walk-look-hint{position:absolute;left:50%;bottom:112px;transform:translateX(-50%);white-space:nowrap;background:#17232dcc;color:#fff;border-radius:20px;padding:5px 10px;font-size:11px;pointer-events:none}#assetWalkthroughToggle[aria-pressed=true]{background:#286b91;color:#fff;border-color:#7bc6ec}#asset3DStage.tk-walking .asset-3d-hint{color:#fff}#asset3DStage.tk-walking .asset-3d-wrap canvas{cursor:grab}@media(max-width:390px){#assetWalkthroughControls button{width:42px;height:42px}#assetWalkthroughControls .tk-walk-pad{grid-template-columns:repeat(3,42px);grid-template-rows:repeat(2,42px)}}';document.head.appendChild(style);}
 function setStatus(message){if(status)status.textContent=message;}
 function stop(){if(!active)return;active=false;viewer.stopWalkthrough();panel.classList.remove('tk-active');stage.classList.remove('tk-walking');button.setAttribute('aria-pressed','false');button.title='Masuk Walkthrough';button.textContent='🚶';panel.querySelectorAll('button').forEach(function(b){b.classList.remove('tk-held');});setStatus('Walkthrough selesai. Kamera 3D kembali ke tampilan sebelumnya.');}
 function start(){var result=viewer.startWalkthrough();if(!result.ok){setStatus(result.message);return;}active=true;panel.classList.add('tk-active');stage.classList.add('tk-walking');button.setAttribute('aria-pressed','true');button.title='Keluar Walkthrough';button.textContent='✕';setStatus(result.message);}
 button.onclick=function(){if(active)stop();else start();};
 panel.querySelectorAll('[data-walk]').forEach(function(b){
  var key=b.getAttribute('data-walk'),map={forward:['forward',1],back:['forward',-1],strafeLeft:['strafe',-1],strafeRight:['strafe',1],turnLeft:['turn',-1],turnRight:['turn',1]},entry=map[key];
  function press(e){if(!active||!entry)return;e.preventDefault();b.classList.add('tk-held');viewer.setWalkInput(entry[0],entry[1]);}
  function release(e){if(e)e.preventDefault();b.classList.remove('tk-held');if(!active||!entry)return;viewer.setWalkInput(entry[0],0);}
  b.onpointerdown=press;b.onpointerup=release;b.onpointercancel=release;b.onlostpointercapture=release;b.oncontextmenu=function(e){e.preventDefault();};
 });
 canvas.addEventListener('pointerdown',function(e){if(!active||e.pointerType==='mouse'&&e.button!==0)return;pointer={id:e.pointerId,x:e.clientX,y:e.clientY};try{canvas.setPointerCapture(e.pointerId);}catch(ignore){}e.preventDefault();},true);
 canvas.addEventListener('pointermove',function(e){if(!active||!pointer||pointer.id!==e.pointerId)return;var dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;pointer.x=e.clientX;pointer.y=e.clientY;viewer.lookWalk(dx,dy);e.preventDefault();},true);
 function releaseLook(e){if(pointer&&(!e||e.pointerId===pointer.id))pointer=null;}
 canvas.addEventListener('pointerup',releaseLook,true);canvas.addEventListener('pointercancel',releaseLook,true);
 stage.addEventListener('fullscreenchange',function(){if(active&&viewer.resize)viewer.resize();});
 stage.dataset.walkBound='true';
}
window.TukangKitWalkthroughUI={bind:bind};
})();

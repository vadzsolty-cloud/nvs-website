(()=>{
 const dock=document.querySelector('[data-home-playlist]');if(!dock)return;
 const t=JSON.parse(dock.dataset.copy),videos=JSON.parse(dock.dataset.videos);
 const find=s=>dock.querySelector(s),panel=find('.playlist-panel'),launch=find('[data-playlist-launch]'),host=find('.playlist-video-host'),poster=find('.playlist-poster'),status=find('[role=status]');
 const play=find('[data-playlist-play]'),sound=find('[data-playlist-sound]'),picker=find('[data-playlist-select]');
 const motion=matchMedia('(prefers-reduced-motion: reduce)'),saveData=navigator.connection?.saveData===true;
 const permitted=()=>document.querySelector('#consent-facebook')?.checked===true;
 let index=0,active=null,serial=0,wanted=false,audible=false,dismissed=false,sdkPromise=null,subscribed=false,readyTimer,permissionOpener=null,startAfterConsent=false;
 const failed=new Set();
 function delegatePlayback(){for(const frame of host.querySelectorAll('iframe')){frame.setAttribute('allow','autoplay; fullscreen; encrypted-media; picture-in-picture');frame.allowFullscreen=true;}}
 new MutationObserver(delegatePlayback).observe(host,{childList:true,subtree:true});
 function labels(){play.textContent=wanted?t.pause:t.play;play.setAttribute('aria-pressed',String(wanted));sound.textContent=audible?t.mute:t.sound;sound.setAttribute('aria-pressed',String(audible));}
 function expand(value){panel.hidden=!value;launch.hidden=value;launch.setAttribute('aria-expanded',String(value));dock.classList.toggle('is-expanded',value);}
 function dispose(){clearTimeout(readyTimer);const old=active;active=null;if(old){try{old.player?.pause();}catch{}for(const subscription of old.subscriptions)subscription?.release?.();}host.replaceChildren();dock.removeAttribute('data-playing');poster.hidden=false;}
 function selectVideo(n){index=(n+videos.length)%videos.length;const video=videos[index];find('[data-playlist-title]').textContent=video.title;find('[data-playlist-count]').textContent=(index+1)+' / '+videos.length;find('[data-playlist-source]').href=video.url;picker.value=String(index);poster.src=video.poster;poster.alt=video.title;}
 function applySound(player){if(audible){player.setVolume(.65);player.unmute();}else player.mute();}
 function blocked(entry){if(active!==entry)return;wanted=false;status.textContent=t.tap;labels();}
 function fail(entry){
  if(active!==entry)return;failed.add(index);dispose();
  const next=videos.findIndex((_,n)=>!failed.has((index+1+n)%videos.length));
  if(next>=0&&wanted&&permitted()&&!document.hidden){selectVideo(index+1+next);start();}
  else{wanted=false;status.textContent=t.unavailable;labels();}
 }
 function ready(message){
  const entry=active;if(!entry||message.type!=='video'||message.id!==entry.id)return;
  entry.player=message.instance;clearTimeout(readyTimer);delegatePlayback();
  const on=(event,callback)=>entry.subscriptions.push(entry.player.subscribe(event,callback));
  try{
   on('startedPlaying',()=>{if(active!==entry)return;clearTimeout(readyTimer);entry.started=true;poster.hidden=true;dock.dataset.playing='true';wanted=true;status.textContent=audible?'':t.ready;labels();});
   on('paused',()=>{if(active!==entry||!entry.started||document.hidden)return;wanted=false;dock.removeAttribute('data-playing');labels();});
   on('finishedPlaying',()=>{if(active!==entry||!wanted)return;move(1);});
   on('error',()=>fail(entry));
   applySound(entry.player);
   if(wanted&&!document.hidden&&permitted()){readyTimer=setTimeout(()=>blocked(entry),10000);entry.player.play();}else entry.player.pause();
  }catch{fail(entry);}
 }
 function sdk(){
  if(sdkPromise)return sdkPromise;
  sdkPromise=new Promise((resolve,reject)=>{
   let timeout;
   const complete=()=>{if(!window.FB?.XFBML||!window.FB?.Event)return;clearTimeout(timeout);if(!subscribed){window.FB.Event.subscribe('xfbml.ready',ready);subscribed=true;}resolve(window.FB);};
   if(window.FB?.XFBML){complete();return;}
   const previous=window.fbAsyncInit;window.fbAsyncInit=()=>{previous?.();complete();};
   if(!document.querySelector('#fb-root')){const root=document.createElement('div');root.id='fb-root';document.body.append(root);}
   const script=document.createElement('script');script.id='nvs-home-facebook-sdk';script.async=true;
   script.src='https://connect.facebook.net/'+({hu:'hu_HU',ro:'ro_RO',en:'en_US'}[document.documentElement.lang]||'en_US')+'/sdk.js#xfbml=0&version=v24.0';
   const error=()=>{clearTimeout(timeout);script.remove();sdkPromise=null;reject(new Error('Facebook SDK unavailable'));};script.onerror=error;timeout=setTimeout(error,12000);document.head.append(script);
  });return sdkPromise;
 }
 async function start(){
  dispose();if(!permitted()||!wanted||document.hidden)return;
  status.textContent=t.loading;const plugin=document.createElement('div');plugin.className='fb-video';plugin.id='nvs-playlist-'+(++serial);
  plugin.dataset.href=videos[index].url;plugin.dataset.width=String(Math.max(100,Math.round((find('.playlist-stage').clientHeight||260)*9/16)));
  plugin.dataset.autoplay='false';plugin.dataset.showText='false';plugin.dataset.allowfullscreen='true';host.append(plugin);
  const entry={id:plugin.id,player:null,subscriptions:[],started:false};active=entry;
  try{const api=await sdk();if(active!==entry||!permitted()||!wanted||document.hidden)return;readyTimer=setTimeout(()=>fail(entry),16000);api.XFBML.parse(host);}
  catch{if(active===entry){dispose();wanted=false;status.textContent=t.unavailable;labels();}}
 }
 function move(direction){dispose();selectVideo(index+direction);wanted=true;labels();start();}
 function preferences(){startAfterConsent=true;permissionOpener={x:scrollX,y:scrollY};document.querySelector('[data-privacy-settings]')?.click();status.textContent=t.permission;}
 function resume(){
  if(!permitted()){preferences();return;}
  wanted=true;failed.delete(index);labels();
  if(active?.player){try{applySound(active.player);active.player.play();status.textContent='';clearTimeout(readyTimer);const entry=active;readyTimer=setTimeout(()=>{if(!dock.hasAttribute('data-playing'))blocked(entry);},10000);}catch{fail(active);}}else start();
 }
 launch.addEventListener('click',()=>{dismissed=false;expand(true);if(active)return;audible=true;labels();resume();});
 play.addEventListener('click',()=>{if(wanted){wanted=false;clearTimeout(readyTimer);try{active?.player?.pause();}catch{}dock.removeAttribute('data-playing');labels();}else resume();});
 sound.addEventListener('click',()=>{audible=!audible;labels();if(active?.player){try{applySound(active.player);}catch{status.textContent=t.error;}}else if(audible)resume();});
 find('[data-playlist-previous]').addEventListener('click',()=>{if(!permitted()){preferences();return;}move(-1);});
 find('[data-playlist-next]').addEventListener('click',()=>{if(!permitted()){preferences();return;}move(1);});
 picker.addEventListener('change',()=>{const n=Number(picker.value);if(!Number.isInteger(n)||n<0||n>=videos.length)return;dispose();selectVideo(n);if(permitted())resume();else preferences();});
 find('[data-playlist-collapse]').addEventListener('click',()=>{expand(false);launch.textContent=t.expand;launch.focus({preventScroll:true});});
 find('[data-playlist-close]').addEventListener('click',()=>{dismissed=true;wanted=false;audible=false;dispose();expand(false);launch.textContent=t.open;labels();launch.focus({preventScroll:true});});
 function consent(){
  if(permissionOpener){const {x,y}=permissionOpener;permissionOpener=null;queueMicrotask(()=>{play.focus({preventScroll:true});scrollTo({left:x,top:y,behavior:'instant'});});}
  const manual=startAfterConsent;startAfterConsent=false;
  if(!permitted()){wanted=false;audible=false;dispose();document.querySelector('#fb-root')?.replaceChildren();status.textContent=t.permission;labels();return;}
  if(!dismissed&&(manual||(!motion.matches&&!saveData))&&!active){wanted=true;expand(true);labels();start();}
 }
 document.addEventListener('nvs-consent-change',consent);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(readyTimer);dock.removeAttribute('data-playing');try{active?.player?.pause();}catch{}}else if(wanted){if(active?.player)resume();else start();}});
 motion.addEventListener?.('change',()=>{if(motion.matches){wanted=false;dispose();expand(false);labels();}});
 addEventListener('pagehide',()=>{wanted=false;dispose();});
 dock.hidden=false;labels();consent();
})();

(()=>{
 const dock=document.querySelector('[data-home-playlist]'),launch=document.querySelector('[data-playlist-launch]');if(!dock||!launch)return;
 const t=JSON.parse(dock.dataset.copy),videos=JSON.parse(dock.dataset.videos),find=s=>dock.querySelector(s);
 const panel=find('.playlist-panel'),host=find('.playlist-video-host'),poster=find('.playlist-poster'),status=find('[role=status]');
 const play=find('[data-playlist-play]'),sound=find('[data-playlist-sound]'),picker=find('[data-playlist-select]'),list=find('[data-playlist-list]');
 const permitted=()=>document.querySelector('#consent-facebook')?.checked===true;
 let index=0,active=null,serial=0,wanted=false,audible=false,muted=true,expanded=false,sdkPromise=null,subscribed=false,readyTimer,permissionOpener=null;
 const failed=new Set(),soundTimers=new Set();
 const name=(button,label)=>{button.setAttribute('aria-label',label);button.title=label;};
 function labels(){
  name(play,wanted?t.pause:t.play);play.setAttribute('aria-pressed',String(wanted));
  find('[data-playlist-glyph=play]').hidden=wanted;find('[data-playlist-glyph=pause]').hidden=!wanted;
  name(sound,muted?t.sound:t.mute);sound.setAttribute('aria-pressed',String(!muted));
  find('[data-playlist-glyph=muted]').hidden=!muted;find('[data-playlist-glyph=volume]').hidden=muted;
  launch.dataset.playing=String(dock.hasAttribute('data-playing'));name(launch,active?t.expand:t.open);
 }
 function expand(value){expanded=value;panel.hidden=!value;dock.hidden=!value;launch.setAttribute('aria-expanded',String(value));dock.classList.toggle('is-expanded',value);obscured();}
 function obscured(){const privacy=document.querySelector('#privacy-preferences');dock.dataset.obscured=String(!!(privacy&&!privacy.hidden)||!!document.querySelector('dialog[open]'));}
 const privacy=document.querySelector('#privacy-preferences');if(privacy)new MutationObserver(obscured).observe(privacy,{attributes:true,attributeFilter:['hidden']});
 for(const dialog of document.querySelectorAll('dialog'))new MutationObserver(obscured).observe(dialog,{attributes:true,attributeFilter:['open']});
 function delegatePlayback(){for(const frame of host.querySelectorAll('iframe')){frame.setAttribute('allow','autoplay; fullscreen; encrypted-media; picture-in-picture');frame.allowFullscreen=true;}}
 new MutationObserver(delegatePlayback).observe(host,{childList:true,subtree:true});
 function fitVideo(){const stage=find('.playlist-stage');host.style.setProperty('--playlist-scale',String(Math.min(stage.clientHeight/392,stage.clientWidth/220,1)));}
 new ResizeObserver(fitVideo).observe(find('.playlist-stage'));
 function dispose(){
  clearTimeout(readyTimer);for(const timer of soundTimers)clearTimeout(timer);soundTimers.clear();
  const old=active;active=null;if(old){clearInterval(old.soundPoll);try{old.player?.pause();}catch{}for(const subscription of old.subscriptions)subscription?.release?.();}
  host.replaceChildren();dock.removeAttribute('data-playing');dock.removeAttribute('data-sound-state');poster.hidden=false;muted=true;labels();
 }
 function selectVideo(n){index=(n+videos.length)%videos.length;const video=videos[index];find('[data-playlist-title]').textContent=video.title;find('[data-playlist-count]').textContent=(index+1)+' / '+videos.length;find('[data-playlist-source]').href=video.url;picker.value=String(index);poster.src=video.poster;poster.alt=video.title;}
 function syncSound(entry){
  if(active!==entry||!entry.player)return;
  try{
   const actualMuted=entry.player.isMuted(),volume=entry.player.getVolume();
   if(typeof actualMuted!=='boolean'||typeof volume!=='number'||!Number.isFinite(volume)){dock.dataset.soundState='unknown';return;}
   muted=actualMuted||volume===0;dock.dataset.soundState=muted?'muted':'audible';labels();
   if(entry.started&&(audible||entry.soundBlocked)&&muted)status.textContent=t.soundHelp;
   else if(entry.started&&!muted)status.textContent='';
   if(entry.started&&!entry.soundBlocked&&Date.now()-(entry.soundRequestedAt||0)>2000)audible=!muted;
  }catch{dock.dataset.soundState='unknown';}
 }
 function applySound(entry){
  if(active!==entry||!entry.player||entry.soundBlocked)return;entry.soundRequestedAt=Date.now();
  try{if(audible){entry.player.setVolume(1);entry.player.unmute();}else entry.player.mute();syncSound(entry);}catch{status.textContent=t.soundHelp;}
 }
 function settleSound(entry){
  if(entry.soundBlocked){syncSound(entry);return;}
  applySound(entry);
  for(const delay of [250,900]){const timer=setTimeout(()=>{soundTimers.delete(timer);if(active===entry){applySound(entry);}},delay);soundTimers.add(timer);}
 }
 function blocked(entry){if(active!==entry)return;wanted=false;status.textContent=t.tap;labels();}
 function soundFallback(entry){
  // Some browsers pause the Facebook frame when an API unmute is denied.
  // Keep the video/list running; a native speaker click can still enable sound.
  entry.soundBlocked=true;wanted=true;
  for(const timer of soundTimers)clearTimeout(timer);soundTimers.clear();
  status.textContent=t.soundHelp;
  try{entry.player.mute();entry.player.play();}catch{blocked(entry);}
  labels();
 }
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
   on('startedPlaying',()=>{if(active!==entry)return;clearTimeout(readyTimer);entry.started=true;entry.userPaused=false;poster.hidden=true;dock.dataset.playing='true';wanted=true;status.textContent='';settleSound(entry);labels();});
   on('paused',()=>{
    if(active!==entry||!entry.started||document.hidden)return;
    dock.removeAttribute('data-playing');
    if(!entry.userPaused&&!entry.soundBlocked&&audible&&Date.now()-(entry.soundRequestedAt||0)<2000){soundFallback(entry);return;}
    wanted=false;labels();
   });
   // Facebook may emit paused before finishedPlaying. Only an explicit user
   // pause cancels advancement; the provider's end pause must not cancel it.
   on('finishedPlaying',()=>{if(active===entry&&entry.started&&!entry.userPaused&&permitted()&&!document.hidden)move(1);});
   on('error',()=>fail(entry));
   entry.soundPoll=setInterval(()=>{if(!document.hidden)syncSound(entry);},500);
   syncSound(entry);
   if(wanted&&!document.hidden&&permitted()){readyTimer=setTimeout(()=>blocked(entry),10000);entry.player.mute();entry.player.play();}else entry.player.pause();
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
  plugin.dataset.href=videos[index].url;plugin.dataset.width='220';fitVideo();
  plugin.dataset.autoplay='true';plugin.dataset.allow='autoplay; fullscreen; encrypted-media; picture-in-picture';plugin.dataset.showText='false';plugin.dataset.allowfullscreen='true';host.append(plugin);
  const entry={id:plugin.id,player:null,subscriptions:[],started:false,userPaused:false,soundBlocked:false};active=entry;
  try{const api=await sdk();if(active!==entry||!permitted()||!wanted||document.hidden)return;readyTimer=setTimeout(()=>fail(entry),16000);api.XFBML.parse(host);}
  catch{if(active===entry){dispose();wanted=false;status.textContent=t.unavailable;labels();}}
 }
 function move(direction){dispose();selectVideo(index+direction);wanted=true;labels();start();}
 function preferences(){permissionOpener={x:scrollX,y:scrollY};document.querySelector('[data-privacy-settings]')?.click();obscured();}
 function resume(){
  if(!permitted()){preferences();return;}
  wanted=true;failed.delete(index);labels();
  if(active?.player){const entry=active;entry.userPaused=false;try{clearTimeout(readyTimer);readyTimer=setTimeout(()=>{if(!dock.hasAttribute('data-playing'))blocked(entry);},10000);entry.player.play();}catch{fail(entry);}}else start();
 }
 launch.addEventListener('click',()=>{
  if(expanded){expand(false);return;}
  if(active){expand(true);return;}
  audible=true;if(!permitted()){preferences();return;}
  expand(true);resume();
 });
 play.addEventListener('click',()=>{if(wanted){wanted=false;if(active)active.userPaused=true;clearTimeout(readyTimer);for(const timer of soundTimers)clearTimeout(timer);soundTimers.clear();try{active?.player?.pause();}catch{}dock.removeAttribute('data-playing');labels();}else resume();});
 sound.addEventListener('click',()=>{audible=muted;if(active?.player){active.soundBlocked=false;settleSound(active);}else if(audible)resume();});
 find('[data-playlist-previous]').addEventListener('click',()=>{if(!permitted()){preferences();return;}move(-1);});
 find('[data-playlist-next]').addEventListener('click',()=>{if(!permitted()){preferences();return;}move(1);});
 list.addEventListener('click',()=>{const row=find('.playlist-picker');row.hidden=!row.hidden;list.setAttribute('aria-expanded',String(!row.hidden));if(!row.hidden)picker.focus({preventScroll:true});});
 picker.addEventListener('change',()=>{const n=Number(picker.value);if(!Number.isInteger(n)||n<0||n>=videos.length)return;dispose();selectVideo(n);find('.playlist-picker').hidden=true;list.setAttribute('aria-expanded','false');if(permitted())resume();else preferences();});
 find('[data-playlist-collapse]').addEventListener('click',()=>{expand(false);launch.focus({preventScroll:true});});
 function close(){wanted=false;audible=false;permissionOpener=null;dispose();expand(false);labels();launch.focus({preventScroll:true});}
 find('[data-playlist-close]').addEventListener('click',close);
 dock.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();close();}});
 function consent(){
  const opener=permissionOpener;permissionOpener=null;
  if(!permitted()){wanted=false;audible=false;dispose();expand(false);document.querySelector('#fb-root')?.replaceChildren();labels();return;}
  if(opener){audible=true;expand(true);resume();queueMicrotask(()=>{play.focus({preventScroll:true});scrollTo({left:opener.x,top:opener.y,behavior:'instant'});});}
 }
 document.addEventListener('nvs-consent-change',consent);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(readyTimer);dock.removeAttribute('data-playing');try{active?.player?.pause();}catch{}}else if(wanted){if(active?.player)resume();else start();}});
 addEventListener('pagehide',()=>{wanted=false;dispose();});
 launch.hidden=false;expand(false);labels();
})();

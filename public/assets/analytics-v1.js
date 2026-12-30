(()=>{
 'use strict';if(location.origin!=='https://night-vision-service.eu')return;
 const endpoint='https://nvs-webanalitika.vadzsolty.chatgpt.site/api/event', key='nvs-analytics-session-v1', ttl=30*60000;
 const path=location.pathname.split('/').filter(Boolean),lang=document.documentElement.lang;
 const service=new Set(['adas','acc','brake-testing','hunter-3d','led-matrix','air-conditioning','automatic-transmission-oil','camera','diagnostics']);
 if(!['hu','ro','en'].includes(lang))return;
 let page=path[0]==='uj-ev-2027'?'home':path[1]==='services'&&service.has(path[2])?path[2]:path.length===1?'home':path[1];
 if(!['home','download','facebook',...service].includes(page))return; // do not measure accounts/forms or legal pages
 let counted=false, memory=null, controller=null,lastClick=0;
 const allowed=()=>document.documentElement.dataset.analyticsConsent==='yes';
 const device=matchMedia('(max-width: 700px)').matches?'mobile':'desktop';
 function source(){
  let u=new URLSearchParams(location.search);
  if(u.get('utm_source')==='facebook'&&u.get('utm_campaign')==='newyear_2027')return 'newyear-facebook';
  if(u.get('utm_source')==='facebook')return 'facebook';
  try{const r=new URL(document.referrer),h=r.hostname.toLowerCase();if(r.origin===location.origin)return 'internal';if(h==='facebook.com'||h.endsWith('.facebook.com')||h==='fb.com'||h==='l.facebook.com')return 'facebook';if(/^www\.google\.[a-z.]+$/.test(h)||h==='google.com')return 'google';if(h==='bing.com'||h.endsWith('.bing.com')||h==='duckduckgo.com'||h.endsWith('.duckduckgo.com'))return 'search';return 'other'}catch{return 'direct'}
 }
 function read(){try{return JSON.parse(sessionStorage.getItem(key))||memory}catch{return memory}}
 function write(v){memory=v;try{sessionStorage.setItem(key,JSON.stringify(v))}catch{}}
 function clear(){controller?.abort();controller=null;memory=null;counted=false;try{sessionStorage.removeItem(key)}catch{}}
 function send(event,from){if(!allowed())return;controller??=new AbortController();fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({event,page,source:from,device,lang}),credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal,keepalive:true}).catch(()=>{});}
 function session(){let now=Date.now(),s=read();if(!s||!Number.isFinite(s.at)||now-s.at<0||now-s.at>=ttl||!['facebook','google','search','direct','other','internal','newyear-facebook'].includes(s.source)){s={at:now,source:source()};send('session',s.source)}s.at=now;write(s);return s.source;}
 function consent(){if(!allowed()){clear();return;}if(!counted){counted=true;send('pageview',session());}}
 document.addEventListener('nvs-consent-change',consent);
 document.addEventListener('click',e=>{
  if(!allowed()||!e.isTrusted||!(e.target instanceof Element))return;
  const a=e.target.closest('a,button');if(!a||a.closest('form,#privacy-preferences'))return;
  let event=null;
  if(a.matches('a[href]')){
   try{const u=new URL(a.getAttribute('href'),location.href),p=u.pathname;
    if(u.protocol==='tel:')event='phone';else if(u.protocol==='mailto:')event='email';
    else if(u.origin===location.origin&&/\/[^/]+\/account\/?$/.test(p))event='booking';
    else if(u.hostname==='vadzsolty-cloud.github.io'&&p==='/nvs-app-letoltes/app/')event='booking';
    else if((u.origin===location.origin&&/\/[^/]+\/download\/?$/.test(p))||(u.hostname==='vadzsolty-cloud.github.io'&&p.startsWith('/nvs-app-letoltes/')))event='download';
    else if(u.origin===location.origin&&/\/services\/[a-z-]+\/?$/.test(p))event='service';
    else if(u.hostname==='maps.app.goo.gl'||u.hostname==='maps.google.com')event='maps';
    else if(u.hostname==='facebook.com'||u.hostname.endsWith('.facebook.com'))event='social';
   }catch{}
  }
  if(a.matches('[data-photo],[data-lightbox],.gallery-card'))event='photo';
  if(a.matches('[data-video],[data-fb-play]'))event='video';
  if(!event||Date.now()-lastClick<200)return;lastClick=Date.now();send(event,session());
 },{capture:true});
 consent();
})();

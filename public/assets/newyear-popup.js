(()=>{
 'use strict';
 const today = new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Bucharest',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 // Europe/Bucharest is UTC+02:00 on both approved winter dates.
 const start=Date.parse('2026-12-30T00:00:00+02:00'), end=Date.parse('2027-01-02T00:00:00+02:00');
 const now=+new Date();
 if(now<start||now>=end)return;
 const key='nvs-newyear-2027-dismissed-'+today;
 try{if(sessionStorage.getItem(key))return;}catch{}
 const lang=document.documentElement.lang;
 const labels={hu:['Boldog új évet!','Bezárás','Tovább az oldalra'],ro:['La mulți ani!','Închide','Continuă pe site'],en:['Happy New Year!','Close','Continue to the website']}[lang]||['Boldog új évet!','Bezárás','Tovább az oldalra'];
 const dlg=document.createElement('dialog');
 if(typeof dlg.showModal!=='function')return;
 dlg.className='nvs-christmas-popup nvs-newyear-popup';
 dlg.setAttribute('aria-labelledby','nvs-newyear-title');
 const img=document.createElement('img');
 img.src=new URL('nvs-newyear-2027.png',document.currentScript.src).href;
 img.alt='Night Vision Service: 2027 – Boldog új évet! La mulți ani!';
 img.width=824;img.height=941;
 const body=document.createElement('div');body.className='nvs-christmas-copy';
 const title=document.createElement('h2'); title.id='nvs-newyear-title';title.textContent=labels[0];
 const hu=document.createElement('p');hu.lang='hu';hu.textContent='Köszönjük a bizalmat! Biztonságos utakat és sikerekben gazdag új évet kívánunk!';
 const ro=document.createElement('p');ro.lang='ro';ro.textContent='Vă mulțumim pentru încredere! Vă dorim drumuri în siguranță și un an nou plin de realizări!';
 const close=document.createElement('button');close.type='button';close.className='nvs-christmas-close';close.textContent='×';close.setAttribute('aria-label',labels[1]);
 const cont=document.createElement('button');cont.type='button';cont.className='nvs-christmas-continue';cont.textContent=labels[2];
 body.append(title,hu,ro);
 if(lang==='en'){const en=document.createElement('p');en.lang='en';en.textContent='Thank you for your trust! We wish you safe journeys and a successful New Year!';body.append(en);}
 body.append(cont);
 dlg.append(close,img,body);
 const opener=document.activeElement;
 // Only animate while the modal and page are visible. The approved artwork is the static fallback.
 const fireworks=()=>{
  if(typeof window==='undefined'||typeof window.requestAnimationFrame!=='function'||typeof window.matchMedia!=='function')return ()=>{};
  const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
  const canvas=document.createElement('canvas');canvas.className='nvs-newyear-fireworks';canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext?.('2d');if(!ctx)return ()=>{};
  let raf=0,particles=[],next=0,last=0,width=0,height=0,disposed=false;
  const colors=['#76f599','#ffcf70','#c6ffdc'];
  const stop=()=>{if(raf)window.cancelAnimationFrame(raf);raf=0;particles=[];next=last=0;ctx.clearRect(0,0,width,height);canvas.hidden=true;};
  function burst(now){
   if(particles.length>=24)return;
   const x=width*(Math.random()<.5?.15:.85),y=Math.min(height*.17,105);
   for(let i=0;i<18&&particles.length<36;i++){
    const angle=Math.PI*2*i/18,speed=19+Math.random()*27;
    particles.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,born:now,life:1100+Math.random()*350,color:colors[i%colors.length]});
   }
  }
  function draw(now){
   raf=0;if(disposed||document.hidden||preference.matches||!dlg.open){stop();return;}
   const w=Math.max(1,dlg.clientWidth),h=Math.max(1,dlg.clientHeight),dpr=Math.max(1,Math.min(window.devicePixelRatio||1,1.5));
   if(w!==width||h!==height||canvas.width!==Math.round(w*dpr)){
    width=w;height=h;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
   }
   const dt=last?Math.min(.032,(now-last)/1000):0;last=now;
   ctx.clearRect(0,0,width,height);particles=particles.filter(p=>now-p.born<p.life);
   if(now>=next){burst(now);next=now+1450;}
   for(const p of particles){
    p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=14*dt;
    const fade=Math.max(0,1-(now-p.born)/p.life);ctx.globalAlpha=.55*fade;
    ctx.strokeStyle=p.color;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-p.vx*.085,p.y-p.vy*.085);ctx.stroke();
   }
   ctx.globalAlpha=1;raf=window.requestAnimationFrame(draw);
  }
  const sync=()=>{stop();if(!disposed&&!document.hidden&&!preference.matches&&dlg.open){canvas.hidden=false;raf=window.requestAnimationFrame(draw);}};
  document.addEventListener('visibilitychange',sync);preference.addEventListener?.('change',sync);
  dlg.append(canvas);sync();
  return ()=>{disposed=true;stop();document.removeEventListener('visibilitychange',sync);preference.removeEventListener?.('change',sync);canvas.remove();};
 };
 let cleanup=()=>{},expiry;
 const dismiss=()=>{cleanup();if(dlg.open)dlg.close();};
 close.addEventListener('click',dismiss);cont.addEventListener('click',dismiss);
 dlg.addEventListener('click',e=>{if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss();}});
 dlg.addEventListener('close',()=>{cleanup();if(expiry)window.clearTimeout(expiry);try{sessionStorage.setItem(key,'1');}catch{}dlg.remove();if(opener instanceof HTMLElement)opener.focus();});
 document.body.append(dlg);dlg.showModal();close.focus();cleanup=fireworks();
 if(typeof window!=='undefined')expiry=window.setTimeout(dismiss,Math.max(1,end-+new Date()));
})();


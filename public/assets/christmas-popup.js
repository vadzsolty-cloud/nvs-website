(()=>{
 'use strict';
 const today = new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Bucharest',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 if(!['2026-12-24','2026-12-25'].includes(today))return;
 const key='nvs-christmas-2026-dismissed-'+today;
 try{if(sessionStorage.getItem(key))return;}catch{}
 const lang=document.documentElement.lang;
 const labels={hu:['Ünnepi üdvözlet','Bezárás','Tovább az oldalra'],ro:['Urare de sărbători','Închide','Continuă pe site'],en:['Season’s greetings','Close','Continue to the website']}[lang]||['Ünnepi üdvözlet','Bezárás','Tovább az oldalra'];
 const dlg=document.createElement('dialog');
 if(typeof dlg.showModal!=='function')return;
 dlg.className='nvs-christmas-popup';
 dlg.setAttribute('aria-labelledby','nvs-christmas-title');
 const img=document.createElement('img');
 img.src=new URL('nvs-christmas-2026.png',document.currentScript.src).href;
 img.alt='Night Vision Service: Áldott, békés karácsonyt! Crăciun fericit și liniștit!';
 img.width=1254;img.height=1254;
 const body=document.createElement('div');body.className='nvs-christmas-copy';
 const title=document.createElement('h2'); title.id='nvs-christmas-title';title.textContent=labels[0];
 const hu=document.createElement('p');hu.lang='hu';hu.textContent='Idén a műhelyben még a villáskulcsok is felkerültek a karácsonyfára! Köszönjük az egész éves bizalmat. Áldott, békés karácsonyt kíván a Night Vision Service csapata!';
 const ro=document.createElement('p');ro.lang='ro';ro.textContent='Anul acesta, până și cheile din atelier au ajuns în brad! Vă mulțumim pentru încrederea acordată. Echipa Night Vision Service vă dorește un Crăciun fericit și liniștit!';
 const close=document.createElement('button');close.type='button';close.className='nvs-christmas-close';close.textContent='×';close.setAttribute('aria-label',labels[1]);
 const cont=document.createElement('button');cont.type='button';cont.className='nvs-christmas-continue';cont.textContent=labels[2];
 body.append(title,hu,ro);
 if(lang==='en'){const en=document.createElement('p');en.lang='en';en.textContent='This year, even the workshop spanners made it onto the Christmas tree! Thank you for your trust throughout the year. The Night Vision Service team wishes you a happy, peaceful Christmas!';body.append(en);}
 body.append(cont);
 dlg.append(close,img,body);
 const opener=document.activeElement;
 const dismiss=()=>dlg.close();
 close.addEventListener('click',dismiss);cont.addEventListener('click',dismiss);
 dlg.addEventListener('click',e=>{if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss();}});
 dlg.addEventListener('close',()=>{try{sessionStorage.setItem(key,'1');}catch{}dlg.remove();if(opener instanceof HTMLElement)opener.focus();});
 document.body.append(dlg);dlg.showModal();close.focus();
})();

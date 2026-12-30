(()=>{
 const panel=document.querySelector('#privacy-preferences');if(!panel)return;
 const key='nvs-consent-v2',ttl=180*86400000,version=2;
 const fields={maps:panel.querySelector('#consent-maps'),facebook:panel.querySelector('#consent-facebook'),analytics:panel.querySelector('#consent-analytics')};
 let choice={maps:false,facebook:false,analytics:false},saved=false,lastOpener=null;
 const valid=(data,v)=>data?.version===v&&Number.isFinite(data.at)&&Date.now()-data.at>=0&&Date.now()-data.at<ttl&&typeof data.maps==='boolean'&&typeof data.facebook==='boolean';
 try{const data=JSON.parse(localStorage.getItem(key));if(valid(data,version)&&typeof data.analytics==='boolean'){choice=data;saved=true;}else{const old=JSON.parse(localStorage.getItem('nvs-consent-v1'));if(valid(old,1))choice={maps:old.maps,facebook:old.facebook,analytics:false};}}catch{}
 function apply(){
  for(const frame of document.querySelectorAll('iframe[data-consent-category]')){
   const allowed=choice[frame.dataset.consentCategory]===true;
   if(allowed&&!frame.hasAttribute('src'))frame.src=frame.dataset.embedSrc;
   if(!allowed&&frame.hasAttribute('src'))frame.removeAttribute('src');
   frame.hidden=!allowed;
   const placeholder=frame.previousElementSibling;if(placeholder?.classList.contains('embed-permission'))placeholder.hidden=allowed;
  }
  for(const k of Object.keys(fields))if(fields[k])fields[k].checked=choice[k];
  document.documentElement.dataset.analyticsConsent=choice.analytics===true?'yes':'no';
  document.dispatchEvent(new Event('nvs-consent-change'));
 }
 function save(next){choice={version,at:Date.now(),maps:!!next.maps,facebook:!!next.facebook,analytics:!!next.analytics};try{localStorage.setItem(key,JSON.stringify(choice));}catch{}apply();panel.hidden=true;lastOpener?.focus();}
 panel.querySelectorAll('[data-consent]').forEach(button=>button.addEventListener('click',()=>{const action=button.dataset.consent;save(action==='accept'?{maps:true,facebook:true,analytics:true}:action==='reject'?{maps:false,facebook:false,analytics:false}:{maps:fields.maps.checked,facebook:fields.facebook.checked,analytics:fields.analytics.checked});}));
 document.querySelectorAll('[data-privacy-settings]').forEach(button=>button.addEventListener('click',e=>{e.preventDefault();lastOpener=button;panel.hidden=false;panel.querySelector('button').focus();}));
 panel.hidden=saved;apply();
})();

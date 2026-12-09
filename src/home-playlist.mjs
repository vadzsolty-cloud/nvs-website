import {rankedFacebookPosts} from './facebook-ranking.mjs';
import {facebookEmbeddable} from './facebook-playback.mjs';
import {facebookPreviewFor} from './facebook-media.mjs';

export const homePlaylistPosts=rankedFacebookPosts.filter(p=>p.video&&facebookEmbeddable(p)&&facebookPreviewFor(p));
export const homePlaylistCopy={
 hu:{title:'Műhelyvideók',open:'Videók hanggal',expand:'Lejátszó megnyitása',collapse:'Összecsukás',close:'Bezárás',play:'Lejátszás',pause:'Szünet',previous:'Előző videó',next:'Következő videó',sound:'Hang bekapcsolása',mute:'Némítás',source:'Megnyitás a Facebookon',permission:'A videókhoz engedélyezd a Facebook-tartalmakat.',loading:'Videó betöltése…',ready:'A videók egymás után indulnak. Kapcsold be a hangot.',tap:'Az indításhoz nyomd meg a Lejátszás gombot vagy a videó saját indítógombját.',error:'Ez a videó most nem játszható le itt.',unavailable:'A Facebook-lejátszó most nem érhető el. A videót a Facebookon is megnyithatod.',more:'Összes műhelyvideó',playlist:'Lejátszási lista'},
 ro:{title:'Videoclipuri din atelier',open:'Videoclipuri cu sunet',expand:'Deschide playerul',collapse:'Restrânge',close:'Închide',play:'Redare',pause:'Pauză',previous:'Videoclipul anterior',next:'Videoclipul următor',sound:'Activează sunetul',mute:'Fără sunet',source:'Deschide pe Facebook',permission:'Permite conținutul Facebook pentru a reda videoclipurile.',loading:'Se încarcă videoclipul…',ready:'Videoclipurile pornesc pe rând. Activează sunetul.',tap:'Pentru redare, apasă butonul Redare sau butonul din videoclip.',error:'Acest videoclip nu poate fi redat aici acum.',unavailable:'Playerul Facebook nu este disponibil acum. Poți deschide videoclipul pe Facebook.',more:'Toate videoclipurile',playlist:'Listă de redare'},
 en:{title:'Workshop videos',open:'Videos with sound',expand:'Open player',collapse:'Minimise',close:'Close',play:'Play',pause:'Pause',previous:'Previous video',next:'Next video',sound:'Turn sound on',mute:'Mute',source:'Open on Facebook',permission:'Allow Facebook content to play the videos.',loading:'Loading video…',ready:'Videos play one after another. Turn the sound on.',tap:'To start, press Play or the video’s own play button.',error:'This video cannot be played here right now.',unavailable:'The Facebook player is unavailable right now. You can open the video on Facebook.',more:'All workshop videos',playlist:'Playlist'}
};
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
export function homePlaylist(l,{basePath=''}={}){
 const t=homePlaylistCopy[l],posts=homePlaylistPosts.map(p=>({id:p.id,url:p.url,title:p.title[l],poster:basePath+facebookPreviewFor(p).src}));
 return `<aside class="home-playlist" hidden data-home-playlist data-copy="${esc(JSON.stringify(t))}" data-videos="${esc(JSON.stringify(posts))}" aria-label="${t.title}">
 <button class="playlist-launch" type="button" data-playlist-launch aria-expanded="false" aria-controls="home-playlist-panel"><span aria-hidden="true">▶</span><span>${t.open}</span></button>
 <div class="playlist-panel" id="home-playlist-panel" hidden>
 <div class="playlist-heading"><strong>${t.title}</strong><button type="button" data-playlist-collapse aria-label="${t.collapse}">−</button><button type="button" data-playlist-close aria-label="${t.close}">×</button></div>
 <div class="playlist-stage"><img class="playlist-poster" src="${facebookPreviewFor(homePlaylistPosts[0]).src}" alt="${esc(posts[0].title)}" loading="lazy" width="360" height="640"><div class="playlist-video-host"></div></div>
 <div class="playlist-details"><span data-playlist-count>1 / ${posts.length}</span><strong data-playlist-title>${esc(posts[0].title)}</strong></div>
 <div class="playlist-controls"><button type="button" data-playlist-previous aria-label="${t.previous}">‹</button><button type="button" data-playlist-play>${t.play}</button><button type="button" data-playlist-next aria-label="${t.next}">›</button><button type="button" data-playlist-sound aria-pressed="false">${t.sound}</button></div>
 <label class="playlist-picker">${t.playlist}<select data-playlist-select>${posts.map((p,i)=>`<option value="${i}">${esc(p.title)}</option>`).join('')}</select></label>
 <p class="playlist-status" role="status" aria-live="polite">${t.ready}</p>
 <div class="playlist-links"><a data-playlist-source href="${posts[0].url}" target="_blank" rel="noopener">${t.source}</a><a href="/${l}/facebook/">${t.more}</a></div>
 </div></aside>`;
}

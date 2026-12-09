const assert=require('node:assert/strict');
const fixture=`(()=>{let ready;window.__playlistPlayers=[];window.FB={Event:{subscribe:(event,cb)=>{ready=cb;}},XFBML:{parse(stage){const plugin=stage.querySelector('.fb-video'),events={};const frame=document.createElement('iframe');frame.title='Playlist fixture';frame.allow=plugin.dataset.allow||'encrypted-media';frame.dataset.initialAllow=frame.allow;frame.src='https://www.facebook.com/plugins/video.php?href='+encodeURIComponent(plugin.dataset.href);plugin.append(frame);const player={subscribe:(event,cb)=>{events[event]=cb;return {release(){delete events[event];}};},mute(){plugin.dataset.muted='true';},unmute(){if(!window.__forceMuted&&frame.dataset.initialAllow.includes('autoplay')&&plugin.dataset.paused==='false')plugin.dataset.muted='false';},isMuted(){return plugin.dataset.muted!=='false';},getVolume(){return Number(plugin.dataset.volume??1);},setVolume(v){plugin.dataset.volume=String(v);},play(){plugin.dataset.paused='false';plugin.dataset.muted='true';events.startedPlaying?.();},pause(){plugin.dataset.paused='true';events.paused?.();}};window.__playlistPlayers.push({plugin,events,player});ready({type:'video',id:plugin.id,instance:player});}}};window.fbAsyncInit();})();`;
module.exports=async function checkHomePlaylist(browser,origin){
 const errors=[],requests=[];
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 await page.emulateMedia({reducedMotion:'no-preference'});page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin===origin)return r.continue();requests.push(u.href);if(u.hostname==='connect.facebook.net')return r.fulfill({contentType:'application/javascript',body:fixture});if(u.hostname==='www.facebook.com'||u.hostname==='maps.google.com')return r.fulfill({contentType:'text/html',body:'<!doctype html><title>Provider fixture</title>'});return r.abort();});
 await page.goto(origin+'/nvs-website/hu/');await page.locator('[data-consent=reject]').click();
 const dock=page.locator('[data-home-playlist]'),launch=page.locator('[data-playlist-launch]');await launch.waitFor();assert.equal(await dock.isVisible(),false,'Player stays closed on entry');assert.equal(await page.locator('.header-media-controls > .header-social + [data-playlist-launch]').count(),1,'Play icon sits beside Facebook');
 assert.equal(requests.length,0,'No vendor request without consent');
 assert.equal(await dock.locator('iframe').count(),0);
 const videos=JSON.parse(await dock.getAttribute('data-videos'));assert.equal(videos.length,5);assert.equal(new Set(videos.map(v=>v.id)).size,5);assert.ok(videos.every(v=>v.poster.startsWith('/nvs-website/assets/')));for(const v of videos)assert.equal((await page.request.get(origin+v.poster)).status(),200);
 await launch.click();assert.equal(await dock.isVisible(),false,'Consent buttons remain unobstructed');await page.locator('#consent-facebook').check();await page.locator('[data-consent=save]').click();
 await page.waitForFunction(()=>document.querySelector('[data-home-playlist]').hasAttribute('data-playing'));
 const plugin=()=>dock.locator('.fb-video');
 assert.equal(await plugin().getAttribute('data-href'),videos[0].url);
 assert.match(await dock.locator('iframe').getAttribute('allow'),/autoplay/,'The cross-origin player receives autoplay permission');assert.match(await dock.locator('iframe').getAttribute('data-initial-allow'),/autoplay/,'Autoplay permission exists before the Facebook frame navigates');assert.equal(await plugin().getAttribute('data-autoplay'),'true');const frameFit=await dock.locator('.playlist-video-host').evaluate(e=>{const r=e.getBoundingClientRect(),s=e.parentElement.getBoundingClientRect();return e.clientWidth>=220&&r.top>=s.top-1&&r.bottom<=s.bottom+1&&r.left>=s.left-1&&r.right<=s.right+1;});assert.ok(frameFit,'The complete Facebook frame fits the small player without clipping');
 assert.equal(await plugin().getAttribute('data-muted'),'false');
 await dock.locator('[data-playlist-sound]').click();assert.equal(await plugin().getAttribute('data-muted'),'true');
 await dock.locator('[data-playlist-sound]').click();assert.equal(await plugin().getAttribute('data-muted'),'false');
 assert.equal(await dock.getAttribute('data-sound-state'),'audible');assert.equal(await plugin().getAttribute('data-volume'),'1');
 await dock.locator('[data-playlist-sound]').click();await page.evaluate(()=>window.__forceMuted=true);await dock.locator('[data-playlist-sound]').click();assert.equal(await dock.locator('[data-playlist-sound]').getAttribute('aria-pressed'),'false','Sound icon never claims success when Facebook remains muted');await page.evaluate(()=>window.__forceMuted=false);await dock.locator('[data-playlist-sound]').click();assert.equal(await dock.getAttribute('data-sound-state'),'audible');
 const circles=await dock.locator('button.playlist-icon').evaluateAll(nodes=>nodes.map(e=>{const r=e.getBoundingClientRect();return {w:r.width,h:r.height,radius:parseFloat(getComputedStyle(e).borderRadius),label:e.getAttribute('aria-label')};}));assert.ok(circles.every(c=>c.w===c.h&&c.w>=44&&c.label));
 const firstId=await plugin().getAttribute('id');
 for(const section of ['#services','#references','#workshop','#contact']){
  if(await page.locator(section).count())await page.locator(section).evaluate(e=>scrollTo({top:scrollY+e.getBoundingClientRect().top,behavior:'instant'}));
  assert.equal(await plugin().getAttribute('id'),firstId,'Scrolling never restarts the video');
  const box=await dock.boundingBox();assert.ok(box.y>=0&&box.y+box.height<=800,'Player remains in the viewport');
 }
 await page.waitForTimeout(11000);assert.equal(await plugin().getAttribute('id'),firstId,'Full video playback is not cut into timed previews');
 await page.evaluate(()=>window.__playlistPlayers.at(-1).events.finishedPlaying());
 await page.waitForFunction(url=>document.querySelector('.playlist-video-host .fb-video')?.dataset.href===url,videos[1].url);
 assert.equal(await plugin().getAttribute('data-muted'),'false','Sound continues into the next video');assert.equal(await dock.locator('iframe').count(),1);
 await dock.locator('[data-playlist-play]').click();assert.equal(await plugin().getAttribute('data-paused'),'true');
 await page.evaluate(()=>window.__playlistPlayers.at(-1).events.finishedPlaying());assert.equal(await plugin().getAttribute('data-href'),videos[1].url,'Pause prevents automatic advance');
 await dock.locator('[data-playlist-play]').click();
 await dock.locator('[data-playlist-collapse]').click();assert.equal(await dock.locator('.playlist-panel').isVisible(),false);assert.equal(await plugin().count(),1,'Minimising preserves playback');
 await launch.click();assert.equal(await plugin().getAttribute('data-muted'),'false');
 await dock.locator('[data-playlist-previous]').click();assert.equal(await plugin().getAttribute('data-href'),videos[0].url);
 await dock.locator('[data-playlist-list]').click();await dock.locator('[data-playlist-select]').selectOption('4');assert.equal(await plugin().getAttribute('data-href'),videos[4].url);
 await page.evaluate(()=>window.__playlistPlayers.at(-1).events.finishedPlaying());assert.equal(await plugin().getAttribute('data-href'),videos[0].url,'Playlist wraps to the first video');
 await page.evaluate(()=>window.__playlistPlayers.at(-1).events.error());assert.equal(await plugin().getAttribute('data-href'),videos[1].url,'A restricted video is skipped');
 await page.locator('.legal-footer [data-privacy-settings]').click();await page.locator('[data-consent=reject]').click();assert.equal(await dock.locator('iframe').count(),0,'Consent withdrawal removes the video and sound');
 assert.equal(await dock.isVisible(),false);await page.locator('.legal-footer [data-privacy-settings]').click();await page.locator('[data-consent=accept]').click();assert.equal(await dock.locator('iframe').count(),0,'Granting consent does not open or load videos');await launch.click();await dock.locator('iframe').waitFor();await page.locator('.menu-toggle').click();assert.equal(await dock.isVisible(),false,'Quick navigation remains unobstructed');await page.locator('.menu-close').click();await dock.waitFor({state:'visible'});assert.equal(await dock.isVisible(),true);await dock.locator('[data-playlist-close]').click();assert.equal(await dock.isVisible(),false);assert.equal(await dock.locator('iframe').count(),0);
 await page.screenshot({path:'artifacts/home-playlist-desktop.png'});
 await page.close();
 for(const width of [320,390]){
  const mobile=await browser.newPage({viewport:{width,height:700}});let sdkRequests=0;
  await mobile.emulateMedia({reducedMotion:'reduce'});mobile.on('pageerror',e=>errors.push(e.message));
  await mobile.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin===origin)return r.continue();if(u.hostname==='connect.facebook.net'){sdkRequests++;return r.fulfill({contentType:'application/javascript',body:fixture});}if(u.hostname==='www.facebook.com'||u.hostname==='maps.google.com')return r.fulfill({contentType:'text/html',body:'<!doctype html><title>Provider fixture</title>'});return r.abort();});
  await mobile.goto(origin+'/nvs-website/ro/');await mobile.locator('[data-consent=reject]').click();assert.equal(sdkRequests,0);
  await mobile.locator('[data-playlist-launch]').click();assert.equal(await mobile.locator('[data-home-playlist]').isVisible(),false);await mobile.locator('#consent-facebook').check();await mobile.locator('[data-consent=save]').click();
  await mobile.locator('[data-home-playlist][data-playing]').waitFor();assert.equal(sdkRequests,1,'Manual playback works with reduced motion');const headerIcons=await mobile.locator('.header-media-controls a,.header-media-controls button,.site-header .account-link,.site-header .menu-toggle').evaluateAll(nodes=>nodes.map(e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom};}));for(let a=0;a<headerIcons.length;a++)for(let b=a+1;b<headerIcons.length;b++){const x=headerIcons[a],y=headerIcons[b];assert.ok(x.right<=y.left+1||y.right<=x.left+1||x.bottom<=y.top||y.bottom<=x.top,'Header controls do not overlap');}
  assert.equal(await mobile.locator('.playlist-video-host .fb-video').getAttribute('data-muted'),'false');
  assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  const box=await mobile.locator('[data-home-playlist]').boundingBox();assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width&&box.y+box.height<=700);
  await mobile.screenshot({path:'artifacts/home-playlist-mobile-'+width+'.png'});
  await mobile.locator('[data-playlist-close]').click();assert.equal(await mobile.locator('.playlist-video-host iframe').count(),0);await mobile.close();
 }
 const automatic=await browser.newPage();await automatic.emulateMedia({reducedMotion:'no-preference'});
 await automatic.addInitScript(()=>localStorage.setItem('nvs-consent-v1',JSON.stringify({version:1,at:Date.now(),facebook:true,maps:false})));
 await automatic.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin===origin)return r.continue();if(u.hostname==='connect.facebook.net')return r.fulfill({contentType:'application/javascript',body:fixture});if(u.hostname==='www.facebook.com')return r.fulfill({contentType:'text/html',body:'<!doctype html>'});return r.abort();});
 await automatic.goto(origin+'/nvs-website/en/');await automatic.locator('[data-playlist-launch]').waitFor();assert.equal(await automatic.locator('[data-home-playlist]').isVisible(),false,'Saved permission never opens the player on entry');assert.equal(await automatic.locator('.playlist-video-host iframe').count(),0);await automatic.locator('[data-playlist-launch]').click();await automatic.locator('[data-home-playlist][data-playing]').waitFor();
 assert.equal(await automatic.locator('.playlist-video-host .fb-video').getAttribute('data-muted'),'false','Explicit launch starts with sound after playback actually starts');
 await automatic.screenshot({path:'artifacts/home-playlist-desktop.png'});await automatic.close();
 const failure=await browser.newPage();await failure.emulateMedia({reducedMotion:'no-preference'});await failure.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());await failure.goto(origin+'/nvs-website/en/');await failure.locator('[data-consent=accept]').click();assert.equal(await failure.locator('[data-home-playlist]').isVisible(),false);await failure.locator('[data-playlist-launch]').click();await failure.locator('.playlist-status').filter({hasText:'unavailable'}).waitFor();assert.equal(await failure.locator('.playlist-video-host iframe').count(),0);assert.ok(await failure.locator('[data-playlist-source]').getAttribute('href'));await failure.close();
 assert.deepEqual(errors,[]);console.log('PASS: consent-gated floating playlist, full sequential videos, sound, scroll independence, pause, skip, wrap, collapse, close, withdrawal, mobile/reduced-motion, manual-only header launch, unobstructed dialogs, verified audio state, round controls and provider failure.');
};

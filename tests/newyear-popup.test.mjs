import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../public/assets/newyear-popup.js',import.meta.url),'utf8');
function run(time,lang='hu',storage=new Map(),reduced=null){
 const RealDate=Date;class Clock extends RealDate{constructor(...a){super(...(a.length?a:[time]));}}
 class El{
  constructor(tag){this.tagName=tag;this.children=[];this.handlers={};this.attributes={};}
  append(...els){this.children.push(...els);}
  setAttribute(k,v){this.attributes[k]=v;}
  addEventListener(k,v){this.handlers[k]=v;}
  showModal(){this.open=true;}
  close(){this.open=false;this.handlers.close?.();}
  remove(){this.removed=true;}
  focus(){this.focused=true;}
 }
 const body=new El('body');const opener=new El('button');
 const frames=new Map(),timers=new Map(),listeners=new Map();let seq=0,strokes=0;
 const preference={matches:reduced,addEventListener:(k,v)=>listeners.set('motion',v),removeEventListener:k=>listeners.delete('motion')};
 const ctx={clearRect(){},setTransform(){},beginPath(){},moveTo(){},lineTo(){},stroke(){strokes++}};
 const document={hidden:false,documentElement:{lang},currentScript:{src:'https://example.test/assets/newyear-popup.js'},activeElement:opener,body,createElement:t=>{const el=new El(t);if(t==='canvas')el.getContext=()=>ctx;el.clientWidth=390;el.clientHeight=700;return el;},addEventListener:(k,v)=>listeners.set(k,v),removeEventListener:k=>listeners.delete(k)};
 const window=reduced===null?undefined:{devicePixelRatio:3,matchMedia:()=>preference,requestAnimationFrame:f=>{frames.set(++seq,f);return seq},cancelAnimationFrame:id=>frames.delete(id),setTimeout:(f,n)=>{timers.set(++seq,f);return seq},clearTimeout:id=>timers.delete(id)};
 vm.runInNewContext(source,{Intl,Date:Clock,URL,HTMLElement:El,document,window,sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}});
 return {dialog:body.children[0],opener,frames,timers,listeners,document,preference,get strokes(){return strokes},tick(t){for(const [id,f] of [...frames]){frames.delete(id);f(t)}}};
}
test('holiday greeting opens only during the two Bucharest calendar days',()=>{
 assert.equal(run('2026-12-30T21:59:59Z').dialog,undefined);
 assert.ok(run('2026-12-30T22:00:00Z').dialog.open);
 assert.ok(run('2027-01-01T21:59:59Z').dialog.open);
 assert.equal(run('2027-01-01T22:00:00Z').dialog,undefined);
});
test('bilingual greeting and verified image survive locale and dismissal',()=>{
 const storage=new Map(),{dialog,opener}=run('2026-12-31T05:00:00Z','ro',storage);
 const [close,img,copy]=dialog.children;
 assert.equal(close.attributes['aria-label'],'Închide');assert.equal(img.src,'https://example.test/assets/nvs-newyear-2027.png');
 assert.equal(copy.children[1].lang,'hu');assert.equal(copy.children[2].lang,'ro');
 assert.equal(copy.children[1].textContent,'Köszönjük a bizalmat! Biztonságos utakat és sikerekben gazdag új évet kívánunk!');assert.equal(copy.children[2].textContent,'Vă mulțumim pentru încredere! Vă dorim drumuri în siguranță și un an nou plin de realizări!');
 close.handlers.click();assert.equal(dialog.removed,true);assert.equal(opener.focused,true);
 assert.equal(run('2026-12-31T13:00:00Z','hu',storage).dialog,undefined);
 const next=run('2027-01-01T05:00:00Z','hu',storage).dialog;
 assert.equal(next.open,true);next.children[2].children.at(-1).handlers.click();assert.equal(next.removed,true);
 assert.equal(run('2027-01-01T09:00:00Z','hu',storage).dialog,undefined);
});

test('current date and prior Christmas dismissal are independent',()=>{
 assert.equal(run('2026-12-30T06:00:00Z').dialog,undefined);
 const storage=new Map([['nvs-christmas-2026-dismissed-2026-12-31','1']]);
 const {dialog}=run('2026-12-31T05:00:00Z','en',storage);
 assert.ok(dialog.open);assert.equal(dialog.children[0].attributes['aria-label'],'Close');
 assert.equal(dialog.children[2].children[3].lang,'en');
 dialog.children[0].handlers.click();
 assert.ok(storage.has('nvs-newyear-2027-dismissed-2026-12-31'));
});

test('fireworks pause on hidden/reduced motion and cancel all animation on dismiss',()=>{
 const b=run('2026-12-31T12:00:00Z','hu',new Map(),false),canvas=b.dialog.children[3];
 assert.equal(b.frames.size,1);b.tick(0);b.tick(16);assert.ok(b.strokes>0);assert.equal(canvas.width,585);assert.equal(canvas.attributes['aria-hidden'],'true');
 b.document.hidden=true;b.listeners.get('visibilitychange')();assert.equal(b.frames.size,0);assert.equal(canvas.hidden,true);
 b.document.hidden=false;b.listeners.get('visibilitychange')();assert.equal(b.frames.size,1);
 b.preference.matches=true;b.listeners.get('motion')();assert.equal(b.frames.size,0);assert.equal(canvas.hidden,true);
 b.preference.matches=false;b.listeners.get('motion')();assert.equal(b.frames.size,1);
 b.dialog.children[0].handlers.click();assert.equal(b.frames.size,0);assert.equal(b.listeners.size,0);assert.equal(b.timers.size,0);assert.equal(canvas.removed,true);
 const r=run('2026-12-31T12:00:00Z','ro',new Map(),true);assert.equal(r.frames.size,0);assert.equal(r.dialog.children[3].hidden,true);
});

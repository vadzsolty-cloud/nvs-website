import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../public/assets/christmas-popup.js',import.meta.url),'utf8');
function run(time,lang='hu',storage=new Map()){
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
 const document={documentElement:{lang},currentScript:{src:'https://example.test/assets/christmas-popup.js'},activeElement:opener,body,createElement:t=>new El(t)};
 vm.runInNewContext(source,{Intl,Date:Clock,URL,HTMLElement:El,document,sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}});
 return {dialog:body.children[0],opener};
}
test('holiday greeting opens only during the two Bucharest calendar days',()=>{
 assert.equal(run('2026-12-23T21:59:59Z').dialog,undefined);
 assert.ok(run('2026-12-23T22:00:00Z').dialog.open);
 assert.ok(run('2026-12-25T21:59:59Z').dialog.open);
 assert.equal(run('2026-12-25T22:00:00Z').dialog,undefined);
});
test('bilingual greeting and verified image survive locale and dismissal',()=>{
 const storage=new Map(),{dialog,opener}=run('2026-12-24T05:00:00Z','ro',storage);
 const [close,img,copy]=dialog.children;
 assert.equal(close.attributes['aria-label'],'Închide');assert.equal(img.src,'https://example.test/assets/nvs-christmas-2026.png');
 assert.equal(copy.children[1].lang,'hu');assert.equal(copy.children[2].lang,'ro');
 assert.match(copy.children[1].textContent,/Áldott, békés karácsonyt/);assert.match(copy.children[2].textContent,/Crăciun fericit și liniștit/);
 close.handlers.click();assert.equal(dialog.removed,true);assert.equal(opener.focused,true);
 assert.equal(run('2026-12-24T13:00:00Z','hu',storage).dialog,undefined);
 const next=run('2026-12-25T05:00:00Z','hu',storage).dialog;
 assert.equal(next.open,true);next.children[2].children.at(-1).handlers.click();assert.equal(next.removed,true);
 assert.equal(run('2026-12-25T09:00:00Z','hu',storage).dialog,undefined);
});

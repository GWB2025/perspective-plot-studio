import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// Browser-module smoke test in a minimal DOM harness. This runs the actual
// controller and rendering pipeline, but does not test browser layout.
test('survey controller selects historic decks, updates status and restores schematic rendering',async()=>{
  const html=readFileSync(new URL('../titanic.html',import.meta.url),'utf8');
  const elements=new Map();
  class Element {
    constructor(id=''){this.id=id;this.value='';this.hidden=false;this.disabled=false;this.textContent='';this.listeners={};this.children=[];}
    addEventListener(type,fn){this.listeners[type]=fn;}
    trigger(type){this.listeners[type]?.({target:this});}
    append(e){this.children.push(e);}
    setAttribute(){}
    getBoundingClientRect(){return {width:900,height:563};}
    getContext(){return {fillRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){}};}
  }
  for(const [,id] of html.matchAll(/\bid="([^"]+)"/g))elements.set(id,new Element(id));
  for(const [id,value] of Object.entries({model:'exterior','survey-deck':'all',mode:'hidden',paper:'A4',orientation:'landscape',margin:'8',nib:'.36'}))elements.get(id).value=value;
  const presets=['bow','broadside','stern','above'].map(n=>Object.assign(new Element(),{dataset:{preset:n}}));
  const callbacks=[];
  globalThis.document={
    getElementById:id=>elements.get(id),querySelectorAll:()=>presets,
    createElement:()=>new Element()
  };
  globalThis.location={search:'?model=survey&deck=a'};
  globalThis.ResizeObserver=class {observe(){}};
  globalThis.devicePixelRatio=1;
  globalThis.requestAnimationFrame=fn=>callbacks.push(fn);
  const el=id=>elements.get(id);
  const frame=()=>callbacks.shift()();
  try{
    await import('../src/titanic-app.mjs');
    frame();
    assert.equal(el('model').value,'survey');
    assert.equal(el('survey-deck').value,'a');
    assert.equal(el('survey-deck').children.length,10);
    assert.equal(el('survey-controls').hidden,false);
    assert.equal(el('mode').disabled,true);
    assert.match(el('survey-info').textContent,/A Deck.*nominal elevation/);
    assert.equal(el('view-mode').textContent,'1911 survey linework');
    const count=Number(el('segments').textContent);
    assert.ok(count>20);
    assert.equal(el('export').disabled,false);
    el('survey-deck').value='all';el('survey-deck').trigger('change');frame();
    assert.ok(Number(el('segments').textContent)>count);
    el('model').value='exterior';el('model').trigger('change');frame();
    assert.equal(el('survey-controls').hidden,true);
    assert.equal(el('mode').disabled,false);
    assert.equal(el('view-mode').textContent,'Hidden line');
    assert.equal(el('azimuth-stat').textContent,'65°');
    assert.ok(Number(el('segments').textContent)>100);
  }finally{
    for(const k of ['document','location','ResizeObserver','devicePixelRatio','requestAnimationFrame'])delete globalThis[k];
  }
});

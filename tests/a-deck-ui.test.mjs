import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DECKS} from '../src/titanic-world-v7.mjs';

test('historical A Deck controller starts, navigates and exports both views',async()=>{
  const html=readFileSync(new URL('../a-deck.html',import.meta.url),'utf8');
  const el=new Map(),callbacks=[],downloads=[];
  const drawing={fillRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},closePath(){},fill(){},arc(){},setLineDash(){},fillText(){}};
  class Element{
    constructor(id=''){Object.assign(this,{id,value:'',textContent:'',children:[],listeners:{},dataset:{}});}
    addEventListener(type,fn){this.listeners[type]=fn;}
    trigger(type,args={}){this.listeners[type]?.({target:this,preventDefault(){},...args});}
    append(e){this.children.push(e);}
    replaceChildren(){this.children=[];}
    getBoundingClientRect(){return this.id==='plan'?{width:1000,height:200}:{width:800,height:500};}
    getContext(){return drawing;}
    focus(){}
    setPointerCapture(){}
    click(){downloads.push(this.download);}
  }
  for(const [,id] of html.matchAll(/\bid="([^"]+)"/g))el.set(id,new Element(id));
  const $=id=>el.get(id);
  for(const [id,v] of Object.entries({revision:'1911','section-cut':'0',deck:'a',weight:'uniform',station:'aft-promenade',mode:'hidden',paper:'A4',orientation:'landscape',margin:'8',nib:'.36','export-kind':'perspective'}))$(id).value=v;
  const buttons=['w','s','a','d','arrowleft','arrowright','arrowup','arrowdown'].map(k=>Object.assign(new Element(),{dataset:{key:k}}));
  const oldTimeout=globalThis.setTimeout;
  Object.assign(globalThis,{document:{getElementById:$,querySelectorAll:()=>buttons,createElement:()=>new Element(),addEventListener(){}},
    window:{addEventListener(){}},location:{search:'?station=smoking'},ResizeObserver:class{observe(){}},devicePixelRatio:1,requestAnimationFrame:fn=>callbacks.push(fn),setTimeout:fn=>{fn();}});
  const frame=t=>callbacks.shift()(t);
  try{
    await import('../src/a-deck-app.mjs');
    frame(0);
    assert.equal($('station').value,'smoking');
    assert.equal($('station').children.length,DECKS.a.stations.length);
    assert.ok(Number($('segments').textContent)>0);
    const before=$('position-stat').textContent;
    $('view').trigger('keydown',{key:'w'});frame(50);frame(100);frame(150);
    $('view').trigger('keyup',{key:'w'});frame(200);
    assert.notEqual($('position-stat').textContent,before);
    $('station').value='lounge';$('station').trigger('change');frame(250);
    assert.match($('station-name').textContent,/Lounge/);
    $('export').trigger('click');
    $('export-kind').value='plan';$('export-kind').trigger('change');frame(300);
    assert.match($('export-stats').textContent,/paths/);
    $('export').trigger('click');
    assert.deepEqual(downloads,['titanic-1911-a-deck-perspective-a4.svg','titanic-1911-a-deck-plan-a4.svg']);
    $('deck').value='b';$('deck').trigger('change');frame(350);
    assert.equal($('station').children.length,DECKS.b.stations.length);
    assert.match($('deck-title').textContent,/B Deck/);
    $('station').value='stairfoot';$('station').trigger('change');frame(400);
    assert.equal($('stair-access').disabled,false);
    $('stair-access').trigger('click');frame(450);
    assert.match($('deck-title').textContent,/Grand Staircase/);
    assert.equal($('export-kind').value,'perspective');
    $('view').trigger('keydown',{key:'w'});
    for(let i=1;i<=250;i++)frame(450+i*50);
    $('view').trigger('keyup',{key:'w'});frame(13000);
    assert.equal($('deck').value,'a');
    assert.match($('deck-title').textContent,/A Deck/);
    $('export-kind').value='plan';$('export-kind').trigger('change');$('export').trigger('click');
    assert.equal(downloads.at(-1),'titanic-1911-a-deck-plan-a4.svg');
    $('deck').value='b';$('deck').trigger('change');frame(13050);
    $('station').value='stairfoot';$('station').trigger('change');frame(13100);
    assert.equal($('stair-secondary').disabled,false);
    $('stair-secondary').trigger('click');frame(13150);
    assert.match($('deck-title').textContent,/B ↔ C/);
    $('view').trigger('keydown',{key:'w'});
    for(let i=1;i<=240;i++)frame(13150+i*50);
    $('view').trigger('keyup',{key:'w'});frame(25200);
    assert.equal($('deck').value,'c');
    assert.equal($('station').value,'stairfoot-c');
    assert.equal($('stair-tertiary').disabled,false);
    // Full hidden-line history has been tested; use the faster wireframe
    // mode for the long simulated key hold on the newly extended stair.
    $('mode').value='wireframe';$('mode').trigger('change');
    $('stair-tertiary').trigger('click');frame(25250);
    assert.match($('deck-title').textContent,/C ↔ D/);
    $('view').trigger('keydown',{key:'w'});
    for(let i=1;i<=260;i++)frame(25250+i*50);
    $('view').trigger('keyup',{key:'w'});frame(38300);
    assert.equal($('deck').value,'d');
    assert.equal($('station').value,'stairfoot-d');
    $('station').value='dining';$('station').trigger('change');frame(38350);
    assert.match($('station-name').textContent,/Dining Saloon/);
    $('mode').value='hidden';$('mode').trigger('change');frame(38400);
    assert.ok(Number($('segments').textContent)>0);
    $('export-kind').value='plan';$('export-kind').trigger('change');$('export').trigger('click');
    assert.equal(downloads.at(-1),'titanic-1911-d-deck-plan-a4.svg');
    $('revision').value='1912-study';$('revision').trigger('change');frame(38450);
    assert.match($('historical-status').textContent,/1912 evidence study/);
    $('section-cut').value='8';$('section-cut').trigger('input');frame(38500);
    assert.match($('section-label').textContent,/8.0 m/);
    $('section-focus').value='dining';$('section-focus').trigger('change');frame(38550);
    assert.match($('section-scale').textContent,/5 m/);
    $('export-kind').value='section';$('export-kind').trigger('change');$('export').trigger('click');
    assert.equal(downloads.at(-1),'titanic-1912-study-longitudinal-section-a4.svg');
  }finally{
    for(const k of ['document','window','location','ResizeObserver','devicePixelRatio','requestAnimationFrame'])delete globalThis[k];
    globalThis.setTimeout=oldTimeout;
  }
});

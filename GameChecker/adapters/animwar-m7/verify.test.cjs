'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {guest,forecasts,ids}=require('./verify.cjs'),{sha}=require('../../core/model.cjs');
const {builds}=require('../animwar-m3/probe.cjs');
const image='data:image/jpeg;base64,/9j/2Q==',digest=sha(Buffer.from('/9j/2Q==','base64'));
const when='2026-12-29T01:00:00Z',later='2026-12-29T01:30:00Z';
const sha256=builds.W[1];
test('证据必须含独立新档、首图、预判、完整操作及明确停点',()=>{
  const raw={id:'A',empty:true,sha256,started:when,ended:later,ms:80,stop:'观察到此为止',errors:[],rows:[
    {seq:0,digest,when,file:'0000.jpg',ms:0,ops:[]},
    {seq:1,digest,when,file:'0001.jpg',ms:80,input:'f',reason:'查看',ops:[{keys:['KeyF'],ms:80}]}]};
  const pack=raw=>({raw,frames:[image,image],logHash:sha(raw.rows.map(x=>JSON.stringify(x)+'\n').join('')),receiptHash:sha(JSON.stringify(raw)+'\n')});
  guest(pack(raw));
  for(const diff of [{stop:'timeout'},{ms:81},{empty:false},{errors:['pageerror']},{stop:''}]){
    assert.throws(()=>guest(pack({...raw,...diff})));
  }
  const item=raw.rows[1];
  for(const diff of [{reason:''},{when:'2026-12-30T00:00:00Z'},{input:'w'},{digest:sha('x')},{file:'../other.jpg'}])
    assert.throws(()=>guest(pack({...raw,rows:[raw.rows[0],{...item,...diff}]})));
});
test('定向结果必须与三份提前封存的回答及可见画面匹配',()=>{
  const start={tick:8,valid:true},items=['late','wet','back'].map(name=>({name,imageSha:digest,stateSha:sha(JSON.stringify(start))}));
  const p={plan:{sha256,items},pictures:items.map(()=>image),people:ids.map(id=>{
    const locked=items.map((_,i)=>({id,n:i+1,imageSha:digest,note:'预测',input:'f',when}));
    return {id,locked,results:{id,sha256,trials:locked.map(a=>({answer:{...a},start,end:{...start},imageSha:digest}))},
      images:items.map(()=>image),after:{id,note:'回看',when:later}};
  })};
  forecasts(p);
  for(const change of [x=>x.locked[0].note='改写预判',x=>x.after.when=when,x=>x.results.trials[1].end.tick=0,x=>x.images[2]='',x=>x.results.trials.pop()]){
    const copy=structuredClone(p);change(copy.people[0]);assert.throws(()=>forecasts(copy));
  }
});

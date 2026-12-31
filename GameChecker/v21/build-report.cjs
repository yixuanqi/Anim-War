'use strict';
const {home,out,get}=require('./core/archive.cjs'),fs=require('node:fs'),path=require('node:path');
const {read}=require('../v2/core/integrity.cjs');
const data=get('summary'),v=path.join(home,'verification');
const media=(...parts)=>{
 const file=path.join(...parts);
 return 'data:'+({'.jpg':'image/jpeg','.png':'image/png','.mp4':'video/mp4'}[path.extname(file)])+';base64,'+fs.readFileSync(file).toString('base64')
};
for(const k of ['panel','additional'])for(const row of data[k].rows)row.image=media(out,k,row.id+'.jpg');
const staticData=read(path.join(v,'physics/report.json')).data;
data.static=staticData.statics.map(({s,file,review})=>({id:s.id,from:s.from,gaps:s.gaps,com:s.com,
 rule:review.rules[0].rule,reason:review.reason,metrics:review.metrics,image:media(v,'physics',file)}));
data.board=staticData.journeys.filter(r=>r.id==='s3438'&&Math.abs(r.offset)<=.8).map(r=>({...r,image:media(v,'physics',r.file)}));
const replay=read(path.join(v,'film/report.json'));
for(const f of data.film){
 const row=replay.find(x=>x.data.id===f.id).data;
 f.src=media(v,'film',row.video);f.poster=media(v,'film',f.id+'-77.jpg');
 f.yaw=row.frames.map(x=>x.rendered*180/Math.PI);f.ticks=row.frames.map(x=>x.tick)
}
data.rows=get('score').rows;
data.external=get('transfer-score').rows.map(x=>({...x,images:['a-start','a-end','b-start','b-end'].map(k=>media(home,'island/run1',x.id+'-'+k+'.png'))}));
const source=fs.readFileSync(path.join(home,'template.html'),'utf8');
const html=source.replace('<!--DATA-->',()=>JSON.stringify(data).replaceAll('<','\\u003c'));
fs.writeFileSync(path.join(home,'GameChecker-2.1.html'),html);console.log(Buffer.byteLength(html),'bytes')


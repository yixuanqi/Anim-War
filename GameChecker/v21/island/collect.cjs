'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {createHash} = require('node:crypto');
const assert = require('node:assert/strict');
const {open} = require('../../v2/core/harness.cjs');

const file = pathToFileURL(path.join(__dirname, 'island.html'));
const hash = data => createHash('sha256').update(data).digest('hex');
const px = 24, attempts = 24;
const arrows = ['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'];
const metre = v => v === null ? null : +(v/px).toFixed(6);

// Only visible pixels enter this observer. Rotate the image into the local
// sailing direction, determined from the boat's nearest chart edge.
function inspect(full) {
  const canvas=document.querySelector('canvas'), n=canvas.width;
  const pixels=canvas.getContext('2d').getImageData(0,0,n,n).data;
  function color(i) {
    return pixels[4*i]*65536+pixels[4*i+1]*256+pixels[4*i+2];
  }
  let left=n,top=n,right=0,bottom=0;
  for(let i=0;i<n*n;i++){
    if(color(i)!==0xe44c46) continue;
    const x=i%n,y=Math.floor(i/n);
    left=Math.min(left,x); right=Math.max(right,x+1);
    top=Math.min(top,y); bottom=Math.max(bottom,y+1);
  }
  const x=(left+right)/2,y=(top+bottom)/2,r=(right-left)/2;
  if(!full) return {x,y,r};
  const sides=[x,y,n-x,n-y], dir=sides.indexOf(Math.min(...sides));
  const reef=new Set([0x17374b,0x385363,0x51707b]);
  const start=sides[dir], line=[y,n-x,n-y,x][dir];
  const solid=(a,b)=>reef.has(color([a+n*b,n-1-b+n*a,n-1-a+n*(n-1-b),b+n*(n-1-a)][dir]));
  const hits=[];
  let width=null, opening=null;
  for(let a=start;a<n;a++){
    if(solid(a,line)) { hits.push(a); continue; }
    let u=line,d=line;
    while(u>0 && !solid(a,u-1)) u--;
    while(d<n && !solid(a,d)) d++;
    if(u>0 && d<n && (width===null || d-u<width)){
      width=d-u; opening=a-start;
    }
  }
  return {x,y,r,dir,start,hits,width,opening};
}

async function sail(page, name) {
  const before=await page.evaluate(inspect,true);
  const {r,dir,start,hits,width,opening}=before;
  assert(r>0 && start>r);
  const clip=await page.locator('canvas').boundingBox();
  assert.equal(clip.width,320);
  await page.screenshot({clip,path:name+'-start.png'});
  const advance=p=>[p.x-before.x,p.y-before.y,before.x-p.x,before.y-p.y][dir];
  let step=0, progress=0;
  const track=[0];
  for(let i=0;i<attempts;i++){
    await page.keyboard.press(arrows[dir]);
    const at=await page.evaluate(inspect,false);
    assert.equal(at.r,r);
    const next=advance(at);
    assert(next>=progress);
    step=Math.max(step,next-progress);
    progress=next;
    track.push(progress);
  }
  assert(step>0 && progress>0);
  await page.screenshot({clip,path:name+'-end.png'});
  // The scene is static. Use the unobstructed first frame for reef faces
  // subsequently covered by the hull. Sample each traversed center pixel.
  const visible=hits.length ? hits[0]-start-r : null;
  const gap=hits.length && hits.at(-1)+1>=start+progress ? visible-progress : null;
  let overlap=0;
  if(hits.length){
    assert.equal(hits.length,hits.at(-1)-hits[0]+1);
    for(let a=start;a<=start+progress;a++){
      overlap=Math.max(overlap,Math.min(a-hits[0],hits.at(-1)+1-a));
    }
  }
  const obs={intent:metre(step*attempts),progress:metre(progress),visible:metre(visible),
    radius:metre(r),bodyRadius:metre(r),step:metre(step),restricted:false,
    clearance:metre(width),slope:0};
  if(width!==null) obs.passageAt=metre(opening);
  return {obs,view:{coverage:1,gap:metre(gap),overlap:metre(overlap)},dir,track};
}

async function main(){
  const folder=process.argv[2];
  assert(folder && path.basename(folder)===folder && /^[\w-]+$/.test(folder),'请提供 island 下的新目录名');
  const out=path.join(__dirname,folder);
  if(!fs.existsSync(out)) fs.mkdirSync(out);
  assert(!fs.lstatSync(out).isSymbolicLink() && !fs.readdirSync(out).length,'目录必须为空');
  const save=(name,data)=>fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(data,null,2)+'\n',{flag:'wx'});
  const questions=[], answers=[], logs=[], errors=[];
  const b=await open();
  try {
    const plan=['chart','inlet','offset','omit','inlet','chart','shoal','sand'];
    const cases=Array.from({length:32},(_,i)=>{
      const seed=hash('tide-run/3/'+i).slice(0,8);
      const id=hash('chart/'+seed).slice(0,12);
      const type=plan[i%plan.length];
      return {id,seed:parseInt(seed,16),type};
    }).sort((a,b)=>a.id.localeCompare(b.id));
    for(const {id,seed,type} of cases) {
      const inlet=+(type==='inlet' || type==='sand');
      const survey=type==='sand' ? 'shoal' : type==='inlet' ? 'chart' : type;
      const scene=new URL(file);
      scene.search=new URLSearchParams({seed,inlet,survey});
      const context=await b.newContext({viewport:{width:320,height:512},deviceScaleFactor:1});
      try {
        const page=await context.newPage();
        page.on('pageerror',e=>errors.push(String(e)));
        await page.goto(scene.href);
        const one=await sail(page,path.join(out,id+'-a'));
        await page.keyboard.press('r');
        await page.keyboard.press('q');
        const two=await sail(page,path.join(out,id+'-b'));
        assert.equal(two.dir,(one.dir+1)%4);
        assert.deepEqual(one.obs,two.obs);
        assert.deepEqual(one.track,two.track);
        assert.deepEqual(one.view,two.view);
        const {obs,view}=one;
        // Independent fixture integrity checks. No detector is loaded here.
        const positive=survey!=='chart';
        if(!positive && inlet) assert.equal(obs.progress,obs.intent);
        if(!positive && !inlet) assert.equal(view.gap,0);
        if(survey==='shoal') assert(obs.progress<obs.intent && (view.gap===null || view.gap>0));
        if(survey==='offset' || survey==='omit') assert(view.overlap>0);
        const why={chart:'石礁与阻挡范围一致',inlet:'两礁之间留有可通行的水道',
          offset:'实测船身进入了错位的礁体',omit:'礁体缺失碰撞，船能横穿岩石',
          shoal:'礁石前的开阔水面出现多余阻挡',sand:'可通航的水道前有不可见阻挡'}[type];
        questions.push({id,kind:'route',...obs,views:[one.view,two.view]});
        answers.push({id,kind:'route',positive,why,family:'外部小游'});
        logs.push({id,query:scene.search,keys:[arrows[one.dir],arrows[two.dir]],pixels:[one.track,two.track]});
      } finally { await context.close(); }
    }
  } finally { await b.close(); }
  assert.deepEqual(errors,[]);
  assert.equal(answers.filter(a=>a.positive).length,answers.length/2);
  assert.equal(new Set(questions.map(q=>q.id)).size,questions.length);
  save('replay',logs);
  save('public',questions);
  save('key',answers);
  for(const name of ['public.json','key.json']){
    const p=path.join(out,name);
    console.log(p,hash(fs.readFileSync(p)));
  }
  console.log(questions.length,'routes verified,',errors.length,'page errors');
}
main().catch(e=>{console.error(e);process.exitCode=1});

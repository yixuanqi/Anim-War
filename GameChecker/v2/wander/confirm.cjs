'use strict'
const fs = require('node:fs')
const path = require('node:path')
const {open,fileFor,session} = require('../core/harness.cjs')

function probe() {
  window.wanderObservation = () => {
    const T = window.THREE
    const boxes = [...solidsSX,...transientSX].filter(b =>
      !b.local && ['wall','sliding'].includes(b.id) && b.k>3 && b.f<6 && b.l<21 && b.r>15 && b.b<1)
      .map(({id,x,y,z,l,r,b,t,f,k})=>({id,x,y,z,l,r,b,t,f,k}))
    const postMeshes=[]
    scene.traverseVisible(m=>{
      if (!m.isMesh || !m.geometry.attributes.position || m.material.side===T.BackSide) return
      const c = new T.Vector3().setFromMatrixPosition(m.matrixWorld)
      if (Math.abs(Math.abs(c.x-18)-1.72)>.03 || Math.abs(c.y-1.55)>.03 || c.z<3 || c.z>6) return
      const p=m.geometry.attributes.position
      const bb = new T.Box3().setFromBufferAttribute(p).applyMatrix4(m.matrixWorld)
      const {min:a,max:q}=bb
      if(Math.abs(q.y-a.y-3.1)>.02 || Math.abs(q.x-a.x-.24)>.02 || Math.abs(q.z-a.z-.42)>.02) return
      const post={id:'visiblePost#'+m.id,x:c.x,y:c.y,z:c.z,l:a.x,r:q.x,b:a.y,t:q.y,f:a.z,k:q.z}
      postMeshes.push({post,geometry:m.geometry.type})
      boxes.push(post)
    })
    const actors=[]
    for(const u of sx.units){
      const actor=dutyActorsSX.get(u.id)
      if(!actor?.root.visible||Math.abs(u.x-18)>4||Math.abs(u.z-4.6)>4)continue
      const acc=boxes.map(box=>({box,triangles:0,vertices:0,maxDepth:0}))
      actor.root.traverseVisible(m=>{
        if(!m.isMesh||!m.geometry.attributes.position||m.material.side===T.BackSide||m.material.visible===false||m.material.opacity===0)return
        const g=m.geometry,p=g.attributes.position,index=g.index,v=new T.Vector3(),tri=new T.Triangle()
        const world=i=>(m.getVertexPosition ? m.getVertexPosition(i,v) : v.fromBufferAttribute(p,i)).applyMatrix4(m.matrixWorld)
        const id=i=>index?index.getX(i):i
        for(const r of acc){
          const {l,b,f,r:xhi,t,k}=r.box,bb=new T.Box3(new T.Vector3(l,b,f),new T.Vector3(xhi,t,k))
          const checked = new Set()
          for(let j=g.drawRange.start;j+2<Math.min(index?.count??p.count,g.drawRange.start+g.drawRange.count);j+=3){
            tri.set(world(id(j)).clone(),world(id(j+1)).clone(),world(id(j+2)).clone())
            if(!bb.intersectsTriangle(tri)) continue
            r.triangles++
            for(let a=0;a<3;a++){
              const i=id(j+a)
              if(checked.has(i))continue
              checked.add(i)
              const {x,y,z}=world(i)
              const depth=Math.min(x-l,xhi-x,y-b,t-y,z-f,k-z)
              if(depth<=1e-6)continue
              r.vertices++
              if(depth>r.maxDepth)Object.assign(r,{maxDepth:depth,point:{x,y,z},mesh:m.id,name:m.name,vertex:i})
            }
          }
        }
      })
      actors.push({id:u.id,hp:u.hp,age:sx.tick-u.fallenAt,x:u.x,z:u.z,hits:acc.filter(a=>a.triangles)})
    }
    return {tick:sx.tick,postMeshes,actors}
  }
}

async function main(){
 const version=process.argv[2]||'D24R69'
 const runDir=path.join(__dirname,'confirm-'+version)
 fs.mkdirSync(runDir,{recursive:true})
 const commands=fs.readFileSync(path.join(__dirname,'first','steps.jsonl'),'utf8').trim().split('\n').slice(0,50).map(s=>JSON.parse(s))
 const browser=await open()
 try{
 const report=await session(browser,fileFor(version),probe,async page=>{
  const data={}
  for(const {pic,commands:batch} of commands){
   for(const a of batch){
    if(typeof a==='number'){ for(let t=a;t>0;t-=50)await page.clock.fastForward(Math.min(50,t)) }
    else if(Array.isArray(a)){const [method,...args]=a; if(!['move','wheel'].includes(method))throw Error(method); await page.mouse[method](...args)}
    else if(a.startsWith('+'))await page.keyboard.down(a.slice(1))
    else if(a.startsWith('-'))await page.keyboard.up(a.slice(1))
    else await page.keyboard.press(a)
   }
   if(pic>='047.jpg'){
     await page.screenshot({path:path.join(runDir,pic),quality:86})
     data[pic]=await page.evaluate(()=>window.wanderObservation())
   }else await page.screenshot({type:'jpeg',quality:86})
  }
  return data
 })
 fs.writeFileSync(path.join(runDir,'observation.json'),JSON.stringify(report,null,2))
 console.log(JSON.stringify(report.data))
 }finally{await browser.close()}
}
main().catch(err=>{console.error(err);process.exitCode=1})

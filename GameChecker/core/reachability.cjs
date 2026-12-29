'use strict';
// Directed edges matter for evacuating a closed entrance. Coincident cells
// on two floors must have distinct indices; only the adapter can connect them.
function connectivity(edges,start){
  if(!Array.isArray(edges[start]))throw Error('缺少合法起点');
  const reverse=edges.map(row=>row===null?null:[]);
  for(const [i,next] of edges.entries()){
    if(next===null)continue;
    if(!Array.isArray(next))throw Error('无效的通路');
    for(const dest of next){
      if(!Number.isInteger(dest)||!reverse[dest])throw Error('通路指向无效采样点');
      reverse[dest].push(i);
    }
  }
  function flood(graph){
    const seen=new Uint8Array(graph.length),q=[start];seen[start]=1;
    for(let i=0;i<q.length;i++)for(const dest of graph[q[i]]){
      if(!seen[dest]){seen[dest]=1;q.push(dest);}
    }
    return seen;
  }
  const forward=flood(edges),back=flood(reverse);
  const counts={both:0,onlyIn:0,onlyOut:0,unlinked:0};
  const states=edges.map((neighbors,i)=>{
    if(!neighbors)return null;
    const key=forward[i]?(back[i]?'both':'onlyIn'):(back[i]?'onlyOut':'unlinked');
    counts[key]++;
    return key;
  });
  return {states,counts};
}
module.exports={connectivity};

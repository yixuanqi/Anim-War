'use strict';
const path=require('node:path');
const {environment}=require('../../core/run.cjs');
const {sha,fileSha,slug}=require('../../core/model.cjs');
const base=require('../animwar/index.cjs');
const protection=require('./protect.cjs');
const driver=require('./driver.cjs');
const wall=require('./wall.cjs'), vault=require('./vault.cjs'), stride=require('./stride.cjs');
const drivers=['wall.cjs','vault.cjs','stride.cjs','driver.cjs','../../core/monitor.cjs','../../core/character.cjs']
  .map(f=>path.resolve(__dirname,f));
const rulesHash=sha(drivers.map(fileSha).join('\n'));
const filmed=['wall','window','wall-shift','clear'];
const imported=process.env.GC_VERIFIED_GUARD;
function matrix() {
  return [wall,vault,stride].flatMap(rule=>rule.scenes().flatMap(scene=>
    (scene.currentOnly?['TPS']:['D1','TPS']).map(version=>({scene,rule,version}))));
}
function scenes(root) {
  return filmed.flatMap(group=>matrix().filter(x=>x.scene.group===group)
    .map(x=>driver.recording(root,x.scene,x.rule,x.version)));
}
async function runSuites(options) {
  const {root,out,log}=options;
  const rows=await base.runSuites(options);
  rows.push(...(imported ?
    protection.importVerified(path.join(root,'GameChecker','reports',slug(imported)),out) :
    await protection(options)));
  const {chromium,env}=environment();
  const browser=await chromium.launch({executablePath:env.CHROME_PATH,headless:true,args:['--enable-unsafe-swiftshader']});
  try{
    for(const c of matrix().filter(x=>!filmed.includes(x.scene.group))) {
      const {version,scene}=c;
      log('连续观测 · '+scene.group+' · '+version);
      try {
        rows.push(await driver.trace({...c,root,browser,out,driverHash:rulesHash}));
      } catch (e) {
        rows.push({id:'invalid-'+scene.group+'-'+version,suite:scene.group,title:scene.title,version,
          kind:version==='D1'?'history':'current',sha256:driver.build(root,version).sha256,
          errors:[e.message],checks:[],command:'stream'});
      }
    }
  } finally {await browser.close();}
  return rows;
}

function highlights(results) {
  const compare=(group,id,title,rule,format)=>{
    const measure=kind=>{
      const r=results.find(q=>q.suite==='capture-'+group&&q.kind===kind);
      const c=r.checks.find(q=>q.id===id);
      return {version:r.version,ok:c.ok,value:format(c.detail,c)};
    };
    return {group,id,title,rule,old:measure('history'),current:measure('current')};
  };
  return [
    compare('wall','wall/context','互动提示抢占准星','近墙举枪时，枪口受阻提示应优先。',d=>d.异常次数+' 帧冲突'),
    compare('wall','wall/charge','一次扳机只扣一发','右键瞄准，左键开火，先松左键。',d=>d.末次采样.detail[0]+' 次开火'),
    compare('wall-shift','wall/fire','先松右键的开火时机','扣动扳机当步应出现射击事件。',d=>d.末次采样.detail[3]+' 次'),
    compare('clear','wall/cooldown','枪线移出近墙','侧移后射击，冷却期间不显示下一枪预警。',d=>d.异常次数+' 帧冲突'),
    compare('window','vault/support','撑窗接触和跨腿','往返两次，每次至少 4 帧接触且双脚最大高度差大于 0.16。',d=>d.异常次数+' 次异常'),
    compare('window','vault/view','翻出时的观察方向','不主动转镜时，单步视角变化应小于 0.1°。',d=>d.峰值.score.toFixed(2)+'°'),
    ...base.highlights(results)
  ];
}
module.exports={
  name:'归途 · 角色与操作连续检测',drivers,scenes,runSuites,highlights,
  workParent:base.workParent,
  caption:'历史触发按规则与场景计数，录像复查独立列出。'+
    (imported?'完整保护复核独立实跑证据 '+slug(imported)+'，未重复计为新执行。':'完整保护重新执行。'),
  limitations:[
    '仅在固定起点、指定按键和模拟步内检查。录像外的相邻及留出用例有状态轨迹，未保存逐帧图片。',
    '每步与独立关闭观测的运行对照输入、人物、资源、事件、碰撞和 NPC。未比较像素或音频。',
    '动作与旧保护检查存在重叠。旧矩阵检查的是原版阈值，早期 TPS 的手腕异常只有归档，另在观测副本中验证注入异常。',
    '未测试任意实玩流程、完整路线、真机性能或真人体验。D2 暂停。'
  ]
};

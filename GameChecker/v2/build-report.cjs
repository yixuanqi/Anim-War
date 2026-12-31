'use strict';
// Rebuild only the derived document, using the original locked measurements.
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib');
const {summary,judge,get,p}=require('./verify.cjs'),{home,save}=require('./core/integrity.cjs');
const {deepStrictEqual:same}=require('node:assert');
const s=summary();
if(fs.existsSync(p('summary.json')))same(get('summary'),s);else save(p('summary.json'),s);
const embed=(f,kind='image/jpeg')=>'data:'+kind+';base64,'+fs.readFileSync(f).toString('base64');
const pic=(...a)=>embed(p('field',...a));
const series=(which,n)=>['start','middle','stop'].map(k=>pic(which,'spatial','spatial-'+n+'-'+k+'.jpg'));
const cases=[
 ['自动探索','R7.1','两名搜查者重叠','两人从不同岗位进入搜查状态，军官和下士的头部中心最近只差 2.3 厘米。片中按键没有射击，近景和俯视都能看到两具模型几乎合一。','第 83 组 · 木料旁起步 · W 20 → A+Q 10 → Z 12 → W+C 24 → S 23 步',[pic('regression','explore','pair-83.jpg'),pic('regression','explore','run-83.jpg')],['双机位','玩家视角']],
 ['自动探索','R6.9','追击者挤在同一位置','警卫和驾驶员同时靠近目标，头部中心相距 11.1 厘米。另一路线也有重叠。取消两次射击后，同一对角色未重叠。','第 68 组 · 灶台附近 · W → X → 空格 → A → 空格 → S → Z',[pic('calibration','explore','pair-68.jpg'),pic('calibration','explore','run-68.jpg')],['双机位','玩家视角']],
 ['独立试玩','R6.9','记账员倒地穿入移门','独立试玩从新档发现。倒地前没有重叠，复放第 049 步时，模型顶点进入墙和移门碰撞盒的最大深度分别为 0.130 与 0.170 个世界单位。未单独测量木柱网格。','过秤房门口 · R7.1 相同输入提前失联，未到达现场，不能判定已修复。',['049','047','048'].map(n=>embed(path.join(home,'wander/first',n+'.jpg'))),['倒地后','倒地前','倒地中']],
 ['自动探索','R7.1','直走穿过木梯横档','按住前进键，角色与梯架交错后到达另一侧。多个身体高度都穿过同一部件。是否把梯子设计成可穿越物体，需要关卡作者确认。','从 (12, −4) 向 −Z · 约 1 秒前进 2.98 米',series('regression',2),null,1],
 ['自动探索','R6.9','从树干中间走过','路径扫过了树干，直行速度没有减慢。切换起点、中途和终点，比较头部与树干的前后关系。','从 (59, −87) 向 +X · 按 W 1 秒前进 2.88 米',series('calibration',3),null,1],
 ['已知样本','R6.9','草地上的硬边界','视野中还有空地，前进键仍按着，后 12 步的坐标保持不变。游戏提示院区边界。','从 (9, 43) 向 +Z · 按 W 1 秒仅前进 0.96 米',series('calibration',1),null,2],
 ['误报警示','R7.1','可见岩壁前停步','提前停步可以复现，辅助视角可见前方岩壁。仅凭几何距离差就把这里判成空气墙，证据不足。','从 (95, −8) 向 −Z · 按 W 1 秒前进 1.06 米',series('regression',1),null,2]
];
const videos=['calibration','regression'].map(which=>({
 name:which==='calibration'?'R6.9':'R7.1',swing:s.field[which].video.coverage.p90Pixels,
 poster:pic(which,'video','t55.jpg'),src:embed(p('field',which,'video','motion.mp4'),'video/mp4')
}));
const spatial=new Map(JSON.parse(z.gunzipSync(fs.readFileSync(p('field/regression/spatial/samples.json.gz')))).samples.map(x=>[x.id,x]));
const panels=['panel','spot'].map(folder=>judge(folder).rows.map(row=>{
 const info=folder==='spot'?spatial.get(row.sample):null;
 return {...row,image:embed(p(folder,row.id+'.jpg')),progress:info?.progress,visible:info?.visible}
}));
const routes=get('review71/replays').data.map(r=>{
 const x=spatial.get(r.id);
 return {id:r.id,image:embed(p('review71',r.file)),actual:r.actual,coord:[r.from.x,r.from.z],box:r.box?.box,visible:x.visible,progress:x.progress,rule:r.rule}
});
const data={s,cases,panels,videos,routes,rows:get('score').rows};
const template=fs.readFileSync(path.join(home,'report-template.html'),'utf8');
const result=template.replace('<!--PAYLOAD-->',()=>JSON.stringify(data).replaceAll('<','\\u003c'));
fs.writeFileSync(path.join(home,'GameChecker-2.0.html'),result);
console.log(Buffer.byteLength(result),'bytes,',data.rows.length,'cases,',panels.flat().length,'reviews,',routes.length,'replays');

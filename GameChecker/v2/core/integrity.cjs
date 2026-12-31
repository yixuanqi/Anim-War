'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const home=path.resolve(__dirname,'..'), root=path.resolve(home,'../..');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex'),digest=f=>hash(fs.readFileSync(f));
function walk(dir){
 return fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name,'en')).flatMap(e=>{
  const p=path.join(dir,e.name); if(e.isSymbolicLink())throw Error(p);
  return e.isDirectory()?walk(p):[p]
 });
}
function tree(files){
 const entries=Object.fromEntries(files.sort().map(f=>[path.relative(root,f).replaceAll('\\','/'),digest(f)]));
 return {tree:hash(JSON.stringify(entries)),files:entries}
}
const save=(f,d)=>fs.writeFileSync(f,JSON.stringify(d,null,2)+'\n',{flag:'wx'}), read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
function baseline(){
 const files=[];
 for(const n of fs.readdirSync(root).filter(n=>/^D24(?:[A-Z]\d*|TPS)?$/.test(n))){
  for(const sub of ['game','motion','dist','review','make.py','compare.py','observe.py']){
   const p=path.join(root,n,sub);if(fs.existsSync(p))files.push(...(fs.statSync(p).isDirectory()?walk(p):[p]))
  }
 }
 return {legacy:require('../../portable/check.cjs').frozen(),...tree(files)};
}
const basefile=path.join(home,'results','baseline.json');
const check=()=>{const a=baseline();assert.deepEqual(a,read(basefile),'Game or legacy Checker drift');return a.tree};
function rules(){return tree([path.join(home,'cli.cjs'),...['core','kinetics','spatial','experiments'].flatMap(n=>walk(path.join(home,n))).filter(x=>/\.(?:cjs|js|json|md)$/.test(x))])}
if(require.main===module){
 if(process.argv[2]==='init')save(basefile,baseline());
 const b=read(basefile);console.log(check(),Object.keys(b.files).length,b.legacy);
}
module.exports={home,root,save,read,hash,digest,tree,walk,check,rules};


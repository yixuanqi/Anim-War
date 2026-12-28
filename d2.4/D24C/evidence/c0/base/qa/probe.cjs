// Run a function inside a transient QA copy. No adapter is written into the release.
const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
async function probe(filename,fn,output,extras='',mode=''){
 const data=fs.readFileSync(filename,'utf8'),sha256=crypto.createHash('sha256').update(data).digest('hex');
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 try{
 const p=await browser.newPage({viewport:{width:1120,height:680}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 const seam='/* SX QA SEAM */';
 if(!data.includes(seam))throw Error('QA seam missing');
 await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:data.replace(seam,()=>extras+';window.qaRun24=('+fn.toString()+');')}));
 await p.goto('http://only-test.local/#'+mode);
 if(errors.length)throw Error(errors);
 let result=await p.evaluate(()=>window.qaRun24());
 const r={sha256,version:browser.version(),errors,...result};
 fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(r,null,1));
 console.log(output,sha256,JSON.stringify(r.summary),r.failures,errors);if(r.failures?.length||errors.length)process.exitCode=1;
 }finally{await browser.close()}
}
module.exports=probe;

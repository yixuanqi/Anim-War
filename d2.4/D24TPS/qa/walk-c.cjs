// Additional C itinerary. Keep the original 12 cases and their assertions untouched.
// Wait on the dry side after drinking. Retain the zero-wait run in banks/walk.json.
const fs=require('fs'),probe=require('./probe.cjs');
const text=fs.readFileSync(__dirname+'/walk.cjs','utf8');
const marker="if(name==='coat')act('KeyY');";
if(text.split(marker).length!==2)throw Error('Review the walk script before applying the departure offset');
const route=text.slice(text.indexOf('async function run(){'),text.lastIndexOf('\nprobe(')).trim()
 .replace(marker,"if(name==='coat'){act('KeyY');step(90)}");
probe('dist/river.html',async function(){return {...await run(),afterDrink:90}},'evidence/banks/walk-c.json',route+'\n')
 .catch(e=>{console.error(e);process.exitCode=1})

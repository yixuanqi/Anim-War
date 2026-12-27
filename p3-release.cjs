// Read-only verification of the original P3.0 release. No network calls.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const release = {
  name: 'Homebound-Rabbit-P3.0.html',
  size: 912339,
  sha256: 'dfda75f866ba7b53e8d668a32447a4213b693147c5d2aeacf733c2ae1528b1e7'
};

function verify(file = path.join(__dirname, release.name)) {
  const bytes = fs.readFileSync(file);
  const digest = createHash('sha256').update(bytes).digest('hex');
  if (bytes.length !== release.size || digest !== release.sha256) {
    throw new Error('Expected the original P3.0 file. Got ' + bytes.length +
      ' bytes, SHA-256 ' + digest + '. No output was written.');
  }
  return bytes;
}

// Keep the inline script wrappers out of the Three.js / game test environment.
function extract(html) {
  const start = html.indexOf('function createToonGradientTexture()');
  const last = html.lastIndexOf('requestAnimationFrame(()=>requestAnimationFrame(()=>runP1()');
  if (start < 0 || last < start) throw new Error('Missing P3.0 script boundaries');
  const end = html.indexOf('})))', last);
  if (end < 0) throw new Error('Missing end of game bootstrap');
  const game = html.slice(start, end + 4);
  const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)];
  const library = scripts.find(m => m[1].length > 500000 && m[1].includes('THREE'));
  if (!library) throw new Error('Cannot locate embedded Three.js');
  const three = library[1].split('function createToonGradientTexture()')[0];
  return { game, three };
}

module.exports = { verify, extract, release };
if (require.main === module) {
  try {
    const bytes = verify(process.argv[2]);
    console.log('P3.0 OK', bytes.length, 'bytes', release.sha256);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

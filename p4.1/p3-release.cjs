// Read-only verification of the archived and current P3 releases. No network calls.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const release = {
  version: 'P3.0',
  name: 'Homebound-Rabbit-P3.0.html',
  size: 912339,
  sha256: 'dfda75f866ba7b53e8d668a32447a4213b693147c5d2aeacf733c2ae1528b1e7'
};

const centered = {
  version: 'P3.0.1',
  size: 911944,
  sha256: 'dfb11f4a459524603fd50f80d3a37bde0cf51725ae171c6506ce509ae717b0a2'
};

const countryside = {
  version: 'P3.1',
  size: 954147,
  sha256: '5533bcb428de93f6c7b573c51ab4406b8e9bdcbe5437f753258dd0d40d1ee1b4'
};

const cottages = {
  version: 'P3.1.1',
  size: 965929,
  sha256: 'c76500bf51dea0b2eedb57d921077476d88866844e4a4ca4b62bc7926e27ca38'
};

const bridges = {
  version: 'P3.1.2',
  size: 971092,
  sha256: '30b86edd5ad0c9739f2412aaf576cd1ef0e245b2db24a5b2faa534655ea153b5'
};

const prisoners = {
  version: 'P3.2',
  size: 1019458,
  sha256: 'fedc8b53c4bd220a422d903dc2b921b9cee9a819981315eec1d6d88a7910910d'
};

const wayfarers = {
  version: 'P3.2.1',
  size: 1021863,
  sha256: '8745ae59e49abf98d6c0ee6ce974d4ee67ad5c096f882ac6faabdafc758d6328'
};

const journals = {
  version: 'P3.3',
  size: 1110203,
  sha256: '8058faf7ecd196e04e67bd9a44154c1e54bda3fd48c55ca106207c251473da19'
};

const climate = {
  version: 'P3.4',
  size: 1179916,
  sha256: 'a707d28265575643c3b14db02bd5bb9fa9c7b34fb0053293c07e100e64e81918'
};

const homebound = {
  version: 'P3.5',
  size: 1990670,
  sha256: '592a675a51bf15871bbb88becd4296128d188c18874bc10a662a34fccb0d7572'
};

const studio351 = {
  version: 'P3.5.1',
  size: 2042168,
  sha256: 'e51d93f641f25c923f209230a90d7337d3d4318b6347bc613a74e343f05df2ff'
};

const motion352 = {
  version: 'P3.5.2',
  size: 2073679,
  sha256: '2838a00ff168a1ee268b9c74d1d70dd33eea1fb503fa26f674d96c41a5ed4b37'
};

const current = {
  version: 'P3.5.3',
  size: 2101320,
  sha256: '458d78453986ff6280474779d583fdb891634d6dda5b909692cf65e6dd01a0fe'
};

function inspect(file = path.join(__dirname, release.name)) {
  const bytes = fs.readFileSync(file);
  const digest = createHash('sha256').update(bytes).digest('hex');
  const match = [release, centered, countryside, cottages, bridges, prisoners, wayfarers, journals, climate, homebound, studio351, motion352, current].find(r => bytes.length === r.size && digest === r.sha256);
  if (!match && path.basename(file)==="index.html") {
    const spec=JSON.parse(fs.readFileSync(path.join(path.dirname(file),"ridge-build.json"),"utf8"));
    if (["P4.1-C","P4.1-C.1","P4.1-D1.1","P4.1-D1.2","P4.1-D1.3","P4.1-D1.4","P4.1-D1.5"].includes(spec.version) && spec.sha256===digest && spec.size===bytes.length) return {bytes,match:spec};
  }
  if (!match || (path.basename(file) === release.name && match !== release)) {
    throw new Error('Unrecognized P3 build with ' + bytes.length +
      ' bytes, SHA-256 ' + digest + '. No output was written.');
  }
  return { bytes, match };
}

function verify(file) {
  return inspect(file).bytes;
}

// Keep the inline script wrappers out of the Three.js / game test environment.
function extract(html) {
  const start = html.indexOf('function createToonGradientTexture()');
  const last = html.lastIndexOf('requestAnimationFrame(()=>requestAnimationFrame(()=>runP1()');
  if (start < 0 || last < start) throw new Error('Missing P3 script boundaries');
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
    const { bytes, match } = inspect(process.argv[2]);
    console.log(match.version, 'OK', bytes.length, 'bytes', match.sha256);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

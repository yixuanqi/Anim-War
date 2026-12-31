'use strict';

// This program never loads a detector, game, report, adapter or prediction.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {worlds, stream, sha, routeCases, route, supportCases, support} = require('./world.cjs');
const {motionCases, motion} = require('./motion.cjs');
const {encounterCases, encounter} = require('./encounter.cjs');

const master = '66de279e9aebe129f06da7324910ce6d7d047719282f0de9a868092a4b07d185';
const simulations = {route, support, motion, encounter};
const cases = {route: routeCases, support: supportCases, motion: motionCases, encounter: encounterCases};
const fields = {
  route: 'intent progress visible radius restricted clearance slope',
  support: 'height gaps suspended',
  motion: 'height speed mode dt frames',
  encounter: 'job action weapon shots confirmed distances dt escort'
};
const file = name => path.join(__dirname, name);
const json = data => JSON.stringify(data) + '\n';
const lines = rows => '[\n' + rows.map(row => JSON.stringify(row)).join(',\n') + '\n]\n';

function design() {
  const list = [];
  const allocation = stream(master + '/allocation');
  for (const world of worlds) {
    for (const [kind, specs] of Object.entries(cases)) {
      for (const [type, spec] of specs.entries()) {
        // One assignment of each polarity per stratum. Every trial has a
        // fresh scene. Its twin is kept solely for a post-lock causal audit.
        for (const positive of allocation.shuffle([false, true])) {
          const seed = sha(master + '/scene/' + list.length);
          const id = sha(master + '/token/' + list.length).slice(0, 20);
          list.push({world, kind, type, spec, positive, seed, id});
        }
      }
    }
  }
  return stream(master + '/order').shuffle(list);
}

function project(trial) {
  const {kind, world, type, seed} = trial;
  const sim = fault => simulations[kind](world, stream(seed), type, fault);
  const nominal = sim(false), altered = sim(true);
  assert.notDeepEqual(nominal.data, altered.data, 'Intervention did not reach a sensor');
  assert.notDeepEqual(nominal.witness, altered.witness, 'No independent mechanism witness');
  for (const {data} of [nominal, altered]) {
    assert.deepEqual(Object.keys(data), fields[kind].split(' '));
    assert.deepEqual(JSON.parse(json(data)), data);
    if (kind === 'motion') for (const frame of data.frames) {
      assert.deepEqual(Object.keys(frame), ['lateral', 'roll', 'feet', 'stock']);
      assert.equal(frame.feet.length, 2);
    }
    if (kind === 'encounter') assert(data.distances.length >= 2);
  }
  return {nominal, altered};
}

function assemble() {
  const observations = [], key = [], ids = new Set(), seen = new Set();
  for (const trial of design()) {
    const {id, positive, kind, world, seed, spec} = trial;
    const {nominal, altered} = project(trial);
    assert(!ids.has(id));
    ids.add(id);
    for (const variant of [nominal, altered]) {
      const digest = sha(json(variant.data));
      assert(!seen.has(digest), 'Duplicate scene');
      seen.add(digest);
    }
    const observed = positive ? altered : nominal;
    const describe = run => ({sha256: sha(json(run.data)), witness: run.witness});
    observations.push({id, kind, ...observed.data});
    key.push({id, positive, family: world.family, kind, why: spec[positive ? 2 : 1],
      type: spec[0], seed, nominal: describe(nominal), altered: describe(altered),
      replay: 'node GameChecker/v2/holdout/generate.cjs --show ' + id});
  }
  const material = {'public.json': lines(observations), 'key.json': lines(key)};
  const hashes = Object.fromEntries(Object.entries(material).map(([name, content]) => [name, sha(content)]));
  for (const name of ['generate.cjs', 'world.cjs', 'motion.cjs', 'encounter.cjs', 'README.md']) {
    hashes[name] = sha(fs.readFileSync(file(name)));
  }
  material['commitment.json'] = JSON.stringify({count: observations.length, sha256: hashes}, null, 2) + '\n';
  return material;
}

function main([cmd = '--verify', arg]) {
  if (cmd === '--show') {
    const trial = design().find(row => row.id === arg);
    assert(trial, 'No such trial');
    const {id, seed, kind, positive, world, spec} = trial;
    process.stdout.write(json({id, seed, kind, positive, family: world.family, spec, ...project(trial)}));
    return;
  }
  if (cmd === '--test') {
    let checks = 0;
    for (const trial of design()) {
      const runs = project(trial);
      assert.deepEqual(project(trial), runs);
      for (let i = 0; i < 5; i++) {
        project({...trial, seed: sha('test/' + i + '/' + trial.seed)});
        ++checks;
      }
    }
    console.log('Deterministic pairs and additional independent pairs verified:', checks);
    return;
  }
  assert(['--emit', '--verify'].includes(cmd), 'Use --emit, --verify, --test or --show ID');
  const material = assemble();
  for (const [name, content] of Object.entries(material)) {
    if (cmd === '--emit' && !fs.existsSync(file(name))) continue;
    assert.equal(sha(fs.readFileSync(file(name))), sha(content), 'Reconstruction mismatch in ' + name);
  }
  if (cmd === '--emit') {
    for (const [name, content] of Object.entries(material)) {
      if (!fs.existsSync(file(name))) fs.writeFileSync(file(name), content, {flag: 'wx'});
    }
  }
  console.log(json({count: design().length, commitment: sha(material['commitment.json'])}).trim());
}

main(process.argv.slice(2));

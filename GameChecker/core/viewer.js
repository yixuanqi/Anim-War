(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const report = JSON.parse($('#report').textContent);
  $('#report').remove();
  const { results = [], recordings = [], errors = [], limitations = [] } = report;
  const historic = r => r.kind === 'history';
  const checks = r => (r.checks || []).filter(c => c && typeof c === 'object');
  const failed = r => checks(r).filter(c => !c.ok);
  const version = r => (historic(r) ? '历史' : '当前') + ' · ' + r.version;
  const pretty = value => typeof value === 'string' ? value : (JSON.stringify(value, null, 2) ?? '—');
  function node(tag, text, cls) {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  }
  function button(label, action, cls) {
    const b = node('button', label, cls);
    b.type = 'button';
    b.onclick = action;
    return b;
  }
  function link(path, label, ext) {
    // No schemes, encoded paths, traversal, backslashes or HTML payloads.
    if (!path || !/^(?:[a-z0-9_-]+\/)*[a-z0-9_.-]+$/i.test(path) || !ext.test(path)) {
      return node('span', path, 'muted');
    }
    const a = node('a', label);
    a.href = './' + path;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    return a;
  }
  function copyable(value) {
    const row = node('div', null, 'copy row');
    const code = node('code', pretty(value));
    const copy = button('复制', async () => {
      try {
        await navigator.clipboard.writeText(code.textContent);
        copy.textContent = '已复制';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(code);
        window.getSelection().removeAllRanges();
        window.getSelection().addRange(range);
        copy.textContent = '请手动复制';
      }
    });
    row.append(code, copy);
    return row;
  }

  const valid = results.filter(r => !r.errors?.length);
  const current = valid.filter(r => !historic(r));
  const past = valid.filter(historic);
  const split = valid.some(r=>r.source==='capture') && valid.some(r=>r.source!=='capture');
  const main = rows => split ? rows.filter(r=>r.source!=='capture') : rows;
  const recorded = rows => rows.filter(r=>r.source==='capture');
  const errorCount = errors.length + results.reduce((n,r) => n + (r.errors?.length || 0), 0);
  const verdict = errorCount || report.status === 'error' ? ['执行异常', 'bad']
    : report.status === 'fail' || current.some(r => failed(r).length) ? ['未通过', 'bad']
    : !current.flatMap(checks).length || report.status !== 'pass' ? ['未判定', 'muted'] : ['本轮通过', 'good'];
  const project = report.name || '自检报告';
  document.title = project + ' · Game Checker';
  const title = node('div');
  const name = node('h1', project);
  name.append(node('span', ...verdict));
  title.append(name, node('p', report.label, 'muted'));
  const overview = $('#overview');
  const summary = node('div', null, 'row totals');
  for (const [caption, count, total] of [
    [split?'专项通过':'当前通过', main(current).flatMap(checks).length - main(current).flatMap(failed).length, main(current).flatMap(checks).length],
    ['历史异常命中', main(past).flatMap(failed).length, results.filter(historic).filter(r=>!split || r.source!=='capture').reduce((n,r)=>n+(r.expected?.count||0),0)],
    ['执行错误', errorCount]
  ]) {
    const metric = node('div');
    metric.append(node('span', caption), node('strong', total === 0 ? '—' : count));
    if (total) metric.append(node('span', ' / ' + total));
    summary.append(metric);
  }
  overview.append(title, summary);
  if (split) {
    const n = recorded(current).flatMap(checks).length;
    const recap = '录像检查通过 ' + (n-recorded(current).flatMap(failed).length) + ' / ' + n +
      ' 项，重现历史异常 ' + recorded(past).flatMap(failed).length + ' 项。';
    report.caption = recap + (report.caption || '');
  }
  if (report.caption) overview.append(node('p', report.caption, 'muted caption'));
  if (errorCount) {
    const box = node('div', null, 'alert bad');
    box.append(node('strong', '执行错误影响结果可信度'));
    errors.forEach(msg => box.append(node('pre', pretty(msg))));
    results.forEach(r => r.errors?.forEach(msg => box.append(node('pre', version(r) + ' · ' + r.title + '　' + pretty(msg)))));
    overview.after(box);
  }

  const groups = new Map();
  for (const record of recordings) {
    if (!groups.has(record.group)) groups.set(record.group, []);
    groups.get(record.group).push(Array.isArray(record.frames) ? record : {...record, frames:[]});
  }
  const tabs = $('#groups'), screens = $('#screens'), controls = $('#transport');
  const zoom = $('#zoom'), zoomImage = $('#zoom img');
  let tracks, player, index = 0, count, timer, images, enlarged;
  const issue = f => f?.issues?.length > 0;
  const first = r => r.frames.findIndex(issue);
  const frameLabel = i => '采样 ' + (i + 1) + ' / ' + count;
  const clock = f => Number.isFinite(f?.t) ? (f.t / 1000).toFixed(3) + ' s' : '—';
  const slider = node('input');
  slider.type = 'range';
  slider.setAttribute('aria-label', '采样位置');
  slider.min = 0;
  slider.step = 1;
  slider.oninput = () => seek(Number(slider.value));
  const position = node('output');
  const previous = button('‹', () => seek(index - 1));
  const next = button('›', () => seek(index + 1));
  function shortcut(el, text, keys) {
    el.title = text;
    el.setAttribute('aria-label', text);
    el.setAttribute('aria-keyshortcuts', keys);
  }
  shortcut(previous, '上一帧 ←', 'ArrowLeft');
  shortcut(next, '下一帧 →', 'ArrowRight');
  const restart = button('↺', () => { seek(0); play.click(); });
  restart.title = '从头播放';
  restart.setAttribute('aria-label', restart.title);
  const play = button('播放', () => {
    if (timer) return stop();
    if (index === count - 1) draw(0);
    play.textContent = '暂停';
    schedule();
  }, 'primary');
  shortcut(play, '播放或暂停（空格）', 'Space');
  const speed = node('select');
  speed.setAttribute('aria-label', '播放倍速');
  for (const scale of [.25, .5, 1, 2]) speed.add(new Option(scale + '×', scale, scale === .5, scale === .5));
  const markers = node('div', null, 'markers');
  const scrub = node('div', null, 'scrub');
  scrub.append(slider, markers);
  function stop() {
    clearTimeout(timer);
    timer = null;
    play.textContent = '播放';
  }
  function schedule() {
    if (index >= count - 1) return stop();
    const delay = player.frames[index + 1].t - player.frames[index].t;
    timer = setTimeout(() => {
      draw(index + 1);
      schedule();
    }, Math.max(16, (delay > 0 ? delay : 150) / Number(speed.value)));
  }
  function seek(i) {
    stop();
    draw(Math.max(0, Math.min(count - 1, i)));
  }
  function openImage(i) {
    stop();
    enlarged = i;
    zoom.showModal();
    draw(index);
  }
  $('#zoom button').onclick = () => zoom.close();
  zoom.onclose = stop;
  function selectGroup(key) {
    stop();
    tracks = groups.get(key);
    for (const tab of tabs.children) tab.setAttribute('aria-pressed', String(tab.groupKey === key));
    screens.replaceChildren();
    controls.replaceChildren();
    $('#findings').replaceChildren();
    $('#state').replaceChildren();
    markers.replaceChildren();
    $('#notes').replaceChildren(...[...new Set(tracks.map(r => r.notes).filter(Boolean))].map(msg => node('p', msg)));
    player = tracks.reduce((a,b) => a.frames.length >= b.frames.length ? a : b);
    count = player.frames.length;
    $('#inspect').hidden = !count;
    if (!count) {
      controls.append(node('p', '这一组没有可用的采样画面。'));
      return;
    }
    images = tracks.map((r,i) => {
      const figure = node('figure');
      const caption = node('figcaption', null, 'row');
      caption.append(node('strong', version(r), historic(r) ? 'old' : 'new'));
      if (r.sha256) {
        const hash = node('span', r.sha256.slice(0, 10), 'hash');
        hash.title = r.sha256;
        caption.append(hash);
      }
      if (r.video) caption.append(link(r.video, '查看视频 ↗', /\.mp4$/i));
      const view = button('', () => openImage(i), 'image');
      view.title = '放大画面';
      const image = node('img');
      image.alt = version(r) + '，放大画面';
      const fallback = node('span', '采样图片缺失');
      image.onerror = () => {
        image.hidden = true;
        fallback.hidden = false;
        view.disabled = true;
      };
      view.append(image, fallback);
      const info = node('div', null, 'frame-info');
      figure.append(caption, view, info);
      screens.append(figure);
      return { image, fallback, view, info };
    });
    slider.max = count - 1;
    slider.disabled = play.disabled = restart.disabled = count <= 1;
    controls.append(restart, previous, play, next, scrub, position, speed);

    // Show the first flagged sample of each track and mark all on the timeline.
    for (const r of tracks) {
      const i = first(r);
      const tone = historic(r) ? 'warn' : 'bad';
      if (i >= 0) {
        const text = historic(r) ? '首个历史异常' : '首个当前异常';
        $('#findings').append(button(text + ' · ' + clock(r.frames[i]), () => seek(i), tone));
      }
      const flagged = r.frames.map((f,j)=>issue(f)?j:-1).filter(j=>j>=0);
      if (flagged.length > 1) {
        const menu = node('select');
        menu.setAttribute('aria-label', version(r)+' · 跳转到异常');
        menu.add(new Option('查看 '+flagged.length+' 个异常时刻',''));
        for (const j of flagged) menu.add(new Option('第 '+(j+1)+' 帧 · '+r.frames[j].issues.join('、'),j));
        menu.onchange=()=>{if (menu.value!=='') seek(Number(menu.value));menu.value='';};
        $('#findings').append(menu);
      }
      r.frames.forEach((f,j) => {
        if (!issue(f)) return;
        const tick = node('i', null, tone);
        tick.style.left = 100 * j / Math.max(1,count - 1) + '%';
        markers.append(tick);
      });
    }
    $('#findings').append(node('span', '← → 逐帧查看　点击画面放大', 'hint'));
    const start = tracks.map(first).find(i => i >= 0);
    seek(start ?? Math.floor(count / 2));
  }
  function draw(i) {
    index = i;
    slider.value = i;
    slider.setAttribute('aria-valuetext', frameLabel(i));
    slider.style.setProperty('--progress', 100 * i / Math.max(1,count - 1) + '%');
    position.textContent = frameLabel(i);
    previous.disabled = i === 0;
    next.disabled = i === count - 1;
    tracks.forEach((r,j) => {
      const f = r.frames[i];
      const { image, fallback, view, info } = images[j];
      const ok = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/i.test(f?.image);
      image.hidden = view.disabled = !ok;
      fallback.hidden = ok;
      if (ok) image.src = f.image;
      else image.removeAttribute('src');
      info.replaceChildren(node('time', clock(f)), node('span', f?.label || '—'));
      if (issue(f)) info.append(node('strong', f.issues.join(' · '), historic(r) ? 'warn' : 'bad'));
      if (zoom.open && j === enlarged) {
        $('#zoom strong').textContent = [version(r), frameLabel(i), clock(f), f?.label].join('　');
        if (ok) zoomImage.src = f.image;
        else zoomImage.removeAttribute('src');
      }
    });
    if ($('#inspect').open) stateTable();
  }
  function stateTable() {
    if (!count) return;
    const states = tracks.map(r => r.frames[index]?.state || {});
    const keys = new Set(states.flatMap(s => Object.keys(s)));
    const table = node('table');
    const head = table.createTHead().insertRow();
    head.append(node('th', '状态量'), ...tracks.map(r => node('th', version(r))));
    const body = table.createTBody();
    for (const key of keys) {
      const values = states.map(s => Object.hasOwn(s,key) ? pretty(s[key]) : '—');
      const row = body.insertRow();
      if (new Set(values).size > 1) row.className = 'different';
      row.append(node('th', key), ...values.map(v => node('td', v)));
    }
    $('#state').replaceChildren(keys.size ? table : node('p', '此采样没有附带状态。'));
  }
  $('#inspect').ontoggle = () => { if ($('#inspect').open) stateTable(); };
  for (const [key, records] of groups) {
    const b = button(records[0].title || key, () => selectGroup(key));
    b.groupKey = key;
    tabs.append(b);
  }
  if (groups.size) selectGroup(groups.keys().next().value);
  else {
    controls.append(node('p', '本轮未采集回放。'));
    $('#inspect').hidden = true;
  }
  document.addEventListener('keydown', e => {
    if (!count || e.altKey || e.metaKey || e.ctrlKey || e.target.matches('input,select,textarea')) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') seek(index + (e.key === 'ArrowLeft' ? -1 : 1));
    else if (e.code === 'Space' && !e.target.closest('button,summary,a')) play.click();
    else return;
    e.preventDefault();
  });

  const filters = [
    ['all', '全部', () => true],
    ['fail', '当前失败', (r,c) => !historic(r) && !c.ok],
    ['past', '历史触发', (r,c) => historic(r) && !c.ok],
    ['error', '执行错误', r => !!r.errors?.length]
  ];
  let filter = 'all';
  function suiteRow(r, list, expanded) {
    const box = node('details', null, 'suite');
    const bar = node('summary', null, 'row');
    const nFail = failed(r).length;
    const label = historic(r) ? '触发 ' + nFail : '通过 ' + (checks(r).length - nFail);
    const tone = r.errors?.length ? 'bad' : historic(r) ? 'warn' : nFail ? 'bad' : 'good';
    bar.append(node('span', version(r), 'version'), node('strong', r.title || r.suite),
      node('span', r.errors?.length ? '执行异常' : label + ' / ' + checks(r).length, tone));
    const section = node('div', null, 'suite-body');
    if (r.errors?.length) r.errors.forEach(msg => section.append(node('pre', pretty(msg), 'bad')));
    const meta = node('div', null, 'row meta');
    meta.append(node('span', r.id));
    if (r.evidence) meta.append(link(r.evidence, r.evidence + ' ↗', /\.json$/i));
    if (Number.isFinite(r.durationMs)) meta.append(node('span', (r.durationMs / 1000).toFixed(2) + ' s'));
    if (r.exitCode != null) meta.append(node('span', '退出码 ' + r.exitCode));
    if (list.length !== checks(r).length) meta.append(node('span', '筛选后 ' + list.length + ' 项'));
    section.append(meta);
    const source = node('details', null, 'source');
    source.append(node('summary', '构建指纹与执行命令'));
    if (r.sha256) source.append(node('p', '构建 SHA-256　' + r.sha256));
    if (r.checkerSha256) source.append(node('p', '检查器 SHA-256　' + r.checkerSha256));
    if (r.invocation) source.append(node('p', '隔离副本内的调用记录　' + r.invocation));
    if (r.command) source.append(node('p','从仓根执行'));
    if (r.command) source.append(copyable(r.command));
    if (source.childElementCount > 1) section.append(source);
    // Retain the adapter's ordering and pair only identically named checks.
    const other = !r.errors?.length && r.checkerSha256 && valid.find(t => t.suite === r.suite && t.kind !== r.kind && t.checkerSha256 === r.checkerSha256);
    for (const c of list) {
      const item = node('details', null, 'check');
      const title = node('summary');
      const badge = r.errors?.length ? ['无效','bad'] : c.ok ? ['通过','good'] : historic(r) ? ['触发','warn'] : ['失败','bad'];
      title.append(node('span', ...badge), document.createTextNode(c.message ? c.message+' · '+c.id : c.id));
      item.append(title);
      const comparison = node('div', null, 'comparison');
      const paired = other && checks(other).find(item => item.id === c.id);
      const pair = [[r, c]];
      if (paired) pair.push([other, paired]);
      if (paired && !historic(r)) pair.reverse();
      for (const [match, check] of pair) {
        const side = node('div');
        side.append(node('strong', version(match) + ' · ' + (match.errors?.length ? '无效' : check.ok ? '通过' : historic(match) ? '触发' : '失败')),
          node('pre', pretty(check.detail)));
        const clip = recordings.find(rec => rec.tape && rec.tape === match.evidence);
        if (Number.isInteger(check.step) && check.step > 0 && check.step <= clip?.frames?.length) {
          side.append(button('查看第 ' + check.step + ' 帧', () => {
            selectGroup(clip.group);
            seek(check.step - 1);
            $('#review').scrollIntoView();
            slider.focus({preventScroll:true});
          }));
        }
        comparison.append(side);
      }
      item.append(comparison);
      section.append(item);
    }
    box.append(bar, section);
    box.open = expanded;
    return box;
  }
  function showResults(preferGroup) {
    const section = $('#suites');
    const search = $('#search').value.trim().toLowerCase();
    section.replaceChildren();
    for (const b of $('#filters').children) b.setAttribute('aria-pressed', String(b.value === filter));
    const allow = filters.find(f => f[0] === filter)[2];
    const ordered = typeof preferGroup==='string'
      ? [...results].sort((a,b)=>Number(b.suite==='capture-'+preferGroup)-Number(a.suite==='capture-'+preferGroup))
      : results;
    for (const r of ordered) {
      const match = [r.suite, r.title, r.id, r.version, ...(r.errors || [])].join(' ').toLowerCase().includes(search);
      const list = checks(r).filter(c => allow(r,c) && (match || [c.id,c.message].join(' ').toLowerCase().includes(search))
        && (!r.errors?.length || filter === 'error' || filter === 'all'));
      if (!list.length && !(match && (filter === 'all' || (filter === 'error' && r.errors?.length)))) continue;
      section.append(suiteRow(r, list, !!search || filter !== 'all' || !!r.errors?.length || (!historic(r) && failed(r).length)));
    }
    if (filter === 'error') {
      for (const msg of errors) if (pretty(msg).toLowerCase().includes(search)) section.append(node('pre', pretty(msg), 'bad'));
    }
    if (!section.childElementCount) {
      section.append(node('p', results.length ? '没有符合条件的检查项。' : '本轮没有可用的检查结果。'));
    }
  }
  for (const [key, caption, allow] of filters) {
    const n = key === 'error' ? errorCount : (key === 'all' ? results : valid).reduce((n,r) => n + checks(r).filter(c => allow(r,c)).length, 0);
    const b = button(caption + ' ' + n, () => { filter = key; showResults(); });
    b.value = key;
    $('#filters').append(b);
  }
  $('#search').oninput = showResults;
  showResults();
  if (report.highlights?.length) {
    const section = $('#cases');
    section.hidden=false;
    for (const example of report.highlights) {
      const line = node('div', null, 'example');
      const intro = node('div');
      intro.append(node('strong',example.title), node('p',example.rule,'muted'));
      line.append(intro);
      for (const [value,previous] of [[example.old,true],[example.current,false]]) {
        const part = node('div');
        part.append(node('span',value.version,'muted'),
          node('strong',value.value,value.ok?'good':previous?'warn':'bad'));
        line.append(part);
      }
      line.append(button('查看原值',()=>{
        filter='all';
        $('#search').value = example.id;
        showResults(example.group);
        const item = $('#suites .check');
        if (item) item.open=true;
        $('#results').scrollIntoView();
      }));
      section.append(line);
    }
  }
  const run = $('#run');
  if (limitations.length) {
    run.append(node('h3', '未覆盖与限制'));
    const list = node('ul');
    for (const item of limitations) list.append(node('li', pretty(item)));
    run.append(list);
  }
  const date = new Date(report.createdAt);
  const stamp = Number.isFinite(date.getTime()) ? date.toLocaleString('zh-CN', {hour12:false}) : report.createdAt;
  run.append(node('p', [stamp, report.environment?.platform, report.environment?.browser].filter(Boolean).join('　'), 'muted'));
  if (report.runCommand) {
    run.append(node('h3', '完整复测'), copyable(report.runCommand));
  }
  if (report.replayCommand) {
    run.append(node('h3', '仅重放录制输入'), copyable(report.replayCommand));
  }
})();


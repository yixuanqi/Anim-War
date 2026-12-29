'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

// No runtime fetches. Keep report data inert, including HTML from assertion messages.
function render(report, spatial, audit) {
  const source = file => fs.readFileSync(path.join(__dirname, file), 'utf8').replace(/\r\n?/g, '\n');
  const av=audit?.av;
  const explore=audit?.exploration;
  const field=audit?.playtest;
  const script = source('viewer.js') + (spatial ? '\n;'+source('spatial.js') : '') +
    (audit ? '\n;'+source('audit.js') : '') + (av ? '\n;'+source('av.js') : '')+
    (explore ? '\n;'+source('exploration.js') : '') + (field ? '\n;'+source('playtest.js') : '');
  const digest = createHash('sha256').update(script, 'utf8').digest('base64');
  const data = JSON.stringify(report).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${digest}'; img-src data:;${av||field?' media-src data:;':''} style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Game Checker · 自检报告</title>
<style>${source('report.css')}${spatial ? source('spatial.css') : ''}${audit ? source('audit.css') : ''}${av?source('av.css'):''}${explore?source('exploration.css'):''}${field?source('playtest.css'):''}</style>
</head>
<body>
<header><div class="wrap row">
  <a class="brand" href="#overview">
    <svg width="31" height="29" viewBox="0 0 32 30" aria-hidden="true" fill="none" stroke-width="2.5">
      <path d="M3 21V5Q3 3 5 3H23" stroke="#9baffa"/>
      <rect x="8" y="8" rx="4" width="21" height="19" stroke="white"/>
      <path d="m13 17 4 4 7-8" stroke="#8befd6"/></svg>Game Checker
  </a>
  <nav aria-label="页面分区">${audit?'<a href="#audit">对照</a>':''}${spatial?'<a href="#geo">诊断</a>':report.recordings?.length?'<a href="#review">回放</a>':''}<a href="#results">检查明细</a><a href="#run">复测</a></nav>
</div></header>
<main class="wrap">
  <div id="overview"></div>${av?'\n  <section id="av" aria-label="视听与帧时证据"></section>':''}${explore?'\n  <section id="explore" aria-label="操作复现与探索对照"></section>':''}
  ${field?'<section id="playtest" aria-label="试玩与实测"></section>':''}
  ${spatial?'<section id="geo" aria-label="空间诊断"></section>':''}
  ${audit?'<section id="audit" aria-label="逐项对照"></section>':''}
  <section id="review" aria-label="录制回放"${report.recordings?.length?'':' hidden'}>
    <div class="bar row"><h2>采样回放</h2><div id="groups" class="row"></div></div>
    <div id="screens"></div>
    <div id="transport"></div>
    <div id="findings" class="row"></div>
    <details id="inspect">
      <summary>逐帧状态对照</summary>
      <div id="state"></div>
    </details>
    <div id="notes"></div>
  </section>
  <section id="cases" hidden><h2>历史问题复测</h2></section>
  <section id="results">
    <h2>检查明细</h2>
    <div class="row bar"><div id="filters" class="row"></div>
      <input type="search" id="search" aria-label="搜索检查项" autocomplete="off" placeholder="查找版本、套件或检查项">
    </div>
    <div id="suites"></div>
  </section>
  <section id="run"><h2>复测与范围</h2></section>
  <noscript>请在支持 JavaScript 的浏览器中打开本地报告。</noscript>
</main>
<dialog id="zoom"><div class="row"><strong></strong><button>关闭</button></div><img alt="放大采样画面"></dialog>
<script type="application/json" id="report">${data}</script>
${spatial?'<script type="application/json" id="spatial">'+JSON.stringify(spatial).replace(/</g,'\\u003c')+'</script>':''}
${audit?'<script type="application/json" id="audit-data">'+JSON.stringify(audit).replace(/</g,'\\u003c')+'</script>':''}
<script>${script}</script>
</body>
</html>`;
}

module.exports = { render };

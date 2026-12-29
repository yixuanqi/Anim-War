'use strict';
const path = require('node:path');
const os = require('node:os');

// This file is also the Playwright module for inherited Node and Python -> Node
// jobs. Only the dependency resolver and the packager need the real module path.
const isolated = new WeakSet();
const inputPolicy = Object.freeze({headless:true, input:'playwright', pointerLock:'virtual-v1'});

function checkEnvironment() {
  for (const key of Object.keys(process.env)) {
    if (/^(?:npm_(?:package_)?config_)?(?:PWDEBUG|SELENIUM_REMOTE_URL)$/i.test(key) && process.env[key])
      throw Error('安全检查失败，请先移除可能接管窗口的环境变量 ' + key);
  }
}

function modulePath() {
  const cache = path.join(os.homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','node','node_modules');
  const name = process.env.GC_PLAYWRIGHT_MODULE || process.env.PLAYWRIGHT_PATH || 'playwright-core';
  const resolved = require.resolve(name,{paths:[__dirname,cache]});
  if (resolved === __filename) throw Error('缺少独立的 Playwright 依赖');
  return resolved;
}

// Executed in every document before game scripts, including popups and frames.
// Do not keep or invoke native lock methods. The isolated input suite may set
// the request method to absent, denied or a deferred call to this virtual API.
function installPointerLock() {
  let owner = null;
  const changed = () => document.dispatchEvent(new Event('pointerlockchange'));
  function exit() {
    if (!owner) return;
    owner = null;
    queueMicrotask(changed);
  }
  async function request() {
    if (!(this instanceof Element) || this.ownerDocument !== document || !this.isConnected) {
      queueMicrotask(() => document.dispatchEvent(new Event('pointerlockerror')));
      throw new DOMException('Invalid pointer lock target','WrongDocumentError');
    }
    owner = this;
    queueMicrotask(changed);
  }
  for (const [take,drop,element] of [
    ['requestPointerLock','exitPointerLock','pointerLockElement'],
    ['webkitRequestPointerLock','webkitExitPointerLock','webkitPointerLockElement']
  ]) {
    if (take !== 'requestPointerLock' && !(take in Element.prototype)) continue;
    Object.defineProperty(Element.prototype,take,{value:request,configurable:false,writable:true});
    Object.defineProperty(Document.prototype,drop,{value:exit,configurable:false,writable:false});
    Object.defineProperty(Document.prototype,element,{get:()=>owner,configurable:false});
  }
  window.addEventListener('blur',exit);
  window.addEventListener('pagehide',exit);
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) exit(); });
  document.addEventListener('keydown',e=>{ if (e.key === 'Escape') exit(); });
}

async function launch({executablePath,headless=true,args=[],...extra}={}) {
  checkEnvironment();
  if (headless !== true || Object.keys(extra).length || !Array.isArray(args) ||
      args.some(arg=>arg !== '--enable-unsafe-swiftshader'))
    throw Error('检测仅允许无头浏览器和受控启动参数');
  const browser = await require(modulePath()).chromium.launch({executablePath,headless:true,args:[...args]});
  // Decorate the instance, not a proxy. browser.newPage() and a browser
  // obtained from page.context().browser() must follow the same route.
  const create = browser.newContext.bind(browser);
  browser.newContext = async (options={}) => {
    const context = await create({...options, serviceWorkers:'block'});
    try {
      await context.addInitScript(installPointerLock);
      return context;
    } catch (error) {
      await context.close();
      throw error;
    }
  };
  isolated.add(browser);
  return browser;
}

const chromium = Object.freeze({launch, executablePath() {
  checkEnvironment();
  return require(modulePath()).chromium.executablePath();
}});
module.exports = {chromium, modulePath, inputPolicy, isIsolated:browser=>isolated.has(browser)};

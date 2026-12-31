'use strict'
const fs = require('node:fs')
const readline = require('node:readline')
const path = require('node:path')
const {open, fileFor, session} = require('../core/harness.cjs')

async function main() {
  const replay = process.argv[2] === '--replay'
  const runDir = path.join(__dirname, replay ? 'repeat-' + Date.now() : 'first')
  fs.mkdirSync(runDir)
  const log = path.join(runDir, 'steps.jsonl')
  const browser = await open()
  try {
    await session(browser, fileFor('D24R69'), null, async page => {
      let n = 0
      async function step(commands) {
        const pic = String(n++).padStart(3,'0')+'.jpg'
        fs.appendFileSync(log, JSON.stringify({pic, commands})+'\n')
        for (const action of commands) {
          if (typeof action === 'number') {
            for(let ms=action;ms>0;ms-=50) await page.clock.fastForward(Math.min(50,ms))
          } else if (Array.isArray(action)) {
            const [method,...args] = action
            if (!['move','click','down','up','wheel'].includes(method)) throw new Error(method)
            await page.mouse[method](...args)
          } else if (action.startsWith('+')) await page.keyboard.down(action.slice(1))
          else if (action.startsWith('-')) await page.keyboard.up(action.slice(1))
          else await page.keyboard.press(action)
        }
        await page.screenshot({path:path.join(runDir,pic), quality:86})
        console.log(pic)
      }
      if (replay) {
        const original = fs.readFileSync(path.join(__dirname,'first','steps.jsonl'),'utf8')
        for (const line of original.trim().split('\n')) await step(JSON.parse(line).commands)
      } else {
        const input = readline.createInterface({input:process.stdin, terminal:false})
        await step([])
        for await (const line of input) {
          if(line.trim() === 'quit') break
          if(line.trim()) await step(JSON.parse(line))
        }
        input.close()
      }
    })
  } finally {
    await browser.close()
  }
}
main().catch(err=>{console.error(err);process.exitCode=1})

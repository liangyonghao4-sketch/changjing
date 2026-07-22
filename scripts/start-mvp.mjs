import 'dotenv/config'

import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url))
const projectRoot = path.resolve(scriptDirectory, '..')
const apiEntry = path.join(projectRoot, 'server', 'index.js')
const viteEntry = path.join(projectRoot, 'node_modules', 'vite', 'bin', 'vite.js')
const pageUrl = 'http://localhost:5173/'
const apiPort = Number(process.env.AI_API_PORT || 3001)
const apiHealthUrl = `http://localhost:${apiPort}/api/health`
const children = []
let stopping = false

function startNodeProcess(args) {
  const child = spawn(process.execPath, args, {
    cwd: projectRoot,
    env: process.env,
    stdio: 'inherit',
  })
  children.push(child)
  return child
}

function stopAll(exitCode = 0) {
  if (stopping) return
  stopping = true
  children.forEach((child) => {
    if (!child.killed) child.kill()
  })
  process.exitCode = exitCode
}

async function pageIsAvailable() {
  try {
    const response = await fetch(pageUrl)
    return response.ok
  } catch {
    return false
  }
}

async function apiIsAvailable() {
  try {
    const response = await fetch(apiHealthUrl)
    if (!response.ok) return false
    const body = await response.json()
    return body?.status === 'ok'
  } catch {
    return false
  }
}

async function waitForService(name, check, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (await check()) return
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  throw new Error(`${name}未能在 ${timeoutMs / 1000} 秒内启动。`)
}

function openDefaultBrowser() {
  if (process.env.MVP_NO_BROWSER === '1') return
  const opener = spawn('rundll32.exe', ['url.dll,FileProtocolHandler', pageUrl], {
    detached: true,
    stdio: 'ignore',
  })
  opener.unref()
}

const [pageAlreadyAvailable, apiAlreadyAvailable] = await Promise.all([
  pageIsAvailable(),
  apiIsAvailable(),
])

if (pageAlreadyAvailable && apiAlreadyAvailable) {
  console.log(`网页和 AI 后端均已启动：${pageUrl}`)
  openDefaultBrowser()
} else {
  console.log('正在启动 AI English Learning Engine MVP...')

  const services = []

  if (!apiAlreadyAvailable) {
    services.push(['AI 后端', startNodeProcess([apiEntry])])
  } else {
    console.log(`AI 后端已经运行：${apiHealthUrl}`)
  }

  if (!pageAlreadyAvailable) {
    services.push(['网页', startNodeProcess([
      viteEntry,
      '--host',
      'localhost',
      '--port',
      '5173',
      '--strictPort',
    ])])
  } else {
    console.log(`网页已经运行：${pageUrl}`)
  }

  for (const [name, child] of services) {
    child.on('exit', (code) => {
      if (stopping) return
      console.error(`${name}服务已停止（退出码：${code ?? 'unknown'}）。`)
      stopAll(code || 1)
    })
  }

  try {
    await Promise.all([
      waitForService('网页', pageIsAvailable),
      waitForService('AI 后端', apiIsAvailable),
    ])
    console.log(`启动成功：${pageUrl}`)
    console.log('网页和 AI 后端均可用。以后直接访问上面的固定网址即可。')
    if (services.length > 0) console.log('关闭此窗口或按 Ctrl+C 可停止本次启动的服务。')
    openDefaultBrowser()
  } catch (error) {
    console.error(error.message)
    stopAll(1)
  }

  process.on('SIGINT', () => stopAll(0))
  process.on('SIGTERM', () => stopAll(0))
}

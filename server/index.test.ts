import { spawn, type ChildProcess } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { connect, createServer, type AddressInfo } from 'node:net'
import { networkInterfaces, tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

const LAN_ADDRESS = Object.values(networkInterfaces())
  .flat()
  .find((address) => address?.family === 'IPv4' && !address.internal)?.address

let directory: string
let server: ChildProcess
let port: number

beforeEach(async () => {
  directory = mkdtempSync(join(tmpdir(), 'question-burst-'))
  port = await freePort()
  server = spawn(join('node_modules', '.bin', 'tsx'), ['server/index.ts'], {
    env: { PATH: process.env.PATH, PORT: String(port), DATABASE_PATH: join(directory, 'test.db'), ANTHROPIC_API_KEY: 'test-key' },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  await once(server.stdout!, 'data')
})

afterEach(async () => {
  server.kill()
  await once(server, 'exit')
  rmSync(directory, { recursive: true, force: true })
})

describe('the server', () => {
  it('accepts connections from this computer', async () => {
    expect(await canConnect('127.0.0.1')).toBe(true)
  })

  it.skipIf(!LAN_ADDRESS)('refuses connections to its network address', async () => {
    expect(await canConnect(LAN_ADDRESS!)).toBe(false)
  })
})

async function freePort(): Promise<number> {
  const probe = createServer().listen(0, '127.0.0.1')
  await once(probe, 'listening')
  const { port } = probe.address() as AddressInfo
  probe.close()
  await once(probe, 'close')
  return port
}

function canConnect(host: string): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = connect({ host, port })
    socket.once('connect', () => {
      socket.destroy()
      resolve(true)
    })
    socket.once('error', () => resolve(false))
  })
}

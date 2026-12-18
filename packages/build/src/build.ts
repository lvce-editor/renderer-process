import { execa } from 'execa'
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { bundleJs } from './bundleJs.ts'
import { writeBundledDependenciesSbom } from './bundledDependencies.ts'
import { root } from './root.ts'

const dist = join(root, '.tmp', 'dist')

const readJson = async (path: string): Promise<Record<string, any>> => {
  const content = await readFile(path, 'utf8')
  return JSON.parse(content)
}

const writeJson = async (path: string, json: unknown): Promise<void> => {
  await writeFile(path, JSON.stringify(json, null, 2) + '\n')
}

const getGitTagFromGit = async (): Promise<string> => {
  const { stdout, stderr, exitCode } = await execa('git', ['describe', '--exact-match', '--tags'], {
    reject: false,
  })
  if (exitCode) {
    if (exitCode === 128 && stderr.startsWith('fatal: no tag exactly matches')) {
      return '0.0.0-dev'
    }
    return '0.0.0-dev'
  }
  if (stdout.startsWith('v')) {
    return stdout.slice(1)
  }
  return stdout
}

const getVersion = async (): Promise<string> => {
  const { env } = process
  const { RG_VERSION, GIT_TAG } = env
  if (RG_VERSION) {
    if (RG_VERSION.startsWith('v')) {
      return RG_VERSION.slice(1)
    }
    return RG_VERSION
  }
  if (GIT_TAG) {
    if (GIT_TAG.startsWith('v')) {
      return GIT_TAG.slice(1)
    }
    return GIT_TAG
  }
  return getGitTagFromGit()
}

await rm(dist, { recursive: true, force: true })
await mkdir(dist, { recursive: true })

const rendererProcessModuleIds = await bundleJs({
  cwd: root,
  from: 'packages/renderer-process/src/rendererProcessMain.ts',
  platform: 'webworker',
  outFile: '.tmp/dist/dist/rendererProcessMain.js',
  external: ['@xterm/addon-fit', '@xterm/addon-web-links', '@xterm/xterm', '@lvce-editor/session-replay-worker/player'],
  paths: {
    '@xterm/addon-fit': './xterm.js',
    '@xterm/addon-web-links': './xterm.js',
    '@xterm/xterm': './xterm.js',
    '@lvce-editor/session-replay-worker/player': './sessionReplayPlayer.js',
  },
})

const xtermModuleIds = await bundleJs({
  cwd: root,
  from: 'packages/renderer-process/src/xterm.ts',
  platform: 'webworker',
  outFile: '.tmp/dist/dist/xterm.js',
  external: [],
})

const sessionReplayPlayerModuleIds = await bundleJs({
  cwd: root,
  from: 'packages/renderer-process/src/sessionReplayPlayer.ts',
  platform: 'webworker',
  outFile: '.tmp/dist/dist/sessionReplayPlayer.js',
})

const sessionReplayWorkerUrl = new URL(import.meta.resolve('@lvce-editor/session-replay-worker/worker'))
await cp(sessionReplayWorkerUrl, join(dist, 'dist/sessionReplayWorkerMain.js'))

const version = await getVersion()

const packageJson = await readJson(join(root, 'packages', 'renderer-process', 'package.json'))

delete packageJson.scripts
delete packageJson.devDependencies
delete packageJson.prettier
delete packageJson.jest
delete packageJson.xo
delete packageJson.dependencies
delete packageJson.directories
packageJson.version = version
packageJson.main = 'dist/rendererProcessMain.js'

await writeJson(join(dist, 'package.json'), packageJson)
await writeBundledDependenciesSbom({
  moduleIds: [...rendererProcessModuleIds, ...xtermModuleIds, ...sessionReplayPlayerModuleIds, fileURLToPath(sessionReplayWorkerUrl)],
  name: packageJson.name,
  version,
  outFile: join(dist, 'dist', 'bundled-dependencies.cdx.json'),
})

await cp(join(root, 'README.md'), join(dist, 'README.md'))
await cp(join(root, 'LICENSE'), join(dist, 'LICENSE'))

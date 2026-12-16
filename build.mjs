import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const root = path.dirname(fileURLToPath(import.meta.url))

function readManifestWidgets() {
  let manifest
  try {
    manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'))
  } catch (err) {
    throw new Error(
      `[momai-smart-home] Falha ao ler/interpretar manifest.json: ${err && err.message ? err.message : err}`
    )
  }
  if (!manifest || typeof manifest !== 'object' || !Array.isArray(manifest.ui?.widgets)) {
    throw new Error(
      '[momai-smart-home] manifest.json inválido: "ui.widgets" ausente ou não é uma lista; ' +
        'não é possível descobrir os widgets declarados.'
    )
  }
  return manifest.ui.widgets.map((widget) => {
    const id = widget?.id
    const entry = widget?.entry || widget?.file
    const label = id ? `widget "${id}"` : `widget (entry "${entry}")`
    if (!entry || typeof entry !== 'string' || !entry.startsWith('dist/') || !entry.endsWith('.js')) {
      throw new Error(
        `[momai-smart-home] manifest.json inválido: ${label} sem entry válido ` +
          `(esperado "dist/<nome>.js", recebido: ${JSON.stringify(entry)}).`
      )
    }
    const out = entry.slice('dist/'.length, -'.js'.length)
    const candidates = id ? [`src/widgets/${id}.tsx`, `src/widgets/${id}.ts`] : []
    for (const candidate of candidates) {
      if (fs.existsSync(path.join(root, candidate))) {
        return { entry: path.join(root, candidate), outfile: path.join(root, 'dist', `${out}.js`) }
      }
    }
    throw new Error(
      `[momai-smart-home] ${label}: nenhuma fonte encontrada para ${entry} ` +
        `(tentados: ${candidates.join(', ') || 'nenhum candidato (widget sem id)'}).`
    )
  })
}

function assertBuiltOutputs(files) {
  for (const file of files) {
    let stat
    try {
      stat = fs.statSync(file)
    } catch {
      throw new Error(
        `[momai-smart-home] Build não gerou a saída esperada: ${path.relative(root, file)}`
      )
    }
    if (!stat.isFile() || stat.size === 0) {
      throw new Error(
        `[momai-smart-home] Build gerou saída vazia: ${path.relative(root, file)}`
      )
    }
  }
}

let esbuild
try {
  esbuild = require('esbuild')
} catch {
  esbuild = undefined
}
const pageEntry = path.join(root, 'src', 'page.tsx')
const pageOutfile = path.join(root, 'dist', 'page.js')
const panelEntry = path.join(root, 'src', 'panel.tsx')
const panelOutfile = path.join(root, 'dist', 'panel.js')
// Bundled persistent worker (Node). The packaged ZIP excludes src/, so the
// worker must be self-contained: runtime.ts plus the src/ modules it pulls
// in (src/index.ts and, for host-owned storage, src/sdk-backend.ts ->
// ipc-storage.ts over the host IPC/SDK bridge) bundled into a single CJS
// file. Runtime dependencies (dotenv) stay external (`packages: 'external'`)
// and ship in node_modules, installed from package.json dependencies.
const workerEntry = path.join(root, 'runtime.ts')
const workerOutfile = path.join(root, 'dist', 'runtime.js')

const uiExternals = ['react', 'react-dom', 'react/jsx-runtime', 'momai:sdk']

// Resolved before any build step so an invalid manifest (or a declared
// widget without a source entry) fails fast instead of silently shipping
// stale/missing widget bundles.
const widgetBuilds = readManifestWidgets()
const expectedOutputs = [
  pageOutfile,
  panelOutfile,
  ...widgetBuilds.map((widget) => widget.outfile),
  workerOutfile
]

if (esbuild?.build) {
  await esbuild.build({
    entryPoints: [pageEntry],
    outfile: pageOutfile,
    bundle: true,
    format: 'esm',
    target: 'es2020',
    external: uiExternals,
    loader: {
      '.png': 'dataurl'
    }
  })
  await esbuild.build({
    entryPoints: [panelEntry],
    outfile: panelOutfile,
    bundle: true,
    format: 'esm',
    target: 'es2020',
    external: uiExternals,
    loader: {
      '.png': 'dataurl'
    }
  })
  for (const widget of widgetBuilds) {
    await esbuild.build({
      entryPoints: [widget.entry],
      outfile: widget.outfile,
      bundle: true,
      format: 'esm',
      target: 'es2020',
      external: uiExternals,
      loader: {
        '.png': 'dataurl'
      }
    })
  }
  await esbuild.build({
    entryPoints: [workerEntry],
    outfile: workerOutfile,
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node22',
    packages: 'external'
  })
  assertBuiltOutputs(expectedOutputs)
  console.log('[momai-smart-home] build done (via programmatic esbuild)')
} else {
  // Fallback via the esbuild CLI: prefer the locally installed (pinned)
  // binary, and compile the manifest widgets too. If esbuild is not
  // available at all, fail clearly instead of shipping stale bundles.
  function runEsbuildCli(args) {
    const localBin = path.join(root, 'node_modules', 'esbuild', 'bin', 'esbuild')
    let result
    if (fs.existsSync(localBin)) {
      result = spawnSync(process.execPath, [localBin, ...args], {
        cwd: root,
        stdio: 'inherit',
        shell: false
      })
    } else {
      const isWindows = process.platform === 'win32'
      result = spawnSync(isWindows ? 'npx.cmd' : 'npx', args, {
        cwd: root,
        stdio: 'inherit',
        // Windows .cmd shims cannot be spawned without a shell.
        shell: isWindows
      })
    }
    if (result.error) {
      throw new Error(
        `[momai-smart-home] esbuild não encontrado: falha ao executar o fallback via CLI (${result.error.message}). ` +
          'Execute `pnpm install` antes de buildar.'
      )
    }
    if (result.status !== 0) {
      throw new Error(`[momai-smart-home] esbuild (CLI) saiu com status ${result.status}`)
    }
  }

  const uiArgs = (entry, outfile) => [
    entry,
    '--bundle',
    '--format=esm',
    '--target=es2020',
    `--outfile=${outfile}`,
    '--external:react',
    '--external:react-dom',
    '--external:react/jsx-runtime',
    '--external:momai:sdk',
    '--loader:.png=dataurl'
  ]
  runEsbuildCli(uiArgs(pageEntry, pageOutfile))
  runEsbuildCli(uiArgs(panelEntry, panelOutfile))
  for (const widget of widgetBuilds) {
    runEsbuildCli(uiArgs(widget.entry, widget.outfile))
  }
  runEsbuildCli([
    workerEntry,
    '--bundle',
    '--platform=node',
    '--format=cjs',
    '--target=node22',
    '--packages=external',
    `--outfile=${workerOutfile}`
  ])
  assertBuiltOutputs(expectedOutputs)
  console.log('[momai-smart-home] build done')
}

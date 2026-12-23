import { watch } from 'node:fs'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import * as esbuild from 'esbuild'

const serve = process.argv.includes('--serve')
const rootDir = resolve(import.meta.dirname, '..')
const webDir = resolve(rootDir, 'web')
const outDir = resolve(rootDir, 'site')

const LIVE_RELOAD_SNIPPET = `<script>new EventSource('/esbuild').addEventListener('change', () => location.reload())</script>`

async function copyHtml(): Promise<void> {
	let html = await readFile(resolve(webDir, 'index.html'), 'utf8')
	if (serve) {
		html = html.replace('</body>', `\t${LIVE_RELOAD_SNIPPET}\n</body>`)
	}
	await writeFile(resolve(outDir, 'index.html'), html, 'utf8')
}

await rm(outDir, { recursive: true, force: true })
await mkdir(outDir, { recursive: true })
await copyHtml()

const buildOptions: esbuild.BuildOptions = {
	entryPoints: {
		app: resolve(webDir, 'main.ts'),
		style: resolve(webDir, 'style.css'),
	},
	outdir: outDir,
	bundle: true,
	format: 'esm',
	target: 'es2022',
	minify: !serve,
	sourcemap: serve,
	logLevel: 'info',
}

if (serve) {
	const context = await esbuild.context(buildOptions)
	await context.watch()

	const htmlWatcher = watch(resolve(webDir, 'index.html'), () => {
		copyHtml().catch((error: unknown) => {
			console.error('Failed to copy index.html:', error)
		})
	})

	const requestedPort = process.env.PORT ? Number(process.env.PORT) : 3000
	const server = await context.serve({
		servedir: outDir,
		host: '127.0.0.1',
		port: requestedPort,
	})
	console.log(`Dev server running at http://${server.hosts[0] ?? '127.0.0.1'}:${server.port}`)

	const shutdown = async () => {
		htmlWatcher.close()
		await context.dispose()
		process.exit(0)
	}
	process.on('SIGINT', shutdown)
	process.on('SIGTERM', shutdown)
} else {
	await esbuild.build(buildOptions)
}

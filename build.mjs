import {build} from 'esbuild'
import {readFile, writeFile} from 'node:fs/promises'

// The Pages site serves static files from main.
const result = await build({
  entryPoints: ['editor.js'], outfile: 'assets/editor.min.js', bundle: true,
  format: 'esm', minify: true, metafile: true, target: 'es2022',
  banner: {js: '/*! CodeMirror and dependencies. See editor-licenses.txt. */'}
})
const packages = new Set(Object.keys(result.metafile.inputs)
  .map(path => path.match(/^node_modules\/((?:@[^/]+\/)?[^/]+)/)?.[1]).filter(Boolean))
const licenses = []
for (const name of [...packages].sort()) {
  const license = await readFile('node_modules/' + name + '/LICENSE', 'utf8')
  licenses.push(name + '\n' + license.trim().replace(/[ \t]+$/gm, ''))
}
await writeFile('assets/editor-licenses.txt', licenses.join('\n\n') + '\n')

// Keep vendor builds local. Load the GPU renderer only when selected.
for (const [source, dest] of [
  ['gsap/dist/gsap.min.js','gsap.min.js'],
  ['pixi.js/dist/pixi.min.mjs','pixi.min.mjs'],
  ['pixi.js/LICENSE','pixi-license.txt'],
  ['html-to-image/LICENSE','html-to-image-license.txt']
]) {
  const file = await readFile('node_modules/' + source, 'utf8')
  await writeFile('assets/' + dest, file.replace(/\/\/# sourceMappingURL=.*/g, '').replace(/[ \t]+$/gm, '').trimEnd() + '\n')
}
await build({
  entryPoints:['node_modules/html-to-image/es/index.js'], outfile:'assets/capture.min.js',
  bundle:true, minify:true, format:'esm', target:'es2022'
})

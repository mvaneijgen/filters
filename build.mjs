import {build} from 'esbuild'
import {readFile, writeFile} from 'node:fs/promises'

// The Pages site serves static files from main. Bundle only the optional editor.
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

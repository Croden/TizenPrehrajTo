const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { rollup, watch } = require('rollup');
const { assertES5, assertTVStyles } = require('./scripts/compatibility');

const styles = ['base', 'search', 'favorites', 'grid', 'player', 'recommendations',
  'seasonal', 'posters', 'best', 'history', 'video', 'movie', 'series'];

function options() {
  const output = {
    file: path.join(__dirname, 'dist/userScript.js'),
    format: 'iife', generatedCode: 'es5', indent: '  ',
    intro: `if (window !== window.top) return;
if (window.__TIZENPREHRAJTO__) return;
window.__TIZENPREHRAJTO__ = true;`,
  };
  return {
    input: path.join(__dirname, 'src/main.ts'),
    output,
    plugins: [{
      name: 'tv',
      resolveId(source, importer) {
        if (importer && source.startsWith('.')) return path.resolve(path.dirname(importer), source + '.ts');
      },
      transform(source, id) {
        const read = file => {
          const filename = path.join(__dirname, 'src', file);
          this.addWatchFile(filename);
          return fs.readFileSync(filename, 'utf8').trim();
        };
        if (source.includes('__STYLES__')) {
          const css = [...styles.map(name => 'styles/' + name + '.css'), 'userStyles.css'].map(file => {
            const content = read(file);
            assertTVStyles(content, file);
            return content;
          }).join('\n\n');
          source = source.replace('__STYLES__', () => JSON.stringify(css));
        }
        if (source.includes('__ENCRYPTED__')) {
          source = source.replace('__ENCRYPTED__', () => JSON.stringify(read('tmdbKey.enc')));
        }
        const result = ts.transpileModule(source, {
          fileName: id, reportDiagnostics: true,
          compilerOptions: { target: ts.ScriptTarget.ES5, module: ts.ModuleKind.ESNext, removeComments: true },
        });
        if (result.diagnostics.length) this.error(ts.flattenDiagnosticMessageText(result.diagnostics[0].messageText, '\n'));
        return result.outputText;
      },
      generateBundle(_, bundle) {
        assertES5(bundle['userScript.js'].code);
      },
    }],
  };
}

async function build() {
  const { output, ...input } = options();
  const bundle = await rollup(input);
  try { await bundle.write(output); } finally { await bundle.close(); }
  console.log('Sestaveno dist/userScript.js (' + fs.statSync(output.file).size + ' B)');
}

if (require.main === module) build().catch(error => { console.error(error.message); process.exitCode = 1; });
module.exports = { watchMod: () => watch(options()) };

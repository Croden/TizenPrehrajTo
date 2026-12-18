const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');

function loader() {
  const mod = fs.readFileSync(path.join(root, 'dist/userScript.js'), 'utf8');
  const code = fs.readFileSync(path.join(root, 'webos/loader.js'), 'utf8')
    .replace("/*__VERSION__*/ '0.0.0'", () => JSON.stringify(require('../package.json').version))
    .replace('/*__MOD__*/', () => mod);
  require('./compatibility').assertES5(code, 'loader.js');
  return code;
}
module.exports = loader;

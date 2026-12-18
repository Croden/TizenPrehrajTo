const { parse } = require('acorn');

function assertES5(code, name = 'userScript.js') {
  try {
    parse(code, { ecmaVersion: 5 });
  } catch (e) {
    throw new Error(name + ' není ES5 (' + e.message + ')');
  }
}

function assertTVStyles(css, name) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const match = clean.match(/(?:^|[;{])\s*(?:(?:row-|column-)?gap|aspect-ratio|inset|--[\w-]+)\s*:|var\s*\(\s*--|:(?:is|where|has)\(|:focus-within\b/i);
  if (match) throw new Error(name + ' obsahuje CSS nepodporované televizí (' + match[0].trim() + ')');
}

module.exports = { assertES5, assertTVStyles };

import { expect, it } from 'vitest';
import { assertES5, assertTVStyles } from '../../scripts/compatibility';

it('celý výstup včetně zavaděče musí mít syntaxi ES5', () => {
  expect(() => assertES5('var f = function () { return 1; };')).not.toThrow();
  expect(() => assertES5('var f = () => 1;')).toThrow('ES5');
});
it.each(['gap:1em', 'aspect-ratio: 1', 'inset: 0', '--x:1', 'color: var(--x)', ':has(a)', ':where(a)', ':is(a)', ':focus-within'])(
  'zachytí nepodporované CSS %s', rule => {
    expect(() => assertTVStyles('a { ' + rule + ' }', 'test.css')).toThrow('test.css');
  });
it('povolí komentáře a interaktivní stavy TV i PC', () => {
  expect(() => assertTVStyles('/* gap: 2px */ a:hover, a:focus { margin: 0 }', 'test.css')).not.toThrow();
});

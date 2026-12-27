import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, check, mathHtml } from '../src/savol.js';
const one = t => parse(t).questions[0], errs = t => parse(t).errors.length, num = (a, g) => check({ options: [], answer: a }, g);
test('savollar oʻqiladi', () => {
  const r = parse('1) -3^2\nA) 9  B) -9\nC) 6 D) -6\nJavob: B\nIzoh: Qavs yoq\nMavzu: Daraja\n\n2) 1+1\nJavob: 2');
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.questions[0], { n: 1, text: '-3^2', options: ['9', '-9', '6', '-6'], answer: 'B', note: 'Qavs yoq', topic: 'Daraja' });
  assert.equal(r.questions[1].options.length, 0);
  assert.equal(one('1) x\nА) 1\nВ) 2\nС) 3\nJavob: В').answer, 'B');
  assert.equal(one('1) f(A) va B) nuqta\nJavob: 3').options.length, 0);
  assert.equal(one('1) birinchi\nikkinchi qator\nJavob: 3').text, 'birinchi\nikkinchi qator');
  assert.deepEqual(one('1) q A) 1 B) 2\nJavob: a').options, ['1', '2']);
});
test('xatolar aytiladi', () => {
  for (const t of ['1) x\nA) 1\nJavob: A', '1) x\nA) 1 B) 2', '1) x\nA) 1 B) 2\nJavob: D', '1) x\nA) 1 C) 2\nJavob: A', '1) x\nJavob: olma', '1) x\nJavob: 1\n1) y\nJavob: 2', 'salom', '1)\nJavob: 1', '1) x\nJavob: 1\nJavob: 2', '1) x\nA) 1 B)\nJavob: A']) assert.ok(errs(t) > 0, t);
  for (const t of ['', null, undefined, 5]) assert.deepEqual(parse(t), t === 5 ? parse('5') : { questions: [], errors: [] });
});
test('javob tekshiriladi', () => {
  for (const [a, g] of [['12,5', '12.5'], ['3/4', '0,75'], ['0.75', ' 3 / 4 '], ['-2', '−2'], ['1/3', '2/6'], ['4', '+4.0'], ['0', '-0'], ['3/4', '0,75=3/4'], ['.5', '1/2'], ['-1/2', '1/-2'], ['3/4', '{3}/{4}']]) assert.ok(num(a, g), a + ' ' + g);
  for (const g of ['', ' ', '1/0', '3/4/1', '0,76', 'abc', '1e2', '0,75=1', '=', '/', '9'.repeat(300)]) assert.equal(num('3/4', g), false, g);
  const q = { options: ['1', '2'], answer: 'B' };
  assert.ok(check(q, 'B') && check(q, 'b') && check(q, 'В)'));
  assert.ok(!check(q, 'A') && !check(q, '') && !check(q, null) && !check(null, 'A'));
});
test('formula HTML', () => {
  assert.equal(mathHtml('-3^2'), '-3<sup>2</sup>');
  assert.equal(mathHtml('x^{10}+y_1'), 'x<sup>10</sup>+y<sub>1</sub>');
  assert.equal(mathHtml('(a+b)^2'), '(a+b)<sup>2</sup>');
  assert.equal(mathHtml('2^-3'), '2<sup>-3</sup>');
  assert.equal(mathHtml('sqrt(16) √16 √(a+1)'), '<span class="rt">16</span> <span class="rt">16</span> <span class="rt">a+1</span>');
  assert.equal(mathHtml('{8}/{{4}/{2}}'), '<span class="fr"><span>8</span><span><span class="fr"><span>4</span><span>2</span></span></span></span>');
  assert.equal(mathHtml('^2 {1 (x'), '^2 {1 (x');
});
test('xavfsizlik va tezlik', () => {
  for (const t of ['<script>x</script>', '{<img onerror=1>}/{"a"}', 'x^{<b>}', 'sqrt(<i>)', "a'b&c"]) assert.ok(!/<(?!\/?(?:span|sup|sub)\b)/.test(mathHtml(t)), t);
  for (const t of ['{', '(', '√', '{1}/', 'x^', 'sqrt(', '{{1}/{2}}/', 'A) ', '1)\n']) { const at = Date.now(), s = t.repeat(40000); mathHtml(s); parse(s); assert.ok(Date.now() - at < 1500, t); }
  mathHtml('{'.repeat(5000) + '1' + '}/{2}'.repeat(5000));
});

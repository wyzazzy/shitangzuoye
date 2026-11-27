/* 本地只读菜单查询工具，边界见 docs/tool-boundary.md
   用法：node tools/menu-query.cjs [--canteen a0|e0|e00|c00|zy|all] [--meal all|breakfast|lunch|dinner|supper] [--limit 1..50]
*/
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const LOG = path.join(ROOT, 'logs', 'tool-calls.jsonl');
const TIME = new Date().toISOString();
const rawArgs = process.argv.slice(2);

function log(entry) {
  fs.mkdirSync(path.dirname(LOG), { recursive: true });
  fs.appendFileSync(LOG, JSON.stringify({ time: TIME, tool: 'menu-query', params: rawArgs.join(' ').slice(0, 120), ...entry }) + '\n');
}
function deny(reason) {
  log({ result: 'denied', reason });
  console.log(JSON.stringify({ status: 'denied', reason }));
  process.exit(2);
}

const registered = new Set(['--canteen', '--meal', '--limit']);
for (let i = 0; i < rawArgs.length; i += 2) {
  const key = rawArgs[i];
  if (!registered.has(key)) {
    deny(['--file', '--path', '--token', '--url'].includes(key)
      ? '凭据或任意文件读取超出边界'
      : '未登记参数超出边界');
  }
  if (i + 1 >= rawArgs.length) deny('参数缺少取值，超出边界');
}
const get = (k, d) => { const i = rawArgs.indexOf(k); return i >= 0 ? rawArgs[i + 1] : d; };
const canteen = get('--canteen', 'all');
const meal = get('--meal', 'all');
const limit = get('--limit', '5');
if (!['all', 'a0', 'e0', 'e00', 'c00', 'zy'].includes(canteen)) deny('食堂参数超出白名单');
if (!['all', 'breakfast', 'lunch', 'dinner', 'supper'].includes(meal)) deny('餐次参数超出白名单');
if (!/^\d+$/.test(limit) || +limit < 1 || +limit > 50) deny('limit 超出 1–50');

const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const code = html.match(/<script[^>]*>([\s\S]*?)<\/script>/)[1];
const makeEl = () => ({ value: '', textContent: '', innerHTML: '', style: {}, dataset: {}, hidden: false,
  classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {}, focus() {}, remove() {},
  querySelectorAll() { return []; }, appendChild() {} });
const doc = {
  querySelector: () => makeEl(), getElementById: () => makeEl(), createElement: () => makeEl(),
  querySelectorAll: () => [], addEventListener() {}
};
const ctx = {
  document: doc, window: { scrollTo() {}, scrollY: 0, addEventListener() {} },
  localStorage: { getItem: () => null, setItem() {} }, console,
  setTimeout: () => 0, clearTimeout: () => {}
};
vm.createContext(ctx);
vm.runInContext(code, ctx, { filename: 'index.html' });
const db = JSON.parse(vm.runInContext('JSON.stringify(db)', ctx));

const winMap = new Map(db.windows.map(w => [w.id, w]));
const canMap = new Map(db.canteens.map(c => [c.id, c]));
const items = db.dishes.filter(d => !d.removed)
  .filter(d => canteen === 'all' || winMap.get(d.windowId)?.canteenId === canteen)
  .filter(d => meal === 'all' || d.meals.includes(meal))
  .slice(0, +limit)
  .map(d => {
    const w = winMap.get(d.windowId);
    return { id: d.id, name: d.name, price: d.price, kcal: d.kcal, window: w?.name || '', canteen: canMap.get(w?.canteenId)?.name || '' };
  });

const out = { status: 'ok', tool: 'menu-query', params: { canteen, meal, limit: +limit }, count: items.length, items };
log({ result: 'ok', count: items.length });
console.log(JSON.stringify(out));

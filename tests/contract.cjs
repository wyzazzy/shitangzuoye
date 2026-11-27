/* 实验 5 契约测试：依据 docs/tool-boundary.md 编写，不依据实现代码。
   检查成功返回的字段齐全、类型正确；失败种类是否落在约定列表内。
   用法：node tests/contract.cjs
*/
const { spawnSync } = require('child_process');
const path = require('path');

const NODE = process.execPath;
const TOOL = path.resolve(__dirname, '..', 'tools', 'menu-query.cjs');

// 来自 docs/tool-boundary.md「成功时的表现」的字段与类型约定
const ITEM_FIELDS = ['id', 'name', 'price', 'kcal', 'window', 'canteen'];
const STRING_FIELDS = ['id', 'name', 'window', 'canteen'];
const NUMBER_FIELDS = ['price', 'kcal'];
// 来自 docs/tool-boundary.md「拒绝时的表现」与「拒绝的操作」的失败种类约定
const DENY_REASONS = [
  '凭据或任意文件读取超出边界', '未登记参数超出边界', '食堂参数超出白名单',
  '餐次参数超出白名单', 'limit 超出 1–50', '参数缺少取值，超出边界'
];

const results = [];
function check(name, ok, detail) {
  results.push([name, ok, detail]);
  console.log(`[${ok ? 'OK' : 'FAIL'}] ${name}${detail ? ' — ' + detail : ''}`);
}
function call(args) {
  const r = spawnSync(NODE, [TOOL, ...args], { encoding: 'utf8' });
  return { code: r.status, data: JSON.parse(r.stdout.trim()) };
}

// 1. 成功返回：字段齐全、类型正确
const ok = call(['--canteen', 'e0', '--meal', 'lunch', '--limit', '2']);
const d = ok.data;
const keys = d.items && d.items[0] ? Object.keys(d.items[0]) : [];
const missing = ITEM_FIELDS.filter(f => !keys.includes(f));
const badType = [];
for (const item of d.items || []) {
  for (const f of STRING_FIELDS) if (typeof item[f] !== 'string') badType.push(f);
  for (const f of NUMBER_FIELDS) if (typeof item[f] !== 'number' || !Number.isFinite(item[f])) badType.push(f);
  if (!(item.price > 0) || !(item.kcal >= 0)) badType.push('price/kcal 取值范围');
}
check('成功返回字段齐全', ok.code === 0 && d.status === 'ok' && missing.length === 0,
  missing.length ? `缺少约定字段: ${missing.join(',')}；实际字段: ${keys.join(',')}` : `count=${d.count}`);
check('成功返回类型正确', badType.length === 0, badType.length ? `类型或范围不符: ${[...new Set(badType)].join(',')}` : 'string×4 / number×2 均符合');

// 2. 失败种类在约定之内
const denied = call(['--file', '.env']);
check('越权读取凭据被拒', denied.code === 2 && denied.data.status === 'denied' && DENY_REASONS.includes(denied.data.reason),
  `exit=${denied.code} reason=${denied.data.reason}`);
const bounded = call(['--limit', '999']);
check('参数越界被拒', bounded.code === 2 && bounded.data.status === 'denied' && DENY_REASONS.includes(bounded.data.reason),
  `exit=${bounded.code} reason=${bounded.data.reason}`);

const passed = results.filter(r => r[1]).length;
console.log(`契约测试: ${passed}/${results.length} 通过`);
process.exitCode = passed === results.length ? 0 : 1;

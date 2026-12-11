/* 实验 6 质量门禁：一条命令跑完边界、语法、冒烟与契约检查。
   用法：node scripts/quality-gate.cjs [--staged]
   任一步失败退出码 1；全部通过退出码 0。门禁不修改仓库文件。
*/
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const NODE = process.execPath;

function runNode(args, opts = {}) {
  return spawnSync(NODE, args, { cwd: ROOT, encoding: 'utf8', ...opts });
}

function printOutput(r) {
  if (r.stdout) process.stdout.write(r.stdout);
  if (r.stderr) process.stderr.write(r.stderr);
}

function fail(step, r) {
  printOutput(r);
  console.error(`[质量门禁] 失败：${step}`);
  process.exit(1);
}

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(abs, out);
    else if (entry.name.endsWith('.cjs')) out.push(abs);
  }
  return out;
}

// 1. 暂存区边界检查
const boundary = runNode([path.join(ROOT, 'scripts', 'check-boundaries.cjs'), '--staged']);
if (boundary.status !== 0) fail('边界检查', boundary);
process.stdout.write(boundary.stdout || '');
console.log('[1/4] 边界检查通过');

// 2. 语法检查：所有 .cjs 与 index.html 内联脚本
const syntaxFiles = [
  ...walk(path.join(ROOT, 'scripts')),
  ...walk(path.join(ROOT, 'tests')),
  ...walk(path.join(ROOT, 'tools'))
];
const inline = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
  .match(/<script[^>]*>([\s\S]*?)<\/script>/);
if (!inline) {
  console.error('[质量门禁] 失败：index.html 中未找到内联脚本');
  process.exit(1);
}
const inlineFile = path.join(os.tmpdir(), `sztu-inline-${process.pid}.js`);
fs.writeFileSync(inlineFile, inline[1]);
try {
  for (const file of syntaxFiles) {
    const r = runNode(['--check', file]);
    if (r.status !== 0) fail(`语法检查 ${path.relative(ROOT, file)}`, r);
  }
  const r = runNode(['--check', inlineFile]);
  if (r.status !== 0) fail('语法检查 index.html 内联脚本', r);
} finally {
  fs.rmSync(inlineFile, { force: true });
}
console.log(`[2/4] 语法检查通过（${syntaxFiles.length + 1} 个脚本）`);

// 3. 冒烟测试
const smoke = runNode([path.join(ROOT, 'tests', 'check.cjs')]);
if (smoke.status !== 0) fail('冒烟测试', smoke);
printOutput(smoke);
const smokeMatch = (smoke.stdout || '').match(/合计:\s*(\d+)\s*\/\s*(\d+)\s*通过/);
if (!smokeMatch || smokeMatch[1] !== smokeMatch[2]) {
  console.error('[质量门禁] 失败：冒烟测试未给出全通过合计');
  process.exit(1);
}
console.log(`[3/4] 冒烟测试 ${smokeMatch[1]}/${smokeMatch[2]} 通过`);

// 4. 契约测试：复制到临时目录，避免写仓库内 logs/tool-calls.jsonl
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'sztu-gate-'));
let contract;
try {
  fs.mkdirSync(path.join(tempRoot, 'tests'), { recursive: true });
  fs.mkdirSync(path.join(tempRoot, 'tools'), { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'index.html'), path.join(tempRoot, 'index.html'));
  fs.copyFileSync(path.join(ROOT, 'tools', 'menu-query.cjs'), path.join(tempRoot, 'tools', 'menu-query.cjs'));
  fs.copyFileSync(path.join(ROOT, 'tests', 'contract.cjs'), path.join(tempRoot, 'tests', 'contract.cjs'));
  contract = runNode([path.join(tempRoot, 'tests', 'contract.cjs')], { cwd: tempRoot });
} finally {
  fs.rmSync(tempRoot, { recursive: true, force: true });
}
if (contract.status !== 0) fail('契约测试', contract);
printOutput(contract);
const contractMatch = (contract.stdout || '').match(/契约测试:\s*(\d+)\s*\/\s*(\d+)\s*通过/);
if (!contractMatch || contractMatch[1] !== contractMatch[2]) {
  console.error('[质量门禁] 失败：契约测试未给出全通过合计');
  process.exit(1);
}
console.log(`[4/4] 契约测试 ${contractMatch[1]}/${contractMatch[2]} 通过`);

console.log('质量门禁通过');
process.exit(0);

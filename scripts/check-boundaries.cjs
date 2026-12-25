/* 实验 6 边界检查：只读检查暂存区，不修改任何文件。
   用法：node scripts/check-boundaries.cjs --staged
   通过退出码 0；发现越界路径、密钥模式、外链或存储键变化时退出码 1。
*/
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const ALLOW_EXACT = new Set([
  'index.html',
  'README.md',
  'CONTEXT.md',
  'AGENTS.md',
  '.gitignore',
  '氛围报告06-过程约束与质量门禁.md',
  '氛围报告07-交付准备与自测.md',
  '班级-202600103016-吴亚泽-深技大食堂.md',
  '班级-202600103016-吴亚泽-深技大食堂.pptx',
  'assets/screenshots/menu-home-v2.png',
  'assets/screenshots/feedback-admin-v2.png',
  'assets/screenshots/admin-overview-v2.png',
  'assets/screenshots/admin-feedback-v2.png'
]);
const ALLOW_PREFIX = ['tests/', 'docs/', 'scripts/', '.githooks/', 'assets/diagrams/'];
const SECRET_PATTERNS = [
  ['GitHub token', /\bghp_[A-Za-z0-9]{20,}\b/],
  ['GitHub fine-grained token', /\bgithub_pat_[A-Za-z0-9_]{20,}\b/],
  ['AWS access key', /\bAKIA[0-9A-Z]{16}\b/],
  ['私钥', /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],
  ['疑似口令赋值', /(?:password|passwd|secret|token)\s*[:=]\s*["'][^"']{8,}["']/i]
];

function stagedFiles() {
  const r = spawnSync('git', [
    '-c', 'core.quotepath=false',
    'diff', '--cached', '--name-only', '--diff-filter=ACMR'
  ], { cwd: ROOT, encoding: 'utf8' });
  if (r.status !== 0) {
    console.error('[边界检查] 无法读取暂存区：' + (r.stderr || '').trim());
    process.exit(1);
  }
  return r.stdout.split(/\r?\n/).filter(Boolean);
}

function isAllowed(file) {
  return ALLOW_EXACT.has(file) || ALLOW_PREFIX.some(prefix => file.startsWith(prefix));
}

function forbiddenReason(file) {
  if (file === '.env' || file.startsWith('.env.') || file.endsWith('.env')) return '密钥/环境文件不允许提交';
  if (file.startsWith('node_modules/')) return '第三方依赖目录不允许提交';
  if (file.endsWith('.tmp')) return '临时文件不允许提交';
  if (file.startsWith('logs/')) return '调用日志不允许改动';
  if (file.startsWith('assets/')) return '截图资源不允许改动';
  if (file.startsWith('tools/')) return '工具目录本次不允许改动';
  if (file.startsWith('.git/') || file.startsWith('backup/')) return '版本库/备份目录不允许改动';
  if (/^(第1-2周报告|第3-4周报告|氛围报告0[3-5]|深技大食堂-菜单数据导览|班级-)/.test(file)) {
    return '旧报告或交付物不允许改动';
  }
  return '不在允许范围';
}

function scanSecrets(file) {
  const abs = path.join(ROOT, file);
  if (!fs.existsSync(abs)) return [];
  const buf = fs.readFileSync(abs);
  if (buf.includes(0)) return [];
  const text = buf.toString('utf8');
  return SECRET_PATTERNS
    .filter(([, re]) => re.test(text))
    .map(([name]) => `${file}：发现疑似${name}`);
}

function checkIndex() {
  const abs = path.join(ROOT, 'index.html');
  const text = fs.readFileSync(abs, 'utf8');
  const problems = [];
  if (!text.includes('sztu_canteen_db_v1')) {
    problems.push('index.html：存储键 sztu_canteen_db_v1 缺失或被改名');
  }
  if (/(?:src|href)\s*=\s*["']https?:\/\//i.test(text) || /url\(\s*["']?https?:\/\//i.test(text)) {
    problems.push('index.html：发现外部 HTTP(S) 资源引用');
  }
  return problems;
}

const files = stagedFiles();
if (!files.length) {
  console.log('[边界检查] 无暂存改动，跳过。');
  process.exit(0);
}

const problems = [];
for (const file of files) {
  if (!isAllowed(file)) problems.push(`${file}：${forbiddenReason(file)}`);
  problems.push(...scanSecrets(file));
}
if (files.includes('index.html')) problems.push(...checkIndex());

if (problems.length) {
  console.error('[边界检查] 禁止提交：');
  for (const p of problems) console.error('  - ' + p);
  console.error(`[边界检查] 共 ${problems.length} 项，提交已拦下。`);
  process.exit(1);
}

console.log(`[边界检查] 通过：${files.length} 个暂存文件均在允许范围，未发现密钥、外链或存储键变更。`);

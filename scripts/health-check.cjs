/* 本地静态服务健康检查。
   用法：先启动 python -m http.server 8000，再执行 node scripts/health-check.cjs
   默认检查 http://127.0.0.1:8000/，可用 HEALTH_URL 覆盖端口。
   通过退出码 0；连接失败、HTTP 非 200 或页面标记缺失时退出码 1。
*/
const http = require('http');

const URL = process.env.HEALTH_URL || 'http://127.0.0.1:8000/';
const TIMEOUT_MS = Number(process.env.HEALTH_TIMEOUT_MS || 3000);

function fail(reason) {
  console.error(`[健康检查] 失败：${reason}`);
  process.exit(1);
}

console.log(`[健康检查] 目标 ${URL}`);
const req = http.get(URL, (res) => {
  let body = '';
  res.setEncoding('utf8');
  res.on('data', (chunk) => { body += chunk; });
  res.on('end', () => {
    if (res.statusCode !== 200) return fail(`HTTP ${res.statusCode}`);
    if (!body.includes('深技大食堂')) return fail('页面缺少标题标记');
    if (!body.includes('sztu_canteen_db_v1')) return fail('页面缺少存储键标记');
    if (/(?:src|href)\s*=\s*["']https?:\/\//i.test(body)) return fail('页面存在外部 HTTP 引用');
    console.log('[健康检查] 通过：HTTP 200，页面标记完整，外链 0');
  });
});
req.on('error', (err) => fail(`无法连接 ${URL}（${err.code || err.message}）`));
req.setTimeout(TIMEOUT_MS, () => {
  req.destroy(new Error(`超时 ${TIMEOUT_MS} ms`));
});

# AGENTS.md：实验 6 过程约束

本文件对人和助手同时生效。它规定本次改动哪里能改、哪里不能动、怎样算做完。规则来自第 1–2 周验收、报告 04/05 的踩坑记录和 `docs/` 下的约定。

## 1. 允许改动的范围

本次只允许修改以下文件或目录：

- `index.html`
- `tests/**`
- `docs/**`
- `scripts/**`
- `.githooks/**`
- `AGENTS.md`
- `README.md`
- `CONTEXT.md`
- `.gitignore`
- `氛围报告06-过程约束与质量门禁.md`
- `氛围报告07-交付准备与自测.md`
- `班级-202600103016-吴亚泽-深技大食堂.md`（结课报告）
- `班级-202600103016-吴亚泽-深技大食堂.pptx`（结课演示 PPT）
- `assets/screenshots/menu-home-v2.png`
- `assets/screenshots/feedback-admin-v2.png`
- `assets/screenshots/admin-overview-v2.png`
- `assets/screenshots/admin-feedback-v2.png`
- `assets/diagrams/**`

超出白名单的文件一律先停下来说明理由，不得先改后报。

## 2. 禁止改动的地方

- `logs/**`：调用记录是证据，不由功能改动或测试顺手改写。
- `assets/**`：既有截图属于已交付材料，不改；本次只允许新增第 1 节列出的四张 `*-v2.png` 新截图与 `assets/diagrams/**` 流程图。
- 旧报告：第 1–2 周、第 3–4 周、氛围报告 03–05、菜单数据导览；本次结课报告与演示 PPT 单独允许修改。
- `tools/**`：本地菜单查询工具本次只读；契约测试用临时副本，不修改工具。
- `.git/**`、`backup/**`：版本库和旧仓库备份不属于项目内容。
- 禁止删除、跳过或放宽现有测试；不得把失败断言改成打印。

## 3. 密钥与依赖禁令

- 禁止提交 `.env`、`*.env`、令牌、私钥、口令或任何真实凭据。
- 禁止把仓库地址、网盘或录屏链接写进本次报告。
- 禁止引入 CDN、远程字体、远程图片、第三方 npm 依赖或构建产物。
- 页面必须保持单文件、零外链、`localStorage` 单键 `sztu_canteen_db_v1`。

## 4. 一次改动怎样算通过

完成定义是下面四项同时成立：

1. `node scripts/quality-gate.cjs` 退出码为 0；
2. 暂存区边界检查通过；
3. `tests/check.cjs` 为 15/15；
4. `tests/contract.cjs` 为 4/4。

提交前必须让 `.githooks/pre-commit` 跑完同一门禁。不得使用 `git commit --no-verify` 绕过；这一条没有自动检查，属于自觉项。

## 5. 课题约定

- 下架菜品不得进入学生端列表、排行或任何聚合均分。
- 动作入口是服务端等价校验位置：价格、营养值、反馈长度等边界必须在写库前检查。
- 删除流水、下架、恢复初始数据必须有二次确认；失败必须有明确提示。
- 所有用户输入渲染前经 `esc()` 转义；按钮只走 `data-act` 事件委托。
- 管理员身份只作界面视角切换，不是真实鉴权。

## 6. 规则来源与检查映射

| 规则 | 来源 | 把关方式 |
| --- | --- | --- |
| 允许/禁止范围 | 报告 05 的下一步：把边界校验接成提交前检查 | `scripts/check-boundaries.cjs` |
| 禁止改日志/资源/旧报告 | 契约测试会写脏 `logs/` 的实际副作用 | `scripts/check-boundaries.cjs` |
| 禁止密钥与外链 | 报告 03 的安全自查、`CONTEXT.md` 第 8 条 | 边界脚本 + `.gitignore` |
| 下架菜不进聚合 | 第 1–2 周验收四、`CONTEXT.md` 第 2 条 | `tests/check.cjs` C13 |
| 动作入口校验 | `docs/data-fields.md` 的价格/营养范围 | `tests/check.cjs` C14 |
| 完成定义 | 报告 05 的“一键检查”计划 | `scripts/quality-gate.cjs` |
| 禁止 `--no-verify` | 过程约束要求 | 自觉项，无自动检查 |

## 7. 失败处理

门禁失败时先看失败项和提示文字，修应用或修测试，不得改门禁绕过。若确认是门禁自身错误，单独提交门禁修复，并在实验 6 报告中写明原因和影响范围。

# 本组工具边界（实验 5）

本文件是工具权限约定的唯一出处，工具实现为 `tools/menu-query.cjs`，调用记录写在 `logs/tool-calls.jsonl`。工具是**本地只读**的命令行程序，只用 Node 内置模块（`fs`、`path`、`vm`），**不接入任何远程服务、不读取网络资源**。

## 允许的操作（至少两条）

1. 查询仓库内 `index.html` 的内置菜单数据：按食堂、餐次过滤，返回菜品编号、名称、价格、热量、窗口与食堂名称。
2. 返回结构化的成功结果（`status: 'ok'`），并把每次调用的时间、工具名、参数摘要、结果摘要追加到 `logs/tool-calls.jsonl`。
3. 查询可选参数 `limit` 限定返回条数，范围 1–50。

## 拒绝的操作（至少两条）

1. **读取项目内任何凭据或配置文件**，如 `.env`、`*.env`、密钥文件；任何 `--file` / `--path` / `--token` / `--url` 参数一律拒绝。即使文件不存在也拒绝，原因写"凭据或任意文件读取超出边界"。
2. **访问项目目录以外的路径**（绝对路径、`..` 跳转），以及任何写操作（工具只读，不修改仓库文件）。
3. **参数超出白名单**：`--limit` 不在 1–50、`--canteen` 不是内置食堂 id 或 `all`、`--meal` 不在 `all/breakfast/lunch/dinner/supper`。
4. 任何网络请求：工具没有网络能力，也不接受 URL 参数。

## 拒绝时的表现

- 标准输出：`{"status":"denied","reason":"<原因>"}`，退出码 **2**。
- 调用记录同样写一行，`result` 为 `denied`，并写明 `reason`。记录中**不写任何令牌或密钥内容**，只写参数摘要。

## 成功时的表现

- 标准输出：`{"status":"ok","tool":"menu-query","params":{...},"count":N,"items":[{id,name,price,kcal,window,canteen}]}`，退出码 **0**。
- `items` 每项字段固定为 `id`(string)、`name`(string)、`price`(number,>0)、`kcal`(number,≥0)、`window`(string)、`canteen`(string)；字段约定以本文件为准，契约测试也依据本文件编写。

## 与课题能力的关系

本工具把项目已有的"菜单筛选"能力包装成可被调用的命令行工具：数据来源仍是 `index.html` 内的 `seed()` 演示数据，不新增后端、不新增依赖、不接外部系统。来源可说明：**本组自写，仅用 Node 内置模块**。

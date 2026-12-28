# 首次导入与新克隆复核

2026-12-28 · Windows · Git 2.52.0.windows.1

## 本地状态

| 工作目录 | Git 顶层 | 原件 | 本地规则 |
| --- | --- | --- | --- |
| 游戏仓根 | `AnimWar/` | D24 内 2,408 项及分项清单，共 2,409 个文件 | 本地 `core.autocrlf=false`，根 `* -text`。当前工作区对根 `.git/info/attributes` 写入返回拒绝访问 |
| 美术仓根 | `AnimWar/M8/` | 94 项及分项清单，共 95 个文件 | 本地 `core.autocrlf=false`，根和 `.git/info/attributes` 均设 `* -text` |

两个根分别初始化在 main。父仓按 `/M8/` 排除整个美术仓。目录物理嵌套，Git 不建立子模块或 gitlink，没有自动同步。没有提交、真实暂存项或远端。现有代码均为未跟踪状态。两仓尚无 Git 历史可供回滚，不能清理未跟踪文件。

## 为什么不能直接添加

`D24/game`、`D24/M71/A`、`D24/M71/game` 的原始属性文件设置 `text=auto eol=lf`，优先级高于根规则。本轮临时索引实测，按清单普通添加后有 48 个文件的 blob 不同，首个是 `D24/M71/A/art/audit.cjs`。只关 autocrlf 不够。不能为了修正导入而改写冻结资料。

内层忽略规则还会漏掉以下 5 项。普通可见 2,404 个文件。脚本仅对已核验且确实被忽略的这几项使用强制添加，禁止对整仓使用强制添加。

~~~text
D24/game/testp3.cjs
D24/M71/A/testp3.cjs
D24/M71/A/dist/shuangxi.html
D24/M71/game/testp3.cjs
D24/M71/game/dist/shuangxi.html
~~~

## 当前可用的复核命令

在游戏仓根运行。第二行包含 M8，单仓恢复时用第三行。不要同时启动两次大型索引核验。

~~~powershell
py -3 -I -B -X utf8 tools/m9_verify.py --with-m8
py -3 -I -B -X utf8 tools/m9_verify.py --with-m8 --index
py -3 -I -B -X utf8 tools/m9_verify.py --index
~~~

- 首先核对根清单自身摘要、两份来源说明、D24 与 M71 清单映射、原件字节。带 `--with-m8` 时还校验 M8 原件与顶层清单映射。原清单只管历史交接，后续新文件单列。
- 每个仓分别使用全新的临时索引和对象库。逐项核对路径集合、Git 类型和实际 blob 字节。未写真实索引或对象库。默认先按工作区规则演练，发生字节变化时在临时索引从头演练一次明确指定属性来源的导入。
- 本轮实测 Git 对空树的单次选项为 `--attr-source=4b825dc642cb6eb9a060e54bf8d69288fbee4904 -c core.autocrlf=false`，由 `git hash-object -t tree --stdin` 对空输入计算。仅用于本快照的首次导入，避免内层换行转换。所有普通路径和 5 个例外均用同样的选项，最终 2,409/2,409 逐字节一致。M8 普通导入 95/95 一致。选项不持久化，不能据此认定普通添加已安全。
- `--strict` 要求普通导入也一致。当前游戏仓预期会在提示 48 项后返回非零。首次正式导入仍需单独授权，并另纳入根目录三份交接文件、新建协作文档、配置、工具和本轮证据。不自动提交。

## 以后有写权限时

首次导入首选为游戏仓补充本地高优先级的 `* -text`。在游戏根确认 Git 顶层正确，若 `.git/info/attributes` 已有内容，先检查冲突，不能覆盖。以下只为文件不存在时的本地操作示例，不改真实暂存区。

~~~powershell
git rev-parse --show-toplevel
git config --local --get core.autocrlf
$path = Join-Path $PWD '.git/info/attributes'
if (-not (Test-Path -LiteralPath $path)) {
    New-Item -Path $path -ItemType File -Value "* -text`n" -ErrorAction Stop
}
git check-attr text -- D24/game/m6-actions.js D24/M71/A/art/audit.cjs D24/M71/game/m6-actions.js
py -3 -I -B -X utf8 tools/m9_verify.py --strict
~~~

三处 text 应为 unset，严格核验应为 0 差异。新克隆需在各自仓库重查本地配置和属性。先核实工作树散列，有差异保留现场与原件对比。不要直接批量重置、格式化或执行换行归一化。

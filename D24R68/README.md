# 归途 · 双溪河两岸 R6.8

打开 [river.html](dist/river.html) 可从普通章节开始。手动体验可用 [compare.html](dist/compare.html) 在 R6.5 和 R6.8 之间按 J 同局切换。[classic.html](dist/classic.html) 比较最早的 D24R 与 R6.8。切换时会重新初始化渲染，停在安全位置再切换。具体操作见[对照页说明](review/README.md)。

### 独立构建

源码归档需保留解压后的同级目录。使用 Windows 上的 Python 3.10+，在解压根下执行以下命令。构建不启动浏览器。不要把验证输出写回旧目录。

~~~powershell
py -3 -I -B -X utf8 D24R68/make.py --baseline
py -3 -I -B -X utf8 D24R68/make.py
py -3 -I -B -X utf8 D24R68/compare.py
~~~

- 普通页使用 D24TPS、D24W、D24R、D24R68 四层顺序叠加。另存的 D24R6 仅用于构建上一轮对照。构建器复核两份冻结单页，禁止直接修改 dist 下的文件。哈希见 [build.json](build.json)。
- 本版单独使用 d24.r68 存档与视角设置。对照页另用 d24.qr68。旧版存档无需迁移。要恢复原版，请打开对应目录的独立单页。
- 舒适档沿用横屏 54°、观察 5.20 m、瞄准 4.40 m、举枪 220 ms、放枪 240 ms、默认无视野缩放。长帧只限制构图缓动。鼠标角度、射线和世界时钟不经过这项缓动。镜臂提前避让树干，炉管只参与镜头净空检查。交互文字、细看状态、伏姿提示均不改变动作条件。
- 完整工作仓的测试须遵循根 AGENTS.md，浏览器、测试与子进程统一继承 Game Checker 的 environment()。只使用隔离的无头浏览器与页面虚拟输入。归档仅包含游戏构建和对照，验收报告、原始记录与检测器留在工作仓。

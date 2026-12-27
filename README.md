# Anim-War · 归途

P3.0.1「麦田靶场」是一款 Three.js 第三人称游戏。你扮演一名与部队失散的兔子士兵，在欧洲乡间搜寻物资、生火做饭、寻找过夜的地方。靶场可以练习手枪、步枪和狙击步枪。

[在线试玩 P3.0.1](https://yixuanqi.github.io/PhotoGallery/anim-war-p3/?v=3.0.1) · [下载原始 P3.0 单文件](Homebound-Rabbit-P3.0.html)

P3.0.1 使用居中的第三人称跟随镜头。开场准星对着 24 米靶，拖动画面转向，瞄准沿画面中心放大。按 F 回到射击线，按 G 返回乡村。离线试玩新版请按下方步骤构建。

## 从源码构建

在仓库根目录执行以下命令。构建只用 Python 3 标准库，不需要安装 npm 包、下载资源或启动后端。

```sh
python3 build3.py
```

Windows 可运行 `py -3 build3.py`。用浏览器打开生成的 `dist/index.html`。如果要使用固定的本地地址，可以运行 `python3 -m http.server 8000 --bind 127.0.0.1 --directory dist`，再访问 [本地游戏](http://127.0.0.1:8000/)。

构建会生成 `dist/index.html` 和供测试使用的 `testp3.cjs`。只需要分发前者。根目录的 P3.0 单文件用来对照原版，构建过程不会读取或修改它。开发时编辑源文件，重新构建后刷新浏览器。

存档保存在浏览器本地。切换浏览器、站点或本地文件路径，可能会看到不同的存档。

## 试玩操作

开场可直接射击正前方的 24 米靶。点击「十发挑战」后，按金色标记依次射击，打错目标计 0 环。点击「返回旅程」回到乡村。靶场练习不消耗旅程的时间和弹药。

| 按键 | 操作 |
| --- | --- |
| WASD / 鼠标拖动 | 移动 / 旋转镜头 |
| 1 / 2 / 3 | 手枪 / 步枪 / 狙击步枪 |
| 鼠标右键或 X / 左键或空格 | 瞄准 / 射击 |
| R / C | 换弹 / 蹲伏 |
| 瞄准时按住 Shift | 屏息 |
| F / G | 靶场归位 / 切换靶场与旅程 |
| V / E / I | 旅程中收放武器 / 互动 / 背包 |
| M / T | 乡间地图 / 时间与旅程 |

触屏上用左侧摇杆移动，拖动画面转动视角，点右侧按钮瞄准、射击或换弹。

## 校验与回归

测试使用 Node.js 内置模块。完成构建后可依次运行以下命令。

```sh
node p3-release.cjs dist/index.html
node p3test.cjs --fps=30
node p3test.cjs --mobile --legacy --fps=8
```

第一条命令检查构建产物与已记录的发布版本是否一致。当前应显示 `P3.0.1 OK`。省略文件参数时，校验根目录中保留的 P3.0 原版。

后两条命令使用构建生成的脚本，检查角色居中、兔耳与准星间距、瞄准缩放、命中点与屏幕中心射线的一致性、移动边界、触控、三种武器、命中与计分、换弹、存档隔离、农舍搜寻、烹饪、睡眠和冷启动。可用 `node p3test.cjs --source` 直接测试源码，或用 `node p3test.cjs --release` 测试原始单文件。

`--legacy` 载入 P2 存档样本。`--mobile` 模拟 390 × 844 视口和触控输入。`--fps` 指定逻辑模拟帧率。画面、音频和实际设备性能应在浏览器中另行验证。

## 工程入口

[build3.py](build3.py) 按 [sources.json](sources.json) 的依赖顺序拼接 29 个脚本，并把代码、样式和面板嵌入 [play.html](play.html)。脚本共享作用域。新增脚本时应在清单里把它放在依赖之后。

| 模块 | 主要文件 |
| --- | --- |
| 游戏启动与帧循环 | `travel3.js`、`controls3.js` |
| 兔兵、换装与动作 | `rabbit.js`、`closet3.js`、`pose3.js`、`gestures.js` |
| 乡村、农舍与昼夜 | `world.js`、`village.js`、`houses.js`、`room.js`、`daylight.js` |
| 生存、物资与交互 | `survival3.js`、`camps3.js`、`journey3.js`、`menus3.js` |
| 武器、靶场与音效 | `armory.js`、`marksman.js`、`rangeprops.js`、`shotfx.js`、`combat3.js` |
| 界面与样式 | `ui.html`、`panels.html`、`rangehud.html`、`closet.css`、`p2.css`、`rangehud.css` |

[three.js](three.js) 是随项目分发的 Three.js r128，采用 [MIT 许可](THREE-LICENSE.txt)。构建产物保留其许可声明。

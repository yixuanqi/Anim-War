# 归途 · 双溪河的第一夜　D2.3

**[在线试玩 · 晒谷院](https://yixuanqi.github.io/PhotoGallery/anim-war-d2/?v=D2.3)**　·　[开发与验证记录](D2.3-QA.md)　·　[工程恢复与复测](NEXT.md)　·　[战役设计](design/Anim-War-Campaign-Design-v0.3.md)

翻车后，你在断渠醒来。左臂的绷带已经湿透。最后听到的口令是「过河，到白石教堂」。

当前可玩范围从断渠到晒谷院外的横路。你可以先观察运输队，绕开他们，或者冒险靠近。过桥和教堂留待后续章节。独立存档使用 `animwar.shuangxi.v1`，不继承旧版武器或进度。

| 动作 | 键鼠 |
| --- | --- |
| 移动、跑、观察 | WASD、Shift、拖动鼠标或方向键 |
| 慢伏或起身、急卧、蹲 | Z、Q、C |
| 互动、翻窗、离开院区 | F |
| 等候、停止等候 | T。附近出现动静会停下，移动或再按 T 后继续 |
| 包扎、压迫、饮水、干粮 | B、R、Y、G |
| 家书与随身物品 | M |
| 瞄准、射击、收枪 | X 或右键、空格、V |

## 本地运行

直接打开 [game/dist/shuangxi.html](game/dist/shuangxi.html)，或者进入本目录后使用 Python 3 从源码重建。

```powershell
Set-Location game
py -3 -B -X utf8 buildsx.py
Get-FileHash -Algorithm SHA256 -LiteralPath dist/shuangxi.html
```

发布页 SHA-256 为 `3ae5ab864451cfcee5c8883fd2bea375ee326e6d5b556fb8a3591a4ec95bd8ea`。浏览器回归另需 Node.js、playwright-core 和 Chrome，录像需 FFmpeg。详见 [复测说明](NEXT.md)。

## 资料与版本

- [游戏源文件](game/) 保留 P3.5.3 编译入口。双溪河使用 buildsx.py、sx-*.js、sx.html 和 sx.css。game/README.md 介绍继承的原战役。
- [设计资料](design/) 包含 v0.3 手册、地图与点位图册。[验收目录](game/qa/sx/) 保留自动测试、数值结果、动作录像及独立试玩记录。
- [试玩记录](game/qa/sx/plays/) 按会话存放。按键记录可直接重放，每个会话的截图打包为 frames.zip，解压到所在目录即可按编号查阅。A、B、C 为独立自由局，A2、B2、C2 为输入重放，OBS 为追加的指定观察。D23-blind.html 保留初次试玩用的旧构建。
- 此次发布只整理了路径、测试依赖默认值、文字说明和证据存放方式。保留了离线验收时的原记录，发布文件清单见 [MANIFEST.sha256](MANIFEST.sha256)。

## 在线对照

[原战役 P3.5.3](https://yixuanqi.github.io/PhotoGallery/anim-war-p3/?v=3.5.3)　·　[北坡封锁线 L10](https://yixuanqi.github.io/PhotoGallery/anim-war-p4/?v=4.1-D1.5-L10)

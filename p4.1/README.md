# 归途 · 北坡封锁线 P4.1-D1.5-L10

[开始演练](https://yixuanqi.github.io/PhotoGallery/anim-war-p4/?v=4.1-D1.5-L10) · [负伤且临近换岗](https://yixuanqi.github.io/PhotoGallery/anim-war-p4/?v=4.1-D1.5-L10&hp=34&shift=1) · [上一版 P4.1-C](https://yixuanqi.github.io/PhotoGallery/anim-war-p4/4.1-c/) · [P3.5.3 正式旅程](https://yixuanqi.github.io/PhotoGallery/anim-war-p3/?v=3.5.3)

你是掉队的兔兵。穿过北坡后，西侧蓝白旗可以直接接应。北院还有一名受伤的通信员。如果你愿意给他一卷绷带，他能联系东侧接应，告诉你上次看见巡逻兵的位置。你仍然可以走西侧。

北坡是独立白盒关卡。抵达接应区后结算，演练不写入正式战役存档。默认 C 完整火力、72 生命，按 Enter 开始。A 用于熟悉地形，B 可观察换岗。还可以切到 34 生命开局，或让守卫提前 26 秒进入值勤周期。红旗反映守军调防，地图上的旧目击只代表当时的情况。

## 操作

| 动作 | 键鼠 |
| --- | --- |
| 移动、跑步、蹲起 | WASD、Shift、C |
| 转动视角 | 鼠标或方向键 |
| 自救、救通信员 | B、靠近后按 F |
| 地图与暂停、背包 | M、I |
| 换枪、换弹、收枪 | 1 / 2 / 3、R、V |
| 瞄准、射击 | 右键或 X、左键或空格 |
| 临时操作界面 | 按住 Alt |

手机建议横屏，左侧摇杆推到底奔跑。包扎时可以蹲着转头观察。救助耗时 2.25 秒，移动、受击、再次按 F 或按 Esc 可取消，取消会保留绷带。生命、健康和体力各自独立，健康会影响生命上限。

## 构建与测试

直接打开 `dist/index.html` 即可离线玩。也可以在本目录运行以下命令。构建使用 Python 3 标准库，回归另需 Node.js，建议 20 或更高版本。

```sh
python -B -X utf8 build3.py
python -B -X utf8 check-release.py
```

`sources.json` 指定脚本顺序，`build3.py` 把脚本、Three.js、界面和样式打入单页。完整发布记录、复测命令与已知问题见 [QA-L10.md](QA-L10.md)。旧验收页面 `Anim-War-P4.1-QA.html` 仅适用于 C 版。两个历史单页位于 `baseline/`，仓库根目录仍是 P3.5.3。

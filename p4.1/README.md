# 归途 · 北坡封锁线 P4.1-C

独立白盒。原工程来自 yixuanqi/Anim-War 的 P3.5.3。保留了 Three.js 第三人称镜头、兔兵、狼兵、武器、移动和体征。此分支只构造北坡，演练到旗即停，不推进战役，不写战役存档。工程包里的 baseline/P3.5.3.html 是未经修改的旧版。

## 试玩

直接用支持 WebGL 的桌面浏览器打开 dist/index.html。菜单可切换 A 地形、B 换岗、C 火力、72 或 34 生命和出发时间。默认 C、72 生命、正常出发。交接前出发将岗哨时钟前移 26 秒。可选查询参数为 ?mode=C&hp=34&shift=1。游戏内 P3.5.3 按钮连接到原博客，离线时打开 baseline 中的文件。

穿过栅线后抵达蓝白旗 4 米内。WASD 移动，Shift 跑，C 切换蹲姿，鼠标转向，左右键射击和瞄准，X 切换瞄准，1/2/3 换枪，R 换弹，V 收枪，I 背包，B 包扎，E 拾取，Alt 释放鼠标，M 看地图并暂停。结算可重试或切版本，刷新清空演练记录。移动端用触屏按钮和摇杆，摇杆推到底奔跑。

## 结构

- build3.py、sources.json、play.html 按固定顺序内联 Three.js r128、样式、面板和游戏脚本，输出单文件和构建摘要。第三方授权见 THREE-LICENSE.txt。
- land41.js 定义米制地形、道路、节点和掩体。图册纵坐标减 200 得到世界 Z，北为负 Z。north35.js 生成场景和涵洞。
- guards41.js 定义岗位、原地守角、调防及机枪节奏。patrol31.js 保存线索并处理导航。awareness353.js 检查视线，field31.js 同步骨骼、枪口、射线及伤害。
- ridge41.js、ridge41.css、ridge41.html 负责版本选择、暂停、地图、结算和最近记录。travel3.js 驱动模拟，journey3.js 处理包扎镜头。旧战役依赖保留在源文件中，未把完结剧情接进演练。
- 为保持第一轮对照，轻机枪使用现有持枪动作和枪模，职能、射界、点射和换弹单独实现。A 沿用原普通敌人的交战逻辑，仍共用本关岗点和时间表。B 加入岗位、传信和调防。C 增加观察哨和西侧搜查手并让正面哨位使用机枪。C0 为测试专用，保留六人且正面仍用步枪。C0 文件名沿用 ridge-six-rifles，观察哨不射击。

## 复现

从解压目录运行。开发环境为 Windows、Python 3.13.9 和 Node 24.15.0，不需要安装 npm 包。非 Windows 系统可将 py -3 替换为 python3。

```powershell
py -3 -B build3.py
py -3 -B verify41.py
node ridge-keys.cjs
```

第一条重建 dist 和测试所需的 testp3.cjs。第二条对最终 HTML 执行几何、远射、四档帧率夹具和 410 次路线模拟，RIDGE_WORKERS 环境变量可调整默认的 8 个并行线程。第三条按记录的按键另跑 18 次。脚本会重写 qa/41 下对应的 JSON。若要保留原始测量，先复制一份再运行。

```powershell
node ridge-matrix.cjs --release --modes=C --workers=4
node ridge-matrix.cjs --release --modes=C --plan=left --workers=4
```

首条会将综合矩阵文件覆盖为 C 单版，完整结果由 verify41.py 重新生成。所有路线测试走游戏主循环和真实碰撞，Node 环境对显示、音频、输入容器与帧调度做替代，不能据此推断设备渲染帧率。实际 Chrome WebGL 试玩情况及剩余问题见 Anim-War-P4.1-QA.html。

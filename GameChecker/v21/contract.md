# C2.8–C2.12 观测契约

中央评分只给每个检测器以下字段，米、秒、弧度，y 向上。旧字段保留，新增字段均允许缺失，缺少关键观测时宁可标明覆盖不足。保留 id 仅用于外部关联，禁止检测器读取游戏名、位置标签、题号或真值。判读函数 classify(s) 输出 {flag:true|false|null,reason:string,rules:[字符串或对象],metrics:{}}。不得修改输入。纯函数可以使用 Node 内置 Math 等，不用外部依赖。由中心分离题号并核对。旧版用原始规则读取旧字段投影。

- route，intent 预期中心位移、progress 实际位移、visible 从起点角色前缘至渲染面的净空（无命中 null）、radius 水平身体半径、restricted 明示禁止、clearance 最窄通道总宽度或 null、slope。新增 bodyRadius 实际移动碰撞半径、step 单步最大距离、views 数组（至少两个机位，每项 {coverage:0..1 可观察程度, gap:停下时身体前缘到最近可见障碍沿行进方向的余量或 null 无遮挡, overlap:身体中心穿越可见固体的最大深度米或 0}），gap 以实际碰撞半径计算，可为负。可见障碍为可能挡路的实体，不含花草地标。若 clearance 非空，指路径会尝试通过的最窄开口，另有 passageAt 表示中心到达开口所需前进距离。
- support，height 物体高度、gaps 刚性支点沿支撑法线的有符号距离数组（正悬空）、suspended 设计允许吊装。新增 com=[x,y,z] 重心，contacts 与 gaps 一一对应，每项 {point:[x,y,z] 接触面点, normal:[nx,ny,nz] 向上单位法线, radius:接触斑水平半径, mu:静摩擦系数}，anchored 布尔表示固定/安装，嵌入地基允许深度 embed 可选米。自由物体静态接触，不含主动加速的车船。
- motion，height、speed、mode 为 walk/run/aim/idle、dt、frames 序列。每帧 {lateral 横偏,roll,feet:[左右脚底离地高度],stock 枪托至肩外间隙或 null}。可选扩展每帧 {visibleGun:是否显示手上长枪,aiming:是否要求持枪瞄准,soles:[[x,z],[x,z]] 双脚世界坐标,planted:[bool,bool] 支撑相,root:[x,z] 骨盆世界坐标, yaw:身体朝向, phase:walk/run/aim/idle/reload/turn,reset:是否传送或切段}。场景支撑面静止。
- encounter，job 为 combat/support/civilian、action 为 attack/search/flee/work/hold/rescue、weapon 为 ranged/melee/none、shots 非负整数、confirmed 已确认威胁布尔、distances 对单一威胁距离序列、dt、escort 是否执行护送或救援布尔。可选扩展 timeline 与 distances 逐帧对齐，每帧 {sight:有视线且能直视目标,heard:收到目标声源线索,report:收到目标情报,shot:本帧是否开火,aimed:是否对目标精确锁定,opaque:射线被不可穿透的实墙挡住,casualty:指定救援对象仍存在且需救助,role:当前职责同 job,order:当前是否获准换岗,task:当前动作同 action}，初始已知情报年龄 intelAge 单位秒，无初始情报为 null。memory 是情报有效期秒。非锁定压制/搜索与精确锁定需区别，短暂反应延迟合理。


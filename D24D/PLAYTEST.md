# 断桥前后 · 独立存档试玩

目标为过河，到白石教堂。独立 Agent 仅依据画面和操作说明，使用隔离浏览器的正常章存档，无地图、时刻、推荐路线或剧情提示。每次操作之间浏览器时钟暂停。限定约 20–24 个观察停点。四次使用了指定起点，不能算无提示开局样本。也没有真人参与。

## 修订候选 195f25ad

- [GuestC](evidence/blind/GuestC/keys.txt) 19:06，从南岸观望。[000](evidence/blind/GuestC/000.jpg) 看见守兵，本就打算走浅滩，牌子在画面右侧，误以为入口在东边。[004–006](evidence/blind/GuestC/006.jpg) 看到桥晃和落木。沿岸走到停渡口再折返，[018](evidence/blind/GuestC/018.jpg) 看清布桩和箭头。涉水耗尽体力，贴桩后侧移上岸。[023](evidence/blind/GuestC/023.jpg) 19:53 活着到北岸柳滩，看到教堂路牌，达到观察上限，未到教堂。该局没有因桥损改变选择。之后仅将快捷页岸边存档视角向右微调，正常章未改。实测 [760 像素画面](evidence/bridge/preview/shore.jpg) 可见浅滩箭头。
- [GuestD](evidence/blind/GuestD/keys.txt) 19:07，从桥面出发，起初准备趁守兵背身伏地慢行。[002](evidence/blind/GuestD/002.jpg) 看到木屑和裂桥预警，改为起身前冲。[003](evidence/blind/GuestD/003.jpg) 上岸，[004](evidence/blind/GuestD/004.jpg) 知道身后落板。桥头木箱与墙之间看似能通，绕行时中枪，在岗亭后包扎。[014](evidence/blind/GuestD/014.jpg) 19:25 到教堂，41 生命、4 发。预警改变的是移动节奏。木箱间隙仍易误判。

## 首版 faf51332 及复测

- [GuestA](evidence/blind/GuestA/keys.txt) 从断后南口读档，检查布结后自选涉水。[009](evidence/blind/GuestA/009.jpg) 和 [010](evidence/blind/GuestA/010.jpg) 岸坡几乎挡满视野，靠转弯提示脱离，19:29 到教堂。修订在两侧弯道维持低机位和宽视角。按原输入复测 [009](evidence/blind/seen02/GuestA-009.jpg) 和 [010](evidence/blind/seen02/GuestA-010.jpg)，能看清角色、浅水与布桩。
- [GuestB](evidence/blind/GuestB/keys.txt) 从桥面读档，看到裂板后向前冲，19:15 到教堂。[002](evidence/blind/GuestB/002.jpg) 两次显示同一句，[003](evidence/blind/GuestB/003.jpg) 上岸后仍提示下水，误以为要再过一次河。修订版合并重复警告，[上岸后](evidence/blind/seen02/GuestB-003.jpg) 改为确认已到北岸。两个输入的首次与修订回放均在相同模拟步抵达，生命同为 52。参见 [首版](evidence/blind/seen01/summary.json) 与 [修订版](evidence/blind/seen02/summary.json)。

**判读**　晚到者原来的上层路线确实走不通。涉水和绕行各有代价。首版与修订版都有人在桥上主动加速。尚无证据表明有多少人会自主转走东桥，或有多少自由开局玩家会留到交战。后续新增撤离队时应先检查入口辨认、让行和可退空间。

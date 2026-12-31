export const c1={
  id:'c1', title:'双溪河的第一夜', place:'白石教堂', entry:'fork',
  prompt:s=>s.known.includes('roster')?'三个名字划掉了。签收的地方却一个字也没有。':
    '从门侧的窗口能看见交接簿。后巷传来车轮声，岔路上的收信旗还没收。',
  actions:[
    {id:'readRoster',label:'核对接收联，抄下三行名字',minutes:1,known:'roster',proof:'roster',
      line:'十七，阿穗。十八，小槐。十九，老柏。墨水印到了下一页。'},
    {id:'fold',label:'沿旧折痕把家书折回去',minutes:1,known:'fold',
      line:'纸背透出三个反着的铅字。“请回话”。两截弧形泥印，正落在手心。'},
    {id:'alley',label:'跟着蓝布角走进后巷',minutes:10,next:'c2',entry:'laundry',
      line:'蓝布被钉子勾住了。往前走，脚印有深有浅。'},
    {id:'post',label:'沿旧邮路去收信点报信',minutes:25,next:'c2',entry:'postal',
      effect(s){if(s.proof.includes('roster'))s.known.push('receipt')},
      line:s=>s.known.includes('receipt')?'“三个人。我把这三行都抄一份。”收信人递还了纸。':'“我能记下你来过。其他人的事，还得去北村问。”'}
  ]
};

export const c2={
  id:'c2',title:'消失的伤员',place:'北村洗衣房',
  prompt(s){
    const atRelay=s.world.aid==='relay';
    const path=s.entry==='laundry'?'后门还挂着剪断的蓝布角。':s.known.includes('receipt')?
      '收信人核过抄件，指向洗衣房后门。':'你从邮路折进洗衣房，只带回自己的口信。';
    const sign=atRelay?'屋里空了。墙上贴着交接条，沿拖痕能追到换手点。':
      '阿禾正把毯角掖进担架。小槐还在等人抬。';
    return path+sign+(s.bag.spared&&!s.bag.roll?'你摸到了留过纱布的空口袋。':'')+'门口的车辙往另一头去。';
  },
  actions:[
    {id:'echo',label:'在洗衣房停步，听完那阵敲击',minutes:1,known:'echo',
      line:'两下挨得很近。隔了一会儿，第三下。翻车前，轮轴也这样响过。'},
    {id:'carry',label:s=>s.world.aid==='relay'?'循拖痕去换手点，接抬小槐':'接过担架，陪阿禾送小槐',minutes:75,next:'c3',entry:'stretcher',
      effect(s){s.people.xiaohuai='kiln';s.known.push('kiln')},
      line:'到了旧窑，小槐的手才从担架杆上松开。再回头已经看不见车印。'},
    {id:'trace',label:'沿车辙去找老柏的下落',minutes:45,next:'c3',entry:'tracks',
      effect(s){s.people.laobai='message';s.known.push('message')},
      line:'老柏留过话。纸角写的是当时走的路，没说人现在在哪儿。'}
  ]
};

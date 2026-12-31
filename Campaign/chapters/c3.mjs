export const c3={
  id:'c3',title:'封锁区',place:'北村旧窑',
  prompt:s=>(s.entry==='stretcher'?'小槐在窑里睡着了。':'你把老柏留的话读给接应员听。')+
    (s.hero.energy<30?'腿已经发软。':'')+'电台只能开一会儿，巡逻队已经上了田埂。',
  actions:[
    {id:'watch',label:'用电台的报时核对怀表',minutes:1,known:'watch',line:'报时已经换过一轮。秒针还在原处，十四点五十。'},
    {id:'radio',label:'冒险开机，把能确认的人名报出去',minutes:40,next:'c4',entry:'signal',
      effect(s){s.world.contact=true;s.known.push('answer')},
      line:s=>s.people.xiaohuai==='kiln'?'“小槐到了旧窑。收到，我再念一遍。”':'“老柏留过话。收到。还没有见着人。”'},
    {id:'dark',label:'收起天线，沿背光的田埂带路',minutes:70,next:'c4',entry:'unlit',
      line:'把袖口的扣子也包上。队伍从麦茬中间穿过去，没人喊名字。'}
  ]
};

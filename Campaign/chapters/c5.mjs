export const c5={
  id:'c5',title:'归途',place:'松湾接应站',
  prompt:s=>s.known.includes('aligned')?'信纸压在表下。还可以把它收好，去赶回家的车。':
    (s.world.escort?'担架已经交到接应员手里。':'值班员把听筒放回去。')+
    '“三连一排，阿穗。”这次，你自己签了字。厨房那碗汤还热着。',
  actions:[
    {id:'home',label:'赶上回家的车',minutes:1,end:()=>'home'},
    {id:'stay',label:'留在接应站，等下一班人',minutes:1,end:s=>s.world.contact?'reply':'vigil'},
    {id:'align',label:'照着敲击的间隔，把怀表压在折痕上',minutes:1,known:'aligned',
      when:s=>['fold','echo','watch'].every(k=>s.known.includes(k)),
      line:'第三声响起的时候，纸上的轮印合在了一起。'},
    {id:'turn',label:'留下来，把家书翻到没写完的那面',minutes:1,when:s=>s.known.includes('aligned'),end:()=>'truth'}
  ]
};

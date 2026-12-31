export const c4={
  id:'c4',title:'北坡',place:'林门外',
  prompt:s=>(s.world.contact?'接应员回过话，随后山脊上的线路断了。':'林门后面始终没有回话。')+
    '涵洞里有人挪担架。山脊上还立着最后一根线杆。',
  actions:[
    {id:'culvert',label:'走涵洞接应伤员',minutes:65,next:'c5',entry:'shelter',
      effect(s){s.world.escort=true;s.known.push('escort')},
      line:'手背擦破了也没人松开。出了涵洞，前面的人把一盏灯举过头顶。'},
    {id:'ridge',label:'绕上山脊接通联络线',minutes:35,next:'c5',entry:'line',
      effect(s){s.world.contact=true;if(!s.known.includes('answer'))s.known.push('answer')},
      line:'“这里是松湾。”电话里有人一遍遍叫着三连一排。'}
  ]
};

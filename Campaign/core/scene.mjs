import {getAction,getChapter} from './campaign.mjs';

// Projection only. A cut, skip, replay or reload never re-applies a choice.
export function scene(s){
  const chapter=getChapter(s.chapter),a=getAction(s.history.at(-1));
  const value=text=>typeof text==='function'?text(s):text;
  if(!s.ending)return {name:chapter.title,place:chapter.place,prompt:chapter.prompt(s),
    lines:a?[value(a.line),chapter.prompt(s)]:[chapter.prompt(s)]};
  const remembered=s.people.xiaohuai==='kiln'?'他还记得担架杆压在掌心时，小槐攥住他袖口的力气。':'老柏那张纸夹在信里，边角已经磨圆了。';
  switch(s.ending){
    case 'home':return {name:'麦熟了',place:'家里的饭桌',lines:[
      '停战后，麦收那天。'+remembered,'敲了两下，第三下还没落，门从里面开了。',
      '“妈，我回来了。”　“听见啦。腾只手，接碗。”','一家人把方桌往外挪，给他添了个座。汤里是切得很大的胡萝卜。',
      '母亲把信纸铺平。“还有半面呢。”','“这半面我说给你听。”']};
    case 'reply':return {name:'有人应答',place:'松湾接应站',lines:[
      remembered,'“松湾，册子还有空吗？”','阿穗按住话筒。“有。慢慢报，我一行写一个。”']};
    case 'vigil':return {name:'灯下守夜',place:'松湾接应站',lines:[
      '值班员拎起最后两盏马灯。“熄灯吗？”','“留我这盏。”','阿穗把空椅转向门口，给下一班人留着。']};
    case 'truth':return {name:'纸的背面',place:'断渠',lines:[
      (s.world.contact?'听筒里传来一口吸气声。':'衣袖擦过木栅。')+
        (s.people.xiaohuai==='kiln'?'他松开手，等另一双手接住。':'他用指腹顺着弧线走。'),
      '断渠里，车轴响到第三下。','表停在十四点五十。他的手还按在那半封信上。',
      '堤上有人问“底下看过了吗？”','阿穗想说“在”。','纸角最后一次抬起，又落下。']};
    default:throw Error('未知终幕');
  }
}

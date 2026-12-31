import {fixture} from './entry.mjs';
import {act,validate,newCampaign} from './campaign.mjs';

// An isolated map can only start at a reachable entry. No setters for a
// chapter id, plot flags, hidden actions or endings.
export function chapterEntry({chapter,runId,commands=[],profile='early'}){
  const origin=fixture(runId);
  switch(profile){
    case 'early':break;
    case 'ford':
      origin.tick=4665;origin.wet=true;origin.dryAt=5360;
      origin.hero.energy=25;origin.hero.cold=.68;origin.bag.water=0;
      origin.journey=[{by:'ford',to:'north',tick:3573}];break;
    case 'late':
      origin.tick=75600;origin.bridge='broken';
      origin.journey=[{by:'stone',to:'north',tick:74300}];
      origin.hero.hp=11;origin.hero.ammo=0;origin.bag.roll=origin.bag.water=0;
      origin.bag.spared=true;origin.notes=['给绒生的毯子边留了一卷纱布。'];break;
    default:throw Error('Unknown fixture profile');
  }
  let s=newCampaign({mode:'fixture',runId,origin});
  for(const id of commands){
    if(s.chapter===chapter)throw Error('Prefix continued past entry');
    s=act(s,id);
  }
  if(s.chapter!==chapter||s.ending!==null)throw Error('Unreachable chapter entry');
  validate(s);
  return s;
}

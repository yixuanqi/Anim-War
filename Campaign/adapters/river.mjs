import {newCampaign} from '../core/campaign.mjs';
import {bagFlags,requireState} from '../core/entry.mjs';

// Called only after F at the fork in the chapter world. Never search other saves.
export function fromRiver(d,entrance) {
  const p=d.player,w=d.river,b=d.bag;
  requireState(entrance==='chapter'&&d.ver===24&&d.trial==='D'&&w?.side==='north'&&
    Number.isSafeInteger(w.finish)&&w.finish>0&&w.finish<=d.tick&&p.layer==='land'&&
    Math.hypot(p.x-2,p.z+74)<6&&d.time===940+d.tick/90,'finish24');
  const origin={
    runId:d.run24,mode:'play',source:'river',tick:d.tick,bridge:w.phase,wet:w.wet,
    dryAt:w.wet?w.lastWet+(b.coat?450:1540):0,
    hero:Object.fromEntries(['hp','max','energy','ammo','health','cold','pain','bleed','bound','stance'].map(k=>[k,p[k]])),
    bag:{water:b.water,roll:b.roll,...Object.fromEntries(bagFlags.map(k=>[k,b[k]??false]))},
    journey:w.journey.map(({by,to,tick})=>({by,to,tick})),notes:[...d.story],
    valley:{truck:d.truck.phase,door:d.door.phase,bed:d.haul.bed,delivered:d.haul.delivered,
      shifts:d.camp7.shifts,column:d.column71.phase,closedAt:w.closedAt,
      units:d.units.map(({id,hp,gone,riding})=>({id,hp,gone:!!gone,riding:!!riding}))}
  };
  return newCampaign({mode:'play',runId:d.run24,origin});
}

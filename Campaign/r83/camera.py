"""Apply free-orbit clearance only to the staged river sources."""
from pathlib import Path


def apply(game):
    file = game / 'tps-camera.js'
    source = file.read_text(encoding='utf8')
    begin = ' const end=anchor.clone().addScaledVector(dir,-r.arm).addScaledVector(side,r.side);'
    if source.count(begin) != 1:
        raise ValueError('Unexpected river camera pivot')
    helper = Path(__file__).with_suffix('.js').read_text(encoding='utf8')
    update = """ if(!intro){
  const angle=pitch+orbitLift83(r,anchor,yaw,pitch,p,blendTime);
  dir.set(sin(yaw)*cos(angle),-sin(angle),cos(yaw)*cos(angle))
 }
"""
    solve = ' const {eye,h}=r6Resolve(r,anchor,end,dt,fov,p,side);'
    if source.count(solve) != 1:
        raise ValueError('Unexpected camera collision pass')
    framing = ' if(!intro)reframe83(r,eye,anchor,fov,yaw,pitch,dir,p);'
    source = source.replace(solve, solve + '\n' + framing)
    file.write_bytes((source.replace(begin, update + begin) + '\n' + helper + '\n').encode())

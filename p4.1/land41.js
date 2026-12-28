// P4.1 | North ridge only. The atlas northing converts to local Z by subtracting
// 200 once. Geometry, trial traces and the map share native world coordinates.
const ridgeCoords41=rows=>rows.map(([x,n,...other])=>[x,n-200,...other]);
const ridgeRoads41={
 road:ridgeCoords41([[-3,174],[0,154],[0,139],[10,128],[10,106],[21,93],[21,77],[9,61],[-10,54],[-34,29]]),
 west:ridgeCoords41([[-3,174],[-12,176],[-31,173],[-51,171],[-62,146],[-53,118],[-53,100],[-40,90],[-36,76],[-49,54],[-34,29]]),
 drain:ridgeCoords41([[-3,174],[10,173],[25,174],[44,166],[59,141],[59,119],[59,97],[73,89],[72,67],[48,54],[26,51],[-5,39],[-34,29]])
};
const ridgeLinks41=[
 [[-62,146],[-45,150],[-24,162],[0,154],[30,154],[44,166]],
 [[-40,90],[-14,80],[7,86],[21,77],[42,81],[54,89],[55,97],[59,99]],
 [[-14,80],[-14,69],[-10,54]], [[-36,76],[-44,71],[-59,72],[-64,90],[-66,101],[-53,100]],
 [[26,51],[35,61],[42,81]], [[-34,29],[-34,22],[-10,17],[19,15],[37,22],[48,54]]
].map(ridgeCoords41);
// X, atlas northing, width, depth. Keep the two road cuts and dry shelf clear.
const ridgeBlock41=ridgeCoords41([
 [12.5,122,3,6],[16,94,3,3],[-43,160,10,5],[-21,168,11,4],[12,165,9,6],
 [38,148,9,6],[-5,148,6,4],[-72,137,12,7],[-42,138,14,8],[-25,131,13,6],
 [25,138,12,7],[0,124,9,8],[27,118,10,11],[-63,119,8,7],[-40,114,8,6],
 [-13,111,7,8],[40,121,11,6],[71,124,10,10],[6,96,7,7],[34,92,10,6],
 [-52,84,12,5],[-20,94,10,8],[49,95,6,10],[57,83,13,4],[52,67,5,7],
 [-28,64,9,7],[7,73,10,5],[-55,38,11,7],[31,40,14,7],[-3,30,13,5],[-25,120,3,11],[19,42,3,7],[-5,71,13,6],[-5.6,58.55,2.4,.65,'lineStock']
]);
const ridgeBags41=ridgeCoords41([
 [-31,150,8,1],[7,150,7,1],[15.4,134,7,1],[14,112,5,1],[-62,129,6,1],[-40,101,8,1],
 [53,123,6,1],[59,94,5,1],[31,71,7,1],[-7,170,5,1]
]);
const ridgeFence41=[[-99,-55],[-51,8],[13,57],[61,99]];
const waterBed41=2.45;
// Keep the cobbles and sandbags on level benches. Let steep pine slopes frame
// the flanks, a saddle hide the end zone, and a dry lip cover the culvert exit.
function land41(x,z){
 const n=z+200,gate=sm(30,14,Math.abs(x-9))*sm(60,41,Math.abs(n-112));
 let h=4+.19*sin(x*.125+.05*n)+.16*cos(.144*n-.04*x);
 h+=4.55*wave(x,n,-31,145,16,21)+2.2*wave(x,n,-69,121,12,27)
    +3.3*wave(x,n,36,137,15,27)+2.9*wave(x,n,-51,84,20,17)
    +2.4*wave(x,n,35,85,13,14)+2.75*wave(x,n,-24,73,16,12)
    +2.65*wave(x,n,-4,175,29,12)+1.4*wave(x,n,12,163,30,14)
    +1.35*wave(x,n,-53,158,17,14);
 h=mix(h,4.25,gate);
 h+=3.87*sm(65,44,n)+.09*sin(.16*n)*sin(.19*x);
 const canal=sm(10,2.1,Math.abs(x-59))*sm(24,14,Math.abs(n-109));
 h=mix(h,waterBed41,canal);
 h+=sm(78,96,Math.abs(x))*(7.5+2.4*cos(n*.114))+sm(16,-5,n)*8+sm(179,197,n)*10;
 // Sandbag rests are graded across their depth so a crouched torso stays covered.
 const level=(a,b,half,r)=>sm(half+2,half,Math.abs(x-a))*sm(r+3,r,Math.abs(n-b));
 h=mix(h,6.29,level(-7,170,3,2.4));
 h=mix(h,4.4,level(16,134,4,2.4));
 h=mix(h,3.24,level(53,123,3.2,2.5));
 return h
}

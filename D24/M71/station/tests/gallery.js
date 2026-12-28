let photo=0;
window.nextPhoto=function(){
 const i=photo++;
 const press=()=>{inputSX('KeyF');inputSX('KeyF',false)}, advance=n=>{while(n-->0)stepSX()};
 if(i===0){document.title='SNAPawintro';return}
 if(i<=10){sxPanel.hidden=true;medCam=Math.floor((i-1)/2);sx.med.on=!!(i%2);dynamicSX(sx);sxRender(.02);document.title='SNAP'+(sx.med.on?'wmB':'wmA')+medCam;return}
 if(i===11){sx.med.on=true;medNew(true)}
 sxPage='';
 if(i===12){press();advance(31)}
 if(i===13)medGo(1);
 if(i===14){press();advance(25)}
 if(i===15){press();advance(29)}
 if(i===16){advance(55);medGo(2)}
 if(i===17)medGo(3);
 if(i===18)medGo(4);
 if(i===19){document.title='END';return}
 sxRender(.033);sxPage='still';document.title='SNAPwm'+i
};setTimeout(window.nextPhoto,240)

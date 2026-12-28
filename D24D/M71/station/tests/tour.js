let frameNum=0;
window.nextPhoto=function(){
 let n=frameNum++;
 const draw=()=>sxRender(.03);
 const key=(code,down=true)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,cancelable:true,bubbles:true}));
 const fire=code=>{key(code);key(code,false)};
 const seek=k=>{while(k-->0)stepSX()};
 if(n===0){document.title='SNAPhand0';return}
 if(n===1){sxPanel.querySelector('button[data-page="visit"]').click()}
 sxPage='';
 if(n===2){fire('KeyF');seek(30);key('KeyW');seek(40);key('KeyW',false)}
 if(n===3){key('KeyW');seek(21);key('KeyW',false);fire('KeyF');seek(27)}
 if(n===4){fire('KeyF');seek(44)}
 if(n===5){document.querySelector('[data-stop="2"]').click();fire('KeyF');seek(4)}
 if(n===6){document.querySelector('#apMenu').click();document.title='END '+sxPage;return}
 draw();sxPage='still';document.title='SNAPhand'+n
};setTimeout(window.nextPhoto,140)

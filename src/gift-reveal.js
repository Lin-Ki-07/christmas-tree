import { createSnowGlobe } from './snow-globe.js';
import { createPopupCard } from './postcard.js';

export function createGiftReveal(isCovered) {
  const keepsakes=document.createElement('div');
  keepsakes.className='reveal-keepsakes';
  keepsakes.hidden=true;
  keepsakes.innerHTML='<button type="button" class="snow-globe" aria-label="摇一摇水晶球"><canvas></canvas></button>';
  const card=createPopupCard({inline:true});
  card.popup.classList.add('reveal-card');
  card.popup.setAttribute('aria-label','圣诞贺卡');
  keepsakes.append(card.popup);
  document.body.append(keepsakes);
  const button=keepsakes.querySelector('.snow-globe');
  const canvas=button.querySelector('canvas');
  let globe, drag, dragged=false;
  button.onclick=event=>{
    if(!dragged||event.detail===0)globe?.shake();
    dragged=false;
  };
  button.onpointerdown=event=>{
    if(!event.isPrimary||event.button!==0)return;
    dragged=false;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,time:event.timeStamp};
    button.setPointerCapture(event.pointerId);
  };
  button.onpointermove=event=>{
    if(!drag||drag.id!==event.pointerId)return;
    const dx=event.clientX-drag.x, dy=event.clientY-drag.y;
    const distance=Math.hypot(dx,dy);
    if(distance<3)return;
    dragged=true;
    const seconds=Math.max(.008,(event.timeStamp-drag.time)*.001);
    const size=button.clientWidth;
    globe?.move(dx/size,dy/size,seconds);
    drag.x=event.clientX;
    drag.y=event.clientY;
    drag.time=event.timeStamp;
  };
  button.onlostpointercapture=()=>{
    drag=undefined;
    globe?.release();
  };
  function hide(){
    keepsakes.hidden=true;
    globe?.hide();
    drag=undefined;
    dragged=false;
  }
  addEventListener('pagehide',hide);
  addEventListener('keydown',event=>{
    if(event.key==='Escape'&&!keepsakes.hidden&&!isCovered())hide();
  });
  return {
    show(message){
      card.setMessage({message});
      card.setOpen(false);
      card.popup.hidden=false;
      keepsakes.hidden=false;
      try{
        globe??=createSnowGlobe(canvas);
        globe.show();
      }catch(error){
        button.hidden=true;
        console.warn('Snow globe rendering failed',error);
      }
    },
    hide
  };
}

export function createGiftReveal(openCard) {
  const keepsakes=document.createElement('div');
  keepsakes.className='reveal-keepsakes';
  keepsakes.hidden=true;
  keepsakes.innerHTML='<button type="button" class="snow-globe" aria-label="摇一摇水晶球"><canvas width="250" height="250"></canvas></button><button type="button" class="reveal-card" aria-label="打开立体贺卡">✉</button>';
  document.body.append(keepsakes);
  const globe=keepsakes.querySelector('.snow-globe');
  const context=globe.querySelector('canvas').getContext('2d');
  let wish,frame,snow=[];
  function paint() {
    context.clearRect(0,0,250,250);
    context.fillStyle = '#c8e4e8';
    context.beginPath();
    context.ellipse(125,208,103,30,0,0,Math.PI*2);
    context.fill();
    for(const [y,width] of [[54,38],[81,58],[116,79]]){
      context.fillStyle = '#21675c';
      context.beginPath();
      context.moveTo(125,y);
      context.lineTo(125-width,y+70);
      context.lineTo(125+width,y+70);
      context.fill();
    }
    context.fillStyle = '#ffe3a2';
    context.font = '28px serif';
    context.fillText('★',112,59);
    context.fillStyle = '#f4fbff';
    for(const flake of snow){
      flake.x += flake.dx;
      flake.y += flake.dy;
      flake.dx *= .99;
      if(flake.y>217)continue;
      context.beginPath();
      context.arc(flake.x,flake.y,flake.radius,0,Math.PI*2);
      context.fill();
    }
    if(snow.some(flake=>flake.y<=217))frame=requestAnimationFrame(paint);
  }
  function shake(){
    cancelAnimationFrame(frame);
    snow=Array.from({length:110},()=>({
      x:20+Math.random()*210,y:15+Math.random()*175,
      dx:(Math.random()-.5)*1.8,dy:.25+Math.random()*1.45,radius:.7+Math.random()*1.7
    }));
    paint();
  }
  globe.onclick=shake;
  let drag;
  globe.onpointerdown=event=>{
    drag=event.clientX;
    globe.setPointerCapture(event.pointerId);
  };
  globe.onpointermove=event=>{
    if(drag!==undefined&&Math.abs(event.clientX-drag)>16){
      drag=event.clientX;
      shake();
    }
  };
  globe.onlostpointercapture=()=>{drag=undefined;};
  function hide(){
    keepsakes.hidden=true;
    cancelAnimationFrame(frame);
  }
  keepsakes.querySelector('.reveal-card').onclick=()=>{
    hide();
    openCard(wish);
  };
  return {
    show(message){wish=message;keepsakes.hidden=false;shake();},
    hide
  };
}

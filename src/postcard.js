function printArtwork(ctx, red) {
  let seed=46;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  ctx.fillStyle=red?'#fffaf0':'#10382f';
  ctx.fillRect(0,0,720,960);
  if(red){
    for(let i=0;i<72;i++){
      ctx.fillStyle=i%3===0?'#a92430':'#be2936';
      ctx.fillRect(109+random()*30,215+i*5,459+random()*29,8);
    }
  }else{
    ctx.strokeStyle='#c9a76a';
    ctx.strokeRect(32,32,656,896);
    ctx.strokeRect(41,41,638,878);
  }
  ctx.fillStyle=red?'#dfe9eb':'#659387';
  ctx.beginPath();ctx.ellipse(360,576,219,22,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#684634';ctx.fillRect(350,536,20,39);
  for(let i=0;i<1650;i++){
    const t=random(),side=random()*2-1;
    const x=360+side*(10+177*t)*(.79+.21*Math.cos(t*44));
    const y=224+329*t+Math.abs(side)*t*24;
    ctx.strokeStyle=['#173b2e','#285449','#396959','#55796a'][i%4];
    ctx.lineWidth=2+random()*5;
    ctx.beginPath();ctx.moveTo(x-side*12,y-6);ctx.lineTo(x+side*9,y+4);ctx.stroke();
    if(i%6===0){
      ctx.fillStyle=i%18===0?'#efce86':'#edf1e1';
      ctx.beginPath();ctx.arc(x,y,1+random()*2.2,0,Math.PI*2);ctx.fill();
    }
  }
  for(let i=0;i<20;i++){
    const t=.17+random()*.80,x=360+(random()*2-1)*139*t,y=224+t*334;
    ctx.fillStyle=i%2?'#e7b257':'#c73b46';
    ctx.beginPath();ctx.arc(x,y,5+random()*4,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#fff2cd';ctx.fillRect(x-2,y-3,2,2);
  }
  ctx.fillStyle='#e7bb6e';
  ctx.beginPath();
  for(let i=0;i<10;i++){
    const a=-Math.PI/2+i*Math.PI/5,r=i%2?7:20;
    ctx.lineTo(360+Math.cos(a)*r,214+Math.sin(a)*r);
  }
  ctx.closePath();ctx.fill();
  for(let i=0;i<2200;i++){
    ctx.fillStyle=i%2?'#ffffff24':'#46311c0d';
    ctx.fillRect(random()*720,random()*960,1+random()*2,2);
  }
}

export function createPopupCard({inline=false}={}){
  const popup=document.createElement('section');
  popup.className='popup-card';
  popup.hidden=true;
  popup.innerHTML=`
    <div class="paper-stage">
      <div class="paper-book">
        <article class="paper-note"><small></small><p></p><footer></footer></article>
        <div class="paper-scene">
          <span class="paper-snow"></span>
          <span class="paper-pine paper-pine-back"></span>
          <span class="paper-pine paper-pine-front"></span>
          <span class="paper-gift paper-gift-red"></span>
          <span class="paper-gift paper-gift-gold"></span>
          <button type="button" class="paper-star" aria-label="点亮树顶星" aria-pressed="false">★</button>
        </div>
        <button type="button" class="paper-cover" aria-label="翻开贺卡"><span>Merry<br>Christmas</span></button>
      </div>
    </div>
    <button type="button" data-fold aria-expanded="false">翻开贺卡</button>`;
  const foldButton=popup.querySelector('[data-fold]');
  const starButton=popup.querySelector('.paper-star');
  const cover=popup.querySelector('.paper-cover');
  function setOpen(open){
    popup.classList.toggle('is-open',open);
    foldButton.setAttribute('aria-expanded',String(open));
    foldButton.textContent=open?'合上贺卡':'翻开贺卡';
    foldButton.hidden=inline&&!open;
    cover.disabled=open;
    starButton.disabled=!open;
    starButton.setAttribute('aria-pressed','false');
  }
  cover.onclick=()=>{setOpen(true);foldButton.focus();};
  foldButton.onclick=()=>{
    setOpen(!popup.classList.contains('is-open'));
    if(foldButton.hidden)cover.focus();
  };
  starButton.onclick=()=>{
    starButton.setAttribute('aria-pressed',String(starButton.getAttribute('aria-pressed')!=='true'));
  };
  const note=popup.querySelector('.paper-note');
  function setMessage({recipient,message,sender}){
    note.querySelector('small').textContent=recipient?'致 '+recipient:'圣诞快乐';
    note.querySelector('p').textContent=message||'愿这个冬夜，有星光落在你身边。';
    note.querySelector('footer').textContent=sender?'— '+sender:'';
  }
  setOpen(false);
  return {popup,setMessage,setOpen,foldButton};
}

export function createPostcard(capture) {
  const dialog=document.createElement('dialog');
  dialog.className='postcard';
  dialog.innerHTML=`<h2>雪夜贺卡</h2><form method="dialog">
    <label>款式<select name="style"><option value="red">红底手绘</option><option value="green">松绿金边</option><option value="scene">雪夜取景</option></select></label>
    <label>收件人<input name="recipient" maxlength="24"></label>
    <label>祝福<textarea name="message" maxlength="100" rows="3"></textarea></label>
    <label>署名<input name="sender" maxlength="24"></label>
    <canvas width="900" height="600" aria-label="贺卡预览"></canvas>
    <button type="button" data-popup>立体预览</button>
    <button type="button" data-download>下载 PNG</button><button>关闭</button>
  </form>`;
  const {popup,setMessage,setOpen,foldButton}=createPopupCard();
  const editButton=document.createElement('button');
  editButton.type='button';
  editButton.textContent='返回编辑';
  popup.append(' ',editButton);
  dialog.append(popup);
  document.body.append(dialog);
  const form=dialog.querySelector('form'),canvas=dialog.querySelector('canvas');
  const previewButton=form.querySelector('[data-popup]');
  previewButton.onclick=()=>{
    const {recipient,message,sender}=form.elements;
    setMessage({recipient:recipient.value,message:message.value,sender:sender.value});
    setOpen(false);
    form.hidden=true;
    popup.hidden=false;
    foldButton.focus();
  };
  editButton.onclick=()=>{
    popup.hidden=true;
    form.hidden=false;
    previewButton.focus();
  };
  dialog.addEventListener('close',()=>{
    popup.hidden=true;
    form.hidden=false;
    setOpen(false);
  });
  const ctx=canvas.getContext('2d');
  let snapshot;
  const prints=new Map();
  function draw(){
    const style=form.elements.namedItem('style').value;
    if(style!=='scene'){
      canvas.width=720;
      canvas.height=960;
      if(!prints.has(style)){
        const print=document.createElement('canvas');
        print.width=720;print.height=960;
        printArtwork(print.getContext('2d'),style==='red');
        prints.set(style,print);
      }
      ctx.drawImage(prints.get(style),0,0);
      ctx.textAlign='center';
      ctx.fillStyle=style==='red'?'#a62e3c':'#f4d596';
      ctx.font='italic 60px "Segoe Script", "Brush Script MT", Georgia, cursive';
      ctx.fillText('Merry Christmas',360,146,600);
      ctx.fillStyle=style==='red'?'#38473e':'#eff3df';
      ctx.font='25px system-ui';
      const {recipient,message,sender}=form.elements;
      ctx.fillText(recipient.value?'致 '+recipient.value:'圣诞快乐',360,652,540);
      const lines=[];
      let line='';
      for(const char of message.value||'愿这个冬夜，有星光落在你身边。'){
        if(char.charCodeAt(0)===10||ctx.measureText(line+char).width>530){
          lines.push(line);line='';
        }
        if(char.charCodeAt(0)!==10)line+=char;
      }
      lines.push(line);
      lines.slice(0,5).forEach((value,i)=>ctx.fillText(value+(i===4&&lines.length>5?'…':''),360,704+i*32,540));
      if(sender.value)ctx.fillText('— '+sender.value,360,890,520);
      return;
    }
    snapshot??=capture();
    if(!snapshot)return;
    canvas.width=900;
    canvas.height=600;
    const ratio=Math.max(900/snapshot.width,600/snapshot.height);
    const w=snapshot.width*ratio,h=snapshot.height*ratio;
    ctx.drawImage(snapshot,(900-w)/2,(600-h)/2,w,h);
    const shade=ctx.createLinearGradient(0,0,720,0);
    shade.addColorStop(0,'#071524f5');shade.addColorStop(1,'#07152418');
    ctx.fillStyle=shade;ctx.fillRect(0,0,900,600);
    ctx.strokeStyle='#f0d39a';ctx.strokeRect(22,22,856,556);
    ctx.fillStyle='#fff1d5';ctx.font='48px SimSun, serif';ctx.fillText('星雪之间',62,125);
    const fields=form.elements;
    ctx.font='25px system-ui';
    ctx.fillText(fields.recipient.value?'致 '+fields.recipient.value:'圣诞快乐',62,193,440);
    let line='',y=250;
    for(const char of fields.message.value||'愿这个冬夜，有星光落在你身边。'){
      if(char==='\n'||ctx.measureText(line+char).width>390){
        ctx.fillText(line,62,y);y+=33;line='';
      }
      if(char!=='\n')line+=char;
      if(y>480)break;
    }
    if(line&&y<=480)ctx.fillText(line,62,y);
    ctx.fillText(fields.sender.value?('— '+fields.sender.value):'',62,535,430);
  }
  function drawWithFallback(){
    try{draw();}catch(error){
      console.warn('Postcard scene capture failed',error);
      form.elements.namedItem('style').value='red';
      draw();
    }
  }
  form.addEventListener('input',drawWithFallback);
  dialog.querySelector('[data-download]').onclick=()=>{
    const link=document.createElement('a');
    link.download='星雪之间·贺卡.png';link.href=canvas.toDataURL('image/png');link.click();
  };
  return message=>{
    snapshot=null;
    if(message)form.elements.message.value=message;
    if(!dialog.open)dialog.showModal();
    drawWithFallback();
  };
}

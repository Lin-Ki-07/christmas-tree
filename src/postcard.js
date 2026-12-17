const cardSerif='"Kaiti SC", "STKaiti", "KaiTi", "Noto Serif CJK SC", "Songti SC", "SimSun", Georgia, serif';
const defaultWish='愿这个冬夜，有星光落在你身边。';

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
    note.querySelector('small').textContent=recipient||(inline?'圣诞快乐':'');
    note.querySelector('p').textContent=message||defaultWish;
    note.querySelector('footer').textContent=sender||'';
  }
  function setArtwork(style,canvas){
    popup.dataset.style=style;
    let artwork=cover.querySelector('img');
    if(!artwork){
      artwork=document.createElement('img');
      artwork.alt='';
      cover.replaceChildren(artwork);
    }
    artwork.src=canvas.toDataURL('image/png');
  }
  setOpen(false);
  return {popup,setMessage,setOpen,foldButton,setArtwork};
}

export function createPostcard(capture) {
  const dialog=document.createElement('dialog');
  dialog.className='postcard';
  dialog.setAttribute('aria-labelledby','postcard-title');
  dialog.innerHTML=`<h2 id="postcard-title" class="postcard-title" tabindex="-1" autofocus>雪夜贺卡</h2>
    <div data-editor>
      <div class="postcard-sheet" data-style="red">
        <canvas width="720" height="960" aria-hidden="true"></canvas>
        <input name="recipient" aria-label="收件人" placeholder="写给谁" maxlength="24">
        <textarea name="message" aria-label="祝福" placeholder="在这里写下祝福" maxlength="100" rows="3"></textarea>
        <input name="sender" aria-label="署名" placeholder="署名" maxlength="24">
      </div>
      <div class="postcard-actions">
        <label>款式 <select name="style"><option value="red">红底手绘</option><option value="green">松绿金边</option><option value="scene">雪夜取景</option></select></label>
        <button type="button" data-popup>立体预览</button>
        <button type="button" data-download>下载 PNG</button>
        <button type="button" data-close>关闭</button>
      </div>
    </div>`;
  const {popup,setMessage,setOpen,foldButton,setArtwork}=createPopupCard();
  const editButton=document.createElement('button');
  editButton.type='button';
  editButton.textContent='返回编辑';
  const previewActions=document.createElement('div');
  previewActions.className='postcard-actions';
  previewActions.append(foldButton,editButton);
  popup.append(previewActions);
  dialog.append(popup);
  document.body.append(dialog);
  const editor=dialog.querySelector('[data-editor]'),sheet=dialog.querySelector('.postcard-sheet');
  const fields=Object.fromEntries([...sheet.querySelectorAll('[name]')].map(field=>[field.name,field]));
  const styleSelect=editor.querySelector('select');
  const previewButton=editor.querySelector('[data-popup]');
  const canvas=sheet.querySelector('canvas');
  const output=document.createElement('canvas');
  previewButton.onclick=()=>{
    const {recipient,message,sender}=fields;
    setArtwork(styleSelect.value,canvas);
    setMessage({recipient:recipient.value,message:message.value,sender:sender.value});
    setOpen(false);
    editor.hidden=true;
    popup.hidden=false;
    foldButton.focus();
  };
  editButton.onclick=()=>{
    popup.hidden=true;
    editor.hidden=false;
    previewButton.focus();
  };
  dialog.addEventListener('close',()=>{
    popup.hidden=true;
    editor.hidden=false;
    setOpen(false);
  });
  dialog.querySelector('[data-close]').onclick=()=>dialog.close();
  const closePreview=document.createElement('button');
  closePreview.type='button';
  closePreview.textContent='关闭';
  closePreview.onclick=()=>dialog.close();
  previewActions.append(closePreview);
  let snapshot;
  const prints=new Map();
  function draw(target,includeText){
    const style=styleSelect.value;
    const ctx=target.getContext('2d');
    if(style!=='scene'){
      target.width=720;
      target.height=960;
      if(!prints.has(style)){
        const print=document.createElement('canvas');
        print.width=720;print.height=960;
        printArtwork(print.getContext('2d'),style==='red');
        prints.set(style,print);
      }
      ctx.drawImage(prints.get(style),0,0);
      ctx.textAlign='center';
      ctx.fillStyle=style==='red'?'#a62e3c':'#f4d596';
      ctx.font='italic 58px "Palatino Linotype", Georgia, serif';
      ctx.fillText('Merry Christmas',360,146,600);
      if(!includeText)return;
      ctx.fillStyle=style==='red'?'#40372e':'#eff3df';
      drawWords(ctx,720,960);
      return;
    }
    snapshot??=capture();
    if(!snapshot?.width||!snapshot.height)throw new Error('Empty scene capture');
    target.width=900;
    target.height=600;
    const ratio=Math.max(900/snapshot.width,600/snapshot.height);
    const w=snapshot.width*ratio,h=snapshot.height*ratio;
    ctx.drawImage(snapshot,(900-w)/2,(600-h)/2,w,h);
    const shade=ctx.createLinearGradient(0,0,720,0);
    shade.addColorStop(0,'#071524f5');shade.addColorStop(1,'#07152418');
    ctx.fillStyle=shade;ctx.fillRect(0,0,900,600);
    ctx.strokeStyle='#f0d39a';ctx.strokeRect(22,22,856,556);
    ctx.fillStyle='#fff1d5';ctx.font=`48px ${cardSerif}`;ctx.fillText('星雪之间',62,125);
    if(!includeText)return;
    drawWords(ctx,900,600,true);
  }
  function drawWords(ctx,width,height,landscape=false){
    const left=width*(landscape?.069:.14),right=width*(landscape?.53:.86);
    const fontSize=width*(landscape?.037:.044);
    const {recipient,message,sender}=fields;
    ctx.textAlign='left';
    ctx.textBaseline='top';
    ctx.font=`${fontSize*.83}px ${cardSerif}`;
    ctx.fillText(recipient.value,left,height*(landscape?.28:.642),right-left);
    const text=message.value||defaultWish;
    const start=height*(landscape?.385:.702);
    const available=height*(landscape?.42:.183);
    let size=fontSize, lines;
    do{
      ctx.font=`${size}px ${cardSerif}`;
      lines=[''];
      for(const char of text){
        const last=lines.length-1;
        if(char==='\n')lines.push('');
        else if(lines[last]&&ctx.measureText(lines[last]+char).width>right-left)lines.push(char);
        else lines[last]+=char;
      }
      if(lines.length*size*1.43<=available||size<=12)break;
      size*=.91;
    }while(true);
    const lineLimit=Math.floor(available/(size*1.43));
    lines.slice(0,lineLimit).forEach((line,index)=>{
      ctx.fillText(index===lineLimit-1&&lines.length>lineLimit?line+'…':line,left,start+index*size*1.43,right-left);
    });
    ctx.textAlign='right';
    ctx.font=`${fontSize*.83}px ${cardSerif}`;
    ctx.fillText(sender.value,right,height*(landscape?.85:.907),right-left);
  }
  function drawWithFallback(target=canvas,includeText=false){
    try{draw(target,includeText);}catch(error){
      console.warn('Postcard scene capture failed',error);
      styleSelect.value='red';
      draw(target,includeText);
    }
    sheet.dataset.style=styleSelect.value;
  }
  styleSelect.onchange=()=>drawWithFallback();
  dialog.querySelector('[data-download]').onclick=()=>{
    drawWithFallback(output,true);
    const link=document.createElement('a');
    link.download='星雪之间·贺卡.png';link.href=output.toDataURL('image/png');link.click();
  };
  return message=>{
    snapshot=null;
    if(message&&!fields.message.value)fields.message.value=message;
    if(!dialog.open)dialog.showModal();
    drawWithFallback();
  };
}

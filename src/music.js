const melody=[72,76,79,81,79,76,74,null,71,74,77,79,77,74,72,null];
const beat=.48;
const button=document.querySelector('#music');
const status=document.querySelector('#music-status');
let context,output,timer,nextNote,index=0,playing=false;
const voices=new Set();

function bell(note,time,volume){
  for(const [ratio,level,decay] of [[1,1,1.2],[2,.22,.48],[3,.08,.22]]){
    const oscillator=context.createOscillator();
    const envelope=context.createGain();
    oscillator.frequency.value=440*2**((note-69)/12)*ratio;
    envelope.gain.setValueAtTime(.0001,time);
    envelope.gain.exponentialRampToValueAtTime(volume*level,time+.012);
    envelope.gain.exponentialRampToValueAtTime(.0001,time+decay);
    oscillator.connect(envelope).connect(output);
    voices.add(oscillator);
    oscillator.onended=()=>{voices.delete(oscillator);oscillator.disconnect();envelope.disconnect();};
    oscillator.start(time);
    oscillator.stop(time+decay+.025);
  }
}

function schedule(){
  if(nextNote<context.currentTime)nextNote=context.currentTime+.03;
  while(nextNote<context.currentTime+.18){
    if(melody[index]!==null)bell(melody[index],nextNote,.095);
    if(index%4===0)bell([48,45,43,48][index/4],nextNote,.042);
    index=(index+1)%melody.length;
    nextNote+=beat;
  }
}

function pause(){
  clearInterval(timer);
  playing=false;
  if(output){
    const now=context.currentTime;
    output.gain.setTargetAtTime(.0001,now,.035);
    for(const voice of voices)voice.stop(now+.14);
  }
  button.textContent='开启音乐';
  button.setAttribute('aria-pressed','false');
}

button.onclick=async()=>{
  if(playing){pause();return;}
  button.disabled=true;
  status.textContent='';
  try{
    if(!context){
      context=new AudioContext();
      output=context.createGain();
      output.connect(context.destination);
    }
    await context.resume();
    output.gain.cancelScheduledValues(context.currentTime);
    output.gain.setValueAtTime(.0001,context.currentTime);
    output.gain.setTargetAtTime(.55,context.currentTime,.1);
    playing=true;
    nextNote=context.currentTime+.04;
    schedule();
    timer=setInterval(schedule,60);
    button.textContent='暂停音乐';
    button.setAttribute('aria-pressed','true');
  }catch{
    pause();
    status.textContent='音乐暂时无法播放';
  }finally{
    button.disabled=false;
  }
};

addEventListener('pagehide',pause);

export function playTreeChime(){
  if(!playing)return;
  for(const [i,note] of [72,79,84].entries())bell(note,context.currentTime+i*.12,.11);
}

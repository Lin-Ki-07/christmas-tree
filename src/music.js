// Jingle Bells, J. Pierpont (1857). The accompaniment is arranged for this scene.
const measures=[
  [[0,76],[1,76],[2,76]],
  [[0,76],[1,76],[2,76]],
  [[0,76],[1,79],[2,72],[3.5,74]],
  [[0,76]],
  [[0,77],[1,77],[2,77],[3.5,77]],
  [[0,76],[1,76],[2,76],[2.5,76],[3,76]],
  [[0,74],[1,74],[2,76],[3,74]],
  [[0,79]],
  [[0,76],[1,76],[2,76]],
  [[0,76],[1,76],[2,76]],
  [[0,76],[1,79],[2,72],[3.5,74]],
  [[0,76]],
  [[0,77],[1,77],[2,77],[3.5,77]],
  [[0,76],[1,76],[2,76],[2.5,76],[3,76]],
  [[0,79],[.5,79],[1.5,77],[2.5,74]],
  [[0,72]]
];
const chords=[
  [48,55,64],[48,55,67],[48,55,64],[48,55,67],
  [53,60,69],[48,55,64],[50,57,65],[43,55,62],
  [48,55,64],[48,55,67],[48,55,64],[48,55,67],
  [53,60,69],[48,55,64],[43,55,65],[48,55,67]
];
const melodyAccents=[.119,.088,.103,.075,.092];
const score=measures.flatMap((measure,bar)=>{
  const [root,fifth,upper]=chords[bar];
  return [
    ...measure.map(([offset,note],i)=>[offset+.018,note,melodyAccents[i]]),
    [0,root+12,.043],[1.5,upper,.028],[2,fifth,.033],[3.5,upper+12,.019]
  ].sort((a,b)=>a[0]-b[0]).map(([offset,note,volume])=>[bar*4+offset,note,volume]);
});
const beat=60/138;
const loopBeats=measures.length*4+.25;
const button=document.querySelector('#music');
const status=document.querySelector('#music-status');
let context,output,musicBus,timer,nextNote,index=0,playing=false;
const voices=new Set();

function bell(note,time,volume,partials=[[1,1,1.2],[2,.22,.48],[3,.08,.22]]){
  for(const [ratio,level,decay] of partials){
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

function createMusicBus(){
  const bus=context.createGain();
  bus.connect(output);
  const room=context.createConvolver();
  const impulse=context.createBuffer(2,Math.ceil(context.sampleRate*.5),context.sampleRate);
  for(let channel=0;channel<impulse.numberOfChannels;channel++){
    const samples=impulse.getChannelData(channel);
    const predelay=Math.round(context.sampleRate*(channel===0?.019:.027));
    for(let i=predelay;i<samples.length;i++){
      const decay=(1-(i-predelay)/(samples.length-predelay))**3;
      samples[i]=(Math.random()*2-1)*decay;
    }
  }
  room.buffer=impulse;
  const wet=context.createGain();
  wet.gain.value=.11;
  bus.connect(room).connect(wet).connect(output);
  return bus;
}

function playMusicNote(note,time,volume){
  const frequency=440*2**((note-69)/12);
  const treble=note>=72;
  const pan=context.createStereoPanner();
  pan.pan.value=treble?.14:-.2;
  const tone=context.createBiquadFilter();
  tone.type='lowpass';
  tone.frequency.setValueAtTime(treble?6900:3000,time);
  tone.frequency.exponentialRampToValueAtTime(treble?2650:1250,time+.14);
  tone.connect(pan).connect(musicBus);
  const partials=treble
    ? [[1,1,.23],[2.31,.18,.14],[3.76,.13,.072],[5.92,.065,.036]]
    : [[1,1,.22],[2.01,.14,.12],[3.04,.065,.065]];
  let remaining=partials.length;
  for(const [ratio,level,damping] of partials){
    const voice=context.createOscillator();
    const envelope=context.createGain();
    voice.frequency.value=frequency*ratio;
    envelope.gain.setValueAtTime(0,time);
    envelope.gain.linearRampToValueAtTime(volume*level,time+.004);
    envelope.gain.setTargetAtTime(0,time+.004,damping);
    voice.connect(envelope).connect(tone);
    voices.add(voice);
    voice.onended=()=>{
      voices.delete(voice);
      voice.disconnect();
      envelope.disconnect();
      if(--remaining===0){
        tone.disconnect();
        pan.disconnect();
      }
    };
    voice.start(time);
    voice.stop(time+damping*7);
  }
}

function schedule(){
  if(nextNote<context.currentTime)nextNote=context.currentTime+.03;
  while(nextNote<context.currentTime+.18){
    const [offset,note,volume]=score[index];
    playMusicNote(note,nextNote,volume);
    index=(index+1)%score.length;
    const nextOffset=index===0?loopBeats+score[0][0]:score[index][0];
    nextNote+=(nextOffset-offset)*beat;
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
      musicBus=createMusicBus();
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

export function playStarCatch(){
  if(playing)bell(84,context.currentTime,.07);
}

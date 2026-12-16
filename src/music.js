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
const classicScore=measures.flatMap((measure,bar)=>{
  const [root,fifth,upper]=chords[bar];
  return [
    ...measure.map(([offset,note],i)=>[offset+.018,note,melodyAccents[i],'melody']),
    [0,root+12,.043],[1.5,upper,.028],[2,fifth,.033],[3.5,upper+12,.019,'sparkle']
  ].map(([offset,note,volume,part='harmony'])=>[bar*4+offset,note,volume,part]);
});

// Bass, felt-piano voicings and a few high answers to the melody.
// Each accompaniment event is [beat, MIDI note, level, voice].
const accompaniment=[
  [[0,48,.060],[2.75,55,.040]],
  [[0,47,.055],[2.5,67,.032]],
  [[0,45,.060],[1.5,60,.045],[3,67,.032]],
  [[0,43,.058],[1.5,62,.045],[2.75,79,.035,'musicBox']],
  [[0,41,.065],[1.75,60,.046],[2.75,64,.031]],
  [[0,52,.060],[2,55,.040],[3.3,67,.029]],
  [[0,50,.063],[1.5,57,.046],[2.75,65,.032]],
  [[0,43,.063],[.55,55,.042],[1.05,62,.035],[2.9,77,.030,'musicBox']],
  [[0,48,.065],[1.4,55,.044],[2.6,67,.038]],
  [[0,47,.059],[1.45,55,.044],[2.7,62,.036]],
  [[0,45,.066],[1.2,57,.045],[1.25,60,.033],[3,67,.037]],
  [[0,43,.060],[.8,55,.043],[1.6,62,.035],[2.9,79,.033,'musicBox']],
  [[0,41,.068],[1.2,53,.047],[1.25,60,.034],[2.65,64,.032]],
  [[0,48,.064],[1.5,55,.043],[2.8,67,.034]],
  [[0,43,.064],[1.05,55,.042],[1.12,59,.036],[2.65,65,.038]],
  [[0,48,.070],[.12,55,.048],[.24,64,.038],[1.45,79,.028,'musicBox']]
];
const phraseLevels=[.84,.90,1.04,.93,1.0,.88,1.0,.96,.90,.94,1.09,.93,1.08,.96,1.03,.83];
const melodyTouch=[1,.70,.82,.66,.72];
const winterScore=measures.flatMap((measure,bar)=>{
  const melody=measure.map(([offset,note],i)=>{
    const delay=i===0?.018:i%2===0?.035:.048;
    const level=.115*phraseLevels[bar]*melodyTouch[i];
    return [offset+delay,note,level,'melody'];
  });
  return [...melody,...accompaniment[bar]].map(([offset,note,level,part='harmony'])=>
    [bar*4+offset,note,level,part==='musicBox'?'sparkle':part]
  );
});
const classic=new URLSearchParams(location.search).get('music')==='classic';
const score=(classic?classicScore:winterScore).sort((a,b)=>a[0]-b[0]);
const beat=60/138;
const loopBeats=measures.length*4+(classic?.25:0);
const button=document.querySelector('#music');
const status=document.querySelector('#music-status');
const sceneMixes={
  opening: {melody:.78,harmony:.33,sparkle:.47},
  sky: {melody:.98,harmony:.47,sparkle:1.20},
  descent: {melody:.63,harmony:.60,sparkle:.28},
  clearing: {melody:.77,harmony:.62,sparkle:.45},
  forming: {melody:1,harmony:.88,sparkle:.85},
  tree: {melody:.99,harmony:1,sparkle:.95},
  gift: {melody:.82,harmony:.79,sparkle:1.15}
};
const partBuses={};
let sceneMix=sceneMixes.opening;
let context,output,musicLevel,timer,nextNote,index=0,playing=false;
let wantsMusic=true, requestVersion=0;
const voices=new Map();

function startVoice(voice,time,end){
  voices.set(voice,{time,end});
  voice.start(time);
  voice.stop(end);
}

function bell(note,time,volume,partials=[[1,1,1.2],[2,.22,.48],[3,.08,.22]]){
  for(const [ratio,level,decay] of partials){
    const oscillator=context.createOscillator();
    const envelope=context.createGain();
    oscillator.frequency.value=440*2**((note-69)/12)*ratio;
    envelope.gain.setValueAtTime(.0001,time);
    envelope.gain.exponentialRampToValueAtTime(volume*level,time+.012);
    envelope.gain.exponentialRampToValueAtTime(.0001,time+decay);
    oscillator.connect(envelope).connect(output);
    oscillator.onended=()=>{voices.delete(oscillator);oscillator.disconnect();envelope.disconnect();};
    startVoice(oscillator,time,time+decay+.025);
  }
}

function createMusicBuses(){
  const bus=context.createGain();
  musicLevel=context.createGain();
  musicLevel.connect(output);
  bus.connect(musicLevel);
  const room=context.createConvolver();
  const impulse=context.createBuffer(2,Math.ceil(context.sampleRate*(classic?.5:1.15)),context.sampleRate);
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
  wet.gain.value=classic?.11:.24;
  bus.connect(room).connect(wet).connect(musicLevel);
  for(const part of Object.keys(sceneMix)){
    const gain=context.createGain();
    gain.gain.value=sceneMix[part];
    gain.connect(bus);
    partBuses[part]=gain;
  }
}

export function setMusicScene(scene){
  const next=sceneMixes[scene];
  if(!next||next===sceneMix)return;
  sceneMix=next;
  if(!context)return;
  for(const [part,level] of Object.entries(sceneMix)){
    partBuses[part].gain.setTargetAtTime(level,context.currentTime,.27);
  }
}

const musicBox={pan:.13,cutoff:6100,tailCutoff:3600,attack:.005,
  partials:[[1,1,.40],[2.21,.16,.19],[3.52,.086,.078],[5.84,.033,.034]]};
const felt={pan:-.19,cutoff:2600,tailCutoff:1150,attack:.021,
  partials:[[1,1,.62],[2,.23,.32],[3,.073,.145],[4.01,.023,.088]]};
const classicTreble={pan:.14,cutoff:6900,tailCutoff:2650,attack:.004,
  partials:[[1,1,.23],[2.31,.18,.14],[3.76,.13,.072],[5.92,.065,.036]]};
const classicBass={pan:-.2,cutoff:3000,tailCutoff:1250,attack:.004,
  partials:[[1,1,.22],[2.01,.14,.12],[3.04,.065,.065]]};

function playMusicNote(note,time,volume,part){
  const instrument=classic?(note>=72?classicTreble:classicBass)
    :part==='harmony'?felt:musicBox;
  const {cutoff,tailCutoff,attack,partials}=instrument;
  const frequency=440*2**((note-69)/12);
  const pan=context.createStereoPanner();
  pan.pan.value=instrument.pan;
  const tone=context.createBiquadFilter();
  tone.type='lowpass';
  tone.frequency.setValueAtTime(cutoff,time);
  tone.frequency.exponentialRampToValueAtTime(tailCutoff,time+.14);
  tone.connect(pan).connect(partBuses[part]);
  let remaining=partials.length;
  for(const [ratio,level,damping] of partials){
    const voice=context.createOscillator();
    const envelope=context.createGain();
    voice.frequency.value=frequency*ratio;
    envelope.gain.setValueAtTime(0,time);
    envelope.gain.linearRampToValueAtTime(volume*level,time+attack);
    envelope.gain.setTargetAtTime(0,time+attack,damping);
    voice.connect(envelope).connect(tone);
    voice.onended=()=>{
      voices.delete(voice);
      voice.disconnect();
      envelope.disconnect();
      if(--remaining===0){
        tone.disconnect();
        pan.disconnect();
      }
    };
    startVoice(voice,time,time+attack+damping*7);
  }
}

function schedule(){
  if(nextNote<context.currentTime)nextNote=context.currentTime+.03;
  while(nextNote<context.currentTime+.18){
    const [offset,note,volume,part]=score[index];
    playMusicNote(note,nextNote,volume,part);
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
    output.gain.cancelScheduledValues(now);
    output.gain.setTargetAtTime(.0001,now,.035);
    for(const [voice,{time,end}] of voices){
      const stop=time>now?now:Math.min(end,now+.14);
      voice.stop(stop);
      voices.set(voice,{time,end:stop});
    }
  }
  button.textContent='开启音乐';
  button.setAttribute('aria-pressed','false');
}

function startPlayback(){
  if(playing||!wantsMusic||context.state!=='running')return;
  const now=context.currentTime;
  musicLevel.gain.cancelScheduledValues(now);
  musicLevel.gain.setValueAtTime(1,now);
  output.gain.cancelScheduledValues(now);
  output.gain.setValueAtTime(.0001,now);
  output.gain.setTargetAtTime(.55,now,.1);
  playing=true;
  nextNote=now+.04;
  schedule();
  timer=setInterval(schedule,60);
  button.textContent='暂停音乐';
  button.setAttribute('aria-pressed','true');
  status.textContent='';
}

async function requestPlayback(manual=false){
  if(!wantsMusic||playing)return;
  const version=requestVersion;
  try{
    if(!context){
      context=new AudioContext();
      output=context.createGain();
      output.connect(context.destination);
      createMusicBuses();
    }
    // resume() can stay pending until a trusted input. Retry within that input.
    await context.resume();
    if(version===requestVersion)startPlayback();
  }catch{
    if(manual&&version===requestVersion&&!playing)status.textContent='音乐暂时无法播放';
  }
}

button.onclick=()=>{
  wantsMusic=!playing;
  requestVersion++;
  if(wantsMusic)return requestPlayback(true);
  pause();
};

function unlockOnInteraction(event){
  if(!event.isTrusted||button.contains(event.target))return;
  if(event.type==='keydown'&&(event.repeat||event.key==='Escape'))return;
  requestPlayback();
}
document.addEventListener('click',unlockOnInteraction,true);
document.addEventListener('keydown',unlockOnInteraction,true);
addEventListener('pagehide',()=>{
  requestVersion++;
  pause();
});
addEventListener('pageshow',event=>{
  if(event.persisted)requestPlayback();
});
requestPlayback();

function giveChimeSpace(time,hold){
  const gain=musicLevel.gain;
  gain.cancelScheduledValues(time);
  gain.setTargetAtTime(.57,time,.026);
  gain.setTargetAtTime(1,time+hold,.18);
}

export function playTreeChime(){
  if(!playing)return;
  const now=context.currentTime;
  giveChimeSpace(now,.38);
  for(const [i,note] of [72,79,84].entries())bell(note,now+i*.12,.11);
}

export function playStarCatch(){
  if(!playing)return;
  const now=context.currentTime;
  giveChimeSpace(now,.19);
  bell(84,now,.07);
}

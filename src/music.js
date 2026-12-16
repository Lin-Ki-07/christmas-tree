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
// Each event is [beat, MIDI note, gain, part, held beats].
const accompaniment=[
  [[0,48,.060],[2.75,55,.040]],
  [[0,47,.055],[2.5,67,.032]],
  [[0,45,.060],[1.5,60,.045],[3,67,.032]],
  [[0,43,.058],[1.5,62,.045],[2.75,79,.035,'upper']],
  [[0,41,.065],[1.75,60,.046],[2.75,64,.031]],
  [[0,52,.060],[2,55,.040],[3.3,67,.029]],
  [[0,50,.063],[1.5,57,.046],[2.75,65,.032]],
  [[0,43,.063],[.55,55,.042],[1.05,62,.035],[2.9,77,.030,'upper']],
  [[0,48,.065],[1.4,55,.044],[2.6,67,.038]],
  [[0,47,.059],[1.45,55,.044],[2.7,62,.036]],
  [[0,45,.066],[1.2,57,.045],[1.25,60,.033],[3,67,.037]],
  [[0,43,.060],[.8,55,.043],[1.6,62,.035],[2.9,79,.033,'upper']],
  [[0,41,.068],[1.2,53,.047],[1.25,60,.034],[2.65,64,.032]],
  [[0,48,.064],[1.5,55,.043],[2.8,67,.034]],
  [[0,43,.064],[1.05,55,.042],[1.12,59,.036],[2.65,65,.038]],
  [[0,48,.070],[.12,55,.048],[.24,64,.038],[1.45,79,.028,'upper']]
];
const phraseLevels=[.84,.90,1.04,.93,1.0,.88,1.0,.96,.90,.94,1.09,.93,1.08,.96,1.03,.83];
const melodyTouch=[1,.70,.82,.66,.72];
const christmas=measures.map((measure,bar)=>{
  const melody=measure.map(([offset,note],i)=>{
    const delay=i===0?.018:i%2===0?.035:.048;
    const level=.115*phraseLevels[bar]*melodyTouch[i];
    const held=Math.min(2.4,(measure[i+1]?.[0]??4)-offset)*.82;
    return [offset+delay,note,level,'melody',held];
  });
  return [...melody,...accompaniment[bar]].sort((a,b)=>a[0]-b[0]);
});

// Original night theme in C major/A minor, phrased in half time.
const night=[
  [[0,45,.062],[.12,57,.037],[.20,64,.040],[.55,72,.086,'melody',1.9],[2.85,71,.059,'melody']],
  [[0,41,.060],[.33,53,.041],[.70,60,.039],[.75,69,.078,'melody',1.75],[3.03,67,.046,'upper']],
  [[0,48,.060],[.18,55,.044],[.38,64,.032],[.8,67,.068,'melody',1.25],[2.3,74,.061,'melody'],[3.5,76,.036,'upper']],
  [[0,43,.058],[.20,55,.042],[.46,62,.037],[.58,72,.076,'melody',1.6],[2.65,71,.055,'melody',.9]],
  [[0,45,.061],[.21,57,.041],[.42,64,.039],[.68,76,.082,'melody',1.55],[2.55,74,.055,'melody',.8]],
  [[0,41,.059],[.23,53,.042],[.50,60,.037],[.78,72,.072,'melody',1.45],[2.75,69,.056,'upper']],
  [[0,50,.055],[.22,57,.041],[.45,65,.037],[.72,67,.066,'melody',1.2],[2.45,65,.046,'melody']],
  [[0,43,.057],[.30,55,.040],[.55,62,.034],[.76,64,.071,'melody',1.5],[2.68,67,.041,'upper']]
];
const descent=[
  [[0,45,.062],[.10,57,.044],[.24,76,.086,'melody'],[1.18,74,.076,'melody'],[2.15,72,.072,'melody'],[3.12,69,.065,'melody']],
  [[0,43,.060],[.18,55,.039],[.38,67,.070,'melody'],[1.6,64,.060,'melody'],[2.75,62,.048,'melody',.8]]
];
const sections={night,descent,christmas};
const beat=60/138;
const barSeconds=4*beat;
const button=document.querySelector('#music');
const status=document.querySelector('#music-status');
const sceneMixes={
  opening: {melody:.77,harmony:.60,upper:.40},
  sky: {melody:.93,harmony:.69,upper:1.08},
  descent: {melody:.82,harmony:.73,upper:.32},
  clearing: {melody:.70,harmony:.60,upper:.42},
  forming: {melody:.99,harmony:.94,upper:.87},
  tree: {melody:1,harmony:1,upper:.94},
  gift: {melody:.77,harmony:.72,upper:.91}
};
const partBuses={};
let sceneMix=sceneMixes.opening;
let desiredSection='night', playingSection='night';
let nextBarAt, barIndex=0;
let context,output,musicLevel,timer,playing=false;
let wantsMusic=true, requestVersion=0, loading=false;
let pianoSamples, sampleRequest;
const voices=new Map();

const sampleNotes=[['F2',41],['A2',45],['C3',48],['E3',52],['G3',55],['A3',57],
  ['C4',60],['E4',64],['G4',67],['A4',69],['C5',72],['E5',76],['G5',79],['A5',81],['C6',84]];

function loadPiano(){
  if(!sampleRequest){
    sampleRequest=Promise.all(sampleNotes.map(async([name,note])=>{
      const response=await fetch(`${import.meta.env.BASE_URL}audio/piano/${name}.mp3`);
      if(!response.ok)throw new Error(`Piano sample ${name}: ${response.status}`);
      const buffer=await context.decodeAudioData(await response.arrayBuffer());
      return {note,buffer};
    })).then(samples=>{pianoSamples=samples;}).catch(error=>{
      sampleRequest=null;
      throw error;
    });
  }
  return sampleRequest;
}

function startVoice(voice,time,end){
  voices.set(voice,{time,end});
  voice.start(time);
  voice.stop(end);
}

function playPiano(note,time,volume,duration,destination){
  const sample=pianoSamples.reduce((best,next)=>
    Math.abs(next.note-note)<Math.abs(best.note-note)?next:best
  );
  const voice=context.createBufferSource();
  voice.buffer=sample.buffer;
  voice.playbackRate.value=2**((note-sample.note)/12);
  const gain=context.createGain();
  gain.gain.setValueAtTime(0,time);
  gain.gain.linearRampToValueAtTime(volume*4.4,time+.008);
  gain.gain.setTargetAtTime(.0001,time+duration,.14);
  voice.connect(gain).connect(destination);
  voice.onended=()=>{voices.delete(voice);voice.disconnect();gain.disconnect();};
  startVoice(voice,time,time+duration+.78);
}

function createMusicBuses(){
  const bus=context.createGain();
  musicLevel=context.createGain();
  musicLevel.connect(output);
  bus.connect(musicLevel);
  const room=context.createConvolver();
  const impulse=context.createBuffer(2,Math.ceil(context.sampleRate*.85),context.sampleRate);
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
  wet.gain.value=.13;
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
  desiredSection=scene==='descent'?'descent'
    :scene==='forming'||scene==='tree'||scene==='gift'?'christmas':'night';
  sceneMix=next;
  if(!context)return;
  for(const [part,level] of Object.entries(sceneMix)){
    partBuses[part].gain.setTargetAtTime(level,context.currentTime,.27);
  }
}

function schedule(){
  const now=context.currentTime;
  if(nextBarAt<now)nextBarAt=now+.03;
  if(nextBarAt>=now+.14)return;
  if(playingSection!==desiredSection){
    playingSection=desiredSection;
    barIndex=0;
  }
  const bars=sections[playingSection];
  for(const [offset,note,volume,part='harmony',held=1.65] of bars[barIndex]){
    playPiano(note,nextBarAt+offset*beat,volume,held*beat,partBuses[part]);
  }
  barIndex=(barIndex+1)%bars.length;
  if(playingSection==='descent'&&barIndex===0)desiredSection='night';
  nextBarAt+=barSeconds;
}

function cancelScheduledVoices(now){
  for(const [voice,{time,end}] of voices){
    const stop=time>now?now:Math.min(end,now+.14);
    voice.stop(stop);
    voices.set(voice,{time,end:stop});
  }
}

function pause(){
  clearInterval(timer);
  playing=false;
  if(output){
    const now=context.currentTime;
    output.gain.cancelScheduledValues(now);
    output.gain.setTargetAtTime(.0001,now,.035);
    cancelScheduledVoices(now);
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
  nextBarAt=now+.105;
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
    // Ask for resume while the trusted input is still active, before awaiting downloads.
    const resume=context.resume();
    if(!pianoSamples&&!loading){
      loading=true;
      status.textContent='正在加载钢琴…';
    }
    const samples=loadPiano().finally(()=>{
      loading=false;
      if(status.textContent==='正在加载钢琴…')status.textContent='';
    });
    await Promise.all([resume,samples]);
    if(version===requestVersion)startPlayback();
  }catch{
    if(version===requestVersion&&!playing){
      if(!sampleRequest||manual)status.textContent='音乐暂时无法播放';
    }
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
  for(const [i,note] of [72,79,84].entries())playPiano(note,now+i*.105,.11,.48,output);
}

export function playStarCatch(){
  if(!playing)return;
  const now=context.currentTime;
  giveChimeSpace(now,.19);
  playPiano(81,now,.115,.36,output);
}

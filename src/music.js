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
// Bass on beats one and three, with short two-note chords between them.
const leftHand=[
  [48,55,60,64], [47,55,62,67], [45,52,60,64], [43,50,59,65],
  [41,48,57,60], [52,55,60,64], [50,57,60,65], [43,50,59,65],
  [48,55,60,64], [47,55,62,67], [45,52,60,64], [43,50,59,65],
  [41,48,57,60], [48,55,60,64], [43,50,59,65], [48,55,60,64]
];
const phraseLevels=[.96,.91,1.06,.92,1.04,.97,1.03,1.01,1.04,.98,1.12,.96,1.09,1.02,1.08,.97];
const beatAccent=[1,.72,.87,.70];

function christmasLeftHand(bar){
  const [bass,alternate,lower,upper]=leftHand[bar];
  if(bar===leftHand.length-1){
    return [[0,bass,.064,'harmony',1.10],[.038,alternate,.030],[.074,upper,.025]];
  }
  return [
    [0,bass,.064,'harmony',.56],
    [1.025,lower,.030,'harmony',.28],[1.047,upper,.023,'harmony',.27],
    [2,alternate,.045,'harmony',.48],
    [3.025,lower,.026,'harmony',.25],[3.047,upper,.020,'harmony',.24]
  ];
}

// Each event is [beat, MIDI note, gain, part, held beats].
const christmas=measures.map((measure,bar)=>{
  const melody=measure.map(([offset,note],i)=>{
    const next=measure[i+1];
    const gap=(next?.[0]??4)-offset;
    const repeated=next?.[1]===note||measure[i-1]?.[1]===note;
    const pickup=offset%1!==0;
    const delay=pickup?.025:.012;
    const level=.102*phraseLevels[bar]*(pickup?.71:beatAccent[offset]);
    const held=Math.min(2.35,gap*(repeated?.49:.76));
    return [offset+delay,note,level,'melody',held];
  });
  return [...melody,...christmasLeftHand(bar)].sort((a,b)=>a[0]-b[0]);
});

// Original night theme in C major/A minor, phrased in half time.
const night=[
  [[0,72,.060,'melody',1.85],[2.62,71,.045,'melody',.8]],
  [[0,53,.028],[.82,69,.064,'melody',2.25]],
  [[0,48,.046],[.82,67,.062,'melody',1.3],[2.65,74,.048,'melody',.85]],
  [[0,43,.045],[.72,72,.064,'melody',1.5],[2.66,71,.048,'melody',.8]],
  [[0,45,.047],[.78,76,.069,'melody',1.45],[2.66,74,.045,'melody',.8]],
  [[0,41,.046],[.82,72,.062,'melody',1.45],[2.66,69,.046,'melody',.8]],
  [[0,50,.043],[.78,67,.056,'melody',1.4],[2.6,65,.042,'melody',.85]],
  [[0,43,.044],[.8,64,.057,'melody',1.3],[2.55,67,.043,'melody',.9]]
];
// Keep the same bass movement and melody through the sky and descent.
// Lift a single answer per phrase into a higher register, then return it to the middle.
const starlight=night.map((bar,index)=>bar.map(([offset,note,gain,part,held],i)=>{
  const lift=i===bar.length-1&&part==='melody'&&note<=72&&[1,3,6].includes(index);
  return [offset,lift?note+12:note,gain*(lift?.74:.95),part,held];
}));
const descent=night.map(bar=>bar.map(([offset,note,gain,part,held])=>
  [offset,part==='melody'&&note>=72?note-12:note,gain*.88,part,held]
));
const christmasPickup=[
  [0,43,.042],[.78,67,.046,'melody',1.22],[2.5,74,.039,'melody',.92]
];
const beat=60/138;
const barSeconds=4*beat;
const button=document.querySelector('#music');
const status=document.querySelector('#music-status');
const sceneMixes={
  opening: {melody:.82,harmony:.68,brightness:0},
  spreading: {melody:.86,harmony:.58,brightness:1},
  sky: {melody:.86,harmony:.60,brightness:1.3},
  descent: {melody:.79,harmony:.65,brightness:-1.3},
  clearing: {melody:.75,harmony:.63,brightness:-.6},
  forming: {melody:.86,harmony:.69,brightness:0},
  tree: {melody:.92,harmony:.78,brightness:.3},
  gift: {melody:.80,harmony:.70,brightness:0}
};
const partBuses={};
let musicScene='opening';
let nextBarAt, nightBar=0, christmasBar=0, christmasStarted=false, pickupScheduled=false;
let context,output,musicLevel,sceneTone,timer,playing=false;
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

function playPiano(note,time,volume,duration,destination,release=.15){
  const sample=pianoSamples.reduce((best,next)=>
    Math.abs(next.note-note)<Math.abs(best.note-note)?next:best
  );
  const voice=context.createBufferSource();
  voice.buffer=sample.buffer;
  voice.playbackRate.value=2**((note-sample.note)/12);
  const tone=context.createBiquadFilter();
  tone.type='lowpass';
  tone.frequency.value=2050+Math.max(0,note-48)*30+volume*4800;
  tone.Q.value=.25;
  const gain=context.createGain();
  const attack=.025+Math.max(0,.10-volume)*.16;
  gain.gain.setValueAtTime(0,time);
  gain.gain.linearRampToValueAtTime(volume*3.7,time+attack);
  gain.gain.setTargetAtTime(.0001,time+duration,release);
  voice.connect(tone).connect(gain).connect(destination);
  voice.onended=()=>{voices.delete(voice);voice.disconnect();tone.disconnect();gain.disconnect();};
  startVoice(voice,time,time+duration+release*5.47);
}

function createMusicBuses(){
  const bus=context.createGain();
  const mix=sceneMixes[musicScene];
  sceneTone=context.createBiquadFilter();
  sceneTone.type='highshelf';
  sceneTone.frequency.value=1100;
  sceneTone.gain.value=mix.brightness;
  musicLevel=context.createGain();
  musicLevel.connect(output);
  bus.connect(sceneTone).connect(musicLevel);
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
  wet.gain.value=.10;
  const roomTone=context.createBiquadFilter();
  roomTone.type='lowpass';
  roomTone.frequency.value=2350;
  sceneTone.connect(room).connect(roomTone).connect(wet).connect(musicLevel);
  for(const part of ['melody','harmony']){
    const gain=context.createGain();
    gain.gain.value=mix[part];
    gain.connect(bus);
    partBuses[part]=gain;
  }
}

export function setMusicScene(scene){
  const mix=sceneMixes[scene];
  if(!mix||scene===musicScene)return;
  musicScene=scene;
  if(!context)return;
  const now=context.currentTime;
  for(const part of ['melody','harmony']){
    partBuses[part].gain.setTargetAtTime(mix[part],now,.52);
  }
  sceneTone.gain.setTargetAtTime(mix.brightness,now,.6);
}

function scheduleBar(notes,time,shortRelease=false){
  for(const [offset,note,volume,part='harmony',held=1.35] of notes){
    playPiano(note,time+offset*beat,volume,held*beat,partBuses[part],shortRelease&&held<1?.071:.15);
  }
}

function schedule(){
  const now=context.currentTime;
  if(nextBarAt<now)nextBarAt=now+.03;
  if(nextBarAt>=now+.14)return;
  const festive=musicScene==='forming'||musicScene==='tree'||musicScene==='gift';
  if(festive){
    if(!christmasStarted&&!pickupScheduled){
      scheduleBar(christmasPickup,nextBarAt);
      pickupScheduled=true;
    }else{
      scheduleBar(christmas[christmasBar],nextBarAt,true);
      christmasStarted=true;
      christmasBar=(christmasBar+1)%christmas.length;
    }
  }else{
    christmasStarted=false;
    pickupScheduled=false;
    christmasBar=0;
    const arrangement=musicScene==='spreading'||musicScene==='sky'?starlight
      :musicScene==='descent'||musicScene==='clearing'?descent:night;
    scheduleBar(arrangement[nightBar],nextBarAt);
    nightBar=(nightBar+1)%night.length;
  }
  nextBarAt+=barSeconds;
}

function releaseVoices(now){
  for(const [voice,entry] of voices){
    const stop=entry.time>now?now:Math.min(entry.end,now+.14);
    voice.stop(stop);
    entry.end=stop;
  }
}

function pause(){
  clearInterval(timer);
  playing=false;
  if(output){
    const now=context.currentTime;
    output.gain.cancelScheduledValues(now);
    output.gain.setTargetAtTime(.0001,now,.035);
    releaseVoices(now);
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
  gain.setTargetAtTime(.76,time,.06);
  gain.setTargetAtTime(1,time+hold,.26);
}

export function playTreeChime(){
  if(!playing)return;
  const now=context.currentTime;
  giveChimeSpace(now,.38);
  for(const [i,note] of [67,72].entries())playPiano(note,now+i*.18,.060-i*.008,.45,output);
}

export function playStarCatch(){
  if(!playing)return;
  const now=context.currentTime;
  giveChimeSpace(now,.19);
  playPiano(76,now,.065,.36,output);
}

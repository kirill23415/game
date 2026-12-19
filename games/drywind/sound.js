import {KNIFE,BOMB} from './match.js?v=2';
import {guns} from './economy.js';
// Original procedural effects. Build the short samples once, then spatialize each voice.
export function sounds(){
  let ac,master,filter,compress,volume=.58;
  const samples={};
  function start(){
    if(!window.AudioContext)return;
    if(ac){if(ac.state==='suspended')ac.resume();return;}
    ac=new AudioContext();
    master=ac.createGain();filter=ac.createBiquadFilter();filter.type='lowpass';filter.frequency.value=20000;
    compress=ac.createDynamicsCompressor();compress.threshold.value=-16;compress.ratio.value=5;
    master.gain.value=volume;filter.connect(compress).connect(master).connect(ac.destination);
    function make(name,layers){
      const dur=Math.max(...layers.map(l=>l[0]+l[1]));
      const rate=ac.sampleRate,buf=ac.createBuffer(1,Math.ceil(rate*dur)+1,rate),out=buf.getChannelData(0);
      for(const [delay,len,amp,from,to,noise=0,attack=.001] of layers){
        let wave=0,s=0;
        for(let i=0;i<rate*len;i++){
          const t=i/rate,k=t/len,hz=from+(to-from)*k;
          wave+=hz*6.2831853/rate;
          s+=(Math.random()*2-1-s)*Math.min(1,hz*5/rate);
          const val=noise?s*noise:Math.sin(wave);
          out[Math.floor(delay*rate)+i]+=val*amp*Math.min(1,t/attack)*Math.exp(-5*k)*(1-k**4);
        }
      }
      samples[name]=buf;
    }
    const tick=[0,.052,.23,1450,660,1];
    make('buy',[[0,.047,.16,1100,510,1],[.037,.14,.12,760,805],[.088,.19,.09,1130,1150]]);
    make('reward',[[0,.16,.098,925,928],[.085,.27,.11,1469,1500]]);
    for(const [id,pitch,tail,crack] of [
      ['usp',250,.21,.23],['eagle',151,.65,.82],['tec',331,.28,.52],['ump',200,.36,.48],
      ['ak',189,.47,.86],['ssg',241,.77,.71],['awp',128,1.27,1]
    ]){
      const layers=[[0,.051,crack,11100,4900,1],[0,tail*.45,.82,pitch,43],
       [.004,tail*.54,.76,pitch*16,94,2],[.071,tail,.6,1460,128,2],[.143,tail,.47,724,163,2]];
      if(guns[id].scope)layers.push([tail*.39,.105,.35,4140,1450,1],[tail*.58,.15,.34,1370,340,2],[tail*.61,.091,.18,587,267]);
      if(id==='usp')layers.push([.037,.09,.16,480,172]);
      make('shot-'+id,layers);
    }
    make('click',[tick,[.016,.047,.09,810,550]]);
    make('step',[[0,.127,.53,580,80,2],[.03,.15,.25,4100,870,1],[0,.089,.13,144,61]]);
    make('jump',[[0,.24,.31,2800,640,1,.04],[0,.15,.24,161,96]]);
    make('land',[[0,.27,.54,158,46],[.022,.31,.51,1650,120,2],[.065,.16,.29,6500,820,1]]);
    make('shot',[[0,.045,.93,11900,4600,1],[0,.2,.88,211,42],[.005,.245,.88,3100,87,2],[.04,.36,.25,7100,1140,1],[.09,.6,.36,1410,262,2],[.2,.77,.17,640,80,3]]);
    make('impact',[[0,.085,.38,7510,1000,1],[.015,.145,.16,2200,410],[.04,.18,.21,1560,120,2]]);
    make('reload',[[0,.09,.43,3450,1910,1],[.023,.071,.32,475,295],[.19,.25,.27,2810,380,1],[.81,.12,.43,1500,710,2],[.84,.086,.26,319,173],[1.3,.15,.33,5900,1560,1],[1.43,.09,.33,440,171]]);
    make('loaded',[[0,.104,.34,890,550,2],[.017,.095,.15,296,90]]);
    make('equip',[[0,.29,.26,1830,3760,1,.045],[.125,.075,.22,720,192],tick]);
    make('aim',[[0,.165,.22,2170,3300,1.3,.018],[.063,.073,.11,370,270]]);
    make('lower',[[0,.174,.18,3100,1670,1.2,.013],[.057,.05,.083,290,167]]);
    make('crouch',[[0,.38,.28,1650,585,1.4,.046],[.088,.19,.09,156,73]]);
    make('rise',[[0,.27,.25,770,2110,1.45,.052],[.066,.18,.08,106,160]]);
    make('pin',[[0,.16,.19,2910,2910],[.021,.17,.13,3850,3700],[.097,.12,.4,1250,440,1]]);
    make('throw',[[0,.38,.35,1020,3400,1.3,.069],[.05,.14,.12,520,95]]);
    make('bounce',[[0,.143,.46,950,670,1.2],[0,.15,.26,740,620],[.007,.14,.175,1514,1462]]);
    make('blast',[[0,.105,.92,9900,810,1],[.01,.67,1,118,31],[0,1.3,.89,2550,85,2],[.11,1.8,.93,460,60,3],[.23,1,.45,4110,100,1]]);
    make('smoke',[[0,.2,.44,211,85],[0,4,.34,7700,960,1,.035],[.111,5,.25,1010,370,1.3,.2]]);
    make('flash',[[0,.24,.91,14000,2300,1],[0,.27,.5,710,81],[.03,.6,.5,4500,810,1]]);
    make('blind',[[0,5,.058,1821,1764,0,.03],[0,4.7,.054,1796,1752,0,.04]]);
    make('hurt',[[0,.19,.52,196,61],[.018,.142,.47,1270,400,1.9]]);
    make('hit',[[0,.035,.23,3000,1200,1],[.021,.064,.11,1254,910]]);
    make('kill',[[0,.18,.28,470,280],[.085,.24,.24,249,121]]);
    make('draw',[[0,.27,.36,6220,920,1.5],[.092,.31,.062,2530,2340],[.1,.21,.058,3515,3260]]);
    make('slash',[[0,.31,.66,1170,4580,1.9,.053],[.068,.21,.51,410,71,1.1],[.12,.14,.32,1600,140,1]]);
    make('case',[[0,.37,.47,690,120,2,.03],[.09,.17,.2,1608,269,1.5],[.19,.103,.11,680,680]]);
    make('keypad',[[0,.077,.19,1520,1040,1],[.008,.12,.074,1140,1139]]);
    make('use',[[0,.23,.17,360,660],[.119,.15,.16,790,990]]);
    make('pickup',[[0,.17,.22,505,801],[.09,.22,.14,803,1301]]);
    make('drop',[[0,.35,.61,190,43],[.06,.22,.65,1605,182,1.6]]);
    make('defused',[[0,.25,.15,920,920],[.18,.25,.17,763,763],[.34,.42,.18,490,490]]);
    make('boom',[[0,.16,.91,8700,310,1],[0,1.25,1.12,117,24],[.04,2,1,1120,53,3],[.17,2.4,.91,550,48,3],[.45,2.65,.6,345,64,3]]);
    make('beep',[[0,.145,.14,970,970]]);
    make('armed',[[0,.25,.16,760,960],[.2,.32,.16,1050,1050]]);
    make('round',[[0,.27,.23,426,326],[.203,.35,.165,426,426]]);
    make('go',[[0,.22,.21,469,800],[.156,.26,.18,724,996]]);
    make('win',[[0,.36,.21,653,653],[.18,.53,.2,977,977],[.32,.82,.16,1300,1300]]);
    make('loss',[[0,.64,.22,296,174],[.32,.93,.21,163,87]]);
  }
  function play(kind,e,listener,scale=1){
    if(!ac||volume===0)return;
    if(kind==='decoy')kind='shot';
    if(kind==='quiet'){kind='step';scale*=.23;}
    if(kind==='equip'&&e?.slot)kind=e.slot===KNIFE?'draw':e.slot===BOMB?'case':'pin';
    if(!Object.hasOwn(samples,kind))return;
    const source=ac.createBufferSource(),gain=ac.createGain(),pan=ac.createStereoPanner();
    const gun=e?.gun;
    source.buffer=kind==='shot'&&samples['shot-'+gun]?samples['shot-'+gun]:samples[kind];
    source.playbackRate.value=kind==='reload'&&guns[gun]?1.65/guns[gun].reload:.965+Math.random()*.07;
    if(listener&&Number.isFinite(e?.x)){
      const dx=e.x-listener.x,dz=e.z-listener.z,d=Math.hypot(dx,dz);
      const power=kind==='boom'?48:['shot','blast','flash','beep'].includes(kind)?11:4.7;
      scale/=1+(d/power)**1.65;
      pan.pan.value=Math.max(-1,Math.min(1,(dx*Math.cos(listener.yaw)-dz*Math.sin(listener.yaw))/Math.max(1.6,d)));
    }
    if(scale<.016)return;
    gain.gain.value=scale;
    source.connect(gain).connect(pan).connect(kind==='blind'?compress:filter);
    source.start();
  }
  return {start,play,set(v){volume=v;if(master)master.gain.setTargetAtTime(v,ac.currentTime,.015);},
    muffle(on){if(filter)filter.frequency.setTargetAtTime(on?670:18000,ac.currentTime,.12);}};
}

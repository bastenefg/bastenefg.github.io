"use strict";

// Oblique projection of a pass. The actual thickness ratio is preserved,
// with both thicknesses magnified to make individual layers visible.
function drawSerialPass(ctx, lane, state) {
  const c=ctx, W=160, D=46, depth=30, slope=.21;
  const thick=lane.h*1.28, level=100+state.completed*thick;
  const top=level+(state.done?0:thick);
  const pt=(x,y=0,z=0)=>[23+x+D*y,top+x*slope-depth*y-z];
  const far=([x,y])=>[x+D,y-depth];
  const wax='#ac7767';
  c.setTransform(c.canvas.width/300,0,0,c.canvas.height/190,0,0);
  c.clearRect(0,0,300,190);
  c.lineJoin='round';c.lineCap='round';
  function path(points,fill,line= wax,width=.85){
    c.beginPath();
    for(let j=0;j<points.length;j++)j?c.lineTo(...points[j]):c.moveTo(...points[j]);
    if(fill){c.closePath();c.fillStyle=fill;c.fill()}
    if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke()}
  }
  function gradient(from,to,...colors){
    const g=c.createLinearGradient(...from,...to);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  // Project the same tissue outline onto both the exposed face and the
  // departing section. Each index is a material coordinate along the cut.
  function tissue(edge,start,end,fill){
    const rim=[];
    const left=Math.max(start,13),right=Math.min(end,147);
    if(right<=left)return;
    for(const sign of [-1,1]){
      for(let i=left;i<=right;i++){
        const s=sign===-1?i:right+left-i;
        const a=(s-80)/67;
        const y=.51+.031*Math.sin(s*.11)+sign*Math.sqrt(1-a*a)*(.36+.032*Math.cos(s*.15));
        const p=edge[s];
        rim.push([p[0]+D*y,p[1]-depth*y]);
      }
    }
    path(rim,fill,'#cf797a',.6);
  }
  const base=top-146, A=pt(0),B=pt(W),C=far(B),F=pt(0,0,base),G=pt(W,0,base),J=far(G);
  c.save();c.shadowBlur=21;c.shadowColor='#15373a38';c.shadowOffsetY=7;
  path([F,G,J,far(F)],'#ddd2c5',null);c.restore();
  path([A,B,G,F],gradient(A,F,'#fce0be','#eac3ad'));
  path([B,C,J,G],gradient(C,G,'#deb69d','#c79a8d'));
  c.save();c.transform(1,slope,0,1,...A);
  c.beginPath();c.rect(0,0,W,-base);c.clip();
  c.beginPath();c.moveTo(13,-1);c.bezierCurveTo(20,19,44,27,75,20);
  c.bezierCurveTo(100,17,140,31,147,-1);
  c.fillStyle='#d17777a6';c.fill();c.restore();
  for(let j=state.completed+1;j<lane.count;j++){
    const z=top-100-j*thick;
    path([pt(0,0,z),pt(W,0,z),pt(W,1,z)],null,'#a66e5c99',.75);
  }
  path([A,B,C,far(A)],gradient(A,C,'#ffebcd','#fff6e7'));
  const surface=Array.from({length:W+1},(_,i)=>pt(i));
  tissue(surface,0,W,gradient(A,B,'#eb9698','#f4aaa0'));
  if(state.done)return;
  const {advance,handling}=state;
  const ease=x=>x*x*(3-2*x);
  const edgeX=W*(1-advance+ease(handling));
  const clearance=9*Math.sin(Math.PI*handling);
  const blade=(x,y,z)=>pt(edgeX+x,y,z+clearance);
  const front=-.12,back=1.12;
  const bevel=blade(29,front,15),tip=blade(0,front,0);
  path([tip,bevel,blade(62,front,18),blade(62,front,4)],gradient(tip,bevel,'#54727d','#263f4b'),'#344d53');
  for(const [a,b,p,q,colors] of [
    [0,29,0,15,['#819fa8','#e8f1f2','#9db5bf']],
    [29,62,15,18,['#9cb4bc','#e6efee','#a9bdc4']]
  ]){
    const corners=[blade(a,front,p),blade(b,front,q),blade(b,back,q),blade(a,back,p)];
    path(corners,gradient(corners[0],corners[2],...colors),'#657d84');
    path([corners[0],corners[3]],null,'white',1.2);
  }
  for(const x of [54,57]){
    const z=15+(x-29)/11;
    path([blade(x,front,z),blade(x,back,z)],null,'#78939c',.8);
  }
  // The ribbon first follows the bevel and then rolls into a circular arc.
  // Integrating the tangent keeps the length constant as material peels off.
  if(handling>=.78)return;
  c.save();
  c.translate(26*handling,-9*handling);
  c.globalAlpha=1-ease(Math.min(1,handling/.78));
  let x=0,z=thick;
  const sheet=[],underside=[],turns=[0];
  let direction=1;
  for(let i=0;i<=W;i++){
    const s=i-W*(1-advance);
    const theta=.5*Math.min(1,Math.max(0,(s+4)/8))+Math.max(0,s-32)/27.5;
    const dx=Math.cos(theta),dz=Math.sin(theta);
    sheet.push(pt(x,0,z));
    underside.push(pt(x+thick*dz,0,z-thick*dx));
    if(i>0&&i<W&&direction*((slope+depth/D)*dx-dz)<0){turns.push(i);direction*=-1}
    x+=dx;z+=dz;
  }
  turns.push(W);
  function face(from,to,backSide){
    const strip=sheet.slice(from,to+1);
    path([...strip,...strip.slice().reverse().map(far)],backSide?'#ffe4c6':'#fff3dc','#96655a',.7);
    tissue(sheet,from,to,backSide?'#e48c89':gradient(A,B,'#eb9896','#ffbab0'));
    path([...strip,...underside.slice(from,to+1).reverse()],'#f8ba9e','#a1615c',.75);
    path(strip,null,'#fff9e9',.9);
  }
  // At each extremum of projected depth the visible side switches.
  face(0,turns[1],false);
  if(turns.length===4)face(turns[2],W,false);
  if(turns.length>=3)face(turns[1],turns[2],true);
  c.restore();
}

// Compare 15 µm on one physical clock. The spine of each timeline is
// proportional to elapsed time, including handling after the final cut.
function initSerialCuts(){
  const get=id=>document.getElementById(id);
  const host=get('serial'), play=get('run-cuts'), rate=get('cut-rate'), bar=get('cut-clock');
  const equal=document.createElement('button');
  equal.type='button';equal.className='match-time';
  equal.onclick=()=>{
    const delay=get('delay');
    delay.value=equal.value;
    delay.dispatchEvent(new Event('input',{bubbles:true}));
  };
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const lanes=[1,2].map(i=>{
    const lane=document.createElement('div');
    lane.className='cut-lane';
    lane.innerHTML=`<strong></strong>
      <canvas width="600" height="380" aria-hidden="true"></canvas>
      <div class="pass-status"><span></span><b></b></div>
      <div class="pass-track" aria-hidden="true"><div></div><i></i></div>`;
    host.querySelector('.passes').append(lane);
    const q=s=>lane.querySelector(s);
    return {i,ctx:q('canvas').getContext('2d'),name:q('strong'),status:q('span'),finish:q('b'),
      track:q('.pass-track div'),cursor:q('.pass-track i')};
  });
  let time=0, end=0, delay=null, speed=3, frame=0, stamp=null, auto=false;
  const fmt=t=>Number(t.toFixed(1))+' s';
  function render(seconds){
    time=Math.min(end,Math.max(0,seconds));
    bar.value=time.toFixed(1);
    bar.style.setProperty('--p',100*time/end+'%');
    const reading=time.toFixed(1)+' s';
    get('elapsed').textContent=reading;
    const statuses=[];
    for(const lane of lanes){
      const {cut,cycle,count,total}=lane;
      const done=time>=total-1e-9;
      const completed=done?count:Math.floor((time+1e-9)/cycle);
      const within=Math.max(0,time-completed*cycle);
      const handling=!done&&delay>0&&within>=cut-1e-9;
      const state=done?'Finished':(handling?'Collect':'Cut')+' '+(completed+1)+' of '+count;
      lane.status.textContent=state;
      lane.status.dataset.phase=done?'done':handling?'handling':'cut';
      lane.cursor.style.left=(100*Math.min(total,time)/end)+'%';
      lane.track.style.setProperty('--progress',100*Math.min(total,time)/total+'%');
      statuses.push(lane.h+' µm, '+state);
      if(!done||!lane.ended){
        drawSerialPass(lane.ctx,lane,{advance:Math.min(1,within/cut),
          handling:handling?Math.min(1,(within-cut)/delay):0,completed,done});
      }
      lane.ended=done;
    }
    bar.setAttribute('aria-valuetext',reading+' of '+fmt(end)+'. '+statuses.join('. '));
  }
  function setPlay(on){
    play.title=on?'Pause cuts':'Play cuts';
    play.setAttribute('aria-label',play.title);
    play.querySelector('path').setAttribute('d',on?'M5 3h5v18H5zM15 3h5v18h-5z':'M6 3v18l15-9z');
  }
  function pause(){
    cancelAnimationFrame(frame);frame=0;stamp=null;auto=false;setPlay(false);
  }
  function advance(now){
    if(stamp!==null)render(time+(now-stamp)*speed/1000);
    stamp=now;
    if(time>=end)pause();
    else frame=requestAnimationFrame(advance);
  }
  function start(rewind=false){
    pause();
    if(rewind||time>=end)render(0);
    setPlay(true);
    frame=requestAnimationFrame(advance);
  }
  play.onclick=()=>frame?pause():start();
  get('cut-replay').onclick=()=>start(true);
  bar.onpointerdown=pause;
  bar.oninput=()=>{pause();render(+bar.value)};
  function setRate(x){
    speed=x;rate.textContent=x+'×';
    rate.setAttribute('aria-label','Playback speed '+x+' times. Change playback speed.');
  }
  rate.onclick=()=>setRate(speed===3?6:speed===6?1:3);
  setRate(speed);
  // Play once on entering the tab. Never restart a paused or scrubbed run.
  const observer=new IntersectionObserver(([entry])=>{
    if(host.hidden)return;
    if(entry.intersectionRatio>=.6){
      if(auto&&!reduced.matches&&!document.hidden)start(true);
    }else if(!entry.isIntersecting&&frame)pause();
  },{threshold:[0,.6]});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  reduced.addEventListener('change',()=>{if(reduced.matches)pause()});
  function update(serial){
    if(!serial){
      if(!host.hidden){pause();observer.unobserve(host);host.hidden=true}
      return;
    }
    const {setup,summary}=serial;
    if(!host.hidden&&delay===setup.overhead)return;
    const first=host.hidden, finished=time===end;
    const timing=Calc.time({...setup,depth:.015});
    end=Math.max(timing.t1,timing.t2);delay=setup.overhead;
    bar.max=end.toFixed(1);
    equal.value=timing.crossover;
    equal.innerHTML='Equal time<span>'+fmt(timing.crossover)+'</span>';
    equal.setAttribute('aria-pressed',delay===timing.crossover);
    for(const lane of lanes){
      const i=lane.i;
      lane.h=setup['h'+i];lane.count=timing['n'+i];lane.total=timing['t'+i];
      lane.cut=timing['cut'+i]/lane.count;lane.cycle=lane.cut+delay;
      lane.name.textContent=lane.h+' µm · '+setup['v'+i]+' mm/s';
      lane.finish.textContent=fmt(lane.total);
      lane.track.style.width=(100*lane.total/end)+'%';
      lane.track.style.setProperty('--cut',100*lane.cut/lane.cycle+'%');
      lane.track.innerHTML='<span></span>'.repeat(lane.count);
      lane.ended=false;
    }
    get('time-summary').textContent=summary;
    host.hidden=false;
    render(first?3.6:finished?end:time);
    if(first){setRate(3);auto=!reduced.matches;observer.observe(host)}
  }
  return {equal,update};
}

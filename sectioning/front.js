"use strict";

// Steady advance. Both the blade and the separation front translate to the left.
// The material marks pass through the bend at the same speed in the blade frame.
function initFront(host) {
  const id='cut-front-'+(initFront.count=(initFront.count||0)+1);
  host.innerHTML=`
    <style>
      .cut-front{font:13px/1.3 Arial,Helvetica,sans-serif;color:#122f39;container-type:inline-size;max-width:500px;margin:auto}
      .cut-front .front-scene{width:100%;height:auto;display:block;font:15px Arial,Helvetica,sans-serif;stroke-linejoin:round;stroke-linecap:round}
      @container(max-width:365px){.cut-front .front-scene{font-size:19px}}
      .cut-front .front-control{display:flex;align-items:center;gap:12px;color:#52666b;font-size:12px}
      .cut-front .front-control button{display:grid;place-items:center;flex:none;width:35px;height:35px;background:#005852;color:#fff;border:none;border-radius:50%;padding:0;cursor:pointer}
      .cut-front .front-control button:last-child{color:#52666b;background:none}
      .cut-front .front-control button:hover{background:#00786e;color:white}
      .cut-front .front-control input{min-width:0;flex:1;margin:0;accent-color:#006b64;height:35px;padding:0;border:0}
      .cut-front .front-control svg{width:18px;height:18px;display:block}
      @container(max-width:310px){.cut-front .front-control{gap:7px}}
      @media print{.cut-front .front-control{display:none}}
    </style>
    <div class="cut-front">
      <svg class="front-scene" viewBox="0 0 448 181" role="img"></svg>
      <div class="front-control">
        <button type="button" aria-label="Play blade pass"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 3v18l15-9z"/></svg></button>
        <input type="range" min="0" max="1000" value="500" aria-label="Blade position during a steady cut">
        <span>Not to scale</span>
        <button type="button" aria-label="Replay blade pass" title="Replay blade pass"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/></svg></button>
      </div>
    </div>`;
  const scene=host.querySelector('.front-scene'), slider=host.querySelector('input');
  const [play,replay]=host.querySelectorAll('button');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const fmt=x=>Number(x.toFixed(2));
  function distance(x){
    const n=x>=1000?x/1000:x,unit=x>=1000?'mm':'µm';
    return (n>=1e5||n<.1?n.toExponential(1):+n.toPrecision(3))+' '+unit;
  }
  const ink='#122f39',green='#006b64',red='#b13b51',amber='#a05008';
  let progress=.5, frame=0, stamp, auto=false, motion=null;

  // Use the blade-facing surface as the thin-strip centerline. Integrate
  // ds/dφ = √[sin ψ / sin(ψ − φ)] / κ_m with φ = ψ (2t − t²) to
  // remove the square-root singularity at contact. Plot the free tail straight.
  function strip({psi,k},lead,scale,thickness,zoom){
    const samples=[[-340,0,0],[-lead,0,0]];
    let x=-lead,z=0;
    const n=70;
    for(let i=0;i<n;i++){
      const u=(1-(i+.5)/n)**2, alpha=psi*(1-u);
      const ds=2*psi*scale/(n*k)*Math.sqrt(u*Math.sin(psi)/Math.sin(psi*u));
      x+=ds*Math.cos(alpha);
      z+=ds*Math.sin(alpha);
      samples.push([x,z,psi*(1-(1-(i+1)/n)**2)]);
    }
    samples.push([x+350*Math.cos(psi),z+350*Math.sin(psi),psi]);
    const edge=f=>samples.map(([x,z,a])=>{
      const tangent=Math.atan(zoom*Math.tan(a));
      return fmt(x-f*thickness*Math.sin(tangent))+' '+fmt(-zoom*z-f*thickness*Math.cos(tangent));
    });
    const bottom=edge(0),top=edge(1).reverse();
    return {shape:'M'+bottom.join('L')+'L'+top.join('L')+'Z',marks:'M'+edge(.51).join('L')};
  }
  function draw({d,limit,h,theta,c,leadFail,bendFail,thin}){
    // Reframe for very different lead lengths. The lead and its limit
    // always have identical scale. Show an arrow if the limit is offscreen.
    const scale=Math.max(25/d,157/(d+.65*limit)), lead=d*scale, allowed=limit*scale;
    const thick=Math.max(12,Math.min(19,h*scale));
    const bevel=Math.tan(theta*Math.PI/180), span=Math.min(c*scale,320);
    // For a very shallow bevel or a tiny crest, expand both vertical scales
    // together so the blade stays visible. This does not affect either lead.
    const zoom=Math.max(1,23/(bevel*Math.min(span,90)));
    const ramp=fmt(span*bevel*zoom);
    const {shape,marks}=strip(CutWindow.profile(d,theta,c),lead,scale,thick,zoom);
    const color=!thin?ink:leadFail?amber:bendFail?red:green;
    const note=!thin?'Check assumptions':leadFail&&bendFail?'Lead and bending risk':
      bendFail?'Tensile failure risk':leadFail?'Beyond the limit':'';
    const maxLabel=distance(limit),label=(leadFail&&distance(d)===maxLabel?'>':'')+distance(d);
    const bar=(width,y,stroke)=>`<path d="M0 ${y}H${-width} M0 ${y-4}v8 M${-width} ${y-4}v8" stroke="${stroke}" stroke-width="1.7"/>`;
    scene.setAttribute('aria-label',`Side view of a blade moving left. The separation front leads the blade by ${label}. The limit is ${maxLabel}. ${note?note+'. ':''}The vertical scale and section thickness are schematic.`);
    scene.innerHTML=`
      <defs>
        <linearGradient id="${id}-steel" x2=".9" y2=".3">
          <stop stop-color="#91adb6"/><stop offset=".53" stop-color="#e4eeee"/><stop offset="1" stop-color="#b5cbd0"/>
        </linearGradient>
        <linearGradient id="${id}-wax" x2="0" y2="1"><stop stop-color="#fff1db"/><stop offset="1" stop-color="#efc5a7"/></linearGradient>
        <linearGradient id="${id}-tissue" x2="0" y2="1"><stop stop-color="#f6b8a9"/><stop offset="1" stop-color="#df887f"/></linearGradient>
        <clipPath id="${id}-crop"><rect x="3" y="1" width="442" height="124" rx="4"/></clipPath>
      </defs>
      <g clip-path="url(#${id}-crop)">
        <path d="M0 97H448V127H0Z" fill="url(#${id}-wax)" stroke="#ae7566"/>
        <path d="M24 97H422Q409 105 411 112C380 132 334 106 304 117S224 117 200 113S156 129 126 120S61 126 35 112Z" fill="url(#${id}-tissue)"/>
        <path d="M58 105q11 8 29 3t29 3m50-1q16-6 34-1m63 3q11-8 31-3m27-3q17-3 32 4t34 0" fill="none" stroke="#c26765" stroke-width="2.2" opacity=".5"/>
        <g data-slide="" transform="translate(247 97)">
          <path d="M0 0L${fmt(span)} ${-ramp}H320L320 ${-Math.min(11,ramp*.4)}Z" fill="url(#${id}-steel)" stroke="#597680"/>
          <path d="M0 0L${fmt(span)} ${-ramp}L${fmt(span)} ${-ramp*.86}Z" fill="#719099" opacity=".55"/>
          <path d="M0 0L${fmt(span)} ${-ramp}" stroke="#34505f" stroke-width="1.4"/>
          <path d="${shape}" stroke="#a5625a" stroke-width="1.2" fill="#ffdfbd"/>
          <path d="${marks}" fill="none" stroke="#eea69b" stroke-width="${.64*thick}"/>
          <path data-marks="" d="${marks}" fill="none" stroke="#ac525b" stroke-width="${.31*thick}" stroke-dasharray="9 32 16 26 5 21" opacity=".54"/>
          ${leadFail?`<path d="M${-lead} 0H${-allowed}V28H${-lead}Z" fill="#efab44" opacity=".50"/>
            <path d="M${-lead} 0H${-allowed}" stroke="${amber}" stroke-width="3.6"/>`:''}
          ${bendFail&&thin?`<g transform="translate(${-lead} 0)">
            <path d="M0 0q9 0 19 -1" stroke="${red}" stroke-width="4" fill="none"/>
            <path d="M7 0l4 -5 -3 -1 5 -6" stroke="white" fill="none" stroke-width="5.4"/>
            <path d="M7 0l4 -5 -3 -1 5 -6" fill="none" stroke="#941737" stroke-width="2.8"/>
          </g>`:''}
          <circle cx="0" r="4.3" fill="${ink}" stroke="white" stroke-width="1.4"/>
          <circle cx="${-lead}" r="4.7" fill="${color}" stroke="white" stroke-width="1.4"/>
        </g>
      </g>
      <g data-dims="" fill="none">
        <path d="M0 104V165M${-lead} 104V141" stroke="#596a70" stroke-dasharray="3 3"/>
        <path d="M${-allowed} ${Math.abs(allowed-lead)<7?104:75}V165" stroke="#4a6264" stroke-dasharray="4 4" stroke-width="1.6"/>
        ${bar(lead,141,color)}
        ${bar(allowed,166,'#4a6264')}
      </g>
      <path data-off="" d="M13 161L5 166L13 171" stroke="#4a6264" stroke-width="2" fill="none"/>
      <path data-callout="" stroke="${color}" stroke-width="1.4" fill="none"/>
      <text x="10" y="21" fill="${ink}">Separation front</text>
      <text x="10" y="43" font-weight="bold" fill="${color}">${note}</text>
      <g fill="${ink}" stroke="white" stroke-width="4" style="paint-order:stroke fill">
        <text x="434" y="88" text-anchor="end">← Blade</text>
      </g>
      <text x="310" y="146" fill="${color}" font-weight="bold" ${label.length>7?'textLength="132" lengthAdjust="spacingAndGlyphs"':''}>Lead ${label}</text>
      <text x="310" y="171" fill="#40585c" ${maxLabel.length>7?'textLength="132" lengthAdjust="spacingAndGlyphs"':''}>Limit ${maxLabel}</text>`;
    const node=key=>scene.querySelector('[data-'+key+']');
    const body=node('slide'),marksPath=node('marks'),guide=node('dims'),off=node('off'),line=node('callout');
    motion=t=>{
      const tip=fmt(294-94*t),x=tip-lead;
      body.setAttribute('transform','translate('+tip+' 97)');
      marksPath.setAttribute('stroke-dashoffset',tip);
      guide.setAttribute('transform','translate('+tip+' 0)');
      off.setAttribute('visibility',tip<allowed?'visible':'hidden');
      const anchor=Math.min(114,x-8), y=note?51:29;
      line.setAttribute('d','M'+fmt(anchor)+' '+y+'L'+fmt(x)+' 69V90');
    };
    motion(progress);
  }
  function render(t){
    progress=t;
    motion(t);
    slider.value=Math.round(t*1000);
    slider.style.setProperty('--p',100*t+'%');
    slider.setAttribute('aria-valuetext',Math.round(t*100)+'% of blade pass');
  }
  function setPlay(on){
    play.title=on?'Pause blade pass':'Play blade pass';
    play.setAttribute('aria-label',play.title);
    play.querySelector('path').setAttribute('d',on?'M5 3h5v18H5zM15 3h5v18h-5z':'M6 3v18l15-9z');
  }
  function pause(){
    cancelAnimationFrame(frame);frame=0;stamp=null;auto=false;setPlay(false);
  }
  function advance(now){
    if(stamp!==null)render(Math.min(1,progress+(now-stamp)/4550));
    stamp=now;
    if(progress>=1)pause();
    else frame=requestAnimationFrame(advance);
  }
  function run(rewind){
    if(!motion)return;
    pause();
    if(rewind||progress>=1)render(0);
    setPlay(true);
    frame=requestAnimationFrame(advance);
  }
  play.onclick=()=>frame?pause():run(false);
  replay.onclick=()=>run(true);
  slider.onpointerdown=pause;
  slider.oninput=()=>{pause();if(motion)render(+slider.value/1000)};
  const observer=new IntersectionObserver(([entry])=>{
    if(auto&&entry.intersectionRatio>=.55&&!reduced.matches&&!document.hidden)run(true);
    if(!entry.isIntersecting&&frame)pause();
  },{threshold:[0,.55]});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  reduced.addEventListener('change',()=>{if(reduced.matches)pause()});
  function hide(){
    pause();observer.unobserve(host);motion=null;host.hidden=true;
  }
  function update(result){
    if(!result||![result.d,result.limit,result.c,result.h,result.theta].every(x=>Number.isFinite(x)&&x>0))return hide();
    const first=!motion;
    draw(result);host.hidden=false;
    if(first){
      render(.5);auto=!reduced.matches;observer.observe(host);
    }
  }
  return {update,hide};
}

"use strict";
// Orientation strains and tolerance in percent. Measured spacings in µm, bevel lengths in mm.
// Feed in mm/s, stroke in mm, frequency in Hz. Angles in degrees.
const Calc = (() => {
  const rad = Math.PI / 180;
  function orientation({along:a,across:b,angle,eta,pair}) {
    const A=a*a, B=b*b, tolerance=eta/100, diff=B-A;
    const toAngle=t=>Math.asin(Math.sqrt(Math.max(0,Math.min(1,t))))/rad;
    // The reference angle is measured in the block. Negative strain is shortening.
    const strain=x=>{
      const stretch=a===b?a:Math.hypot(a*Math.cos(x*rad),b*Math.sin(x*rad));
      return Math.abs(stretch-1)<1e-14?0:100*(stretch-1);
    };
    const loss=x=>Math.abs(strain(x));
    const worst=x=>pair?Math.max(loss(x),loss(90-x)):loss(x);
    // Intersect the admissible range of sin²(angle) with its reflection for a second axis.
    let low=0,high=1;
    if (diff===0) {
      if (Math.abs(1-a)>tolerance+1e-14) low=2;
    } else {
      const ends=[(Math.max(0,1-tolerance)**2-A)/diff,((1+tolerance)**2-A)/diff];
      low=Math.max(0,Math.min(...ends));
      high=Math.min(1,Math.max(...ends));
      if(pair) [low,high]=[Math.max(low,1-high),Math.min(high,1-low)];
    }
    if(low>high && low-high<1e-12)low=high=(low+high)/2;
    const optimum=pair?45:diff===0?angle:toAngle((1-A)/diff);
    return {min:low<=high?toAngle(low):null,max:low<=high?toAngle(high):null,
      optimum,best:worst(optimum),first:strain(angle),second:pair?strain(90-angle):null,
      error:worst(angle),pass:worst(angle)<=eta+1e-11,strain,loss,worst};
  }
  function measured({rows,s,thick,space}) {
    const results=rows.map(({set,mount,image})=>{
      const dt=mount==null||set==null?null:100*(mount/set-1);
      const ds=image==null||s==null?null:100*(image/s-1);
      const t=dt==null?null:Math.abs(dt)<=thick+1e-10;
      const p=ds==null?null:Math.abs(ds)<=space+1e-10;
      return {set,mount,image,dt,ds,t,p,pass:t===false||p===false?false:t&&p?true:null};
    });
    const first=k=>results.filter(r=>r[k]).sort((a,b)=>a.set-b.set)[0]?.set??null;
    return {results,thinnest:first("t"),joint:first("pass")};
  }
  function time({h1,h2,v1,v2,depth,travel,overhead,force,fref,fbase,rho}) {
    const n=h=>Math.max(1,Math.ceil(depth*1000/h-1e-12));
    const n1=n(h1),n2=n(h2),cut1=n1*travel/v1,cut2=n2*travel/v2;
    const t1=cut1+n1*overhead,t2=cut2+n2*overhead;
    const crossover=n1===n2?null:(cut1-cut2)/(n2-n1);
    const q=fref!=null && fbase!=null && Math.abs(v2/v1-2)<1e-10;
    const limit=q&&rho!=null?2*fref/(1+1/Math.sqrt(rho)):null;
    return {n1,n2,cut1,cut2,t1,t2,crossover,percent:100*(t2/t1-1),
      headroom:q?100*(fref/fbase-1):null,limit,forceRatio:q&&force!=null?force/fref:null};
  }
  function vibration({u1,u2,f1,f2,s1,s2,feedErr,freqErr,z}){
    const fl=f2*(1-freqErr/100),fh=f2*(1+freqErr/100);
    const ul=u2*(1-feedErr/100),uh=u2*(1+feedErr/100);
    const pitch=1000*u1/f1,low=1000*ul/fh,high=1000*uh/fl;
    const target=u1*f2/f1,stroke=s1*f1/f2,cap=s1*f1/fh;
    const speed=s2/cap, setCap=target*(1-freqErr/100)/(1+feedErr/100);
    const dev=Math.max(Math.abs(ul*f1/fh-u1),Math.abs(uh*f1/fl-u1));
    const gamma=dev<1e-14*u1?0:z==null?null:dev*z;
    const work=fl>=f1&&gamma!=null?u1/ul*speed**2*(Math.hypot(1,gamma/2)+gamma/2)**2:null;
    return {pitch,low,high,target,stroke,cap,speed,setCap,dev,gamma,work,fl,fh,ul,uh};
  }
  function bevel({h,c,d,theta,eps}){
    const e=eps/100;
    const kg=(a,x)=>{
      const r=Math.min(c,x*Math.cos(a*rad)),y=r*Math.tan(a*rad);
      return 2*y/((x+r)**2+y*y);
    };
    const K=kg(theta,d), limit=(a,x)=>2*e/((1+e)*kg(a,x));
    let l=0,r=h*(1+e)*Math.tan(theta*rad/2)/(2*e);
    for(let i=0;i<80;i++){const m=(l+r)/2;if(limit(theta,m)>h) r=m;else l=m;}
    const max=limit(theta,d);
    return {K,max,minLead:r,required:h*K>=1?null:100*h*K/(2-h*K),pass:h*K<1&&h<max*(1-1e-13),
      limit};
  }
  return {orientation,measured,time,vibration,bevel};
})();
if(typeof module!=="undefined")module.exports=Calc;

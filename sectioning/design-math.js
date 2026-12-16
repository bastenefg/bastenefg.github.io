"use strict";
// Thin elastic arm, freely sliding over a finite bevel. MPa × µm = J/m².
// Internal angles are in radians. The interface takes degrees and percent.
const CutWindow=(()=>{
  const defaults=Object.freeze({E:100,gc:.05,h:30,limit:550,theta:25,c:1500,ef:1.2,
    ratio:1,beta:1,loss:.06,span:2,eta:.12});
  // 16-point Gauss–Legendre rule after u=psi*t² removes the endpoint root.
  const nodes=[.09501250983763744,.2816035507792589,.4580167776572274,.6178762444026438,
    .755404408355003,.8656312023878318,.9445750230732326,.9894009349916499];
  const weights=[.1894506104550685,.1826034150449236,.16915651939500254,.14959598881657673,
    .12462897125553387,.09515851168249278,.06225352393864789,.027152459411754095];
  function mu(psi){
    let sum=0;
    for(let i=0;i<nodes.length;i++){
      const a=(1-nodes[i])/2,b=1-a;
      sum+=weights[i]*(a*Math.sqrt(Math.sin(psi*a*a))+b*Math.sqrt(Math.sin(psi*b*b)));
    }
    return psi*sum/(2*Math.sqrt(Math.sin(psi)));
  }
  function bisect(top,above){
    let low=0;
    for(let i=0;i<54;i++){
      const mid=(top+low)/2;
      if(above(mid))top=mid;else low=mid;
    }
    return (top+low)/2;
  }
  function arm(theta,c){
    const a=theta*Math.PI/180, s=Math.sin(a),b=Math.cos(a),m=mu(a);
    const slope=b*(s/m-b),z=c*Math.tan(a);
    function at(d){
      if(d*slope<=c)return {psi:a,r:d*slope,k:2*m/d};
      const angle=Math.atan2(z,d+c);
      const psi=bisect(a,p=>p-Math.atan(mu(p))>angle);
      return {psi,r:c,k:2*Math.sin(psi)/((d+c)*Math.cos(psi)+z*Math.sin(psi))};
    }
    // At crest contact, z = X(sin psi − mu cos psi), X = 2 sin psi / k.
    function inverse(k){
      const d=2*m/k;
      if(d*slope<=c)return d;
      const psi=bisect(a,p=>2*Math.sin(p)*(Math.sin(p)-mu(p)*Math.cos(p))>k*z);
      return 2*Math.sin(psi)*(Math.cos(psi)+mu(psi)*Math.sin(psi))/k-c;
    }
    return {at,inverse};
  }
  const profile=(d,theta,c)=>arm(theta,c).at(d);
  function solve(v){
    const {E,gc,h,limit,theta,c,ef,ratio,beta,loss,span,eta}=v;
    if(![E,gc,h,limit,theta,c,ef,ratio,span,eta].every(x=>Number.isFinite(x)&&x>0)||
       ![beta,loss].every(x=>Number.isFinite(x)&&x>=0)||theta>=90)throw new RangeError('Invalid design inputs');
    const blade=arm(theta,c),k=blade.at(limit).k;
    const lo=E*h**3*k*k/24,hi=E*h*(ef/100)**2/6;
    const cap=beta===0?Infinity:eta/100*span*ratio*E/(2*beta)-loss;
    const eps=100*Math.sqrt(6*gc/(E*h)),delta=200*beta*(gc+loss)/(span*ratio*E);
    const d=blade.inverse(2*eps/(100*h));
    // Include equality for lead and imaging. The tensile limit is strict.
    const less=(x,y)=>x<y && (!Number.isFinite(y)||y-x>32*Number.EPSILON*Math.max(Math.abs(x),Math.abs(y)));
    const leadFail=less(gc,lo),bendFail=!less(gc,hi),imageFail=less(eta,delta);
    const empty=!less(lo,hi)||less(cap,lo);
    // Intersect the imaging and lead boundaries at fixed modulus ratio.
    // Infinity denotes no overlap at any positive modulus. Zero means that
    // every positive modulus admits an energy in the mathematical interval.
    const slope=beta===0?Infinity:eta/100*span*ratio/(2*beta);
    const minE=!less(lo,hi)||less(slope,lo/E)?Infinity:
      !beta||!loss?0:less(lo/E,slope)?loss/(slope-lo/E):Infinity;
    const switchE=Number.isFinite(minE)&&beta&&loss&&less(hi/E,slope)?loss/(slope-hi/E):null;
    // Flags guide interpretation of the asymptotic model, not physical cutoffs.
    const thin=h/d<=.1+1e-12&&h/limit<=.1+1e-12&&eps<=5+1e-12;
    return {...v,d,k,lo,hi,cap,eps,delta,leadFail,bendFail,imageFail,thin,empty,minE,switchE};
  }
  return {defaults,profile,solve};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=CutWindow;

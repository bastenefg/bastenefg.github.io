"use strict";
// Thin elastic arm, freely sliding over a finite bevel. MPa × µm = J/m².
// Internal angles are in radians. The interface takes degrees and percent.
const CutWindow=(()=>{
  const defaults=Object.freeze({E:100,gc:.05,h:30,limit:550,theta:25,c:1500,ef:1.2,
    ratio:1,beta:1,loss:.06,span:2,eta:.12});
  // Reference tests are independent of the tensile presets. Energies in J/m²,
  // moduli in MPa. Never treat gross cutting work or gel tearing as measured Gc.
  const waxEnergy={kind:'surface',gamma:.03478,doi:'10.1016/j.jppr.2018.07.007',
    workDoi:'10.1186/s10033-022-00722-3',width:.028,force:[.17,.50]};
  const lowMelt=(percent,energy,error,E,dE)=>({kind:'shear',percent,energy,error,E,dE,
    doi:'10.7488/ERA/1495'});
  const wax={source:'Veale et al. (2018)',doi:'10.1016/j.actaastro.2018.07.042',
    reference:waxEnergy,condition:'Unfilled Sasolwax 0907, tested in tension at 1 mm/min (Tables 1–2). At 23 °C we use the strain at peak stress as the tensile limit. At 30 and 40 °C we use the reported strain at failure.'};
  const agar={source:'Normand et al. (2000)',doi:'10.1021/bm005583j',
    condition:'High-viscosity agarose in water at 10 °C. Mass fractions. Logarithmic failure strains converted to engineering strains, Tables 3 and 5.'};
  const gel={source:'Noshadi et al. (2017)',doi:'10.1038/s41598-017-04280-w',
    condition:'15% w/v, without ionic liquid. Conditioned in buffer at 37 °C. Tensile tests at 1 mm/min, Figs. 3 and S4.'};
  const resin={source:'Chang et al. (2010)',doi:'10.3144/expresspolymlett.2010.8',
    condition:'Unfilled poly(methyl methacrylate) at room temperature. Tensile test at 0.5 mm/min, Table 1.'};
  const materials=Object.freeze({
    wax23:{...wax,name:'Paraffin · 23 °C',E:512,ef:1.05},
    wax30:{...wax,name:'Paraffin · 30 °C',E:308,ef:2.60},
    wax40:{...wax,name:'Paraffin · 40 °C',E:156,ef:4.20},
    pmma:{...resin,name:'PMMA · neat resin',E:1400,ef:1.29},
    agar1:{...agar,name:'Agarose · 1%',E:.0837,ef:23.12,reference:lowMelt(1,.19,.02,.012,.002)},
    agar2:{...agar,name:'Agarose · 2%',E:.2885,ef:23.24,reference:lowMelt(2,.42,.15,.060,.006)},
    agar3:{...agar,name:'Agarose · 3%',E:.629,ef:23.74,reference:lowMelt(3,.48,.19,.114,.003)},
    gelma:{...gel,name:'GelMA · 15%',E:.0893,ef:13.93,condition:'Gelatin methacryloyl. '+gel.condition},
    pegda:{...gel,name:'PEGDA · 15%',E:.060,ef:9.28,condition:'Poly(ethylene glycol) diacrylate. '+gel.condition}
  });
  const material=id=>Object.hasOwn(materials,id)?materials[id]:null;
  function trial(id){
    const m=material(id);
    if(!m)return {...defaults};
    // Round 2γ to the same resolution as the overview slider.
    const gc=m.reference?.kind==='surface'?+(2*m.reference.gamma).toFixed(3):m.E<1?.00006:.16;
    return {...defaults,E:m.E,ef:m.ef,gc,loss:0};
  }
  // Test the small-strain assumption using only the matched low-melt data.
  function shearCheck(ref,h,offset=0){
    const gamma=ref.energy+offset*ref.error,ceiling=ref.E*h*.05**2/6;
    return {gamma,ceiling,ratio:gamma/ceiling};
  }
  // The model and URLs always use MPa and J/m². The plots use smaller units for gels.
  function scales(id){
    const m=material(id);
    if(!m)return {x:200,y:.15,factor:1};
    const x=m.E<.1?.16:m.E<1?.8:m.E<800?800:2000;
    return {x,y:x/1000,factor:m.E<1?1000:1};
  }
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
  function fromLead({E,h,theta,c},d){
    if(![E,h,theta,c,d].every(x=>Number.isFinite(x)&&x>0)||theta>=90)
      throw new RangeError('Invalid lead or geometry');
    const k=profile(d,theta,c).k;
    return {gc:E*h**3*k*k/24,aspect:h/d,eps:50*h*k};
  }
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
  return {defaults,profile,solve,materials,material,trial,scales,shearCheck,fromLead};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=CutWindow;

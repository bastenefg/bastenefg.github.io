"use strict";
(()=>{
const $=s=>document.getElementById(s);
const frac=(a,b)=>'<span class="frac"><span>'+a+'</span><span>'+b+'</span></span>';
const f=(v,n=2)=>Number(v.toFixed(n)).toString();
const ref=(key,text)=>'<a href="#ref-'+key+'">'+text+'</a>';
const sliders=(id,txt,min,max,step,initial,unit)=>({id,txt,min,max,step,initial,unit});
const choose=(id,txt,choices,initial)=>({id,txt,choices,initial});
const orient=[[.934*.984*1.010,.994*.994*1.005],[.928*.977*1.005,.987*.992*1.004]];
const cases={
 orientation:{
   title:"Orientation",icon:"M4 9l12-6 5 12-12 6zM5 18l14-12M13 7l6-1-2 6",
   label:"Paraffin sections · Rat testis",
   claim:"Strain along an anatomical axis",
   why:"In the first series of 5 µm sections studied by "+ref("x","Xiang et al.")+", we estimate 7.2% shortening along the cut and 0.7% across it after coverslipping. Rotating the block changes how much a structure shortens along its length and width.",
   eq:'<math aria-label="Engineering strain along an axis at angle phi equals the stretch along that axis minus one"><mi>ε</mi><mo stretchy="false">(</mo><mi>φ</mi><mo stretchy="false">)</mo><mo>=</mo><msqrt><msubsup><mi>λ</mi><mo>∥</mo><mn>2</mn></msubsup><msup><mi>cos</mi><mn>2</mn></msup><mi>φ</mi><mo>+</mo><msubsup><mi>λ</mi><mo>⊥</mo><mn>2</mn></msubsup><msup><mi>sin</mi><mn>2</mn></msup><mi>φ</mi></msqrt><mo>−</mo><mn>1</mn></math>',
   defs:[
     ["<i>φ</i>","Angle in the block between the structure’s long axis and blade travel (degrees)."],
     ["<i>λ</i><sub>∥</sub>, <i>λ</i><sub>⊥</sub>","Stretches along and across the cut, respectively. Each is the diameter after coverslipping divided by the corresponding diameter in the block."],
     ["<i>ε</i>(<i>φ</i>)","Engineering strain along the structure’s long axis. We divide the change in length by the original length. Shortening gives a negative strain."],
     ["<i>ε</i>(90° − <i>φ</i>)","Engineering strain along the perpendicular axis."]
   ],
   detail:"<p>We estimate the principal stretches from changes in section diameter between the block and the coverslipped section. In the first series, λ<sub>∥</sub> and λ<sub>⊥</sub> are 0.9282 and 0.9930 at 5 µm, and 0.9112 and 0.9830 at 10 µm. These estimates include deformation during processing.</p><p>We assume uniform stretches along and across the cut and hold them fixed as the block rotates. Cutting at 45° equalizes the strains along the two anatomical axes and minimizes the larger absolute strain. The angle between the axes can still change.</p>",
   open:"Try your own measurements",
   controls:[sliders("angle","Angle <i>φ</i>",0,90,1,45,"°"),choose("sample","Section thickness",["5 µm","10 µm"],0)],
   calc({angle,sample}){
     const [along,across]=orient[sample];
     const r=Calc.orientation({along,across,angle,eta:5,pair:true});
     const pct=x=>x.toFixed(2).replace("-","−")+"%";
     const head=angle===45?pct(r.first)+" along both axes":"Length&nbsp;"+pct(r.first)+" · Width&nbsp;"+pct(r.second);
     const note=r.min==null?"No angle keeps shortening within 5% along both axes."+(angle===45?"":" At 45°, both shorten by "+pct(r.best)+"."):"Shortening stays within 5% along both axes between "+f(r.min,1)+"° and "+f(r.max,1)+"°.";
     return {head,note,warn:!r.pass,href:'index.html#orientation?preset='+(sample?2:0)+'&pair=1&angle='+angle+'&eta=5',
       chart:{xx:[0,15,30,45,60,75,90],yy:[-10,-8,-6,-4,-2,0],x:angle,xLabel:"Angle to blade travel (°)",yLabel:"Engineering strain (%)",lines:[["Length",r.strain],["Width",x=>r.strain(90-x)]],level:[-5,"−5% limit"],shade:r.min===null?null:[r.min,r.max]}};
   }
 },
 stiffness:{
   title:"Stiffness",icon:"M3 15h18M5 12h14M7 3v3a5 5 0 0 0 10 0V3M9 19h6M12 15v6",
   label:"Embedding media · Elastic example",
   claim:"Strain and contact pressure",
   why:"At fixed loads, doubling Young’s modulus halves the upper bound on the magnitude of the strain at imaging. The contact narrows by 29%, so the same normal force produces a 41% higher peak pressure.",
   eq:`<div class="elastic-equations">
     <math displaystyle="true" aria-label="Engineering strain is the change in length divided by the initial length. Its magnitude is at most twice r I times C q divided by E times the initial length.">
       <mi>ε</mi><mo>=</mo><mfrac><mrow><msub><mi>s</mi><mi mathvariant="normal">I</mi></msub><mo>−</mo><msub><mi>s</mi><mi mathvariant="normal">B</mi></msub></mrow><msub><mi>s</mi><mi mathvariant="normal">B</mi></msub></mfrac>
       <mo>,</mo><mspace width="0.9em"/><mrow><mo>|</mo><mi>ε</mi><mo>|</mo></mrow><mo>≤</mo>
       <mfrac><mrow><mn>2</mn><msub><mi>r</mi><mi mathvariant="normal">I</mi></msub><mi>C</mi><mi>q</mi></mrow><mrow><mi>E</mi><msub><mi>s</mi><mi mathvariant="normal">B</mi></msub></mrow></mfrac>
     </math>
     <math displaystyle="true" aria-label="The contact half-width a is the square root of three times the normal line load times the tip radius divided by pi E.">
       <mi>a</mi><mo>=</mo><msqrt><mfrac><mrow><mn>3</mn><msub><mi>q</mi><mi>n</mi></msub><mi>R</mi></mrow><mrow><mi>π</mi><mi>E</mi></mrow></mfrac></msqrt>
     </math>
     <math displaystyle="true" aria-label="Peak pressure is twice the normal line load divided by pi a, equal to the square root of four E times the normal line load divided by three pi R.">
       <msub><mi>p</mi><mn>0</mn></msub><mo>=</mo><mfrac><mrow><mn>2</mn><msub><mi>q</mi><mi>n</mi></msub></mrow><mrow><mi>π</mi><mi>a</mi></mrow></mfrac>
       <mo>=</mo><msqrt><mfrac><mrow><mn>4</mn><mi>E</mi><msub><mi>q</mi><mi>n</mi></msub></mrow><mrow><mn>3</mn><mi>π</mi><mi>R</mi></mrow></mfrac></msqrt>
     </math>
   </div>`,
   defs:[
     ["<i>ε</i>","Engineering strain between two points from the block to the slide. Shortening gives a negative strain."],
     ["<i>s</i><sub>B</sub>, <i>s</i><sub>I</sub>","Distance between those points in the block (here 20 µm) and at imaging, respectively."],
     ["<i>E</i>","Young’s modulus of the elastic block (MPa)."],
     ["<i>q</i>","Effective forward force on the block per unit blade edge length (N/m)."],
     ["<i>C</i>","Dimensionless factor set by the geometry and the position of each point. We use the larger of the two products <i>Cq</i>."],
     ["<i>r</i><sub>I</sub>","Upper bound on each point’s residual displacement relative to the larger peak forward displacement during cutting, <i>Cq</i>/<i>E</i>. Here <i>r</i><sub>I</sub> = 0.10."],
     ["<i>q</i><sub>n</sub>","Normal force on the block per unit blade edge length (here 1 N/m)."],
     ["<i>R</i>","Local radius of the blade tip (here 1 µm)."],
     ["<i>a</i>","Half the width of the contact between blade and block (µm)."],
     ["<i>p</i><sub>0</sub>","Peak normal pressure at the center of contact (MPa)."]
   ],
   detail:"<p>At the default settings, the larger peak displacement is 5 µm. Each point can remain displaced by up to 0.5 µm at imaging. If two points initially 20 µm apart each move 0.5 µm toward one another, the strain is −5%. Moving them apart by the same amount gives +5%. A rigid translation gives zero strain.</p><p>We model the blade tip as a rigid parabola indenting an incompressible elastic half-space in plane strain, with frictionless contact. The pressure follows a semi-elliptical profile. The area under each profile equals the normal line load <i>q</i><sub>n</sub>, which we hold fixed as we vary the forward load and modulus.</p><p>For a viscoelastic block, the strain bound uses the effective modulus over the loading time in place of <i>E</i>. The pressure calculation here assumes elasticity.</p>",
   open:"Compare candidate materials",
   controls:[sliders("E","Young’s modulus <i>E</i>",.10,1,.01,.4," MPa"),sliders("load","Effective load <i>Cq</i>",.2,3,.1,2," N/m")],
   calc({E,load}){
     // MPa × µm = N/m. The strain bound is displayed as a percentage.
     const sB=20,rI=.10,qn=1,R=1,tolerance=5;
     const bound=x=>100*2*rI*load/(x*sB);
     function contact(modulus){
       const a=Math.sqrt(3*qn*R/(Math.PI*modulus));
       return {modulus,a,p0:2*qn/(Math.PI*a)};
     }
     const selected=contact(E),reference=contact(.2),passes=bound(E)<=tolerance+1e-10;
     const top=Math.max(10,Math.ceil(bound(.1)/10-1e-10)*10);
     const note=(passes?'The bound meets':'The bound exceeds')+' the 5% strain tolerance. The contact half-width is '+selected.a.toFixed(2)+' µm and the peak pressure is '+selected.p0.toFixed(3)+' MPa.';
     return {head:'|ε| ≤ '+bound(E).toFixed(2)+'%',note,warn:!passes,href:'materials.html#papers',
       chart:{xx:[.1,.2,.4,.6,.8,1],yy:Array.from({length:top/5+1},(_,i)=>5*i),x:E,xLabel:"Young’s modulus (MPa)",yLabel:"Strain bound (%)",lines:[["Strain bound",bound]],level:[tolerance,"5% tolerance"],profile:{selected,reference}}};
   }
 },
 speed:{
   title:"Cutting speed",icon:"M3 16a9 9 0 0 1 18 0M12 16l4-7M5 20h14M5 10l2 1M12 7V5M18 11l2-1",
   label:"Paraffin sections · Liver",
   claim:"Thinner sections can leave room to cut faster",
   why:"At 4 mm/s, "+ref("s","Satoh et al.")+" measured a force of 1.043 N at 5 µm and 0.787 N at 3 µm. We estimate how much the force could rise at 3 µm if we doubled the speed while keeping the original bound on strain magnitude.",
   eq:'<span>0.75 '+frac('<i>F</i><sub>new</sub>','<i>F</i><sub>ref</sub>')+' ≤ '+frac('<i>Δ</i><sub>new</sub>','<i>Δ</i><sub>ref</sub>')+' ≤ '+frac('<i>F</i><sub>new</sub>','<i>F</i><sub>ref</sub>')+'</span>',
   defs:[
     ["<i>F</i><sub>ref</sub>","Forward cutting force measured at 5 µm and 4 mm/s (1.043 N)."],
     ["<i>F</i><sub>new</sub>","Assumed forward force at 3 µm and 8 mm/s. The slider sets the percentage increase over the 0.787 N measured at 3 µm and 4 mm/s."],
     ["<i>Δ</i><sub>ref</sub>, <i>Δ</i><sub>new</sub>","Upper bounds on the magnitude of the engineering strain from block to slide for the reference and proposed cuts, respectively."]
   ],
   detail:"<p>We define strain as the change in distance between two points divided by their initial distance in the block. For the same initial distance in both cuts, the ratio of strain bounds is the force ratio times <i>J</i>(<i>T</i>/2)/<i>J</i>(<i>T</i>), where <i>J</i> is creep compliance and <i>T</i> is the original loading time. We assume a positive retardation spectrum, a long-time to instantaneous compliance ratio of 4, and unchanged contact geometry, transfer and recovery.</p><p>For a block depth of 300 µm, changing the setting from 5 to 3 µm increases the number of passes from 60 to 100. Each pass travels 40 mm. We assign the same handling time to both settings.</p>",
   open:"Compare total cutting times",
   controls:[sliders("gain","Force rise",0,80,1,20,"%"),sliders("delay","Handling per pass",0,6,.1,1," s")],
   calc({gain,delay}){
     const value=x=>.787*(1+x/100),hi=x=>value(x)/1.043,lo=x=>.75*hi(x);
     const a=Calc.time({h1:5,h2:3,v1:4,v2:8,travel:40,depth:.3,overhead:delay,fref:1.043,fbase:.787,rho:4});
     return {head:f(100*lo(gain),1)+'–'+f(100*hi(gain),1)+'% of the original strain bound',note:'A force rise of up to '+f(a.headroom,1)+'% keeps the upper estimate within the original strain bound. '+(a.t1===a.t2?'Both protocols take the same time.':'Including handling, the new protocol takes '+f(Math.abs(a.t2-a.t1),1)+' s '+(a.t2<a.t1?'less.':'longer.')),warn:hi(gain)>1,
       href:'index.html#time?force='+value(gain).toFixed(5)+'&overhead='+delay,
       chart:{xx:[0,20,40,60,80],yy:[40,60,80,100,120,140],x:gain,xLabel:"Assumed force rise at 3 µm (%)",yLabel:"Relative strain bound (%)",lines:[["Lower estimate",x=>100*lo(x)],["Upper estimate",x=>100*hi(x)]],level:[100,"Reference"],shade:[0,a.headroom]}};
   }
 },
 vibration:{
   title:"Vibratome",icon:"M1 12h2c2 0 2-8 4-8s3 16 5 16 3-16 5-16 2 8 4 8h2",
   label:"Vibratome · Fixed human brain",
   claim:"A faster cut can require less lateral work",
   why:"Starting at 0.30 mm/s and 60 Hz, we increase feed and frequency by the same factor and divide the stroke by that factor. The blade maintains its advance per cycle and mean lateral speed. Subscripts 1 and 2 denote the initial and proposed settings, respectively.",
   eq:'<span>'+frac('<i>U</i><sub>2</sub>','<i>U</i><sub>1</sub>')+' = '+frac('<i>f</i><sub>2</sub>','<i>f</i><sub>1</sub>')+' = '+frac('<i>S</i><sub>1</sub>','<i>S</i><sub>2</sub>')+' = <i>k</i></span><span>'+frac('<i>P</i><sub><i>y</i>,2</sub>','<i>U</i><sub>2</sub>')+' ≤ '+frac('1','<i>k</i>')+' '+frac('<i>P</i><sub><i>y</i>,1</sub>','<i>U</i><sub>1</sub>')+'</span>',
   defs:[
     ["<i>U</i>","Forward speed of the blade relative to the block (mm/s)."],
     ["<i>f</i>","Frequency of lateral oscillation along the blade edge (Hz)."],
     ["<i>S</i>","Peak-to-peak lateral stroke under load (mm)."],
     ["<i>k</i>","Factor by which we increase both feed and frequency (<i>k</i> ≥ 1)."],
     ["<i>P</i><sub><i>y</i></sub>","Mean lateral power supplied at the blade–block contact per unit edge length (W/m), including slip dissipation."],
     ["<i>P</i><sub><i>y</i></sub>/<i>U</i>","Lateral work per unit area cut (J/m²), using <i>U</i> in m/s."]
   ],
   detail:"<p>"+ref("k","Ku et al.")+" used 0.30 mm/s at 60 Hz for 2 mm brain sections. We assume the initial stroke under load. In each cycle the blade advances <i>U</i>/<i>f</i> and travels a distance <i>S</i> in each lateral direction, giving a mean lateral speed of 2<i>Sf</i>.</p><p>The result assumes continued cutting, a linearly viscoelastic layer with a positive retardation spectrum, and unchanged contact width and slip resistance. Peak shear can still rise. The detailed planner lets you include instrument tolerances.</p>",
   open:"Transfer settings to a vibratome",
   controls:[sliders("freq","Frequency <i>f</i><sub>2</sub>",60,150,1,85," Hz"),sliders("stroke","Initial stroke <i>S</i><sub>1</sub>",.1,1.5,.05,1," mm")],
   calc({freq,stroke}){
     const k=freq/60, S=stroke/k;
     return {head:k===1?'Reference setting':f(100*(k-1),1)+'% faster feed',note:'Set the feed to '+(.30*k).toFixed(3)+' mm/s and the stroke to '+S.toFixed(3)+' mm. '+(k===1?'This gives 5 µm per cycle and a lateral speed of '+f(stroke*120)+' mm/s.':'At 5 µm per cycle and '+f(stroke*120)+' mm/s lateral speed, the model gives at least '+f(100*(1-1/k),1)+'% less lateral work per area.'),href:'index.html#vibration?s1='+stroke+'&f2='+freq+'&match=1',
       chart:{xx:[60,75,90,105,120,135,150],yy:[0,50,100,150,200,250],x:freq,xLabel:"Frequency (Hz)",yLabel:"Relative to 60 Hz (%)",lines:[["Feed",x=>100*x/60],["Work bound",x=>6000/x]],level:[100,"Reference"]}};
   }
 },
 bending:{
   title:"Section bending",icon:"M3 18h18L19 11 9 18M2 14h5c3 0 4-2 6-6s5-6 8-5",
   label:"Blade geometry · Microcrystalline wax",
   claim:"A shallower bevel reduces the strain needed to clear the blade",
   why:"A section that separates farther ahead of the tip can turn more gradually. We estimate the smallest separation distance needed for a 5 µm section to clear each of three blade inclinations tested by "+ref("o","Omura et al.")+".",
   eq:'<span><i>h</i> &lt; <i>h</i><sub>g</sub> = '+frac('2<i>ε</i><sub>f</sub> <i>d</i>','(1 + <i>ε</i><sub>f</sub>) tan(<i>θ</i><sub>b</sub> / 2)')+'</span>',
   defs:[
     ["<i>h</i>","Thickness of the section at separation (5 µm in this example)."],
     ["<i>h</i><sub>g</sub>","Upper limit on thickness imposed by bending around the bevel (µm). A thinner section can still fail."],
     ["<i>d</i>","Distance from the blade tip to the separation front, measured along the cutting plane (µm)."],
     ["<i>θ</i><sub>b</sub>","Angle between the bevel face and the cutting plane (degrees)."],
     ["<i>ε</i><sub>f</sub>","Tensile strain at failure. We use 1.05% (0.0105) for the wax tested by "+ref("v","Veale et al.")+"."]
   ],
   detail:"<p>We use a failure strain measured at 23 °C and a tensile test speed of 1 mm/min. Omura’s rake angles of 67°, 60° and 50° correspond to face inclinations of 23°, 30° and 40°. The two studies supply different inputs.</p><p>The calculation requires the blade-facing surface to leave horizontally, with an inextensible mid-plane. For a bevel of projected span <i>c</i> ≥ <i>d</i> cos θ<sub>b</sub>, the least peak curvature is tan(θ<sub>b</sub>/2)/<i>d</i>. We use <i>c</i> = 1 mm. Satisfying the bending condition alone does not ensure an intact section.</p>",
   open:"Check another blade or medium",
   controls:[sliders("lead","Separation distance <i>d</i>",20,120,1,50," µm"),choose("face","Blade inclination <i>θ</i><sub>b</sub>",["23°","30°","40°"],0)],
   calc({lead,face}){
     const theta=[23,30,40][face],r=Calc.bevel({h:.005,c:1,d:lead/1000,theta,eps:1.05});
     return {head:'Thickness limit of '+(1000*r.max).toFixed(2)+' µm',note:'A 5 µm section requires d > '+f(1000*r.minLead,1)+' µm. At the assumed distance of '+lead+' µm, the section '+(r.pass?'meets':'falls outside')+' the bending criterion.',warn:!r.pass,href:'index.html#bevel?preset=2&micro=1&h=0.005&theta='+theta+'&d='+lead/1000,
       chart:{xx:[20,40,60,80,100,120],yy:[0,2,4,6,8,10,12,14],x:lead,xLabel:"Separation distance (µm)",yLabel:"Thickness limit (µm)",lines:[["Limit at "+theta+"°",x=>1000*r.limit(theta,x/1000)]],level:[5,"5 µm section"],shade:[1000*r.minLead,120]}};
   }
 }
};
const stroke=["#006c67","#d4516a"],ink="#132c32";
// Two Hertz pressure profiles on the same axes. Their integrals are both q_n.
function contactPlot({selected,reference},width,left,right,F,small){
  const top=14,bottom=small?157:166,height=bottom+47,mid=(left+right)/2;
  const X=x=>mid+x*(right-left)/7,Y=y=>bottom-y*(bottom-top)/.7;
  const text=(x,y,label,anchor='middle',extra='')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" '+extra+'>'+label+'</text>';
  const arch=({a,p0})=>'M'+X(-a)+' '+bottom+' A'+(X(a)-mid)+' '+(bottom-Y(p0))+' 0 0 1 '+X(a)+' '+bottom;
  const same=selected.modulus===reference.modulus;
  let legend='<span><i class="second"></i>E = '+f(selected.modulus)+' MPa'+(same?' (reference)':'')+'</span>';
  if(!same)legend+='<span><i class="limit"></i>E = '+f(reference.modulus)+' MPa (reference)</span>';
  let g='<path d="'+arch(selected)+' Z" fill="#d4516a" fill-opacity=".09"/>';
  g+='<rect x="'+left+'" y="'+top+'" width="'+(right-left)+'" height="'+(bottom-top)+'" fill="none" stroke="'+ink+'"/>';
  for(const x of [-3,-2,-1,0,1,2,3]){
    g+='<path d="M'+X(x)+' '+bottom+'v-5" stroke="'+ink+'"/>'+text(X(x),bottom+18,x);
  }
  for(const y of [0,.2,.4,.6]){
    g+='<path d="M'+left+' '+Y(y)+'h5" stroke="'+ink+'"/>'+text(left-7,Y(y)+4,y,'end');
  }
  g+=text(mid,height-6,"Position from contact center (µm)")+text(-(bottom+top)/2,14,"Pressure (MPa)","middle",'transform="rotate(-90)"');
  if(!same)g+='<path d="'+arch(reference)+'" fill="none" stroke="#596968" stroke-width="1.8" stroke-dasharray="6 4"/>';
  g+='<path d="'+arch(selected)+'" fill="none" stroke="'+stroke[1]+'" stroke-width="2.6"/><circle cx="'+mid+'" cy="'+Y(selected.p0)+'" r="4.8" fill="'+stroke[1]+'" stroke="#fff" stroke-width="1.5"/>';
  const desc='At a modulus of '+f(selected.modulus)+' MPa the contact half-width is '+f(selected.a,2)+' µm and the peak pressure is '+f(selected.p0,3)+' MPa. At '+f(reference.modulus)+' MPa they are '+f(reference.a,2)+' µm and '+f(reference.p0,3)+' MPa.';
  return '<div class="legend contact-key">'+legend+'</div><svg role="img" aria-label="'+desc+'" viewBox="0 0 '+width+' '+height+'" font-size="'+F+'" fill="'+ink+'">'+g+'</svg>';
}
function plot({xx,yy,x,xLabel,yLabel,lines,level,shade,profile}){
  const box=$("chart"), width=Math.max(285,Math.round(box.getBoundingClientRect().width)), small=width<410;
  const height=profile?(small?207:220):(small?237:263),F=small?12:13,left=small?46:56,top=13,right=width-15,bottom=height-48;
  const X=n=>left+(right-left)*(n-xx[0])/(xx.at(-1)-xx[0]),Y=n=>bottom-(bottom-top)*(n-yy[0])/(yy.at(-1)-yy[0]);
  const point=(x,y)=>X(x).toFixed(2)+','+Y(y).toFixed(2);
  const line=(x1,y1,x2,y2,col=ink,w=1,extra="")=>'<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+col+'" stroke-width="'+w+'" '+extra+'/>';
  const txt=(x,y,s,align='middle',attr='')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+align+'" '+attr+'>'+s+'</text>';
  let legend=lines.map((l,i)=>'<span><i class="'+(i?'second':'')+'"></i>'+l[0]+'</span>').join('')+'<span><i class="limit"></i>'+level[1]+'</span>';
  let g=shade?'<rect x="'+X(shade[0])+'" y="'+top+'" width="'+(X(shade[1])-X(shade[0]))+'" height="'+(bottom-top)+'" fill="#e4f4ec"/>':'';
  g+=line(left,Y(level[0]),right,Y(level[0]),'#596968',1.25,'stroke-dasharray="6 4"');
  g+=line(X(x),top,X(x),bottom,'#9caaa7',1,'stroke-dasharray="2 4"');
  g+='<rect x="'+left+'" y="'+top+'" width="'+(right-left)+'" height="'+(bottom-top)+'" fill="none" stroke="#1c3335"/>';
  xx.forEach(n=>{g+=line(X(n),bottom,X(n),bottom-5)+txt(X(n),bottom+18,n)});
  yy.forEach(n=>{g+=line(left,Y(n),left+5,Y(n))+txt(left-7,Y(n)+4,n,'end')});
  g+=txt((left+right)/2,height-6,xLabel)+txt(-(bottom+top)/2,14,yLabel,"middle",'transform="rotate(-90)"');
  const desc=[];
  lines.forEach(([label,calc],idx)=>{
    let d='';for(let i=0;i<=160;i++){let u=xx[0]+(xx.at(-1)-xx[0])*i/160;d+=(i?'L':'M')+point(u,calc(u))}
    g+='<path d="'+d+'" fill="none" stroke="'+stroke[idx]+'" stroke-width="2.6"/>';
    desc.push(label+' '+f(calc(x),2));
  });
  lines.forEach(([,calc],idx)=>{
    g+='<circle cx="'+X(x)+'" cy="'+Y(calc(x))+'" r="'+(!idx&&lines.length>1&&Math.abs(calc(x)-lines[1][1](x))<1e-9?8:5.4)+'" fill="'+stroke[idx]+'" stroke="#fff" stroke-width="1.8"/>';
  });
  box.innerHTML='<div class="legend">'+legend+'</div><svg role="img" aria-label="'+yLabel+' versus '+xLabel+'. At '+x+', '+desc.join(', ')+'." viewBox="0 0 '+width+' '+height+'" font-size="'+F+'" fill="'+ink+'">'+g+'</svg>'+(profile?contactPlot(profile,width,left,right,F,small):'');
}
const ids=Object.keys(cases),tabs=document.querySelector('.topics');
let active='orientation',current=null,timer;
const defaults=id=>Object.fromEntries(cases[id].controls.map(c=>[c.id,c.initial]));
const values=Object.fromEntries(ids.map(id=>[id,defaults(id)]));
function update(){
  const mode=cases[active],v=values[active];
  mode.controls.filter(i=>!i.choices).forEach(q=>{
    $('out-'+q.id).textContent=f(v[q.id],3)+q.unit;
    $(q.id).setAttribute('aria-valuetext',$('out-'+q.id).textContent);
    $(q.id).style.setProperty('--p',100*(v[q.id]-q.min)/(q.max-q.min)+'%');
  });
  let {chart,head,note,warn,href}=mode.calc(v);current=chart;
  plot(chart);$('answers').dataset.warn=String(!!warn);
  $('answers').innerHTML='<strong>'+head+'</strong>'+note;
  $('continue').href='sectioning/'+href;
}
function display(id){
  active=id;const mode=cases[id],v=values[id];
  for(const b of tabs.children){const on=b.id==='tab-'+id;b.setAttribute("aria-selected",on);b.tabIndex=on?0:-1}
  $('example').setAttribute('aria-labelledby','tab-'+id);
  $('label').textContent=mode.label;$('claim').textContent=mode.claim;
  $('why').innerHTML=mode.why;$('eq').innerHTML=mode.eq;$('limits').innerHTML=mode.detail;
  $('definitions').innerHTML=mode.defs.map(([symbol,meaning])=>'<dt>'+symbol+'</dt><dd>'+meaning+'</dd>').join('');
  $('continue').innerHTML=mode.open+' <span>→</span>';
  $('settings').replaceChildren();
  mode.controls.forEach(q=>{
    const label=document.createElement('label'), input=document.createElement(q.choices?'select':'input');
    label.htmlFor=q.id;label.innerHTML='<span><span>'+q.txt+'</span>'+(q.choices?'':'<output id="out-'+q.id+'" for="'+q.id+'"></output>')+'</span>';
    input.id=q.id;
    if(q.choices)q.choices.forEach((name,k)=>input.add(new Option(name,String(k))));
    else Object.assign(input,{type:"range",min:q.min,max:q.max,step:q.step});
    input.value=v[q.id];input.addEventListener('input',()=>{v[q.id]=+input.value;update();sync()});
    label.append(input);$('settings').append(label);
  });update();
}
function fragment(){return '#explore?'+new URLSearchParams({model:active,...values[active]}).toString()}
function sync(){
  $('notice').replaceChildren();
  try{history.replaceState(null,'',fragment())}catch{}
}
ids.forEach((id,i)=>{
 const b=document.createElement('button');b.type="button";b.id='tab-'+id;b.setAttribute('role','tab');b.setAttribute('aria-controls','example');
 b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+cases[id].icon+'"/></svg>'+cases[id].title;
 b.onclick=()=>{display(id);sync()};
 b.onkeydown=e=>{
   const to={ArrowLeft:(i+ids.length-1)%ids.length,ArrowRight:(i+1)%ids.length,Home:0,End:ids.length-1}[e.key];
   if(typeof to==='number'){e.preventDefault();tabs.children[to].focus();tabs.children[to].click()}
 };
 tabs.append(b);
});
function route(){
  const shared=location.hash.startsWith('#explore?');
  if(shared){
    const params=new URLSearchParams(location.hash.split('?')[1]),key=params.get("model");active=ids.includes(key)?key:'orientation';
    const v=defaults(active);
    for(const q of cases[active].controls){
      const raw=params.get(q.id),n=Number(raw);
      if(!raw||!Number.isFinite(n)||!/^\d+(\.\d+)?$/.test(raw))continue;
      if(q.choices?Number.isInteger(n)&&n>=0&&n<q.choices.length:n>=q.min&&n<=q.max&&Math.abs((n-q.min)/q.step-Math.round((n-q.min)/q.step))<1e-8)v[q.id]=n;
    }
    values[active]=v;
  }
  if(shared||!current)display(active);
  if(shared)requestAnimationFrame(()=>$('explore').scrollIntoView({behavior:"instant"}));
}
$('reset').onclick=()=>{values[active]=defaults(active);display(active);sync()};
$('copy').onclick=async()=>{
 const url=location.href.split('#')[0]+fragment();
 clearTimeout(timer);
 try{await navigator.clipboard.writeText(url);$('notice').textContent='Example link copied';timer=setTimeout(()=>$('notice').replaceChildren(),2400)}
 catch{
   $('notice').textContent='Copy this example link';
   let el=document.createElement("input");el.readOnly=true;el.setAttribute("aria-label","Example link");el.value=url;$('notice').append(el);el.focus();el.select();el.onblur=()=>setTimeout(()=>$('notice').replaceChildren(),200);
 }
};
addEventListener('hashchange',route);
route();
let width=0;new ResizeObserver(([box])=>{if(current&&width!==box.contentRect.width){width=box.contentRect.width;plot(current)}}).observe($('chart'));
})();

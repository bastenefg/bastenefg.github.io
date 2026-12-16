"use strict";
(()=>{
const $=s=>document.getElementById(s);
const frac=(a,b)=>'<span class="frac"><span>'+a+'</span><span>'+b+'</span></span>';
const f=(v,n=2)=>Number(v.toFixed(n)).toString();
const ref=(key,text)=>'<a href="#ref-'+key+'">'+text+'</a>';
const sliders=(id,txt,min,max,step,initial,unit)=>({id,txt,min,max,step,initial,unit});
const choose=(id,txt,choices,initial)=>({id,txt,choices,initial});
const orient=[[.934*.984*1.010,.994*.994*1.005],[.928*.977*1.005,.987*.992*1.004]];
const featureLength=100; // µm in the block
const brainCut={frequency:60,feed:.30};
// Muir (2021), Tables 7.1 and 7.2. Tensile modulus (kPa) and bulk
// fracture energy (J/m²) for the same gels. Cutting loads are hypothetical.
const gels=[{pct:4,E:172,G:.72},{pct:5,E:221,G:1.49}];
const gelModulus=gels[1].E/gels[0].E;
const gelCrossover=100*(gelModulus-1);
const gelEnergyRise=100*(gels[1].G/gels[0].G-1);
const gelMotion=loadRise=>(100+loadRise)/gelModulus; // percent of the motion in 4% agarose
const gelScenarios=[
  ['Same load',0],['Equal motion',+gelCrossover.toFixed(1)],
  ['Load scales with fracture energy',+gelEnergyRise.toFixed(1)]
];
const cases={
 orientation:{
   title:"Orientation",icon:"M4 9l12-6 5 12-12 6zM5 18l14-12M13 7l6-1-2 6",
   label:"Block orientation · Coronal section",
   claim:"Orienting the specimen to minimize dimensional errors",
   why:"Drag the brain to rotate the block within the coronal plane. We measure the angle <i>φ</i> from the direction of blade advance to the left–right (mediolateral) axis.<span>When shortening is greatest along blade travel, align the axis you want to preserve with the blade edge. Choose 90° for left–right width, 0° for dorsoventral height, or 45° to balance the two.</span><span>The brain illustrates the geometry. The graph uses measurements from rat testis sections. To estimate strain in brain tissue, enter the stretches for your preparation in the planner.</span>",
   eq:'<math aria-label="Engineering strain along an axis at angle phi equals the stretch along that axis minus one"><mi>ε</mi><mo stretchy="false">(</mo><mi>φ</mi><mo stretchy="false">)</mo><mo>=</mo><msqrt><msubsup><mi>λ</mi><mo>∥</mo><mn>2</mn></msubsup><msup><mi>cos</mi><mn>2</mn></msup><mi>φ</mi><mo>+</mo><msubsup><mi>λ</mi><mo>⊥</mo><mn>2</mn></msubsup><msup><mi>sin</mi><mn>2</mn></msup><mi>φ</mi></msqrt><mo>−</mo><mn>1</mn></math>',
   defs:[
     ["<i>φ</i>","Angle in the block face between the mediolateral (ML) axis and forward blade travel, in degrees. At 90°, this axis lies parallel to the blade edge."],
     ["<i>λ</i><sub>∥</sub>, <i>λ</i><sub>⊥</sub>","Stretches along and across blade travel, respectively. Each is the length after coverslipping divided by the corresponding length in the block."],
     ["<i>ε</i>(<i>φ</i>)","Engineering strain along the ML axis. We divide the change in length by the original length. A negative value indicates shortening."],
     ["<i>ε</i>(90° − <i>φ</i>)","Engineering strain along the perpendicular, dorsoventral (DV) axis."]
   ],
   detail:"<p>We estimate the principal stretches from rat testis diameters in the block and after coverslipping. In the first series of "+ref("x","Xiang et al.")+", λ<sub>∥</sub> and λ<sub>⊥</sub> are 0.9282 and 0.9930 at 5 µm, and 0.9112 and 0.9830 at 10 µm. These estimates include deformation during processing.</p><p>We assume uniform stretches along and across blade travel and hold them fixed as the block rotates. At 45°, the two perpendicular axes undergo equal strains and the larger absolute strain is minimized. The angle between the axes can still change during processing.</p>",
   open:"Use your measurements in the planner",
   controls:[sliders("angle","Angle <i>φ</i>",0,90,1,45,"°"),choose("sample","Thickness",["5 µm","10 µm"],0)],
   calc({angle,sample}){
     const [along,across]=orient[sample];
     const r=Calc.orientation({along,across,angle,eta:5,pair:true});
     const pct=x=>x.toFixed(2).replace("-","−")+"%";
     const head=angle===45?pct(r.first)+" along both axes":"ML&nbsp;"+pct(r.first)+" · DV&nbsp;"+pct(r.second);
     const status=r.pass?"Both axes meet the 5% tolerance.":"Shortening exceeds 5% along the "+(Math.abs(r.first)>5?"ML":"DV")+" axis.";
     const note=r.min==null?"No orientation meets the 5% tolerance on both axes."+(angle===45?"":" At 45°, both shorten by "+pct(r.best)+"."):status+" The allowable range is "+f(r.min,1)+"° to "+f(r.max,1)+"°.";
     const length=featureLength*(1+r.first/100);
     const example='A '+featureLength+' µm feature at '+angle+'° to blade travel would measure '+length.toFixed(1)+' µm on the slide. ';
     return {head,note:example+note,warn:!r.pass,diagram:coronalView(angle),href:'index.html#orientation?preset='+(sample?2:0)+'&pair=1&angle='+angle+'&eta=5',
       chart:{xx:[0,15,30,45,60,75,90],yy:[-10,-8,-6,-4,-2,0],x:angle,xLabel:"Angle φ to blade travel (°)",yLabel:"Engineering strain (%)",lines:[["Left–right (ML)",r.strain],["Dorsal–ventral (DV)",x=>r.strain(90-x)]],level:[-5,"−5% limit"],shade:r.min===null?null:[r.min,r.max]}};
   }
 },
 stiffness:{
   title:"Stiffness",icon:"M3 15h18M5 12h14M7 3v3a5 5 0 0 0 10 0V3M9 19h6M12 15v6",
   label:"Embedding media · Elastic example",
   claim:"Stiffening the block lowers the strain bound but raises peak pressure",
   why:"At fixed loads, geometry and recovery, doubling Young’s modulus halves the strain bound at imaging. The contact narrows by 29%, so the same normal force produces a 41% higher peak pressure. Among blocks that meet the strain tolerance, the least stiff one gives the lowest peak pressure.",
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
     const minE=100*2*rI*load/(tolerance*sB);
     const note='For this load, the minimum modulus that meets the 5% strain tolerance is '+minE.toFixed(2)+' MPa. At '+E.toFixed(2)+' MPa the contact half-width is '+selected.a.toFixed(2)+' µm and the peak pressure is '+selected.p0.toFixed(3)+' MPa.';
     return {head:'|ε| ≤ '+bound(E).toFixed(2)+'%',note,warn:!passes,href:'materials.html#papers',
       chart:{xx:[.1,.2,.4,.6,.8,1],yy:Array.from({length:top/5+1},(_,i)=>5*i),x:E,xLabel:"Young’s modulus (MPa)",yLabel:"Strain bound (%)",lines:[["Strain bound",bound]],level:[tolerance,"5% tolerance"],profile:{selected,reference}}};
   }
 },
 agarose:{
   title:"Agarose",icon:"M2 9l10-5 10 5-10 5zM2 9v6l10 5 10-5V9M12 14v6",
   label:"Embedding medium · Low-melting agarose",
   claim:"When a stiffer gel lets the tissue move more",
   why:'In <a href="https://doi.org/10.7488/ERA/1495" target="_blank" rel="noopener noreferrer">Muir’s tests ↗</a>, increasing the agarose concentration from 4% to 5% raised the tensile modulus from '+gels[0].E+' to '+gels[1].E+' kPa. At the same load, we predict '+f(100-gelMotion(0),0)+'% less tissue motion in the stiffer gel.<span>The energy needed to tear the gel more than doubled. If the load on the tissue rose in the same proportion during cutting, we would instead expect '+f(gelMotion(gelEnergyRise)-100,0)+'% more motion.</span>',
   eq:'<span>'+frac('δ<sub>5</sub>','δ<sub>4</sub>')+' = '+frac('<i>q</i><sub>5</sub>','<i>q</i><sub>4</sub>')+' '+frac('<i>E</i><sub>4</sub>','<i>E</i><sub>5</sub>')+'</span>',
   defs:[
     ["4, 5","Agarose concentration in grams per 100 mL of solution."],
     ["δ","Peak forward displacement of a point in the tissue as the blade approaches (µm)."],
     ["<i>q</i>","Forward force transmitted to the block per unit length of blade edge (N/m)."],
     ["<i>E</i>","Young’s modulus of the gel in tension (kPa)."]
   ],
   detail:'<p>Muir measured fracture energies of '+gels[0].G+' and '+gels[1].G+' J/m² in pure shear for 4% and 5% agarose in M9 medium (Tables 7.1 and 7.2). These tests characterize a precracked gel. The force during cutting also depends on blade contact and friction.</p><p>We hold the geometry and the ratio of effective to tensile modulus fixed. For equal initial lengths and recovery, the upper bound on strain at imaging changes in the same proportion as the displacement. The shaded region shows when the 5% gel reduces motion.</p>',
   open:'Compare more agarose concentrations',
   controls:[sliders('loadRise','Assumed load increase in the 5% gel',0,120,.1,0,'%')],
   calc({loadRise}){
     const change=gelMotion(loadRise)-100;
     const head=Math.abs(change)<.05?'Nearly equal tissue motion':f(Math.abs(change),1)+'% '+(change>0?'more':'less')+' tissue motion in the 5% gel';
     const note='The two gels give the same motion at a load increase of about '+f(gelCrossover,1)+'%. Above this point, the 4% gel limits motion more effectively.';
     return {head,note,warn:change>=.05,href:'materials.html#spacingTitle',
       chart:{xx:[0,20,40,60,80,100,120],yy:[60,80,100,120,140,160,180],x:loadRise,
       xLabel:'Load increase in the 5% gel (%)',yLabel:'Motion relative to 4% gel (%)',
       lines:[['5% agarose',gelMotion]],level:[100,'4% agarose'],shade:[0,gelCrossover]}};
   }
 },
 speed:{
   title:"Cutting speed",icon:"M3 16a9 9 0 0 1 18 0M12 16l4-7M5 20h14M5 10l2 1M12 7V5M18 11l2-1",
   label:"Paraffin sections · Liver",
   claim:"Finer sections can take longer even at twice the speed",
   why:"To section 15 µm of tissue, we need three passes at 5 µm or five at 3 µm. With 40 mm of travel per pass, doubling the speed from 4 to 8 mm/s reduces total cutting time from 30 to 25 s. The two extra passes erase that saving if return and collection take 2.5 s per pass.<span>At 4 mm/s, "+ref("s","Satoh et al.")+" measured a 25% drop in force when they reduced the setting from 5 to 3 µm. At 3 µm, the force can rise by 32% upon doubling the speed without increasing the original strain bound.</span>",
   eq:'<span><i>t</i><sub>total</sub> = <i>N</i> ('+frac('<i>L</i>','<i>V</i>')+' + <i>t</i><sub>h</sub>)</span><span>0.75 '+frac('<i>F</i><sub>new</sub>','<i>F</i><sub>ref</sub>')+' ≤ '+frac('<i>Δ</i><sub>new</sub>','<i>Δ</i><sub>ref</sub>')+' ≤ '+frac('<i>F</i><sub>new</sub>','<i>F</i><sub>ref</sub>')+'</span>',
   defs:[
     ["<i>t</i><sub>total</sub>, <i>N</i>","Total time in seconds to cut and collect <i>N</i> sections. The animation shows 15 µm of block depth. Repeating this sequence 20 times gives 300 µm."],
     ["<i>L</i>, <i>V</i>","Travel per pass (40 mm) and forward cutting speed (4 or 8 mm/s), respectively."],
     ["<i>t</i><sub>h</sub>","Time in seconds for return and collection after each pass, including the last."],
     ["<i>F</i><sub>ref</sub>","Forward cutting force measured at 5 µm and 4 mm/s (1.043 N)."],
     ["<i>F</i><sub>new</sub>","Assumed forward force at 3 µm and 8 mm/s. The slider sets the percentage increase over the 0.787 N measured at 3 µm and 4 mm/s."],
     ["<i>Δ</i><sub>ref</sub>, <i>Δ</i><sub>new</sub>","Upper bounds on the magnitude of the engineering strain from block to slide for the reference and proposed cuts, respectively."]
   ],
   detail:"<p>We define strain as the change in distance between two points divided by their initial distance in the block. For the same initial distance in both cuts, the ratio of strain bounds is the force ratio times <i>J</i>(<i>T</i>/2)/<i>J</i>(<i>T</i>), where <i>J</i> is creep compliance and <i>T</i> is the original loading time. We assume a positive retardation spectrum, a long-time to instantaneous compliance ratio of 4, and unchanged contact geometry, transfer and recovery.</p><p>For a block depth of 300 µm, changing the setting from 5 to 3 µm increases the number of passes from 60 to 100. Each pass travels 40 mm. We assign the same handling time to both settings. Teal segments mark forward travel and amber segments mark return and collection. We magnify the section thickness in the animation to show each pass.</p>",
   open:"Compare total cutting times",
   controls:[sliders("gain","Assumed force rise at 3 µm",0,80,1,20,"%"),sliders("delay","Handling per pass",0,6,.1,1," s")],
   calc({gain,delay}){
     const value=x=>.787*(1+x/100),hi=x=>value(x)/1.043,lo=x=>.75*hi(x);
     const setup={h1:5,h2:3,v1:4,v2:8,travel:40,depth:.3,overhead:delay,fref:1.043,fbase:.787,rho:4};
     const a=Calc.time(setup);
     const outcome=hi(gain)<=1?'The assumed force of '+value(gain).toFixed(3)+' N stays below the 1.043 N reference.':lo(gain)>1?'The strain bound increases even with the greatest possible reduction in compliance.':'The strain bound may increase, depending on how quickly the tissue creeps.';
     const summary=a.t1===a.t2?'Both settings take '+f(a.t1,1)+' s to cut and collect 300 µm of tissue.':'Over 300 µm, the 3 µm setting '+(a.t2<a.t1?'saves ':'adds ')+f(Math.abs(a.t2-a.t1),1)+' s ('+f(a.t2,1)+' s versus '+f(a.t1,1)+' s at 5 µm).';
     return {head:f(100*lo(gain),1)+'–'+f(100*hi(gain),1)+'% of the original strain bound',note:outcome,warn:hi(gain)>1,serial:{setup,summary},
       href:'index.html#time?force='+value(gain).toFixed(5)+'&overhead='+delay,
       chart:{xx:[0,20,40,60,80],yy:[40,60,80,100,120,140],x:gain,xLabel:"Assumed force rise at 3 µm (%)",yLabel:"Relative strain bound (%)",lines:[["Lower estimate",x=>100*lo(x)],["Upper estimate",x=>100*hi(x)]],level:[100,"Reference"],shade:[0,a.headroom]}};
   }
 },
 vibration:{
   title:"Vibratome",icon:"M1 12h2c2 0 2-8 4-8s3 16 5 16 3-16 5-16 2 8 4 8h2",
   label:"Vibratome · Fixed human brain",
   claim:"Faster feed with less lateral work",
   why:ref("k","Ku et al.")+" cut at 0.30 mm/s and 60 Hz. Raising the frequency to 85 Hz and shortening the stroke by 29% allows a 42% faster feed at the same advance per cycle and mean lateral speed. We predict at least 29% less lateral work per unit area cut.",
   eq:'<span>'+frac('<i>U</i><sub>2</sub>','<i>U</i><sub>1</sub>')+' = '+frac('<i>f</i><sub>2</sub>','<i>f</i><sub>1</sub>')+' = '+frac('<i>S</i><sub>1</sub>','<i>S</i><sub>2</sub>')+' = <i>k</i></span><span>'+frac('<i>P</i><sub><i>y</i>,2</sub>','<i>U</i><sub>2</sub>')+' ≤ '+frac('1','<i>k</i>')+' '+frac('<i>P</i><sub><i>y</i>,1</sub>','<i>U</i><sub>1</sub>')+'</span>',
   defs:[
     ["1, 2","Subscripts for the initial and proposed settings, respectively."],
     ["<i>U</i>","Forward speed of the blade relative to the block (mm/s)."],
     ["<i>f</i>","Frequency of lateral oscillation along the blade edge (Hz)."],
     ["<i>S</i>","Peak-to-peak lateral stroke under load (mm)."],
     ["<i>k</i>","Factor by which we increase both feed and frequency (<i>k</i> ≥ 1)."],
     ["<i>P</i><sub><i>y</i></sub>","Mean lateral power supplied at the blade–block contact per unit edge length (W/m), including slip dissipation."],
     ["<i>P</i><sub><i>y</i></sub>/<i>U</i>","Lateral work per unit area cut (J/m²), using <i>U</i> in m/s."]
   ],
   detail:"<p>"+ref("k","Ku et al.")+" used 0.30 mm/s at 60 Hz for 2 mm brain sections. The initial stroke under load is an assumption. We use 1 mm by default. In each cycle the blade advances <i>U</i>/<i>f</i> and travels a distance <i>S</i> in each lateral direction, giving a mean lateral speed of 2<i>Sf</i>.</p><p>The result assumes continued cutting, a linearly viscoelastic layer with a positive retardation spectrum, and unchanged contact width and slip resistance. Peak shear can still rise. The detailed planner lets you include instrument tolerances.</p>",
   open:"Transfer settings to a vibratome",
   controls:[sliders("freq","Frequency <i>f</i><sub>2</sub>",60,150,1,85," Hz"),sliders("stroke","Initial stroke <i>S</i><sub>1</sub>",.1,1.5,.05,1," mm")],
   calc({freq,stroke}){
     const k=freq/brainCut.frequency, S=stroke/k;
     const feed=brainCut.feed*k;
     return {head:k===1?'Reference setting at 60 Hz':f(100*(k-1),1)+'% faster feed',note:'At '+freq+' Hz, a feed of '+feed.toFixed(3)+' mm/s and a stroke of '+S.toFixed(3)+' mm maintain 5 µm per cycle and a mean lateral speed of '+f(stroke*120)+' mm/s.'+(k===1?'':' We predict at least '+f(100*(1-1/k),1)+'% less lateral work per unit area.'),
       diagram:bladePath({freq,feed,S,k}),href:'index.html#vibration?s1='+stroke+'&f2='+freq+'&match=1',
       chart:{xx:[60,75,90,105,120,135,150],yy:[0,50,100,150,200,250],x:freq,xLabel:"Frequency (Hz)",yLabel:"Relative to 60 Hz (%)",lines:[["Feed",x=>100*x/60],["Work bound",x=>6000/x]],level:[100,"Reference"]}};
   }
 },
 bending:{
   title:"Section bending",icon:"M3 18h18L19 11 9 18M2 14h5c3 0 4-2 6-6s5-6 8-5",
   label:"Blade geometry · Microcrystalline wax",
   claim:"A shallower bevel lets the section separate closer to the tip",
   why:"For a 5 µm wax section, reducing the bevel angle from 40° to 23° lowers the required separation distance from about 88 to 49 µm. Of the three angles tested by "+ref("o","Omura et al.")+", only 23° meets the bending criterion at a separation distance of 50 µm.",
   eq:'<span><i>h</i> &lt; <i>h</i><sub>g</sub> = '+frac('2<i>ε</i><sub>f</sub> <i>d</i>','(1 + <i>ε</i><sub>f</sub>) tan(<i>θ</i><sub>b</sub> / 2)')+'</span>',
   defs:[
     ["<i>h</i>","Thickness of the section at separation (5 µm in this example)."],
     ["<i>h</i><sub>g</sub>","Upper limit on thickness imposed by bending around the bevel (µm). A thinner section can still fail."],
     ["<i>d</i>","Distance from the blade tip to the separation front, measured along the cutting plane (µm)."],
     ["<i>θ</i><sub>b</sub>","Angle between the bevel face and the cutting plane (degrees)."],
     ["<i>ε</i><sub>f</sub>","Tensile strain at failure. We use 1.05% (0.0105) for the wax tested by "+ref("v","Veale et al.")]
   ],
   detail:"<p>We use a failure strain measured at 23 °C and a tensile test speed of 1 mm/min. Omura’s rake angles of 67°, 60° and 50° correspond to face inclinations of 23°, 30° and 40°. The two studies supply different inputs.</p><p>The projected span <i>c</i> is the length of the bevel measured along the cutting plane. The calculation requires the blade-facing surface to leave horizontally, with an inextensible mid-plane. For <i>c</i> ≥ <i>d</i> cos θ<sub>b</sub>, the least peak curvature is tan(θ<sub>b</sub>/2)/<i>d</i>. We use <i>c</i> = 1 mm. Satisfying the bending condition alone does not ensure an intact section.</p>",
   open:"Check another blade or medium",
   controls:[sliders("lead","Separation distance <i>d</i>",20,120,1,50," µm"),choose("face","Blade inclination <i>θ</i><sub>b</sub>",["23°","30°","40°"],0)],
   calc({lead,face}){
     const theta=[23,30,40][face],r=Calc.bevel({h:.005,c:1,d:lead/1000,theta,eps:1.05});
     const eligible=[23,30,40].filter(t=>r.limit(t,lead/1000)>.005);
     const options=['none of the three angles meets the bending criterion.', 'only 23° meets the bending criterion.', 'both 23° and 30° meet the bending criterion.', 'all three angles meet the bending criterion.'];
     return {head:'Thickness limit of '+(1000*r.max).toFixed(2)+' µm',note:'At '+theta+'°, a 5 µm section requires d > '+f(1000*r.minLead,1)+' µm. The minimum tensile strain is '+r.required.toFixed(Math.abs(r.required-1.05)<.005?3:2)+'% (failure at 1.05%). At d = '+lead+' µm, '+options[eligible.length],warn:!r.pass,diagram:sectionProfile({theta,lead}),href:'index.html#bevel?preset=2&micro=1&h=0.005&theta='+theta+'&d='+lead/1000,
       chart:{xx:[20,40,60,80,100,120],yy:[0,2,4,6,8,10,12,14],x:lead,xLabel:"Separation distance (µm)",yLabel:"Thickness limit (µm)",lines:[["Limit at "+theta+"°",x=>1000*r.limit(theta,x/1000)]],level:[5,"5 µm section"],shade:[1000*r.minLead,120]}};
   }
 },
 design:{
   title:"Design map",icon:"M3 3v18h18M4 18L20 6M4 19l16-3M9 20L19 3M14 12a1.5 1.5 0 1 1 0 .01",
   label:"Embedding material · Design map",
   claim:"The work of separation determines how far the crack runs ahead of the blade",
   why:"The further the crack runs ahead of the blade, the more gradually the section bends and the less energy it releases as the crack advances. A cut that requires more energy therefore advances closer to the tip, where the section bends more sharply.<span>Choose a material and vary the work of separation. The shaded region satisfies the limits on crack advance, bending strain and strain at imaging.</span>",
   eq:'<span>'+frac('<i>E</i>′<i>h</i>³<i>κ</i><sub>m</sub>(<i>d</i><sub>max</sub>)²','24')+' ≤ <i>G</i><sub>c</sub> &lt; '+frac('<i>E</i>′<i>h</i> ε<sub>f</sub>²','6')+'</span><span>Δ = '+frac('2<i>β</i>(<i>G</i><sub>c</sub> + 𝒟)','<i>s</i><sub>B</sub> <i>E</i><sub>eff</sub>')+' ≤ <i>η</i></span>',
   defs:[
    ["<i>G</i><sub>c</sub>","Work per unit area to advance the cut (J/m², or mJ/m² for gels). The energy measured in a separate tearing test can differ."],
    ["<i>E</i>′, <i>h</i>","Bending modulus of the section (MPa, or kPa for gels) and its thickness at separation (µm)."],
    ["<i>d</i>, <i>d</i><sub>max</sub>","Distance from the blade tip to the crack front and its allowed maximum (550 µm)."],
    ["<i>κ</i><sub>m</sub>(<i>d</i>)","Mid-plane curvature at the front for a given distance <i>d</i>. The bevel rises at 25° over a horizontal span of 1.5 mm."],
    ["<i>ε</i><sub>f</sub>","Limiting tensile strain at the outer face. For paraffin at 23 °C we use the strain at peak tensile stress."],
    ["Δ, <i>η</i>","Bound on the magnitude of engineering strain at imaging and the tolerance on that strain."],
    ["<i>s</i><sub>B</sub>, <i>E</i><sub>eff</sub>","Initial length in the block (2 µm) and effective modulus during loading, taken equal to <i>E</i>′."],
    ["<i>β</i>, 𝒟","Factor accounting for load transfer, geometry and recovery (1 here), and additional losses per unit area outside the fracture process zone (zero for material presets, 0.060 J/m² for the four examples)."]
   ],
   detail:"<p>We assume steady forward cutting, a thin elastic section sliding freely over the bevel and small strains. Other losses must leave the bend unchanged. The lead follows from the balance of bending energy released and work of separation. The dashed bending limit excludes equality. Strains in the equations are fractions.</p><p>The examples use hypothetical values. The map does not assess yielding, off-plane cracks or detachment of the tissue from the embedding medium.</p>",
   open:"Open the full design map",
   controls:[sliders("E","Bending modulus",10,200,1,100," MPa"),sliders("gc","Separation energy",.001,.15,.001,.05," J/m²"),
    sliders("h","Thickness",10,60,1,30," µm"),sliders("ef","Failure strain",.4,3,.1,1.2,"%"),sliders("eta","Tolerance",.02,.5,.01,.12,"%")],
   calc(v){return {design:CutWindow.solve({...CutWindow.trial(v.material),...v}),href:'design.html#'+new URLSearchParams(v)}}
 }
};
const stroke=["#006c67","#d4516a"],ink="#132c32";
// The displayed dimensions come from the same settings as the plot and planner link.
function drawing(height,description,content,caption,draggable=false){
  const svg=`<svg viewBox="0 0 430 ${height}" role="img" aria-label="${description}">
    <defs>
      <marker id="dim-arrow" viewBox="0 0 8 6" refX="7" refY="3" markerWidth="7" markerHeight="6" orient="auto-start-reverse">
        <path d="M0 0L8 3L0 6L1.6 3Z" fill="#005852"/>
      </marker>
    </defs>
    ${content}
  </svg>`;
  const frame=draggable?`<div class="brain-frame">${svg}<span class="rotate-brain" aria-hidden="true"></span></div>`:svg;
  return frame+'<figcaption>'+caption+'</figcaption>';
}
// Coronal block face before sectioning. The cut advances along +x in the SVG.
// Positive angles rotate the specimen counterclockwise in screen coordinates.
const brainCenter=[205,115];
function coronalView(angle){
  const rad=angle*Math.PI/180, c=Math.cos(rad), s=Math.sin(rad);
  const ml=stroke[0], dv=stroke[1];
  const hemisphere=`
    <path d="M0-28 C4-34 0-45 5-55 Q8-64 19-61 Q29-66 39-59 C48-60 53-56 57-49 Q69-47 71-37 Q82-33 80-21 Q87-13 81-5 Q85 3 77 9 L70 13 Q80 13 76 25 Q76 36 68 38 Q64 52 53 50 C42 58 30 55 27 48 L23 36 Q20 31 17 39 Q11 47 5 43 L0 36 Z"
      fill="url(#cortex)" stroke="#a45c5f" stroke-width="1.35"/>
    <path fill="#fff3de" stroke="#ce857b" stroke-width=".85"
      d="M1-23 C13-30 5-49 12-53 L17-39 Q19-36 21-48 L24-54 Q26-45 29-43 L37-51 Q34-38 40-39 L50-44 Q36-29 55-34 L65-32 Q46-27 59-24 L73-19 Q47-20 59-14 L73-9 L59-7 Q47-13 49 0 L57 13 Q60 19 68 22 C56 21 59 29 65 32 Q50 27 50 43 L43 36 L37 45 Q37 30 30 24 L11 16 L1 27Z"/>
    <path d="M2-18 C15-23 27-22 33-11 C27-12 22-10 19-4 Q15-2 9-6 L5-12Z" fill="#67747f" stroke="#555e6b" stroke-width=".9"/>
    <path d="M8-10 C19-15 23-14 28-13 Q16-13 16-6Z" fill="#b4c1c5"/>
    <path d="M4 0 Q12-6 22 2 C29 12 19 19 9 16 Q3 13 4 0 M28-6 Q42-17 44-4 C46 6 43 11 37 13 Q31 6 28-6" fill="#edb6a7" stroke="#cc8178" stroke-width="1"/>
    <path d="M33 22 Q43 14 50 22 Q46 21 43 25 Q39 29 33 22" fill="#86949a"/>
    <path d="M19-61 Q14-57 19-52 M39-59 Q33-55 34-49 M57-49 Q53-49 48-52 M71-37 Q64-42 56-38 M80-21 Q76-27 68-26 M81-5 Q77-2 68-4 M70 13 Q56 13 54 2 Q53-4 60-4 M76 25 Q71 27 67 25 M68 38 Q63 39 59 34 M53 50 Q55 44 53 41 M28 50 Q29 41 27 39 M5-35 Q9-36 9-42" fill="none" stroke="#b56865" stroke-width="1.2"/>`;
  const axis=(a,b,color)=>`
    <path d="M${a} 0H${b}" stroke="white" stroke-width="4.8"/>
    <path d="M${a} 0H${b}" stroke="${color}" stroke-width="2.7"/>
    <g stroke="white" stroke-width="1.3" fill="${color}"><circle cx="${a}" r="4"/><circle cx="${b}" r="4"/></g>`;
  const desc=`View of a coronal brain section in the block. The blade edge is vertical and advances to the right. The mediolateral axis is ${angle}° to blade advance and the dorsoventral axis is ${90-angle}° to it.`;
  const nearAxis=angle>45?"left–right":"dorsoventral", toEdge=Math.min(angle,90-angle);
  const caption=angle===45?"Both axes lie at 45° to blade advance.":
    "The "+nearAxis+" axis is "+(toEdge===0?"parallel to":toEdge+"° from")+" the blade edge.";
  return drawing(230,desc,`
    <defs>
      <linearGradient id="cortex" x2="0" y2="1"><stop stop-color="#faccc4"/><stop offset="1" stop-color="#e99e96"/></linearGradient>
      <linearGradient id="steel"><stop stop-color="#f5f8f8"/><stop offset=".7" stop-color="#d2e0e2"/><stop offset="1" stop-color="#b2c8cb"/></linearGradient>
    </defs>
    <path d="M9 23H48V207H9" fill="url(#steel)" stroke="#82989e"/>
    <path d="M40 23V207" stroke="#90a8ad"/><path d="M48 23V207" stroke="${ink}" stroke-width="2.3"/>
    <text transform="translate(31 115) rotate(-90)" text-anchor="middle">Blade edge</text>
    <path d="M55 115H87" stroke="${ink}" stroke-width="1.8"/><path d="M85 110L95 115L85 120Z"/>
    <g transform="translate(${brainCenter.join(' ')})">
      <g transform="rotate(${-angle})" data-coronal="">
        ${hemisphere}<g transform="scale(-1 1)">${hemisphere}</g>
        <path d="M0-26V-19 M0 25V35" stroke="#fff3de" stroke-width="4"/>
        <path d="M0-13V-8M0 2V14" stroke="#6d7981" stroke-width="2"/>
      </g>
      ${angle?`<path d="M0 0H52A52 52 0 0 0 ${52*c} ${-52*s}Z" fill="#ffdf8c" fill-opacity=".62"/>
        <path d="M52 0A52 52 0 0 0 ${52*c} ${-52*s}" fill="none" stroke="#99530a" stroke-width="2.2"/>`:''}
      <path d="M0 0H134" stroke="white" stroke-width="3.5"/>
      <path d="M0 0H134" stroke="${ink}" stroke-width="1.6" stroke-dasharray="5 4"/>
      <path d="M130-5L140 0L130 5Z"/>
      <g transform="rotate(${-angle})">
        <g transform="rotate(90)">${axis(-70,70,dv)}</g>
        ${axis(-88,88,ml)}
      </g>
      <circle r="4.3" fill="${ink}" stroke="white" stroke-width="1.5"/>
      <g text-anchor="middle" class="axis-names">
        <text x="${105*c}" y="${5-105*s}" fill="${ml}">ML</text>
        <text x="${88*s}" y="${5+88*c}" fill="#b13b51">DV</text>
        ${angle>=22?`<text class="variable" x="${66*Math.cos(rad/2)}" y="${5-66*Math.sin(rad/2)}" fill="#844907">φ</text>`:
          angle?`<path d="M52 ${-52*Math.sin(rad/2)}L61 -33" stroke="#844907" stroke-width="1.25"/>
            <text class="variable" x="64" y="-37" fill="#844907">φ</text>`:''}
      </g>
    </g>
    <text x="387" y="111" text-anchor="middle">Blade<tspan x="387" dy="18">advance</tspan></text>`,caption,true);
}
function bladePath({freq,feed,S,k}){
  // The forward scale and the lateral scale differ. Both paths use the same scales.
  // Keep small strokes readable by adjusting the vertical scale of both paths together.
  const y=91, pitch=160, original=S*k, scale=50/(original+.075);
  const reference=original*scale, amplitude=S*scale;
  const path=A=>Array.from({length:161},(_,i)=>{
    const x=i/80;
    return (i?'L':'M')+(54+pitch*x)+' '+(y-A*Math.sin(2*Math.PI*x)).toFixed(2);
  }).join('');
  const high=y-amplitude,low=y+amplitude;
  const label=`Top view of a point on the blade edge. At ${freq} Hz it advances 5 µm per cycle, with a peak-to-peak stroke of ${S.toFixed(3)} mm.`;
  return drawing(184,label,`
    <path d="M9 35H54V147H9" stroke="#70888f" fill="#e2ebed"/>
    <path d="M46 35H54V147H46Z" fill="#b2c8cd"/>
    <path d="M54 35V147" stroke="#193944" stroke-width="2"/>
    <text transform="translate(35 91) rotate(-90)" text-anchor="middle">Blade</text>
    <path class="guide" d="M94 26V${high}M254 26V${high}M254 ${high}H394M334 ${low}H394"/>
    <path class="dimension" d="M94 29H254"/>
    <path class="dimension" d="M390 ${high}V${low}"/>
    <text class="measure" x="174" y="18" text-anchor="middle">Advance <tspan class="variable">U</tspan>₂/<tspan class="variable">f</tspan>₂ = 5 µm</text>
    <text class="measure" text-anchor="middle" transform="translate(415 91) rotate(-90)">Stroke <tspan class="variable">S</tspan>₂ = ${S.toFixed(3)} mm</text>
    ${k===1?'':`<path d="${path(reference)}" stroke="#859496" fill="none" stroke-width="1.8" stroke-dasharray="5 5"/>`}
    <path d="${path(amplitude)}" stroke="#006b64" fill="none" stroke-width="3"/>
    <circle cx="54" cy="91" r="5.2" fill="#b13b51" stroke="#fff" stroke-width="1.5"/>
    <text x="199" y="172" text-anchor="middle">Feed <tspan class="variable">U</tspan>₂ = ${feed.toFixed(3)} mm/s</text>
    <path d="M297 166H368" fill="none" stroke="#005852" stroke-width="1.8" marker-end="url(#dim-arrow)"/>`,
    'Top view of the blade path. Forward travel is magnified.'+(k===1?'':' The dashed curve shows the reference path at 60 Hz.'));
}
function sectionProfile({theta,lead}){
  // Illustrative section thickness. The lower face leaves the block horizontally
  // and follows a circular arc tangent to the bevel, then a straight line.
  const a=theta*Math.PI/180,cs=Math.cos(a),sn=Math.sin(a);
  const tip=249,plane=151,end=409,h=17,d=1.2*lead,front=tip-d;
  const radius=d/Math.tan(a/2),top=plane-(end-tip)*Math.tan(a);
  const tx=tip+d*cs,ty=plane-d*sn;
  const curve=`M33 ${plane}H${front}A${radius} ${radius} 0 0 0 ${tx} ${ty}L${end} ${top}`;
  const label=`Side view. The section is 5 µm thick. Separation starts ${lead} µm ahead of the blade tip. The bevel makes an angle of ${theta}° with the cutting plane.`;
  return drawing(214,label,`
    <path d="M33 151H249L292 184H33Z" fill="#eff5f2"/>
    <path d="M249 151L409 ${top}V184H292Z" fill="#dae7e9" stroke="#5e7b83"/>
    <path d="M249 151L409 ${top}v6Z" fill="#96b1b8"/>
    <path d="M33 151H249" stroke="#496461" stroke-width="1.5"/>
    <path class="guide" d="M249 151H411"/>
    <path d="${curve}l${-h*sn} ${-h*cs}L${tx-h*sn} ${ty-h*cs}A${radius-h} ${radius-h} 0 0 1 ${front} ${plane-h}H33Z" fill="#f9e2dd" stroke="#ac6872" stroke-width="1.3"/>
    <path d="${curve}" stroke="#b13b51" stroke-width="2.4" fill="none"/>
    <path class="guide" d="M19 134H33M19 151H33M${front} 154V184M249 154V184"/>
    <path class="dimension" d="M23 134V151"/>
    <path class="dimension" d="M${front} 179H249"/>
    <text x="5" y="148" class="measure"><tspan class="variable">h</tspan></text>
    <text x="${(front+tip)/2}" y="204" class="measure" text-anchor="middle"><tspan class="variable">d</tspan> = ${lead} µm</text>
    <path d="M298 151A49 49 0 0 0 ${tip+49*cs} ${plane-49*sn}" stroke="#005852" stroke-width="1.6" fill="none"/>
    <text x="311" y="141" class="measure"><tspan class="variable">θ</tspan><tspan dy="4" font-size="12">b</tspan><tspan dy="-4"> = ${theta}°</tspan></text>
    <text x="349" y="174" text-anchor="middle">Blade</text>
    <text x="34" y="100">Section</text>
    <path class="leader" d="M60 107V141M172 48V65L${front} 151M311 201H298L249 151"/>
    <text x="172" y="40" text-anchor="middle">Separation front</text>
    <text x="318" y="206">Blade tip</text>
    <circle cx="${front}" cy="151" r="4.3" fill="#b13b51" stroke="white" stroke-width="1.4"/>
    <circle cx="249" cy="151" r="4.1" fill="#122f39" stroke="white" stroke-width="1.4"/>`,
    'Side view of a 5 µm section. The dashed line marks the cutting plane. Section thickness is exaggerated.');
}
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
// Use the same inputs for the comparisons, their links and the interactive plots.
function showFindings(){
  const strip=document.querySelector('.findings .wrap');
  if(!strip)return;
  const [along,across]=orient[0].map(stretch=>Math.round(featureLength*stretch));
  const vibration=defaults('vibration');
  const {frequency:base,feed}=brainCut,k=vibration.freq/base;
  const findings=[
    {
      id:'orientation',inputs:{sample:0,angle:90},label:'Block orientation',
      headline:'A 90° turn can change a measurement by '+(across-along)+'&nbsp;µm',
      copy:'For a '+featureLength+'&nbsp;µm feature in 5&nbsp;µm rat testis sections, we predict less shortening when its long axis lies parallel to the blade edge.',
      rows:[['Along blade travel',along,'µm'],['Along the blade edge',across,'µm']],
      action:'Rotate the block'
    },{
      id:'agarose',inputs:defaults('agarose'),label:'Embedding medium',
      headline:f(gelCrossover,1)+'% stiffer, twice the energy to tear',
      copy:'If switching from 4% to 5% agarose raises the load on the tissue by more than '+f(gelCrossover,1)+'%, we predict more tissue motion in the stiffer gel.',
      rows:gels.map(g=>[g.pct+'% agarose',g.G,'J/m²']),
      action:'Compare agarose gels'
    },{
      id:'vibration',inputs:vibration,label:'Vibratome settings',
      headline:Math.round(100*(k-1))+'% faster feed, still '+f(1000*feed/base)+'&nbsp;µm per cycle',
      copy:'In the model for 2&nbsp;mm brain sections, shortening the stroke by '+Math.round(100*(1-1/k))+'% as frequency rises from '+base+' to '+vibration.freq+'&nbsp;Hz keeps the blade’s average sideways speed unchanged.',
      rows:[[base+' Hz',feed.toFixed(3),'mm/s'],[vibration.freq+' Hz',(feed*k).toFixed(3),'mm/s']],
      action:'Adjust the frequency'
    }
  ];
  const cards=findings.map(({id,inputs,label,headline,copy,rows,action})=>{
    const a=document.createElement('a');
    a.href='#explore?'+new URLSearchParams({model:id,...inputs});
    // A fragment containing settings has no native scroll target on a repeat visit.
    a.addEventListener('click',event=>{
      if(event.button===0&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey&&location.hash===a.hash){
        event.preventDefault();route();
      }
    });
    const max=Math.max(...rows.map(row=>+row[1]));
    const lines=rows.map(([setting,value,unit])=>'<div class="finding-row"><div>'+setting+'</div>'+
      '<i aria-hidden="true" style="--amount:'+100*value/max+'%"></i><div>'+value+'&nbsp;'+unit+'</div></div>').join('');
    a.innerHTML='<span>'+label+'</span><strong>'+headline+'</strong><p>'+copy+'</p>'+
      '<div class="finding-measures">'+lines+'</div><div class="finding-action">'+action+' <b aria-hidden="true">↘</b></div>';
    return a;
  });
  strip.replaceChildren(...cards);
  strip.classList.add('comparisons');
}
showFindings();
// Presets and rotation gestures share the native slider's input and history logic.
const gelButtons=document.createElement('div');
gelButtons.className='gel-scenarios';
gelButtons.setAttribute('role','group');
gelButtons.setAttribute('aria-label','Assumptions about the load on the tissue');
for(const [label,value] of gelScenarios){
  const button=document.createElement('button');
  button.type='button';button.textContent=label;button.value=value;
  button.onclick=()=>{
    $('loadRise').value=value;
    $('loadRise').dispatchEvent(new Event('input',{bubbles:true}));
  };
  gelButtons.append(button);
}
const presets=document.createElement('div');
presets.className="angle-presets";
for(const [angle,label] of [[0,"Align the dorsoventral axis with the blade edge"],[45,"Balance the two strains"],[90,"Align the left–right axis with the blade edge"]]){
  const b=document.createElement("button");
  b.type="button";b.textContent=angle+"°";b.title=label;
  b.setAttribute("aria-label",angle+"°. "+label);
  b.value=String(angle);b.onclick=()=>setAngle(angle);presets.append(b);
}
function setAngle(degrees){
  const slider=$('angle');
  if(slider&&Number(slider.value)!==degrees){
    slider.value=degrees;
    slider.dispatchEvent(new Event("input",{bubbles:true}));
  }
}
const geometry=$('geometry');
const cuts=initSerialCuts();
let drag=null;
function direction(e){
  const svg=geometry.querySelector('svg');
  const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  const x=pt.x-brainCenter[0],y=brainCenter[1]-pt.y;
  return Math.hypot(x,y)<12?null:Math.atan2(y,x);
}
geometry.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary||!e.target.classList.contains('rotate-brain'))return;
  const last=direction(e);
  if(last===null)return;
  drag={id:e.pointerId,last,angle:values.orientation.angle};
  geometry.setPointerCapture(e.pointerId);
  geometry.classList.add('rotating');
});
geometry.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId||active!=='orientation')return;
  const now=direction(e);
  if(now===null){drag.last=null;return}
  if(drag.last!==null){
    const delta=now-drag.last;
    drag.angle=Math.min(90,Math.max(0,drag.angle+Math.atan2(Math.sin(delta),Math.cos(delta))*180/Math.PI));
    setAngle(Math.round(drag.angle));
  }
  drag.last=now;
});
geometry.addEventListener('lostpointercapture',e=>{
  if(drag&&drag.id===e.pointerId){drag=null;geometry.classList.remove('rotating')}
});
function materialControls(id){
  const m=CutWindow.material(id),s=CutWindow.scales(id),gel=s.factor===1000;
  return cases.design.controls.map(q=>{
    if(!m)return q;
    if(q.id==='E')return {...q,min:gel?.001:1,max:s.x,step:gel?.0001:1,unit:gel?' kPa':' MPa',factor:s.factor,initial:m.E};
    if(q.id==='gc')return {...q,txt:'Trial energy',min:gel?.000001:.001,max:s.y,step:gel?.000001:.001,unit:gel?' mJ/m²':' J/m²',factor:s.factor,initial:CutWindow.trial(id).gc};
    if(q.id==='ef')return {...q,txt:'Tensile limit',max:gel?30:6,step:.01,initial:m.ef};
    return q;
  });
}
const controlsFor=(id,v)=>id==='design'?materialControls(v.material):cases[id].controls;
const showMaterial=DesignView.picker($('material-preset'),id=>{
  const {h,eta}=values.design;
  const preset=Object.fromEntries(materialControls(id).map(q=>[q.id,q.initial]));
  values.design=id?{...preset,h,eta,material:id}:preset;
  display('design');sync();
});
const designView=DesignView.init($('design-view'),point=>{
  for(const q of controlsFor('design',values.design))if(q.id in point){
    const x=Math.max(q.min,Math.min(q.max,point[q.id]));
    point[q.id]=+((q.min+Math.round((x-q.min)/q.step)*q.step).toFixed(7));
  }
  Object.assign(values.design,point);
  for(const [key,val] of Object.entries(point))$(key).value=val;
  update();sync();
},true);
function update(){
  const mode=cases[active],v=values[active];
  if(active==='orientation')for(const b of presets.children)b.setAttribute('aria-pressed',Number(b.value)===v.angle);
  if(active==='agarose')for(const b of gelButtons.children)b.setAttribute('aria-pressed',Number(b.value)===v.loadRise);
  controlsFor(active,v).filter(i=>!i.choices).forEach(q=>{
    $('out-'+q.id).textContent=f(v[q.id]*(q.factor||1),3)+q.unit;
    $(q.id).setAttribute('aria-valuetext',$('out-'+q.id).textContent);
    $(q.id).style.setProperty('--p',100*(v[q.id]-q.min)/(q.max-q.min)+'%');
  });
  let {chart,head,note,warn,href,diagram,serial,design}=mode.calc(v);current=chart;
  cuts.update(serial);
  $('design-view').hidden=!design;
  $('chart').hidden=$('answers').hidden=!!design;
  $('continue').href='sectioning/'+href;
  if(design){
    showMaterial(v.material,v);
    $('geometry').hidden=true;$('geometry').replaceChildren();
    designView.update(design);return;
  }
  designView.hide();
  $('geometry').hidden=!diagram;
  // Keep the original touch target under the finger throughout a drag.
  if(drag&&active==='orientation'){
    const next=document.createElement('template');
    next.innerHTML=diagram;
    for(const part of ['svg','figcaption'])geometry.querySelector(part).replaceWith(next.content.querySelector(part));
  }else geometry.innerHTML=diagram||'';
  plot(chart);$('answers').dataset.warn=String(!!warn);
  $('answers').innerHTML='<strong>'+head+'</strong>'+note;
}
function display(id){
  if(id==='speed')cuts.update(null);
  active=id;const mode=cases[id],v=values[id];
  for(const b of tabs.children){const on=b.id==='tab-'+id;b.setAttribute("aria-selected",on);b.tabIndex=on?0:-1}
  $('example').setAttribute('aria-labelledby','tab-'+id);
  $('label').textContent=mode.label;$('claim').textContent=mode.claim;
  $('why').innerHTML=mode.why;$('eq').innerHTML=mode.eq;$('limits').innerHTML=mode.detail;
  $('definitions').innerHTML=mode.defs.map(([symbol,meaning])=>'<dt>'+symbol+'</dt><dd>'+meaning+'</dd>').join('');
  $('continue').innerHTML=mode.open+' <span>→</span>';
  $('settings').replaceChildren();
  $('force-setting').hidden=id!=='speed';
  $('force-setting').replaceChildren();
  $('strain-source').hidden=id!=='orientation';
  $('strain-source').querySelector('label')?.remove();
  $('material-preset').hidden=id!=='design';
  controlsFor(id,v).forEach(q=>{
    const label=document.createElement('label'), input=document.createElement(q.choices?'select':'input');
    label.htmlFor=q.id;label.innerHTML='<span><span>'+q.txt+'</span>'+(q.choices?'':'<output id="out-'+q.id+'" for="'+q.id+'"></output>')+'</span>';
    input.id=q.id;
    if(q.choices)q.choices.forEach((name,k)=>input.add(new Option(name,String(k))));
    else Object.assign(input,{type:"range",min:q.min,max:q.max,step:q.step});
    input.value=v[q.id];input.addEventListener('input',()=>{v[q.id]=+input.value;update();sync()});
    label.append(input);
    $(q.id==='sample'?'strain-source':q.id==='gain'?'force-setting':'settings').append(label);
  });
  if(id==='orientation')$('settings').append(presets);
  if(id==='agarose')$('settings').append(gelButtons);
  if(id==='speed')$('settings').append(cuts.equal);
  update();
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
    const material=params.get('material');
    const v=active==='design'&&CutWindow.material(material)?{material}:defaults(active);
    for(const q of controlsFor(active,v)){
      v[q.id]=q.initial;
      const raw=params.get(q.id),n=Number(raw);
      if(!raw||!Number.isFinite(n)||!/^\d+(\.\d+)?(e-\d+)?$/.test(raw))continue;
      if(q.choices?Number.isInteger(n)&&n>=0&&n<q.choices.length:n>=q.min&&n<=q.max&&Math.abs((n-q.min)/q.step-Math.round((n-q.min)/q.step))<1e-8)v[q.id]=n;
    }
    values[active]=v;
  }
  if(shared||!$('example').hasAttribute('aria-labelledby'))display(active);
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

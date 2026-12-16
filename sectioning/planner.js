"use strict";
(() => {
const $=s=>document.querySelector(s);
const publicBase="https://bastenefg.github.io/sectioning/";
if(location.protocol==="file:"){
 $("#offline").hidden=true;
 $(".brand").href="./index.html";
 $(".brand").setAttribute("aria-label","Section planner");
 $("#overview").href=publicBase+"../";
 $("#overview").textContent="Online home";
}
const teal="#006c67", coral="#c7494e", ink="#3f595b",gold="#ae742a",blue="#526699";
const names={orientation:"Block orientation",measured:"Check sections",time:"Cutting time",vibration:"Vibratome",bevel:"Blade clearance"};
const titles={orientation:"Directional strain",measured:"Compare collected sections",time:"Compare cutting times",vibration:"Transfer a setting",bevel:"Check the bevel geometry"};
const paths={
orientation:"M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20M17 7l-3 7-7 3 3-7z",
measured:"M4 4h10M4 10h7M4 16h5M12 17l3 3 6-8",
time:"M12 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18M12 7v5l4 2",
vibration:"M1 12h3c2 0 2-9 4-9s3 18 5 18 3-12 5-12 1 3 5 3",
bevel:"M2 19h20L5 7v7M12 18q0-3 2.5-4.5",
info:"M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20M12 11v6M12 7v.5",
save:"M12 2v13m-5-5 5 5 5-5M4 15v6h16v-6",
share:"M10 13a5 5 0 0 0 7.4.4l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.4-.4l-3 3a5 5 0 0 0 7 7l1.7-1.7",
print:"M6 9V3h12v6M6 16H3V9h18v7h-3M6 14h12v7H6z"};
const icon=k=>'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>';
const sections=[
 ["5 µm · Series 1, coverslipped",.934*.984*1.010,.994*.994*1.005],
 ["5 µm · Series 2, coverslipped",.944*.994,.996*.995],
 ["10 µm · Series 1, coverslipped",.928*.977*1.005,.987*.992*1.004],
 ["10 µm · Series 2, coverslipped",.949*.993,.997*.995],
 ["5 µm · Series 1, before staining",.934,.994],
 ["5 µm · Series 2, before staining",.944,.996],
 ["10 µm · Series 1, before staining",.928,.987],
 ["10 µm · Series 2, before staining",.949,.997],
 ["My own measurements"]];
const gels=[["2% agarose · Buckley",17.9],["2% agarose · Normand, 10 °C",23.24],["Wax · Veale, 23 °C",1.05],["Wax · Veale, 40 °C",4.20],["My material"]];
function initial(){
  return {
    orientation:{preset:0,mode:0,ba:null,bb:null,ia:null,ib:null,along:sections[0][1],across:sections[0][2],eta:5,pair:1,angle:45},
    measured:{s:20,thick:5,space:5,rows:[1.68,3.03,3.97,4.91,5.90].map((mount,i)=>({mount,set:i+2,image:null}))},
    time:{h1:5,h2:3,v1:4,v2:8,depth:.3,travel:40,overhead:1,include:1,fref:1.043,fbase:.787,force:null,rho:4},
    vibration:{u1:.30,f1:60,s1:1,u2:.42,f2:85,s2:.6,feedErr:10,freqErr:10,z:1},
    bevel:{preset:0,h:2,c:1,d:.8,theta:15,eps:17.9,micro:0}
  };
}
let state=initial(),key,values,meta,report=[];
const fmt=(value,n=2)=>value==null?"—":Math.abs(value)>=1e6||(value!==0&&Math.abs(value)<.5*10**(-n))?value.toExponential(2):Number(value.toFixed(n)).toString();
const sign=(v,n=1)=>v==null?"—":(v>0?"+":"")+fmt(v,n)+"%";
const strainPct=e=>Math.abs(e)<1e-10?"0%":sign(e,2).replace("-","−");
const um=(v,n)=>v==null?"—":fmt(v,n)+" µm";
const mm=(v,n)=>fmt(v,n)+" mm";
const dim=(v,micro)=>micro?um(v*1000,2):mm(v,3);
const short=(v,n=2)=>Number(v.toFixed(n));
function num(k,name,unit="",lo=0,hi=1e6,zero=false,optional=false){
  const scale=unit==="mm"&&key==="bevel"&&values.micro?1000:1;
  if(scale===1000)unit="µm";
  meta[k]={name,unit,lo,hi,zero,optional,scale};
  const val=values[k]==null?"":scale===1?values[k]:Number((values[k]*scale).toPrecision(15));
  return '<label class="field">'+name+'<span class="unit" style="--pr:'+(14+unit.length*8)+'px"><input type="number" step="any" inputmode="decimal" min="'+(lo*scale)+'" max="'+(hi*scale)+'" data-id="'+k+'" value="'+val+'" '+(optional?'placeholder="Optional"':'required')+'><i>'+unit+'</i></span></label>';
}
const group=(...fields)=>'<div class="fields">'+fields.join('')+'</div>';
const sub=(name,s)=>'<div class="sub"><h3>'+name+'</h3>'+s+'</div>';
const note=s=>'<p class="note">'+s+'</p>';
const link=(action,name)=>'<button class="link" data-action="'+action+'">'+name+'</button>';
const select=(name,items)=>'<label>'+name+'<span class="unit"><select data-id="preset">'+items.map(([s],i)=>'<option value="'+i+'" '+(i===values.preset?'selected':'')+'>'+s+'</option>').join('')+'</select></span></label>';
function seg(k,opts){
 return '<div class="seg">'+opts.map((s,i)=>'<button data-action="'+k+'" data-value="'+i+'" aria-pressed="'+(values[k]===i)+'">'+s+'</button>').join('')+'</div>';
}
function inputs(){
 meta={};const v=values;
 switch(key){
 case "orientation":return select("Directional stretches",sections)+
   (v.preset===sections.length-1?seg("mode",["Stretches","Measured lengths"])+(v.mode?group(num("ba","Along in block","mm"),num("ia","Along at imaging","mm"),num("bb","Across in block","mm"),num("ib","Across at imaging","mm"))+note("Use the same dimensions in the block and at imaging. Each stretch is the final length divided by its initial length."):group(num("along","Along cut","×"),num("across","Across cut","×"))+note("Divide the final length by the initial length along each direction. A stretch below one indicates shortening.")):
   note("Rat testis in paraffin · Xiang et al.<br>Strain along the cut <b>"+strainPct(100*(v.along-1))+"</b> · Across <b>"+strainPct(100*(v.across-1))+"</b>"))+
   sub("Anatomical directions",seg("pair",["One axis","Two perpendicular axes"])+
      '<div style="margin-top:13px">'+num("eta","Maximum allowed absolute strain","%",0,1e6,true)+'</div>')+
   sub("Angle to blade travel",'<div class="lrow"><label for="angle">'+(v.pair?"First axis":"Anatomical axis")+'</label><output id="angleValue" for="angle">'+v.angle+'°</output></div><input id="angle" data-id="angle" type="range" min="0" max="90" step="0.01" value="'+v.angle+'"><div class="ticks"><span>0° · Along</span><span>45°</span><span>90° · Across</span></div><div class="rowbtn">'+link("opt","Use best angle")+link("middle","Set 45°")+'</div>');
 case "measured":return note("The example uses Satoh’s mean mounted liver thicknesses. Replace these rows with your own measurements.")+
 group(num("thick","Thickness tolerance","%",0,100,true),num("space","Strain tolerance","%",0,100,true))+
 '<div style="margin-top:13px">'+num("s","Reference length in block","µm")+'</div>'+
 sub("Measurements in µm",'<div class="tableform"><small>Setting</small><small>Mounted thickness</small><small>Length on slide</small></div>'+v.rows.map((row,i)=>'<div class="tableform">'+["set","mount","image"].map((k,j)=>'<input type="number" inputmode="decimal" min="0" step="any" data-row="'+i+'" data-key="'+k+'" value="'+(row[k]??'')+'" aria-label="'+["Setting","Mounted thickness","Length on slide"][j]+' in µm, row '+(i+1)+'" placeholder="—">').join('')+'<button class="plain" aria-label="Remove row '+(i+1)+'" data-action="remove" data-value="'+i+'">×</button></div>').join('')+'<div class="rowbtn"><button data-action="add">+ Add row</button>'+link("blank","Start empty")+'</div>'+note("Measure the same feature in the block and on the slide. Use one reference length for all rows and leave unmeasured values blank."));
 case "time":return group(num("h1","Original setting","µm"),num("h2","New setting","µm"),num("v1","Original speed","mm/s"),num("v2","New speed","mm/s"))+
 sub("Serial sections",group(num("depth","Block depth","mm"),num("travel","Travel per pass","mm"))+'<div style="margin-top:12px">'+num("overhead","Return and collection per pass","s",0,1e6,true)+'</div>')+
 sub("Strain at twice the speed",seg("include",["Time only","Include force"])+(v.include?note("Satoh’s two forces at 4 mm/s are examples for 5 and 3 µm. Replace both for your own cut.")+
 group(num("fref","Original force","N",0,1e6,false,true),num("fbase","New thickness at original speed","N",0,1e6,false,true),num("force","Force at new speed","N",0,1e6,false,true),num("rho","Compliance ratio ρ","",1,1e6,true))+note("ρ is the long-time creep compliance divided by the instantaneous creep compliance."):""));
 case "vibration":return '<h3>Reference under load</h3>'+group(num("u1","Feed","mm/s"),num("f1","Frequency","Hz"),num("s1","Full stroke","mm"))+
 sub("New setting",group(num("u2","Feed","mm/s"),num("f2","Frequency","Hz"),num("s2","Full stroke","mm"))+note("Enter full peak-to-peak travel under load. A dial marked amplitude may use a different convention.")+link("match","Match exactly and set tolerances to zero"))+
 sub("Uncertainty in the new setting",group(num("feedErr","Feed ±","%",0,99.99,true),num("freqErr","Frequency ±","%",0,99.99,true))+
 '<div style="margin-top:12px">'+num("z","Upper estimate of ζJᵣ","s/mm",0,1e6,false,true)+'</div>'+note("ζ is the resistance to slip at the blade and Jᵣ is the relaxed shear compliance of the block. We assume ζJᵣ = 1 s/mm in this example. Leave the field blank if the product is unknown."));
 case "bevel":return '<div class="examples">'+link("agar","2 mm agarose")+link("wax","5 µm wax")+'</div>'+
 select("Tensile test",gels)+seg("micro",["Millimeters","Micrometers"])+group(num("eps","Failure strain","%",0,100),num("h","Section thickness","mm"))+
 sub("Blade and separation front",group(num("d","Lead d","mm"),num("c","Bevel span c","mm"),num("theta","Face inclination","°",0,89.99))+
 note("Measure d from the tip to the separation front along the cut. Use the horizontal projection of the bevel for c. The face inclination is measured from the cutting plane.")+
 '<div class="rowbtn">'+([2,3].includes(v.preset)?[23,30,40]:[12,15]).map(a=>link("angle"+a,"Use "+a+"°")).join("")+'</div>')+
 note("Use the tensile failure strain of the material carrying the load at the temperature and rate of the cut.");
 }
}
const svg=(w,h,title,s)=>'<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+title+'">'+s+'</svg>';
const label=(x,y,s,align="middle",color=ink,size=12)=>'<text x="'+x+'" y="'+y+'" fill="'+color+'" text-anchor="'+align+'" font-size="'+size+'">'+s+'</text>';
const line=(x,y,x2,y2,color=ink,w=1,dash="")=>'<line x1="'+x+'" y1="'+y+'" x2="'+x2+'" y2="'+y2+'" stroke="'+color+'" stroke-width="'+w+'" stroke-dasharray="'+(dash||"none")+'"/>';
const dot=(x,y,c,r=4)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="white" stroke-width="1.5"/>';
const rect=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="3" fill="'+c+'"/>';
const legend=items=>'<div class="legend">'+items.map(([c,t])=>'<span style="--c:'+c+'">'+t+'</span>').join('')+'</div>';
function plot(fun,xmin,xmax,at,threshold,xtitle,ytitle,width=370,region=null){
  const n=180,pts=Array.from({length:n+1},(_,i)=>xmin+(xmax-xmin)*i/n);
  const xmaxPlot=width-29,left=55,h=145,top=33;
  const peak=Math.max(...pts.map(fun),threshold,1e-10)*1.03;
  const order=10**Math.floor(Math.log10(peak/4));
  const step=[1,1.25,1.5,2,2.5,3,4,5,6,8,10].find(s=>s*4*order>=peak)*order;
  const ymax=step*4;
  const tick=v=>v>9999||v>0&&v<.001?v.toExponential(1):fmt(v,4);
  const X=x=>left+(xmaxPlot-left)*(x-xmin)/(xmax-xmin),Y=y=>top+h*(1-y/ymax);
  let s=label(left,17,ytitle,"start",ink,14);
  s+=rect(left,top,xmaxPlot-left,h,"#fff");
  if(region)s+=rect(X(region[0]),top,Math.max(0,X(region[1])-X(region[0])),h,"#d9eee6");
  s+='<rect x="'+left+'" y="'+top+'" width="'+(xmaxPlot-left)+'" height="'+h+'" fill="none" stroke="#183033" stroke-width="1.1"/>';
  for(let i=0;i<=4;i++){
    const v=step*i;
    s+=line(left,Y(v),left+5,Y(v),ink)+label(left-8,Y(v)+4,tick(v),"end",ink,12.5);
  }
  for(let i=0;i<=4;i++) {
    const x=xmin+(xmax-xmin)*i/4;
    s+=line(X(x),top+h-5,X(x),top+h,ink)+label(X(x),top+h+18,tick(x),"middle",ink,12.5);
  }
  s+=line(left,Y(threshold),xmaxPlot,Y(threshold),coral,1.7,"5 4");
  s+='<polyline fill="none" stroke="'+teal+'" stroke-width="2.6" points="'+pts.map(x=>[X(x),Y(fun(x))].map(t=>short(t))).join(" ")+'"/>';
  s+=line(X(at),Y(0),X(at),Y(fun(at)),teal,1,"3 3")+dot(X(at),Y(fun(at)),teal,5.5);
  s+=label((left+xmaxPlot)/2,219,xtitle,"middle",ink,14);
  return svg(width,229,ytitle+" by "+xtitle,s);
}
function slide(v){
  const a=v.angle,rad=a*Math.PI/180;
  const axis=(angle,c)=>'<g transform="translate(123 106) rotate('+(-angle)+')">'+line(-68,0,68,0,c,2.5)+dot(-68,0,c,5)+dot(68,0,c,5)+'</g>';
  let s=rect(11,24,224,172,"#c5ddda")+rect(11,20,224,172,"#fafffe")+
  '<g data-section="">'+
  '<path d="M40 77Q62 32 109 40C146 39 154 19 194 60S214 145 176 163Q151 184 116 171C79 172 49 158 44 139S24 117 40 77Z" fill="#f3ccd0" stroke="#da939c"/>';
  for(let i=0;i<115;i++){
    const t=i*2.39996,r=Math.sqrt(i)*6;
    const x=123+1.34*r*Math.cos(t),y=106+.94*r*Math.sin(t);
    s+='<ellipse cx="'+short(x)+'" cy="'+short(y)+'" rx="'+(i%3+1.7)+'" ry="1.65" transform="rotate('+i*17+' '+short(x)+' '+short(y)+')" fill="'+(i%4===0?'#c97b8a':'#d98392')+'" opacity=".58"/>';
  }
  s+=line(23,106,224,106,ink,1.2,"4 4")+axis(a,teal)+(v.pair?axis(a+90,blue):"");
  s+='</g>';
  if(a>1)s+='<path d="M155 106 A32 32 0 0 0 '+(123+32*Math.cos(rad))+' '+(106-32*Math.sin(rad))+'" fill="none" stroke="#784652" stroke-width="1.6"/>';
  s+=rect(15,23,50,23,"#fff")+label(40,39,fmt(a,1)+"°","middle",teal,14);
  s+='<g data-edge=""><rect x="-13" y="43" width="13" height="129" rx="2" fill="#44747d"/><path d="M-8 43H0V172H-8Z" fill="#c7d9dd"/><path d="M0 43V172" stroke="#344c50" stroke-width="1.6"/></g>';
  s+=line(31,213,98,213,ink,2)+'<path d="M99 213l-9 -5v10z" fill="'+ink+'"/>'+label(108,217,"Blade travel","start");
  return svg(246,229,"Block with selected axis at "+a+" degrees to blade travel",s);
}
function bars(items){
 const max=Math.max(...items.map(x=>x[1]+x[2]),1e-12);
 return svg(410,items.length*48+18,"Comparison of the two protocols",items.map(([t,a,b,caption],i)=>{
    const y=i*48+19;
    return label(9,y+14,t,"start",ink,14)+rect(86,y,a/max*219,19,teal)+
      (b?rect(86+a/max*219,y,b/max*219,19,"#b1d5cc"):"")+label(400,y+14,caption,"end",ink,14);
 }).join(""));
}
function metrics(list){
 return '<div class="metrics" style="--n:'+list.length+'">'+list.map(([t,v,h])=>'<div class="metric"><span>'+t+'</span><strong>'+v+'</strong><small>'+(h||'')+'</small></div>').join('')+'</div>';
}
const badge=(s,c="")=>'<span class="badge '+c+'">'+s+'</span>';
function show(label,status,headline,body,canvas,stats,explain,method,foot=""){
 const open=$("#method details")?.open;
 $("#result").innerHTML='<div class="tagrow"><div class="eyebrow">'+label+'</div>'+status+'</div><h2 class="big">'+headline+'</h2><p class="lead">'+body+'</p>'+canvas+(stats.length?metrics(stats):"")+(foot?note(foot):"");
 $("#more").innerHTML=explain;
 $("#method").innerHTML='<details '+(open?'open':'')+'><summary>Equations, assumptions and data sources</summary><div class="body"><p>'+method+'</p></div></details>';
}
const callout=(h,s,warn=false)=>'<div class="callout '+(warn?'warn':'')+'">'+icon("info")+'<div><h3>'+h+'</h3>'+s+'</div></div>';
const extra=(h,s)=>'<div class="extra sheet"><h3>'+h+'</h3>'+s+'</div>';
const canvas=(chart,keys)=>'<div class="canvas">'+chart+legend(keys)+'</div>';
function orientation(v,r){
 const pct=x=>fmt(Math.abs(x)<1e-10?0:x,2)+"%";
 const range=r.min==null?"No angle meets the tolerance":r.min===0&&r.max===90?"Every angle meets the tolerance":
   Math.abs(r.min-r.max)<1e-7?"Only "+fmt(r.min,2)+"° meets the tolerance":
   "Angles from about "+fmt(r.min,1)+"° to "+fmt(r.max,1)+"° meet the tolerance";
 const body=(v.pair?"The strains are <b>ε₁ = "+strainPct(r.first)+"</b> along the first axis and <b>ε₂ = "+strainPct(r.second)+"</b> along the perpendicular axis. ":"The angle is measured from the direction of blade travel. ")+
    "Negative strain indicates shortening and positive strain indicates extension.";
 const chart='<div class="chart-layout">'+slide(v)+plot(r.worst,0,90,v.angle,v.eta,"Angle to blade travel (°)",v.pair?"Larger absolute strain (%)":"Absolute strain (%)",365,r.min==null?null:[r.min,r.max])+'</div>';
 const keys=v.pair?[[teal,"First axis"],[blue,"Second axis"]]:[[teal,"Selected axis"]];
 keys.push([coral,"Strain tolerance"]);if(r.min!=null)keys.push(["#95cdb7","Within tolerance"]);
 const guidance=v.along===v.across?"The stretches along and across the cut are equal. Rotation leaves the strain unchanged.":
   v.pair?"At 45°, both axes undergo the same strain, minimizing the larger magnitude. Rotating the block changes the strains along the anatomical axes while leaving the principal strains unchanged.":
   "The best angle minimizes the absolute strain along the selected axis. The perpendicular direction may undergo a larger strain.";
 show(v.pair?"Larger absolute strain":"Directional strain",r.pass?badge("Within tolerance"):badge("Outside tolerance","bad"),
   "<em>"+(v.pair?pct(r.error):strainPct(r.first))+"</em> at "+fmt(v.angle,2)+"°",body,canvas(chart,keys),
   [["Tolerance",pct(v.eta),"On absolute strain"],["Best angle",v.along===v.across?"Any":fmt(r.optimum,2)+"°",v.pair?"Both axes":"Selected axis"],["Minimum |ε|",pct(r.best),v.pair?"Larger of the two":"At the best angle"]],
   callout(range,guidance,r.min==null),
   "In the block, φ is the angle between the selected anatomical axis and blade travel. The principal stretches λ<sub>∥</sub> and λ<sub>⊥</sub> are the ratios of final to initial length along and across the cut, respectively. We assume uniform stretches that remain fixed as the block rotates.</p><p>The engineering strain along the selected axis is ε(φ) = √(λ<sub>∥</sub>² cos²φ + λ<sub>⊥</sub>² sin²φ) − 1. For two perpendicular axes, ε₁ = ε(φ) and ε₂ = ε(90° − φ). We report strains in percent and compare the larger of |ε₁| and |ε₂| with the tolerance.</p><p>The examples include deformation during cutting and subsequent processing. For coverslipped sections, we multiply the mean diameter ratios at successive stages reported for rat testis by <a href='https://doi.org/10.5566/ias.1868' target='_blank' rel='noopener noreferrer'>Xiang et al. (2018)</a>, Tables 1–3.",
   "The stretches describe the section outline. Individual nuclei can deform differently.");
}
function measured(v,r){
 const classify=(pass)=>pass===null?badge("Incomplete","neutral"):pass?badge("Both pass"):badge("Outside","bad");
 const rows=r.results.map(x=>'<tr><td>'+um(x.set)+'</td><td>'+sign(x.dt)+'</td><td>'+sign(x.ds)+'</td><td>'+classify(x.pass)+'</td></tr>').join("");
 const n=r.results.filter(x=>x.pass!==null).length, total=r.results.length;
 const table='<div class="scroll"><table><thead><tr><th>Setting</th><th>Thickness error</th><th>In-plane strain</th><th>Overall</th></tr></thead><tbody>'+rows+'</tbody></table></div>';
 show("Measured sections",badge(n+" of "+total+" assessed",n===total?"":"neutral"),
   r.joint!=null?"<em>"+um(r.joint)+"</em> meets both targets":r.thinnest!=null?"<em>"+um(r.thinnest)+"</em> meets the thickness target":r.results.some(x=>x.t!==null)?"No measured thickness passes":"Enter a mounted thickness",
   r.joint!=null?"This is the thinnest setting observed to meet both tolerances.":r.thinnest!=null?"This is the thinnest setting within the thickness tolerance. No row has yet met both criteria.":"Compare the mounted thickness with the setting and the length on the slide with the reference length in the block.",table,[],
   callout("Thickness and in-plane strain","A negative thickness error means the section is thinner than the setting. Negative strain indicates shortening and positive strain indicates extension. A dash marks a missing measurement."),
   "Thickness error (%) = 100 × (mounted thickness / microtome setting − 1).</p><p>In-plane engineering strain (%) = 100 × (length on the slide / reference length in the block − 1). Both lengths refer to the same feature and are measured in µm. We compare the absolute values of the thickness error and strain with their respective tolerances.</p><p>The examples use mean thicknesses measured by <a href='https://doi.org/10.11522/pscjspe.2022S.0_503' target='_blank' rel='noopener noreferrer'>Satoh et al. (2022)</a> for paraffin-embedded liver at 4 mm/s. The study reports thickness alone for this comparison, so we leave the lengths on the slide blank.",
   "Rows are evaluated individually. The example uses means and does not quantify variation between sections.");
}
function time(v,r){
 const seconds=t=>t>=120?fmt(t/60,1)+" min":fmt(t,1)+" s";
 const c=r.crossover,dir=r.n2>r.n1?"less":"more";
 const msg=c!=null&&c>=0?"The new protocol saves time when return and collection take "+dir+" than "+fmt(c,3)+" s per pass.":r.n2===r.n1?"Both settings need the same number of passes, so equal handling times cancel.":"For these passes and speeds, the "+(r.t2<r.t1?"new":"original")+" setting takes less time at any nonnegative handling time.";
 let force="";
 if(v.include&&r.limit!=null){
   const ratio=r.forceRatio;
   const outcome=ratio==null?"Enter the force at the new speed to compare the bounds.":ratio<=1?"The upper bound on absolute strain does not increase.":v.force>r.limit?"Even the maximum reduction in creep cannot offset this increase in force.":"The answer depends on the creep response during the approach.";
   force=extra("Strain at twice the speed",metrics([["Sufficient force limit",fmt(v.fref,3)+" N","At or below"],["Necessary force limit",fmt(r.limit,3)+" N","Above this, creep cannot compensate"],["Force change allowed",sign(r.headroom),"From the lower speed at the new thickness"]])+
   "<p>"+outcome+(ratio==null?"":" The new strain bound is "+fmt(v.force/r.limit,3)+"–"+fmt(ratio,3)+" × the original.")+"</p>");
 }else if(v.include&&Math.abs(v.v2/v.v1-2)<1e-10)force=callout("Use forces for these settings","Enter the two forces measured at the original speed to compare bounds on absolute strain. The time calculation is independent of force.");
 else if(v.include)force=callout("Force comparison applies only at twice the speed","Set the new speed to twice the original to compare upper bounds on absolute strain.",true);
 show("Total sectioning time",badge(r.n2+" new passes","neutral"),Math.abs(r.percent)<1e-8?"Equal time":"<em>"+fmt(Math.abs(r.percent),1)+"% "+(r.percent<0?"less":"more")+"</em> time",
 "For "+mm(v.depth,3)+" of block depth, the total time changes from "+seconds(r.t1)+" to "+seconds(r.t2)+".",
 canvas(bars([["Original",r.cut1,r.t1-r.cut1,seconds(r.t1)],["New",r.cut2,r.t2-r.cut2,seconds(r.t2)]]),[[teal,"Forward travel"],["#b1d5cc","Return and collection"]]),
 [["Original passes",fmt(r.n1),seconds(r.cut1)+" cutting"],["New passes",fmt(r.n2),seconds(r.cut2)+" cutting"],["Break-even time",c!=null&&c>=0?fmt(c,3)+" s":"—","Handling per pass"]],
 callout("Return and collection",msg)+force,
 "Total time (s) = number of passes × (travel per pass / speed + handling time per pass). We divide block depth by the thickness setting in the same units and round up. Each pass covers the same travel (mm) at constant speed (mm/s). Handling includes return and collection, with the same time (s) per pass for both settings.</p><p>Let F₁ and F₂ denote the forward forces (N) at the original and new settings, respectively. The ratio ρ is the long-time creep compliance divided by the instantaneous compliance.</p><p>We compare upper bounds on the absolute in-plane strain of the same feature, with its length in the block as the reference. When the speed doubles, the ratio of the new bound to the original lies between (1 + 1/√ρ)F₂/(2F₁) and F₂/F₁. We assume a nonnegative retardation spectrum and unchanged contact geometry, approach distance, creep compliance function, load transfer and recovery.</p><p>The force at the new thickness and original speed serves as the baseline for the allowable force increase. <a href='https://doi.org/10.11522/pscjspe.2022S.0_503' target='_blank' rel='noopener noreferrer'>Satoh et al. (2022)</a> measured forces at 4 mm/s. The comparison at 8 mm/s and the travel and handling times are illustrative.");
}
function vibration(v,r){
 const tol=v.feedErr||v.freqErr;
 const range=tol?fmt(r.low)+"–"+fmt(r.high)+" µm":um(r.low);
 const str= r.work==null?(r.fl<v.f1?"The lowest new frequency is below the reference. The increasing-frequency result does not apply.":"A work estimate needs ζJᵣ when the advance per cycle changes."):
 r.work<1?"For the stated contact and compliance, lateral work per area falls by at least "+fmt(Math.floor((1-r.work)*1000)/10,1)+"%.":
 "This upper bound alone cannot establish a decrease in lateral work.";
 const segs=()=>{
   const x=a=>82+295*a/(1.07*Math.max(r.pitch,r.high));
   const m=(r.low+r.high)/2;
   return svg(410,108,"Reference and proposed advances per cycle",
   line(82,78,377,78,"#b6c9c5")+line(x(r.pitch),15,x(r.pitch),77,coral,2,"4 4")+
   label(8,28,"Original","start",ink,13)+label(8,59,"New","start",ink,13)+
   line(82,23,x(r.pitch),23,coral,3)+dot(x(r.pitch),23,coral,5)+
   line(82,54,x(r.low),54,teal,3)+rect(x(r.low),47,Math.max(.5,x(r.high)-x(r.low)),14,"#96cabe")+
   dot(x(1000*v.u2/v.f2),54,teal,5)+label(82,98,"0")+label(377,98,um(1.07*Math.max(r.pitch,r.high)),"end")+label(202,98,"Advance per cycle"));
 };
 const condition=r.speed<=1+1e-12;
 const fig=canvas(segs(),[[coral,"Reference"],[teal,"Proposed setting"],...(tol?[["#96cabe","Possible range"]]:[])]);
 const over=extra("Match at "+fmt(v.f2,3)+" Hz",metrics([["Feed",fmt(r.target,4)+" mm/s","Preserves advance per cycle"],["Full stroke",mm(r.stroke,4),"Preserves lateral speed"]])+
 "<p>These are target values under load at exactly "+fmt(v.f2,3)+" Hz. To keep advance at or below "+um(r.pitch,4)+" over the entered tolerances, set feed at or below "+fmt(Math.floor(r.setCap*10000)/10000,4)+" mm/s."+
 (Math.abs(v.f2-85)<1e-9&&r.setCap>=.1&&r.setCap<=.5?" On the VT1200 S, the largest 0.02 mm/s step in this range that meets the limit is "+fmt(Math.floor((r.setCap+1e-12)/.02)*.02,2)+" mm/s.":"")+"</p>");
 show("Advance per cycle",condition?badge("Traction bound preserved"):badge("Higher traction bound","warn"),
 "<em>"+range+"</em> per cycle","The reference advances "+um(r.pitch)+" each cycle. The proposed feed and frequency give "+um(1000*v.u2/v.f2)+" at their central values.",fig,
 [["Full stroke limit",mm(r.cap,4),"At "+fmt(r.fh,2)+" Hz"],["Traction bound",fmt(r.speed,3)+" ×","Largest relative to original"],["Work ratio ≤",r.work==null?"—":fmt(Math.ceil(r.work*1000)/1000,3),"Lateral work per area"]],
 callout("Stroke under load",(condition?"The full stroke stays within the limit. ":"Reduce the full stroke to preserve the original traction bound. ")+str,!condition)+over,
 "The forward feed U (mm/s) and oscillation frequency f (Hz) give an advance of 1000 U/f µm per cycle. The full stroke S (mm) is the peak-to-peak lateral travel under load. The blade travels 2S per cycle, giving a mean lateral speed of 2Sf (mm/s).</p><p>Subscripts 1 and 2 refer to the original and new settings. We vary the new feed and frequency independently over their tolerances, holding the loaded stroke fixed. The labels min and max denote the extremes of each range.</p><p>Let ζ denote the resistance to slip at the blade (Pa·s/mm). For sinusoidal motion, πζSf bounds the root mean square of the lateral traction amplitude across the contact. At fixed ζ, the largest ratio of new to original traction bounds is S₂f<sub>2,max</sub> / (S₁f₁).</p><p>With the block’s relaxed shear compliance Jᵣ (Pa⁻¹), we express the mismatch in advance per cycle as γ = ζJᵣ max |U₂f₁/f₂ − U₁|, taking the maximum over the tolerances. For f<sub>2,min</sub> ≥ f₁, the ratio of new to original lateral work per unit area is at most (U₁/U<sub>2,min</sub>) × [S₂f<sub>2,max</sub> / (S₁f₁)]² × [√(1 + γ²/4) + γ/2]².</p><p>We assume continued cutting, unchanged contact width and slip resistance, and the same linearly viscoelastic layer with a positive retardation spectrum.</p><p><a href='https://doi.org/10.1038/s41592-020-0823-y' target='_blank' rel='noopener noreferrer'>Ku et al. (2020)</a> provide the reference feed and frequency. The strokes and ζJᵣ are illustrative. The <a href='https://www.leicabiosystems.com/sites/default/files/media_product-download/2024-07/Leica_VT1200S_IFU_2v1O_en.pdf' target='_blank' rel='noopener noreferrer'>VT1200 S manual</a> gives the example frequency, tolerances and feed increments.");
}
function bevel(v,r){
 const outside=r.required==null;
 const micro=v.micro,scale=micro?1000:1,unit=micro?"µm":"mm",size=n=>dim(n,micro);
 const wax=[2,3].includes(v.preset),first=wax?23:12,second=wax?30:15;
 const span=Math.max(v.d,r.minLead)*1.5*scale;
 const step=10**Math.floor(Math.log10(span/4));
 const xmax=4*step*Math.ceil(span/(4*step));
 const chart=plot(x=>x===0?0:r.limit(v.theta,x/scale)*scale,0,xmax,v.d*scale,v.h*scale,"Separation front lead ("+unit+")","Limiting thickness ("+unit+")",390);
 show("Bending at the bevel",outside?badge("Outside model","warn"):r.pass?badge("Necessary condition met"):badge("Insufficient clearance","bad"),
 outside?"Tight bend outside model":'<em>'+fmt(r.required,2)+'%</em> minimum tensile strain',
 (outside?"The section thickness times the curvature bound must be below one. ":r.pass?"The minimum strain lies below the material’s failure strain. ":"Even the minimum strain reaches or exceeds the material’s failure strain. ")+"The entered failure strain is "+fmt(v.eps)+"%.",
 canvas(chart,[[teal,"Limiting thickness"],[coral,"Section thickness"]]),
 [["Thickness limit",size(r.max),"Stay below this value"],["Critical lead",size(r.minLead),"Lead must be greater"],["Curvature bound",fmt(r.K,3)+" /mm","Lower bound on peak curvature"]],
 callout("Clearance is a necessary condition", "For a lead of "+size(v.d)+", changing the face inclination from "+first+"° to "+second+"° lowers the thickness limit from "+size(r.limit(first,v.d))+" to "+size(r.limit(second,v.d))+". The section can bend more sharply than the minimum requires. The lead itself can change with blade geometry.",!r.pass),
 "A section of thickness h separates a distance d ahead of the blade tip along the cut. The bevel has horizontal span c and makes an angle θ<sub>b</sub> with the cutting plane. We convert lengths to mm and measure θ<sub>b</sub> in degrees.</p><p>We assume that the blade-facing surface leaves the separation front horizontally. The bevel places the strongest constraint on bending at a horizontal distance r = min(c, d cos θ<sub>b</sub>) behind the tip. The peak curvature of the surface is at least K<sub>g</sub> = 2r tan θ<sub>b</sub> / [(d + r)² + (r tan θ<sub>b</sub>)²] in mm⁻¹.</p><p>For an inextensible mid-plane and hK<sub>g</sub> &lt; 1, the peak tensile strain is at least hK<sub>g</sub> / (2 − hK<sub>g</sub>). Let ε<sub>f</sub> be the tensile failure strain expressed as a fraction. To avoid tensile failure, h must lie below the limiting thickness h<sub>g</sub> = 2ε<sub>f</sub> / [(1 + ε<sub>f</sub>)K<sub>g</sub>]. The critical lead is the value of d for which h = h<sub>g</sub>.</p><p><a href='https://doi.org/10.1016/j.jmbbm.2008.12.007' target='_blank' rel='noopener noreferrer'>Buckley et al. (2009)</a> tested 2% agarose in a tensile ramp. <a href='https://doi.org/10.1021/bm005583j' target='_blank' rel='noopener noreferrer'>Normand et al. (2000)</a> tested a high-viscosity formulation at 10 °C.</p><p>The wax example combines failure strains of microcrystalline wax from <a href='https://doi.org/10.1016/j.actaastro.2018.07.042' target='_blank' rel='noopener noreferrer'>Veale et al. (2018)</a> with the blade orientations of <a href='https://www.jstage.jst.go.jp/article/pscjspe/2018S/0/2018S_937/_pdf/-char/ja' target='_blank' rel='noopener noreferrer'>Omura et al. (2018)</a>. Their rake angles of 67°, 60° and 50° give face inclinations of 23°, 30° and 40°. We assume a separation distance of 50 µm and a horizontal span of 1 mm in the wax example.",
 "The example leads are assumed. In a composite section, use the properties of the constituent in tension.");
}
const panels={orientation,measured,time,vibration,bevel};
function error(msg){
 Motion.clear(); $(".edit-bar b").textContent="Check values";
 $("#result").innerHTML='<div class="blank"><h2>Check your inputs</h2><p>'+msg+'</p></div>';
 $("#more").innerHTML=$("#method").innerHTML="";$("#export").disabled=$("#share").disabled=true;report=[];
}
function update(){
 let problem="";
 for(const el of $("#inputs").querySelectorAll("input")){
   const k=el.dataset.id,m=meta[k];let bad=false;
   if(m){
     const x=values[k];
     bad=x==null?!m.optional:!(Number.isFinite(x)&&(m.zero?x>=m.lo:x>m.lo)&&x<=m.hi);
     if(bad&&!problem)problem=m.name+" must be "+(m.zero?"at least ":"greater than ")+(m.lo*m.scale)+" and no more than "+(m.hi*m.scale)+" "+m.unit+".";
   } else if(el.dataset.row!=null){
     const item=values.rows[+el.dataset.row],x=item[el.dataset.key];
     bad=x!=null&&(!Number.isFinite(x)||x<=0||x>1e6);
     if(bad&&!problem)problem="Use positive measurements up to 1,000,000 µm or leave the field blank.";
   }
   if(el.validity?.badInput){bad=true;problem="Finish entering a valid number."}
   el.setAttribute("aria-invalid",String(bad));
 }
 if(problem)return error(problem);
 if(key==="measured"&&!values.rows.length)return error("Add a row to compare sections.");
 if(key==="orientation"&&values.mode&&values.preset===sections.length-1){values.along=values.ia/values.ba;values.across=values.ib/values.bb;}
 if(key==="orientation"){
   $("#quickAngle").value=values.angle;
   $("#quickValue").textContent=$("#angleValue").textContent=fmt(values.angle,2)+"°";
 }
 const x=key==="time"&&!values.include?{...values,force:null,fref:null,fbase:null,rho:null}:values;
 const r=Calc[key](x);
 if(Object.values(r).some(y=>typeof y==="number"&&!Number.isFinite(y)))return error("These values are outside the numerical range. Verify the units.");
 panels[key](x,r);
 Motion.mount(key,x,r,fmt);
 $(".edit-bar b").textContent=$("#result .big").textContent;
 report=[["Task",names[key]],["Source","Sectioning Lab · Bastien F. G. Aymon"],["Inputs","Value","Unit"]];
 if(x.preset!=null) report.push(["Example",(key==="orientation"?sections:gels)[x.preset][0]]);
 for(const [k,m] of Object.entries(meta))report.push([m.name,x[k]==null?null:x[k]*m.scale,m.unit]);
 if(key==="orientation")report.push(["Stretch along cut",x.along,"ratio"],["Stretch across cut",x.across,"ratio"],["Angle to blade travel",x.angle,"degrees"],["Axes",1+x.pair]);
 if(key==="time")report.push(["Include force",!!x.include]);
 const aliases={
   orientation:{min:"Lowest allowed angle (deg)",max:"Highest allowed angle (deg)",optimum:"Best angle (deg)",best:"Minimum achievable absolute strain (%)",first:"Strain along selected axis (%)",second:"Strain along perpendicular axis (%)",error:"Governing absolute strain (%)",pass:"Within tolerance"},
   measured:{thinnest:"Thinnest within thickness tolerance (µm)",joint:"Thinnest meeting both (µm)"},
   time:{n1:"Original passes",n2:"New passes",cut1:"Original travel time (s)",cut2:"New travel time (s)",t1:"Original total (s)",t2:"New total (s)",crossover:"Break-even handling time (s)",percent:"Time change (%)",headroom:"Guaranteed allowance (%)",limit:"Necessary force limit (N)",forceRatio:"Upper limit on the ratio of strain bounds (new/original)"},
   vibration:{pitch:"Reference advance (µm)",low:"Minimum advance (µm)",high:"Maximum advance (µm)",target:"Matched feed (mm/s)",stroke:"Matched stroke (mm)",cap:"Maximum stroke for traction bound (mm)",speed:"Traction bound ratio",setCap:"Feed cap for advance (mm/s)",work:"Upper work ratio",gamma:"Gamma",dev:"Scaled feed difference (mm/s)",ul:"Lowest feed (mm/s)",uh:"Highest feed (mm/s)",fl:"Lowest frequency (Hz)",fh:"Highest frequency (Hz)"},
   bevel:{K:"Curvature (1/mm)",max:"Limiting thickness (mm)",minLead:"Critical lead (mm)",required:"Minimum strain (%)",pass:"Necessary condition met"}
 };
 report.push([],["Results","Value"]);
 for(const [k,n] of Object.entries(aliases[key]))report.push([n,r[k]]);
 if(r.results)report.push([],["Setting (µm)","Mounted thickness (µm)","Length on slide (µm)","Thickness error (%)","In-plane engineering strain (%)","Thickness passes","Strain passes","Both pass"],...r.results.map(o=>[o.set,o.mount,o.image,o.dt,o.ds,o.t,o.p,o.pass]));
 report.push([],["Interpretation",$("#result .lead").textContent],["Conditions",Array.from($("#method .body").children,p=>p.textContent).join(" ")]);
 for(const a of $("#method").querySelectorAll("a"))report.push([a.textContent,a.href]);
 $("#export").disabled=$("#share").disabled=false;
}
function draw(){
 values=state[key];$("#task").textContent=titles[key];$("#inputs").innerHTML=inputs();update();
}
function edit(open){
  $("#work").classList.toggle("editing",open);
  $("#edit").setAttribute("aria-expanded",String(open));
  $("#edit span").textContent=open?"Hide inputs":"Edit inputs";
}
$("#quickAngle").oninput=e=>{
  if(key!=="orientation")return;
  values.angle=Number(e.target.value);$("#angle").value=values.angle;update();
};
$("#edit").onclick=()=>edit($("#edit").getAttribute("aria-expanded")!=="true");
$("#showResult").onclick=()=>{edit(false);$("#edit").scrollIntoView({block:"start"})};
// Only the active panel's visible numeric inputs go into a link. The browser
// keeps everything after "#" out of HTTP requests. Bevel lengths use mm.
const switches={orientation:["preset","pair","angle"],bevel:["preset","micro"],time:["include"],measured:[],vibration:[]};
function shareURL(){
 const q=new URLSearchParams(),v=values;
 for(const k of switches[key])q.set(k,v[k]);
 if(key==="orientation"&&v.preset===sections.length-1)q.set("mode",v.mode);
 for(const k of Object.keys(meta))q.set(k,v[k]??"");
 if(key==="measured"){
   q.set("rows",v.rows.length);
   v.rows.forEach((row,i)=>{
     for(const k of ["set","mount","image"])if(row[k]!=null)q.set(k+i,row[k]);
   });
 }
 return publicBase+"#"+key+"?"+q;
}
function matchMotion(v){
 v.u2=v.u1*v.f2/v.f1;
 v.s2=v.s1*v.f1/v.f2;
 v.freqErr=v.feedErr=0;
}
function readLink(query){
 if(query.length>8000)throw Error("Too many inputs");
 const d=initial()[key],v={...d},q=new URLSearchParams(query),seen=new Set();
 // Older shared links encoded a spacing s and a maximum change tol, both in µm.
 const legacy=key==="orientation"&&(q.has("s")||q.has("tol"));
 if(legacy){
   if(q.has("eta"))throw Error("Mixed tolerance units");
   v.pair=0;
 }
 const maxima={angle:90,thick:100,space:100,eps:100,theta:89.99,feedErr:99.99,freqErr:99.99};
 for(const [k,s] of q){
   if(seen.has(k)||s.length>30)throw Error("Duplicate or oversized field");
   seen.add(k);
   const x=s===""?null:Number(s);
   if(x!==null&&(!/^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(s)||!Number.isFinite(x)||x>1e6||(x!==0&&x<1e-9)))throw Error("Invalid number");
   if(key==="measured"&&/^(set|mount|image)\d{1,3}$/.test(k))continue;
   if(key==="vibration"&&k==="match"&&x===1)continue;
   if(!Object.hasOwn(d,k)&&!(legacy&&(k==="s"||k==="tol")))throw Error("Unknown input");
   if(["pair","mode","micro","include","preset","rows"].includes(k)){
     const cap=k==="preset"?(key==="bevel"?gels:sections).length-1:k==="rows"?200:1;
     if(!Number.isInteger(x)||x>cap||x<(k==="rows"?1:0))throw Error("Invalid index");
   }else if(x===null){
     if(!["fref","fbase","force","z"].includes(k))throw Error("Missing input");
   }else if((x===0&&!["eta","tol","angle","thick","space","overhead","feedErr","freqErr"].includes(k))||
       (Object.hasOwn(maxima,k)&&x>maxima[k])||
       (k==="rho"&&x<1))throw Error("Input outside domain");
   v[k]=x;
 }
 if(key==="orientation"){
   if(legacy){
     v.eta=100*(v.tol??1)/(v.s??20);
     delete v.s;delete v.tol;
   }
   // Before the 10 µm pre-staining examples were added, custom measurements used index 6.
   if(v.preset===6&&["along","across","ba","bb","ia","ib"].some(k=>q.has(k)))v.preset=sections.length-1;
   if(v.preset===sections.length-1){
     if(!(v.mode?["ba","bb","ia","ib"]:["along","across"]).every(k=>q.has(k)))throw Error("Missing ratio data");
   }else{
     if(v.mode||["ba","bb","ia","ib","along","across"].some(k=>q.has(k)))throw Error("Mixed measurements");
     [,v.along,v.across]=sections[v.preset];
   }
 }else if(key==="measured"){
   const rowKeys=Array.from(q.keys()).filter(k=>/^(set|mount|image)\d/.test(k));
   if(q.has("rows")){
     const rows=Array.from({length:v.rows},()=>({set:null,mount:null,image:null}));
     for(const k of rowKeys){
       const [,field,i]=k.match(/^(set|mount|image)(\d+)$/);
       if(!rows[i]||!(Number(q.get(k))>0))throw Error("Invalid measurement");
       rows[i][field]=Number(q.get(k));
     }
     v.rows=rows;
   }else if(rowKeys.length)throw Error("Missing rows");
 }else if(key==="time"){
   if(!q.has("fref")&&(v.h1!==d.h1||v.v1!==d.v1))v.fref=null;
   if(!q.has("fbase")&&(v.h2!==d.h2||v.v1!==d.v1))v.fbase=null;
 }else if(key==="bevel"){
   if(v.preset===gels.length-1&&!q.has("eps"))throw Error("Missing strain");
   if(!q.has("eps"))v.eps=gels[v.preset][1];
   if(v.eps!==gels[v.preset][1])v.preset=gels.length-1;
   if(!q.has("micro"))v.micro=Number(v.h<.1);
 }else if(key==="vibration"&&q.has("match")){
   matchMotion(v);
 }
 return v;
}
let notice;
function notify(message,temporary=false){
 clearTimeout(notice);
 $("#feedback").textContent=message;
 if(temporary)notice=setTimeout(()=>notify(""),4800);
}
function edited(){
 notify("");
 if(location.hash.includes("?"))history.replaceState(null,"","#"+key);
}
$("#work").addEventListener("input",e=>{if(e.target.closest("#inputs,.mobile-angle"))edited()},true);
$("#entry").addEventListener("click",e=>{if(e.target.closest("[data-action],#reset"))edited()},true);
$("#share").innerHTML=icon("share")+"<span>Copy link</span>";
$("#share").onclick=async()=>{
 const url=shareURL();
 if(url.length>8000||values.rows?.length>200)return notify("Too many values for a link. Export a CSV to share all rows.");
 try{readLink(url.split("?")[1]);}catch{return notify("These values exceed the link limits. Export the CSV to share the full calculation.");}
 try{
   await navigator.clipboard.writeText(url);
   notify("Link copied. Anyone with the link can read this tab’s inputs.",true);
 }catch{
   $("#url").value=url;
   $("#manual").showModal();
   $("#url").select();
 }
};
$("#url").onclick=()=>$("#url").select();
$("#dismiss").onclick=()=>$("#manual").close();
function route(){
 edit(false);
 notify("");
 const [hash,...tail]=location.hash.slice(1).split("?");
 key=Object.hasOwn(names,hash)?hash:"orientation";$("#work").dataset.task=key;
 if(tail.length&&key===hash){
   try{state[key]=readLink(tail.join("?"));}
   catch{notify("This link contains invalid or incomplete values. The shared settings were not applied.");}
 }else if(hash&&key!==hash)notify("This tab is unavailable. Showing the orientation calculator.");
 $(".tabs").innerHTML=Object.entries(names).map(([k,t])=>'<a href="#'+k+'" '+(k===key?'aria-current="page"':'')+'>'+icon(k)+'<span>'+t+'</span><small>'+({orientation:'Orient',measured:'Sections',time:'Time',vibration:'Vibration',bevel:'Bevel'}[k])+'</small></a>').join("");
 const current=$(".tabs [aria-current]");
 $(".tabs").scrollLeft=Math.max(0,current.offsetLeft-$(".tabs").offsetLeft-10);
 $("#method").innerHTML="";draw();
}
$("#inputs").addEventListener("input",e=>{
 const el=e.target,{id,row,key:field}=el.dataset;
 const x=el.value===""?null:Number(el.value);
 if(row!=null)values.rows[+row][field]=x;
 else if(id==="preset"){
   values.preset=x;
   if(key==="orientation"){values.mode=0;values.along=sections[x][1]??null;values.across=sections[x][2]??null;}
   if(key==="bevel")values.eps=gels[x][1]??null;
   draw();return;
 }else if(id){
   values[id]=x==null?null:x/(meta[id]?.scale||1);
   if(key==="time"&&["h1","h2","v1"].includes(id)){
     for(const fk of (id==="h1"?["fref"]:id==="h2"?["fbase","force"]:["fref","fbase","force"])){
        values[fk]=null;const el=$("#inputs [data-id='"+fk+"']");if(el)el.value="";
     }
   }
   if(id==="eps"&&values.preset!==gels.length-1){values.preset=gels.length-1;$("#inputs select").value=String(values.preset);}
 }else return;
 update();
});
$("#inputs").addEventListener("click",e=>{
 const btn=e.target.closest("button[data-action]");if(!btn)return;
 const a=btn.dataset.action,n=Number(btn.dataset.value);
 if(a==="pair"||a==="include"||a==="mode"||a==="micro")values[a]=n;
 if(a==="middle")values.angle=45;
 if(a==="opt"){
   if($("#export").disabled)return;
   values.angle=Calc.orientation(values).optimum;
 }
 if(a==="match"){
   if(![values.u1,values.s1,values.f1,values.f2].every(t=>Number.isFinite(t)&&t>0))return error("Enter the original feed, stroke and frequency and the new frequency.");
   matchMotion(values);
 }
 if(a==="remove")values.rows.splice(n,1);
 if(a==="blank"){values.rows=[];}
 if(a==="add"||a==="blank")values.rows.push({set:null,mount:null,image:null});
 if(a==="agar")state.bevel=initial().bevel;
 if(a==="wax")state.bevel={preset:2,h:.005,c:1,d:.05,theta:23,eps:gels[2][1],micro:1};
 if(a.startsWith("angle"))values.theta=Number(a.slice(5));
 draw();
 if(a==="add"||a==="blank")$("#inputs [data-row='"+(values.rows.length-1)+"']").focus();
});
$("#reset").onclick=()=>{state[key]=initial()[key];draw()};
$("#clear").onclick=()=>{if(confirm("Discard entries in all five tasks and restore the examples?")){edited();state=initial();$("#url").value="";draw();}};
$("#export").innerHTML=icon("save")+"Export CSV";
$("#print").innerHTML=icon("print")+"Print";
$("#export").onclick=()=>{
 const csv=report.map(row=>row.map(c=>'"'+String(c??"").replaceAll('"','""')+'"').join(",")).join("\r\n");
 const url=URL.createObjectURL(new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8;"}));
 const a=document.createElement("a");a.href=url;a.download="section-"+key+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
$("#help").onclick=()=>$("#guide").showModal();
$("#close").onclick=()=>$("#guide").close();
$("#print").onclick=()=>window.print();
window.addEventListener("hashchange",route);
route();
})();

"use strict";
// Motion is drawn from the current calculation. Only the playback clock is rescaled.
const Motion=(()=>{
 const $=q=>document.querySelector(q);
 const green="#00726b",grey="#45666a",red="#c75157",blue="#466798";
 const clamp=x=>Math.min(1,Math.max(0,x));
 const ease=x=>clamp(x)**2*(3-2*clamp(x));
 const icons={
  play:'<path d="M5 3L20 12 5 21Z"/>',
  pause:'<path d="M5 3H10V21H5ZM14 3H19V21H14Z"/>',
  replay:'<path d="M4 9a9 9 0 1 1 0 7M4 3v6h6" fill="none" stroke="currentColor" stroke-width="2.5"/>'
 };
 const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">'+icons[k]+'</svg>';
 const text=(x,y,t,c=grey,anchor="start",size=14)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+c+'" text-anchor="'+anchor+'">'+t+'</text>';
 const path=(d,color,w=1,extra="")=>'<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" '+extra+'/>';
 const circle=(x,y,r,c,attr="")=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" '+attr+'/>';
 const svg=(h,title,s)=>'<svg viewBox="0 0 410 '+h+'" role="img" aria-label="'+title+'">'+s+'</svg>';
 const box=(head,desc,img,note)=>'<div class="motion-head"><b>'+head+'</b><span>'+desc+'</span></div>'+img+'<p>'+note+'</p>';
 const attr=(el,k,v)=>el.setAttribute(k,String(v));
 const move=(el,x,y)=>attr(el,"transform","translate("+x+","+y+")");
 let stop=()=>{},speed=1,hasPaused=false,lastKey="",progress=0;
 const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
 function clear(){stop();stop=()=>{}}
 function play(host,run,seconds,start=0){
   const tools=document.createElement("div");
   tools.className="playback";
   tools.innerHTML='<button type="button" class="motion-play"></button><input aria-label="Animation position" type="range" min="0" max="1000" value="0" step="1"><output aria-live="off"></output><button class="slow" title="Change playback speed" aria-label="Change playback speed">'+speed+'×</button>';
   host.appendChild(tools);
   const [button,slider,readout,slow]=tools.children;
   let pos=start,playing=!reduced.matches&&!hasPaused,frame=0,prev=0,visible=true;
   const render=()=>{
     progress=pos;
     slider.value=Math.round(1000*pos);
     const label=run(pos);readout.textContent=label;attr(slider,"aria-valuetext",label);
   };
   function sync(){
     const mode=playing?"pause":pos>=1?"replay":"play";
     button.innerHTML=icon(mode)+mode[0].toUpperCase()+mode.slice(1);
     cancelAnimationFrame(frame);prev=0;
     if(playing&&visible&&!document.hidden)frame=requestAnimationFrame(tick);
   }
   function tick(now){
     if(prev)pos+=Math.min(80,now-prev)*speed/(seconds*1000);
     prev=now;if(pos>1)pos=0;
     render();frame=requestAnimationFrame(tick);
   }
   button.onclick=()=>{playing=!playing;hasPaused=!playing;if(playing&&pos===1)pos=0;sync()};
   slider.oninput=()=>{playing=false;hasPaused=true;pos=Number(slider.value)/1000;sync();render()};
   slow.onclick=()=>{speed=speed===1?.5:speed===.5?.25:1;slow.textContent=speed+"×"};
   const visibility=()=>sync();
   const motionPreference=()=>{if(reduced.matches){playing=false;sync()}};
   document.addEventListener("visibilitychange",visibility);
   reduced.addEventListener?.("change",motionPreference);
   const observer=window.IntersectionObserver?new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}):null;
   observer?.observe(host);
   stop=()=>{playing=false;cancelAnimationFrame(frame);observer?.disconnect();document.removeEventListener("visibilitychange",visibility);reduced.removeEventListener?.("change",motionPreference)};
   render();sync();
 }
 function orient(v,r,fmt,initial){
   const plate=$("[data-section]"),bar=$("[data-edge]"),host=$("#result .canvas");
   const figure=plate.ownerSVGElement;
   const original=plate.querySelector("path").cloneNode();
   attr(original,"fill","none");attr(original,"stroke","#bd8184");attr(original,"stroke-dasharray","3 3");
   plate.before(original);
   const stage=document.createElement("div");stage.className="motion-inline";
   stage.innerHTML='<span></span><b></b>';
   host.appendChild(stage);
   const zoom=1/Math.max(1,v.along,v.across);
   attr(original,"transform","translate(123 106) scale("+zoom+") translate(-123 -106)");
   play(host,t=>{
     const p=ease((t-.40)/.23);
     const a=1+p*(v.along-1),b=1+p*(v.across-1);
     attr(plate,"transform","translate(123 106) scale("+a*zoom+" "+b*zoom+") translate(-123 -106)");
     const sweep=clamp((t-.06)/.32);
     move(bar,25+207*sweep,0);
     attr(bar,"opacity",Math.min(clamp(sweep*8),clamp((1-sweep)*8)));
     attr(original,"opacity",p*.86);
     const label=t<.06?"Block":t<.38?"Cut":p<1?"Mount":"Image";
     stage.firstChild.textContent=p===1?"Final strain":p===0?"Initial strain":"Illustrative strain";
     const strain=angle=>100*(Math.hypot(a*Math.cos(angle*Math.PI/180),b*Math.sin(angle*Math.PI/180))-1);
     const signed=e=>Math.abs(e)<1e-10?"0%":(e>0?"+":"−")+fmt(Math.abs(e),2)+"%";
     const first=signed(p===1?r.first:strain(v.angle));
     stage.lastChild.textContent=v.pair?"ε₁ "+first+" · ε₂ "+signed(p===1?r.second:strain(90-v.angle)):first;
     return label;
   },6.3,initial);
   // Keep the graph and the selected direction synchronized on small screens.
   const plot=host.querySelector(".chart-layout svg:last-child");
   const note=document.createElement("div");note.className="stage-tools";
   note.append(stage,host.querySelector(".playback"));plot.before(note);
   const title=figure.getAttribute("aria-label");
   attr(figure,"aria-label",title+". Dashed outline shows the original tissue.");
 }
 function vibrate(host,v,r,fmt,initial){
   const duration=5/Math.max(v.f1,v.f2);
   const dx=265/Math.max(v.u1,v.u2);
   const sy=49/Math.max(v.s1,v.s2);
   let drawing="";
   const plots=[1,2].map((i,j)=>{
     const u=v["u"+i],s=v["s"+i],f=v["f"+i],c=j?green:blue,cy=49+83*j;
     const xy=t=>[118+u*dx*t,cy-.5*s*sy*Math.sin(2*Math.PI*f*duration*t)];
     const d=Array.from({length:321},(_,m)=>xy(m/320).map(x=>x.toFixed(2)).join(" ")).join(" L");
     drawing+=text(10,cy-12,j?"New":"Reference",c,"start",15)+text(10,cy+6,fmt(f,2)+" Hz",grey,"start",13)+text(10,cy+23,fmt(s,3)+" mm",grey,"start",13);
     drawing+=path("M118 "+cy+"H388","#bacfcb",1,'stroke-dasharray="4 5"');
     for(let n=1;n<=f*duration+1e-10;n++){
       let x=xy(n/(f*duration))[0];drawing+=path("M"+x+" "+(cy-28)+"v56","#d0dfda",1);
     }
     drawing+=path("M"+d,c,1.8,'opacity=".24"')+path("M"+d,c,2.6,'id="trace'+i+'"');
     drawing+='<g id="cursor'+i+'">'+path("M0 -10V10",c,3)+circle(0,0,5,c,'stroke="white" stroke-width="1.5"')+'</g>';
     return {i,xy};
   });
   drawing+=path("M10 90H400","#d3e4de")+path("M118 176H385m-6 -4 6 4-6 4",grey,1.25)+text(118,194,"Feed direction",grey,"start",13)+text(386,194,fmt(1000*duration*Math.max(v.u1,v.u2),2)+" µm",grey,"end",13);
   host.innerHTML=box("Blade trajectories","Same elapsed time",svg(202,"Lateral travel versus blade advance at each central setting",drawing),"Each interval spans one cycle. The dots follow the blade at its central settings. Forward travel is magnified relative to the lateral stroke.");
   for(const p of plots){p.cursor=$("#cursor"+p.i);p.trace=$("#trace"+p.i);}
   // The visible trace ends at the current feed position, even near a turning point.
   const ns="http://www.w3.org/2000/svg";
   for(const p of plots){
     const clip=document.createElementNS(ns,"clipPath"),mask=document.createElementNS(ns,"rect");
     clip.id="trail"+p.i;attr(mask,"height",200);clip.append(mask);p.trace.before(clip);
     attr(p.trace,"clip-path","url(#"+clip.id+")");p.mask=mask;
   }
   play(host,t=>{
     for(const p of plots){const [x,y]=p.xy(t);move(p.cursor,x,y);attr(p.mask,"width",x)}
     return fmt(1000*duration*t,1)+" ms";
   },8.5,initial);
 }
 function serial(host,v,r,fmt,initial){
   const total=Math.max(r.t1,r.t2);
   const rows=[1,2].map((i,j)=>({i,c:j?green:blue,y:14+j*73,n:r["n"+i],time:r["t"+i],h:v["h"+i]}));
   let drawing="";
   for(const {i,y,c,h,n} of rows){
     drawing+=text(10,y+11,i===1?"Original":"New",c,"start",15)+text(10,y+31,fmt(h)+" µm",grey,"start",13);
     drawing+='<rect x="105" y="'+y+'" width="288" height="22" rx="4" fill="#e1ebe8"/><rect x="105" y="'+y+'" width="0" height="22" rx="4" fill="'+c+'" id="progress'+i+'"/>';
     let cols=Math.min(48,n);
     for(let j=1;j<cols;j++)drawing+=path("M"+(105+288*j/cols)+" "+y+"v22","#f2f8f6",1.4);
     drawing+='<text id="count'+i+'" x="105" y="'+(y+43)+'" fill="'+c+'" font-size="14"></text>';
   }
   host.innerHTML=box("Serial sections","Equal block depth",svg(144,"Number of sections collected against elapsed time",drawing),"The bars advance after each cut and collection. The faster protocol finishes first only if it makes up the extra handling time.");
   for(const p of rows){p.bar=$("#progress"+p.i);p.count=$("#count"+p.i)}
   play(host,t=>{
     const elapsed=total*Math.min(1,t*1.14);
     for(const p of rows){
       const done=elapsed>=p.time?p.n:Math.floor(elapsed/p.time*p.n);
       attr(p.bar,"width",288*done/p.n);
       p.count.textContent=fmt(done,0)+" / "+fmt(p.n,0)+" sections"+(done===p.n?"   ✓":"");
     }
     return elapsed>=120?fmt(elapsed/60,1)+" min":fmt(elapsed,1)+" s";
   },10,initial);
 }
 function bevel(host,v,r,fmt,initial){
   // Tangency on the bevel or its crest. Both surfaces are offsets of an arc and a ray.
   const rad=v.theta*Math.PI/180,K=r.K,R=1/K,contact=Math.min(v.c,v.d*Math.cos(rad));
   const arc=2*Math.atan2(contact*Math.tan(rad),v.d+contact);
   const L=R*arc, span=v.d+v.c;
   const extension=Math.min(2.15*span,v.h*.99)*Math.cos(arc);
   const front=.24*span+extension*.67, back=span*1.13+extension;
   const reach=(back-v.d-contact)/Math.cos(arc),end=L+reach;
   const h=r.required==null?0:v.h;
   const at=(l,z=0)=>{
     const ang=Math.min(arc,Math.max(0,l*K));
     const tail=l>L?l-L:0;
     return [(R-z)*Math.sin(ang)+Math.min(l,0)+tail*Math.cos(ang),
      2*R*Math.sin(ang/2)**2+z*Math.cos(ang)+tail*Math.sin(ang)];
   };
   const ymax=Math.max(at(end,h)[1],v.c*Math.tan(rad),span*.14);
   const scale=Math.min(365/(front+back),115/ymax);
   const left=205-(back-front)*scale/2,base=148;
   const px=([x,y])=>[left+x*scale,base-y*scale];
   const pt=(x,y)=>px([x,y]).join(" ");
   const samples=Array.from({length:61},(_,i)=>L*i/60);
   const boundary=z=>[-front,...samples,end].map(l=>px(at(l,z)).map(x=>x.toFixed(3)).join(" "));
   const low=boundary(0),high=boundary(h);
   const tip=left+scale*v.d,crest=px([span,v.c*Math.tan(rad)]);
   let drawing='<defs><linearGradient id="gel" x2="0" y2="1"><stop stop-color="#eab2bc"/><stop offset="1" stop-color="#f9dfe3"/></linearGradient><linearGradient id="edgeMetal" x2="0.5" y2="1"><stop stop-color="#6f8a98"/><stop offset="1" stop-color="#294957"/></linearGradient></defs>';
   drawing+='<path d="M'+pt(v.d,0)+' L'+crest.join(' ')+'H399V'+base+'Z" fill="url(#edgeMetal)"/>';
   drawing+=path("M"+pt(v.d,0)+" L"+crest.join(" ")+"H399","#173c4e",1.4);
   drawing+='<path d="M'+(left-front*scale)+' 149H'+tip+'V155H'+(left-front*scale)+'Z" fill="#ca828d" opacity=".30"/>';
   if(h>0)drawing+='<path d="M'+low.join(" L")+" L"+high.reverse().join(" L")+'Z" fill="url(#gel)" stroke="#bf7887" stroke-width="1.3"/>';
   drawing+=path("M"+low.join(" L"),green,2.5);
   drawing+=path("M"+left+" 154V173M"+tip+" 154V173M"+left+" 166H"+tip,grey,1.25);
   drawing+=circle(tip,base,3.4,"#284153")+circle(left,base,3.4,red);
   drawing+=text((left+tip)/2,191,"d = "+(v.micro?fmt(v.d*1000,2)+" µm":fmt(v.d,3)+" mm"),grey,"middle",14);
   drawing+=text(10,16,"Section",red)+text(398,16,fmt(v.theta)+"° bevel",grey,"end");
   const dots=Math.max(5,Math.min(18,Math.round((end+front)*scale/25)));
   for(let i=0;i<dots;i++)drawing+='<g id="parcel'+i+'">'+circle(0,0,2.6,h?"#ac5066":"#005b54")+'</g>';
   const cp=px(at(L));
   drawing+=circle(cp[0],cp[1],4,green,'stroke="white" stroke-width="1.6"');
   host.innerHTML=box("Passing the bevel","Blade frame",svg(201,"Circular arc meeting the bevel followed by a straight tangent. The tip and separation front are separated by d.",drawing),h?"The dots move with the section. The green line shows the gentlest bend that clears the bevel. The red point marks the separation front.":"The curve shows the clearance geometry only. The section thickness is outside the range of the strain model.");
   const markers=Array.from({length:dots},(_,i)=>$("#parcel"+i));
   play(host,t=>{
     markers.forEach((p,i)=>{
       const f=(t+i/dots)%1;
       move(p,...px(at(-front+(end+front)*f,h*.50)));
       attr(p,"opacity",Math.min(1,f*16,(1-f)*16));
     });
     return fmt(t*100,0)+"%";
   },6,initial);
 }
 function measured(host,v,r,fmt,initial){
   const rows=r.results.filter(x=>x.mount!=null&&x.set!=null).slice(0,6);
   if(!rows.length){host.remove();return}
   const max=Math.max(...rows.flatMap(x=>[x.set,x.mount]));
   let content="";
   rows.forEach(({mount,set,t},j)=>{
     let y=j*29+9;
     content+=text(10,y+14,fmt(set,2)+" µm")+text(399,y+14,fmt(mount,3)+" µm",grey,"end");
     content+='<rect x="93" y="'+y+'" width="'+(222*set/max)+'" height="18" rx="3" fill="#d6e5e1"/><rect x="93" y="'+(y+3)+'" width="0" height="12" rx="2" fill="'+(t?green:red)+'" id="mounted'+j+'"/>';
     content+=path("M"+(93+222*set/max)+" "+(y-2)+"v22","#254549",1.5);
   });
   host.innerHTML=box("Thickness comparison","Setting → mounted",svg(rows.length*29+8,"Microtome settings compared to mounted section thickness",content),"Each line marks the setting. Bars reveal the measured thickness, with red indicating an error outside the tolerance."+ (r.results.length>6?" Showing up to six complete thickness pairs.":""));
   const bars=rows.map((b,j)=>$("#mounted"+j));
   play(host,t=>{
     bars.forEach((el,i)=>attr(el,"width",222*rows[i].mount/max*ease((t-.06*i)*2)));
     return "Reveal";
   },5,initial);
 }
 const scenes={vibration:vibrate,time:serial,bevel,measured};
 function mount(key,v,r,fmt){
   clear();
   const result=$("#result");
   $("#work").dataset.task=key;
   const initial=key===lastKey?progress:reduced.matches?1:key==="vibration"?.42:0;
   lastKey=key;
   if(key==="orientation")orient(v,r,fmt,initial);
   else{
     const host=document.createElement("div");host.className="motion";
     result.querySelector(".lead").after(host);
     scenes[key](host,v,r,fmt,initial);
   }
 }
 return {mount,clear};
})();

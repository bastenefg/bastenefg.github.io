"use strict";
// Orthographic drawing of a cut. One length coordinate runs continuously from
// the block onto the departing ribbon. Curvature and layer height are illustrative.
(()=>{
 const canvas=document.getElementById('scene'), c=canvas.getContext('2d');
 const play=document.getElementById('play'),bar=document.getElementById('pass');
 const W=346,D=210,H=87, base=222, ix=52, u=.70, v=-.411, slope=.263;
 const pt=(x,y=0,z=0)=>[ix+x+y*u,base+slope*x+v*y-z];
 const far=p=>[p[0]+D*u,p[1]+D*v], down=(p,y)=>[p[0],p[1]+y];
 let seed=46791;
 const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 const PI=Math.PI;
 function path(points,fill,stroke='#504b50',w=1){
   c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
   if(fill){c.closePath();c.fillStyle=fill;c.fill()}
   if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
 }
 function grad(a,b,stops){let g=c.createLinearGradient(...a,...b);stops.forEach(([x,t])=>g.addColorStop(x,t));return g}
 function field(w,h,face=false){
   let el=document.createElement('canvas'), k=el.getContext('2d'),res=4;
   el.width=res*w;el.height=res*h;k.scale(res,res);k.fillStyle=face?'#efd6bb':'#fff0d8';k.fillRect(0,0,w,h);
   function spot(x,y,a,b,r,col,stroke,l=.65){
      k.beginPath();k.ellipse(x,y,a,b,r,0,PI*2);
      if(col){k.fillStyle=col;k.fill()}
      if(stroke){k.lineWidth=l;k.strokeStyle=stroke;k.stroke()}
   }
   for(let i=0;i<11500;i++){
     k.fillStyle=i%2?'rgba(129,84,71,.067)':'rgba(255,255,255,.42)';
     k.fillRect(rand()*w,rand()*h,rand()+.15,rand()+.15);
   }
   let n=96; k.save();k.beginPath();
   for(let i=0;i<n;i++){
     let a=i*PI*2/n,b=1+.06*Math.cos(3*a)+.042*Math.sin(6*a)+.032*Math.cos(8*a+1.1)+.022*Math.sin(15*a)+rand()*.026;
     let x=w*(.467+.406*Math.cos(a)*b),y=h*(.505+.407*Math.sin(a)*b);
     if(i===0)k.moveTo(x,y);else k.lineTo(x,y);
   }
   k.closePath();k.fillStyle=face?'#df8884':'#ec9dad';k.fill();k.strokeStyle='#ba6972';k.lineWidth=1.2;k.stroke();k.clip();
   for(let i=0;i<1600;i++){
     let x=rand()*w,y=rand()*h,r=2+rand()*16;
     spot(x,y,r,r*(.35+rand()*.7),rand()*PI,i%2?'#ffd2c549':'#c74a7831');
   }
   // Lobules, small lumina and nuclei on a single texture shared by all strips.
   let sites=[];
   for(let i=0;i<700;i++){
     let x=rand()*w,y=rand()*h,r=3.5+rand()*12;
     if(sites.some(p=>Math.hypot(p[0]-x,p[1]-y)<(r+p[2])*1.05))continue;
     sites.push([x,y,r]);k.save();k.translate(x,y);k.rotate(rand()*PI);k.scale(1,.51+rand()*.49);
     const pale=rand()>.29;
     spot(0,0,r*1.2,r*1.2,0,pale?'#f9b0b8ab':'#bc5c869d','#f6c2bf',1);
     spot(0,0,r*.85,r*.83,0,pale?'#ea8fa6da':'#c56285','#b05a79',.6);
     for(let j=0;j<r*3.2;j++){
       let a=j/(r*3.2)*2*PI,rr=r*(.57+rand()*.42);
       spot(Math.cos(a)*rr,Math.sin(a)*rr,.47+rand()*.38,.45+rand()*.94,a,rand()>.4?'#73376fb0':'#a1476cb3');
     }
     if(pale){
       spot(0,0,r*.47,r*.42,0,'#f6b7bf','#c7718a',.6);
       spot(r*.04,0,r*.33,r*.26,.1,'#ffe3cfd9');
     }
     k.restore();
   }
   for(let i=0;i<7200;i++){
     let x=rand()*w,y=rand()*h,t=rand();
     spot(x,y,.32+rand()*.6,.19+rand()*.43,rand()*PI,t<.45?'#fff1ec77':t<.7?'#b5427777':'#70346787');
   }
   if(face){k.fillStyle='#92445138';k.fillRect(0,0,w,h)}
   k.restore();return el;
 }
 const tissue=field(W,D),side=field(W,H,true),end=field(D,H,true);
 function panel(el,o,w,h,b,d){
   c.save(); c.transform((b[0]-o[0])/w,(b[1]-o[1])/w,(d[0]-o[0])/h,(d[1]-o[1])/h,...o);
   c.drawImage(el,0,0,w,h);c.restore();
 }
 function block(){
   let a=pt(0),b=pt(W),d=pt(0,D),e=pt(W,D),f=down(a,H),g=down(b,H),j=down(e,H);
   c.save();c.shadowBlur=42;c.shadowOffsetY=23;c.shadowColor='#12353736';
   path([f,g,j,down(d,H)],'#bcb6a6',null);c.restore();
   const edge='#835652';
   panel(tissue,a,W,D,b,d);path([a,b,e,d,a],null,edge);
   panel(side,a,W,H,b,f);
   path([a,b,g,f],grad(a,f,[[0,'#9d655335'],[.25,'#f7ceac16'],[1,'#b7786e44']]),edge);
   panel(end,b,D,H,e,g);
   path([b,e,j,g],grad(e,g,[[0,'#843b4b36'],[1,'#522f3f63']]),edge);
   path([down(a,6),down(b,6),down(e,6)],null,'#6d343972',1.15);
   path([a,b,e],null,'#fff3ed',1.6);
 }
 function steel(x){
   const T=(s,y,z)=>pt(x+s,y,z+1);
   const f=-28,b=D+28,L=192;
   const parts=[
     [0,3,0,1.65,'#fafdfe','#fafdfb'],
     [3,49,1.65,26.95,'#879da7','#dce7e7'],
     [49,54,26.95,28,'#fbffff','#b0c3c5'],
     [54,L,28,36,'#97adb4','#d4e0df']
   ];
   path([T(0,f,0),T(49,f,26.95),T(54,f,28),T(L,f,36),T(L,f,7)],grad(T(8,f,0),T(L,f,30),[[0,'#577077'],[1,'#304a57']]),'#2d4855',1);
   for(let [s,t,h,m,col,col2] of parts){
     let a=T(s,f,h),d=T(t,b,m),b1=T(t,f,m),a1=T(s,b,h);
     path([a,b1,d,a1],grad(a,d,[[0,col],[.48,col2],[.63,col2],[1,col]]),'#536d75',.86);
     path([a,a1],null,'#f8ffffc2',1.45);
   }
   for(let t of [136,141,146]){let z=28+8*(t-54)/138;path([T(t,f,z),T(t,b,z)],null,'#63798475',.94)}
   path([T(6,f,.2),T(L,f,7)],null,'#728288');
   path([T(1,f,.6),T(1,b,.6)],null,'#fffffc',2);
 }
 function ribbon(x){
   const lift=8;
   // Front edge, with a smooth transition between the flat strip and bevel.
   let edge=[pt(0,0,lift)],angles=[];
   for(let s=0;s<W;s++){
     const t=s+.5-x;
     const a=t<-23?0:t<23?.565*(t+23)/46:t<74?.565:Math.min(3.8,.565+(t-74)/(63-8*Math.max(0,(144-x)/49)));
     let last=edge.at(-1);edge.push([last[0]+Math.cos(a),last[1]+slope*Math.cos(a)-Math.sin(a)]);angles.push(a);
   }
   let lines=edge.map((p,i)=>[p[0]+lift*Math.sin(angles[Math.min(W-1,i)]),p[1]+lift*Math.cos(angles[Math.min(W-1,i)])]);
   path([...edge,...lines.slice().reverse()],'#efae9e','#91615e',.8);
   let pivot=angles.findIndex(a=>a>Math.atan(slope-v/u));
   if(pivot<0)pivot=W;
   function strip(i,j){
     let p=edge[i],q=edge[j],dx=q[0]-p[0],dy=q[1]-p[1],l=j-i;
     c.save();c.transform(dx/l,dy/l,u,v,...p);
     // Slight overlap keeps subpixel seams off the curved surface.
     c.drawImage(tissue,i*4,0,l*4,D*4,0,0,l+.75,D);
     c.restore();
   }
   // Draw the far side first on the forward bend.
   for(let i=0;i<pivot;i+=2)strip(i,Math.min(pivot,i+2));
   path(edge.slice(0,pivot+1).map(far),null,'#a46364',.95);
   if(pivot<W){
     let fold=edge.slice(pivot),finish=fold.at(-1);
     for(let i=pivot;i<W;i+=2)strip(i,Math.min(W,i+2));
     path([...fold,...fold.slice().reverse().map(far)],grad(edge[pivot],finish,[[0,'#591f4840'],[.32,'#db756436'],[.83,'#fff6db42'],[1,'#ffffff48']]),null);
     path([edge[pivot],far(edge[pivot])],null,'#985659',.65);
   }
   if(pivot<W)path(edge.slice(pivot).map(far),null,'#a46364',.95);
   path([edge.at(-1),far(edge.at(-1)),far(lines.at(-1)),lines.at(-1)],'#f2b1a0','#9a5b57',.95);
   path([...edge,...lines.slice().reverse()],'#ffc8b1b8','#965c57',.95);
   path(edge,null,'#fff3de',1.4);
   return edge;
 }
 function label(text,p,b,end,side='left'){
   const size=canvas.getBoundingClientRect().width<460?21.5:16;
   c.font='500 '+size+'px Arial, sans-serif';c.textAlign=side;c.textBaseline='middle';
   path([p,b,end],null,'#244049',size>20?1.6:1.15);
   c.beginPath();c.arc(...p,4.1,0,2*PI);c.fillStyle='#133b42';c.fill();c.strokeStyle='#fff';c.lineWidth=1.5;c.stroke();
   c.fillStyle='#193940';c.fillText(text,end[0]+(side==='left'?8:-8),end[1]-.6);
 }
 function draw(t){
   c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,650,430);c.lineJoin='round';c.lineCap='round';
   let x=217-122*t;block();steel(x);let e=ribbon(x);
   let s=e[Math.min(W-7,Math.floor(x)+161)];
   let a=[s[0]+u*84,s[1]+v*84];
   label("Section",a,[a[0]-42,52],[123,52],'right');
   label("Blade",pt(x+158,87,33),[516,327],[544,327]);
   label("Tissue block",pt(113,0,-52),[156,381],[canvas.clientWidth<460?137:117,381],'right');
 }
 let frame=0,active=false,stamp=0;
 function set(x){bar.value=Math.round(x);bar.style.setProperty('--p',bar.value/10+'%');bar.setAttribute('aria-valuetext',Math.round(bar.value/10)+'% through pass');draw(bar.value/1000)}
 function stop(){
   cancelAnimationFrame(frame);active=false;stamp=0;
   play.title="Play cutting pass";play.setAttribute('aria-label',play.title);play.querySelector('path').setAttribute('d','M6 3v18l15-9z');
 }
 function start(){
   stop();active=true;if(+bar.value>=999)set(0);
   play.title="Pause cutting pass";play.setAttribute('aria-label',play.title);play.querySelector('path').setAttribute('d','M5 3h5v18H5zM15 3h5v18h-5z');
   const x=+bar.value;
   function step(now){if(!active)return;if(!stamp)stamp=now;const p=x+(now-stamp)/9;set(p);if(p>=1000)stop();else frame=requestAnimationFrame(step)}
   frame=requestAnimationFrame(step);
 }
 play.onclick=()=>active?stop():start();
 document.getElementById('restart').onclick=()=>{set(0);start()};
 bar.oninput=()=>{stop();set(+bar.value)};
 bar.onpointerdown=stop;
 set(+bar.value);new ResizeObserver(()=>draw(+bar.value/1000)).observe(canvas);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
})();

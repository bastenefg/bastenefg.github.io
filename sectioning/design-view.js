"use strict";
const DesignView=(()=>{
  const fmt=(x,n=4)=>x===Infinity?'∞':x!==0&&(Math.abs(x)<1e-4||Math.abs(x)>=1e5)?
    x.toExponential(n-1):String(+x.toPrecision(n));
  const examples=[
    ['Long lead',100,.02],['Within limits',100,.05],['Image strain',100,.065],['Tight bend',160,.124]
  ];
  // Clip the plot rectangle by each linear inequality. This keeps very narrow
  // intersections and regions that do not touch either vertical edge.
  function clip(points,fn){
    const out=[];
    points.forEach((a,i)=>{
      const b=points[(i+1)%points.length],u=fn(...a),v=fn(...b);
      if(u>=0)out.push(a);
      if((u>=0)!==(v>=0)){
        const w=u/(u-v);
        out.push(a.map((x,j)=>x+(b[j]-x)*w));
      }
    });
    return out;
  }
  function domain(x,base){
    if(x>=base*.1&&x<=base)return base;
    const size=10**Math.floor(Math.log10(x));
    return Math.ceil(x/size*1.45)*size;
  }
  const cite=(doi,label)=>'<a href="https://doi.org/'+doi+'" target="_blank" rel="noopener noreferrer">'+label+' ↗</a>';
  function evidence(node,ref){
    if(!ref){node.hidden=true;node.replaceChildren();return ()=>{}}
    node.hidden=false;
    if(ref.kind==='surface'){
      const work=ref.force.map(f=>Math.round(f/ref.width)).join('–');
      node.innerHTML='<p><b>Ideal split · 2γ ≈ 0.070 J/m²</b> '+cite(ref.doi,'Piscitelli et al. (2018)')+'</p>'+
        '<p>A clean split creates two surfaces. We start with twice the surface free energy γ of 34.78 mJ/m² at 20 °C. Plastic deformation near the tip can raise the work of separation.</p>'+
        '<details><summary>Compare with microtome cuts</summary><p>For cooled paraffin, '+cite(ref.workDoi,'Wang et al. (2022)')+
        ' measured about 0.17–0.50 N across a 28 mm block (Fig. 5, conventional cuts, 5 µm at 15 mm/s). Dividing force by width gives about <b>'+work+
        ' J/m² of total work</b>. At steady advance this includes separation and other losses, such as friction. The tests used different conditions and cannot isolate the work of separation.</p>'+
        '<p>We keep the 20 °C reference fixed when comparing the three wax temperatures.</p></details>';
      return ()=>{};
    }
    node.innerHTML='<p><b>Bulk fracture · Γ = '+fmt(1000*ref.energy)+' ± '+fmt(1000*ref.error)+' mJ/m²</b> '+cite(ref.doi,'Muir (2021)')+'</p>'+
      '<p>Muir tested '+ref.percent+'% w/v low-melting agarose. <span class="dm-check"></span> The map uses high-viscosity agarose and a trial energy.</p>'+
      '<details><summary>Test G<sub>c</sub> = Γ for the low-melting gel</summary>'+
      '<p>For this comparison we use the tensile modulus of the same low-melting gel ('+fmt(ref.E*1000)+' ± '+fmt(ref.dE*1000)+
      ' kPa) for bending. Select the mean fracture energy or vary it by the reported uncertainty.</p>'+
      '<div class="dm-shear" role="group" aria-label="Bulk fracture energy in millijoules per square metre">'+
      [-1,0,1].map(i=>'<button type="button" aria-pressed="'+(i===0)+'">'+fmt(1000*(ref.energy+i*ref.error))+' mJ/m²</button>').join('')+
      '</div><p class="dm-comparison" role="status"></p>'+
      '<p>Muir tested precracked gels in pure shear at a crosshead speed of 0.01 mm/s (Fisher BP165 in M9 medium, Tables 7.1–7.2). The fracture energy Γ characterizes a crack growing without blade contact. This comparison leaves the map inputs unchanged.</p>'+
      (ref.percent===2?'<p>For another 2% w/v agarose in Tris–borate–EDTA buffer, '+cite('10.1002/pen.21923','Kwon et al. (2011)')+' obtained 5.3 J/m² from the essential work of fracture and 6.5 J/m² from the J-integral. Both the formulation and the test differed.</p>':'')+'</details>';
    const result=node.querySelector('.dm-comparison'),note=node.querySelector('.dm-check'),buttons=node.querySelectorAll('button');
    let offset=0,h;
    function compare(thickness){
      h=thickness;
      if(!Number.isFinite(h)||h<=0){note.textContent='';result.textContent='Enter a positive section thickness to compare energies.';return}
      const check=CutWindow.shearCheck(ref,h,offset);
      note.innerHTML='For a '+fmt(h)+' µm section of this gel, setting G<sub>c</sub> equal to the mean Γ gives a bending strain '+(ref.energy>check.ceiling?'above':'at or below')+' 5%.';
      result.innerHTML='At <b>'+fmt(h)+' µm</b>, a bending strain of 5% corresponds to <b>'+fmt(1000*check.ceiling,3)+
        ' mJ/m²</b> (E′h × 0.05² / 6). The selected Γ is '+fmt(1000*check.gamma)+' mJ/m², or '+fmt(check.ratio,3)+
        ' times that value. '+(check.ratio>1?'This exceeds the range in which we use the small-strain approximation.':'This value passes the strain check. The thin-section condition must also hold.');
    }
    buttons.forEach((b,i)=>b.onclick=()=>{
      offset=i-1;buttons.forEach(other=>other.setAttribute('aria-pressed',other===b));compare(h);
    });
    return compare;
  }
  function picker(host,load){
    host.className='dm-material';
    host.innerHTML='<div><label for="material">Material preset</label><select id="material"><option value="">Illustrative examples</option></select></div><div class="dm-box" hidden><div class="dm-reference"></div><div class="dm-energy" hidden></div></div>';
    const select=host.querySelector('select'),info=host.querySelector('.dm-reference'),box=host.querySelector('.dm-box');
    for(const [label,soft] of [['Waxes and resin',false],['Hydrogels',true]]){
      const group=document.createElement('optgroup');group.label=label;
      for(const [id,m] of Object.entries(CutWindow.materials))if((m.E<1)===soft)group.append(new Option(m.name,id));
      select.append(group);
    }
    select.onchange=()=>load(select.value);
    let prior,compare;
    return (id,v)=>{
      const m=CutWindow.material(id);
      select.value=m?id:'';box.hidden=!m;
      if(!m){prior=null;info.replaceChildren();host.querySelector('.dm-energy').replaceChildren();return}
      const edited=m.E!==v.E||m.ef!==v.ef;
      const switched=id!==prior;
      if(switched){
        compare=evidence(host.querySelector('.dm-energy'),m.reference);
        prior=id;
      }
      compare(v.h);
      if(!switched&&info.dataset.edited===String(edited))return;
      info.dataset.edited=edited;
      const modulus=m.E<1?fmt(1000*m.E)+' kPa':m.E+' MPa';
      info.innerHTML='<p>'+(edited?'<b>Modified.</b> Reference ':'Tensile modulus ')+modulus+
        ' · '+(id==='wax23'?'Strain at peak stress ':'Failure strain ')+m.ef+'%. '+cite(m.doi,m.source)+'</p>'+
        (m.reference?'':'<p>We use the tensile modulus for bending. The separation energy is a trial value.</p>')+
        '<details><summary>Test conditions and assumptions</summary><p>'+m.condition+'</p>'+
        '<p>We use the tensile modulus for bending. '+(m.reference?.kind==='surface'?'The ideal split gives a reversible reference.':
          'The starting energy of '+(m.E<1?'0.06 mJ/m²':'0.16 J/m²')+' illustrates the model.')+
        ' We initially set other losses to zero. The tests characterize the material alone. The embedded tissue can respond differently.</p>'+
        (m.ef>5?'<p>The failure strain lies beyond the small strains assumed in the bending model. Treat the tensile limit as an extrapolation.</p>':'')+'</details>';
    };
  }
  function init(host,change,compact=false){
    host.classList.add("design-view");
    host.innerHTML=`
      ${compact?'<div class="dm-examples" aria-label="Example settings" role="group"></div>':''}
      <div class="dm-key"><span>Meets all three limits</span><span>Lead</span><span>Bending</span><span>Imaging</span></div>
      <svg role="img" class="dm-plot"></svg>
      <div class="dm-help">Drag the point or tap the map to change both properties.</div>
      <div class="dm-status" role="status" aria-live="polite" aria-atomic="true"></div>
      <div class="dm-motion"></div>
      <div class="dm-readings"></div>`;
    const get=s=>host.querySelector('.dm-'+s), svg=get('plot'),motion=initFront(get('motion'));
    let v,box,active=false,pointer=null,width=0;
    let xmax=200,ymax=.15;
    if(compact)for(const [label,E,gc] of examples){
      const btn=document.createElement('button');btn.type='button';btn.textContent=label;
      btn.title='Load example settings for '+label.toLowerCase();
      btn.onclick=()=>change({E,gc,h:30,ef:1.2,eta:.12});
      get('examples').append(btn);
    }
    function draw(){
      if(!active)return;
      width=svg.clientWidth;
      const w=Math.max(240,width),small=w<405,H=small?214:244;
      const L=small?51:64,B=H-45,T=12,R=w-15;
      box={w,H,L,B,T,R};
      const X=x=>L+x/xmax*(R-L),Y=y=>B-y/ymax*(B-T);
      const txt=(x,y,s,anchor='middle',extra='')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" '+extra+'>'+s+'</text>';
      const ink='#15343d',green='#006b64',pink='#cf485e',amber='#9e6315';
      const line=(x1,y1,x2,y2,color=ink,sw=1,pattern='')=>'<path d="M'+x1+' '+y1+'L'+x2+' '+y2+'" stroke="'+color+'" stroke-width="'+sw+'" stroke-dasharray="'+pattern+'"/>';
      const boundary=(s,b,color,pattern)=>{
        const x0=Math.max(0,-b/s),x1=Math.min(xmax,(ymax-b)/s);
        return x0<x1?line(X(x0),Y(Math.max(0,x0*s+b)),X(x1),Y(Math.min(ymax,x1*s+b)),color,2,pattern):'';
      };
      const low=v.lo/v.E,high=v.hi/v.E,im=v.beta?v.eta/100*v.span*v.ratio/(2*v.beta):Infinity;
      let poly=[[0,0],[xmax,0],[xmax,ymax],[0,ymax]];
      poly=clip(poly,(x,y)=>y-x*low);
      poly=clip(poly,(x,y)=>x*high-y);
      if(v.beta)poly=clip(poly,(x,y)=>x*im-v.loss-y);
      let g='<g font-family="Arial,Helvetica,sans-serif" font-size="'+(small?11:13)+'" fill="'+ink+'">';
      if(poly.length)g+='<polygon points="'+poly.map(([x,y])=>X(x)+','+Y(y)).join(' ')+'" fill="#c0e8d8"/>';
      g+=boundary(low,0,green,'')+boundary(high,0,pink,'7 3');
      if(v.beta)g+=boundary(im,-v.loss,amber,'3 3');
      g+='<rect x="'+L+'" y="'+T+'" width="'+(R-L)+'" height="'+(B-T)+'" stroke="'+ink+'" fill="none"/>';
      for(let j=0;j<=4;j++){
        const x=xmax*j/4;
        g+=line(X(x),B,X(x),B-5)+txt(X(x),B+16,fmt(x*factor,4),j===4&&small?'end':'middle');
      }
      const n=ymax===.15?(small?3:5):4;
      for(let j=0;j<=n;j++){
        const y=ymax*j/n;
        g+=line(L,Y(y),L+5,Y(y))+txt(L-6,Y(y)+4,fmt(y*factor,4),'end');
      }
      g+=txt((L+R)/2,H-6,'Bending modulus E′ ('+(factor===1?'MPa':'kPa')+')')+
        txt(-(T+B)/2,12,'Separation energy ('+(factor===1?'J':'mJ')+'/m²)','middle','transform="rotate(-90)"');
      const x=X(v.E),y=Y(v.gc);
      g+=line(x,B,x,y,'#556f74',1,'2 3')+line(L,y,x,y,'#556f74',1,'2 3');
      g+='<circle cx="'+x+'" cy="'+y+'" r="10" fill="#142f3b" opacity=".12"/><circle cx="'+x+'" cy="'+y+'" r="6" fill="#142f3b" stroke="#fff" stroke-width="2"/></g>';
      svg.setAttribute('viewBox','0 0 '+w+' '+H);
      svg.setAttribute('aria-label','Separation energy versus bending modulus. '+get('status').textContent);
      svg.innerHTML=g;
    }
    function select(e){
      const {w,H,L,B,T,R}=box,b=svg.getBoundingClientRect();
      const x=(e.clientX-b.left)*w/b.width,y=(e.clientY-b.top)*H/b.height;
      if(pointer===null&&(x<L-4||y<T-4||x>R+4||y>B+4))return;
      const unit=t=>Math.max(.0001,Math.min(1,t));
      const E=xmax*unit((x-L)/(R-L)),gc=ymax*unit((B-y)/(B-T));
      change(compact&&!v.material?{E:Math.max(10,Math.round(E)),gc:Math.max(.001,+gc.toFixed(3))}:
        {E:Math.min(1e5,Math.max(.001,+E.toPrecision(5))),gc:Math.min(1e4,Math.max(1e-8,+gc.toPrecision(5)))});
      return true;
    }
    svg.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0||!select(e))return;
      pointer=e.pointerId;svg.setPointerCapture(pointer);
    };
    svg.onpointermove=e=>{if(pointer===e.pointerId)select(e)};
    svg.onlostpointercapture=()=>{pointer=null};
    let factor=1;
    function update(r,fit=false){
      const reset=!active||r.material!==v.material,scale=CutWindow.scales(r.material);
      v=r;active=true;factor=scale.factor;
      if(compact){
        xmax=scale.x;ymax=scale.y;
        get('examples').hidden=!!r.material;
      }else if(reset||fit||v.E>xmax||v.gc>ymax){
        xmax=domain(v.E,scale.x);ymax=domain(v.gc,scale.y);
      }
      if(compact)Array.from(get('examples').children).forEach((b,i)=>{
        b.setAttribute('aria-pressed',r.E===examples[i][1]&&r.gc===examples[i][2]&&r.h===30&&r.ef===1.2&&r.eta===.12);
      });
      const root=get('status'),bad=r.bendFail||r.leadFail||r.imageFail;
      const title=r.empty?'No overlap at this modulus':r.leadFail?'The front advances too far':
        r.bendFail?'The section reaches its tensile limit':r.imageFail?'The strain bound exceeds the tolerance':
        !r.thin?'Check the thin-section approximation':'All three limits are met';
      let message='';
      if(r.empty){
        message=r.lo>=r.hi?'Even at the longest allowed lead, bending reaches the failure strain. Try a thinner section or a smaller bevel angle.':
          Number.isFinite(r.minE)?'The imaging limit lies below the minimum for crack lead. The limits first overlap at about '+fmt(r.minE*factor)+(factor===1?' MPa.':' kPa.'):
          'Changing the modulus alone cannot reconcile the imaging and lead limits. Try a thinner section or a smaller bevel angle.';
      }else{
        const strict=r.hi<=r.cap,upper=Math.min(r.hi,r.cap)*factor,lower=r.lo*factor;
        const n=fmt(lower)===fmt(upper)?9:4;
        const bounds=fmt(lower,n)+' ≤ G<sub>c</sub> '+(strict?'&lt;':'≤')+' '+fmt(upper,n);
        message='At '+fmt(r.E*factor,6)+(factor===1?' MPa, ':' kPa, ')+bounds+(factor===1?' J':' mJ')+'/m² (rounded).';
        if(bad)message+=' '+(r.leadFail?'Raise the work of separation to shorten the lead.':
          r.bendFail?'A lower work of separation reduces bending strain.':'A lower cutting load reduces the strain bound.');
      }
      if(!r.thin)message+=' The section is relatively thick or the bending strain is large. Treat these estimates with caution.';
      else if(r.ef>5)message+=' The tensile limit extrapolates beyond small strains.';
      root.dataset.warn=bad?'fail':r.thin?'pass':'caution';
      root.innerHTML='<strong>'+(r.material&&!r.empty?'Trial cut · ':'')+title+'</strong><span>'+message+'</span>';
      const metric=(name,value,limit,fail)=>'<div data-fail="'+fail+'"><span>'+name+'</span><b>'+value+'</b><small>'+limit+'</small></div>';
      get('readings').innerHTML=metric('Crack lead',fmt(v.d)+' µm','≤ '+fmt(v.limit)+' µm',r.leadFail)+
        metric('Bending strain',fmt(v.eps)+'%','&lt; '+fmt(v.ef)+'%',r.bendFail)+
        metric('Strain bound',fmt(v.delta)+'%','≤ '+fmt(v.eta)+'%',r.imageFail);
      motion.update(r);
      draw();
    }
    function hide(){active=false;motion.hide()}
    new ResizeObserver(()=>{if(active&&width!==svg.clientWidth)draw()}).observe(svg);
    return {update,hide};
  }
  return {init,fmt,picker};
})();

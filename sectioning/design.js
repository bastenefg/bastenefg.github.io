"use strict";
(()=>{
  const $=id=>document.getElementById(id),fmt=DesignView.fmt;
  const fields=[
    ['E','Bending modulus E′','MPa',.001,100000,'primary'],
    ['gc','Separation energy Gc','J/m²',1e-8,10000,'primary'],
    ['h','Section thickness h','µm',.1,10000,'primary'],
    ['ef','Tensile limit εf','%',.001,100,'primary'],
    ['span','Initial length sB','µm',.01,100000,'primary'],
    ['eta','Strain tolerance η','%',.001,100,'primary'],
    ['limit','Maximum lead','µm',1,100000,'blade'],
    ['theta','Bevel angle','°',1,70,'blade'],
    ['c','Bevel span','µm',1,100000,'blade'],
    ['ratio','Modulus ratio Eeff / E′','',.001,1000,'extra'],
    ['beta','Combined factor β','',0,1000,'extra'],
    ['loss','Other losses 𝒟','J/m²',0,1e6,'extra']
  ];
  let result,material='';
  // Persist MPa and J/m² even when the form and map display kPa and mJ/m².
  const scale=k=>['E','gc','loss'].includes(k)?CutWindow.scales(material).factor:1;
  const unitFor=(k,u)=>scale(k)===1?u:k==='E'?'kPa':'mJ/m²';
  const read=k=>+($(k).valueAsNumber/scale(k)).toPrecision(14);
  function write(k,x){
    $(k).value=x===''||!Number.isFinite(+x)?'':+(x*scale(k)).toPrecision(14);
  }
  function setMaterial(id){
    material=id;
    $('observed').value='';
    for(const [k,,unit,min,max] of fields){
      $(k).min=+(min*scale(k)).toPrecision(12);$(k).max=max*scale(k);
      $(k).nextElementSibling.textContent=unitFor(k,unit);
    }
  }
  const offline=location.protocol==='file:';
  if(offline){$('home').href='index.html';$('offline').hidden=true}
  for(const [key,name,unit,min,max,group] of fields){
    const label=document.createElement('label');
    const caption=name.replace('Gc','<i>G</i><sub>c</sub>').replace('sB','<i>s</i><sub>B</sub>').replace('Eeff','<i>E</i><sub>eff</sub>').replace('εf','ε<sub>f</sub>');
    label.innerHTML='<span>'+caption+'</span><span class="field"><input type="number" step="any" required min="'+min+'" max="'+max+'" id="'+key+'"><span>'+unit+'</span></span>';
    $(group).append(label);
  }
  const showMaterial=DesignView.picker($('material-preset'),id=>{
    const saved={gc:read('gc'),loss:read('loss')};
    setMaterial(id);
    const preset=CutWindow.trial(id);
    for(const k of ['E','ef'])write(k,preset[k]);
    for(const k of ['gc','loss'])write(k,$('keep-energy').checked?saved[k]:preset[k]);
    render();
  });
  const view=DesignView.init($('map'),values=>{
    for(const [k,v] of Object.entries(values))write(k,v);
    render(false);
  });
  function shareLink(){
    const base=offline?'https://bastenefg.github.io/sectioning/design.html':location.href.split('#')[0];
    const params=new URLSearchParams(fields.map(([key])=>[key,result[key]]));
    if(material)params.set('material',material);
    if(usesLead(result))params.set('observed',$('observed').valueAsNumber);
    return base+'#'+params;
  }
  function usesLead(r){
    const d=$('observed').valueAsNumber;
    return r&&$('observed').validity.valid&&Math.abs(r.d-d)<1e-10*d;
  }
  function estimate(r){
    const field=$('observed'),out=$('estimate'),button=$('use-estimate');
    button.disabled=true;
    if(!r){out.textContent='Check the model inputs first.';return}
    if(!field.validity.valid){out.textContent='Enter a lead between 0.001 and 1,000,000 µm.';return}
    if(!field.value){out.textContent='The estimate uses the measured lead independently of the maximum allowed lead.';return}
    const {gc,aspect,eps}=CutWindow.fromLead(r,field.valueAsNumber);
    const value=fmt(gc*scale('gc'),5)+' '+unitFor('gc','J/m²');
    const unit=unitFor('gc','J/m²');
    if(aspect>.1+1e-12||eps>5+1e-12){
      out.textContent='The assumed geometry gives h/d = '+fmt(aspect,3)+' and a formal bending strain of '+fmt(eps,3)+'%. We only apply the estimate for h/d ≤ 0.1 and strain ≤ 5%.';return;
    }
    if(gc<1e-8||gc>10000){out.textContent='The estimate of '+value+' lies outside the input range in '+unit+'.';return}
    out.textContent='The bending balance gives Gc = '+value+' at a lead of '+field.value+' µm.'+
      (usesLead(r)?' The map uses this value.':' Applying it keeps the other losses fixed.');
    button.disabled=usesLead(r);
  }
  $('use-estimate').onclick=()=>{
    if(!result||$('use-estimate').disabled)return;
    write('gc',CutWindow.fromLead(result,$('observed').valueAsNumber).gc);
    render();
  };
  function render(fit=true){
    showMaterial(material,{E:read('E'),ef:read('ef'),h:read('h')});
    const invalid=fields.find(([k])=>!$(k).validity.valid);
    $('message').replaceChildren();
    $('map').hidden=$('bounds').hidden=$('share').disabled=$('export').disabled=!!invalid;
    if(invalid){
      const [key,name,unit,min,max]=invalid;
      const details=$(key).closest('details');if(details)details.open=true;
      $('invalid').textContent='Enter a value for '+name+' between '+$(key).min+' and '+$(key).max+' '+unitFor(key,unit)+'.';
      result=null;estimate(null);view.hide();return;
    }
    $('invalid').textContent='';
    const v=Object.fromEntries(fields.map(([key])=>[key,read(key)]));
    result=CutWindow.solve({...v,material});
    estimate(result);
    view.update(result,fit);
    const row=(title,value)=>'<div><span>'+title+'</span><b>'+value+'</b></div>';
    const energy=x=>fmt(x*scale('gc'),6)+' '+unitFor('gc','J/m²');
    const modulus=x=>fmt(x*scale('E'),6)+' '+unitFor('E','MPa');
    $('bounds').innerHTML='<h2>Energy limits at '+modulus(v.E)+'</h2>'+
      row('Minimum for lead','≥ '+energy(result.lo))+
      row('Tensile limit','&lt; '+energy(result.hi))+
      row('Maximum for imaging',!v.beta?'No limit':result.cap<0?'No overlap':'≤ '+energy(result.cap))+
      '<p class="hint">Total work per area at this point is '+energy(v.gc+v.loss)+'. The thickness is '+fmt(100*v.h/result.d,3)+'% of the calculated lead.</p>'+
      '<p class="hint">'+(result.minE===Infinity?'No modulus allows all three limits to be met with these inputs.':
        result.minE===0?'At each positive modulus, some separation energies meet all three limits.':
        'The three limits first overlap at about <b>'+modulus(result.minE)+'</b>.')+
      (result.switchE?' Above '+modulus(result.switchE)+', bending sets the upper limit.':'')+'</p>';
  }
  function load(shared){
    const params=new URLSearchParams(shared?location.hash.slice(1):'');
    setMaterial(CutWindow.material(params.get('material'))?params.get('material'):'');
    $('keep-energy').checked=false;
    const preset=CutWindow.trial(material);
    const observed=Number(params.get('observed'));
    if(observed>=.001&&observed<=1e6){$('observed').value=observed;$('infer').open=true}
    else $('infer').open=false;
    for(const [key] of fields){
      const raw=params.get(key);
      write(key,raw===null?preset[key]:raw);
    }
    render();
  }
  $('form').oninput=e=>e.target.id==='observed'?estimate(result):render();
  $('form').onsubmit=e=>e.preventDefault();
  $('reset').onclick=()=>{load(false);try{history.replaceState(null,'',location.href.split('#')[0])}catch{}};
  $('jump').onclick=e=>{e.preventDefault();$('result').scrollIntoView()};
  addEventListener('hashchange',()=>load(true));
  $('share').onclick=async()=>{
    if(!result)return;
    const url=shareLink();
    try{await navigator.clipboard.writeText(url);$('message').textContent='Link copied with all inputs.'}
    catch{
      const input=document.createElement('input');input.type='text';input.readOnly=true;input.value=url;
      input.style.width='100%';input.setAttribute('aria-label','Link including all inputs');
      $('message').textContent='Copy this link to share your inputs.';$('message').append(input);input.select();
    }
  };
  $('export').onclick=()=>{
    if(!result)return;
    const r=result;
    const rows=[['Quantity','Value','Unit'],...fields.map(([key,name,unit])=>[name,r[key],unit]),
      ['Total work per area',r.gc+r.loss,'J/m²'],['Lead minimum inclusive',r.lo,'J/m²'],
      ['Bending maximum exclusive',r.hi,'J/m²'],['Imaging maximum inclusive',r.beta?r.cap:'unbounded','J/m²'],
      ['Crack lead',r.d,'µm'],['Bending strain',r.eps,'%'],['Imaging strain bound',r.delta,'%'],
      ['Lead within limit',!r.leadFail],['Below tensile limit',!r.bendFail],['Within tolerance',!r.imageFail],
      ['Limits overlap at this modulus',!r.empty],['Thin section or small strain warning',!r.thin]];
    rows.push(['Minimum bending modulus for overlap',r.minE===Infinity?'no overlap':r.minE,'MPa'],
      ['Transition from imaging to bending limit',r.switchE??'none','MPa']);
    const m=CutWindow.material(material);
    if(m)rows.push(['Reference material',m.name],['Tensile data DOI',m.doi],['Reference tensile modulus',m.E,'MPa'],
      [material==='wax23'?'Reference strain at peak stress':'Reference failure strain',m.ef,'%'],['Tensile inputs edited',r.E!==m.E||r.ef!==m.ef]);
    const ref=m?.reference;
    rows.push(['Separation energy source',usesLead(r)?'Bending balance at measured lead':
      ref?.kind==='surface'&&r.gc===CutWindow.trial(material).gc?'Matches rounded ideal split at 20 C':'Trial or user input']);
    if(usesLead(r))rows.push(['Measured crack lead',$('observed').valueAsNumber,'µm']);
    if(ref?.kind==='surface')rows.push(['Wax surface energy at 20 C',ref.gamma,'J/m²'],
      ['Reversible split (two surfaces)',2*ref.gamma,'J/m²'],['Surface energy DOI',ref.doi],
      ['Conventional cuts in cooled wax at 5 µm and 15 mm/s DOI',ref.workDoi],
      ['Approximate minimum total cutting work (comparison only)',Math.round(ref.force[0]/ref.width),'J/m²'],
      ['Approximate maximum total cutting work (comparison only)',Math.round(ref.force[1]/ref.width),'J/m²']);
    if(ref?.kind==='shear')rows.push(['Separate low-melting agarose comparison','Fisher BP165 in M9 at '+ref.percent+'% w/v'],
      ['Pure shear source DOI',ref.doi],['Pure shear crosshead speed',.01,'mm/s'],
      ['Bulk fracture energy (independent of cutting input)',ref.energy,'J/m²'],['Reported fracture energy uncertainty',ref.error,'J/m²'],
      ['Low-melting gel tensile modulus',ref.E,'MPa'],['Reported modulus uncertainty',ref.dE,'MPa'],
      ['Low-melting gel energy at 5% bending strain',CutWindow.shearCheck(ref,r.h).ceiling,'J/m²']);
    const url=URL.createObjectURL(new Blob(['\uFEFF'+rows.map(row=>row.join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
    const link=document.createElement('a');link.href=url;link.download='embedding-design.csv';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),10000);
  };
  load(true);
})();

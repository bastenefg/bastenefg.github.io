"use strict";
(()=>{
  const $=id=>document.getElementById(id),fmt=DesignView.fmt;
  const fields=[
    ['E','Bending modulus E′','MPa',.001,100000,'primary'],
    ['gc','Separation energy Gc','J/m²',1e-8,10000,'primary'],
    ['h','Section thickness h','µm',.1,10000,'primary'],
    ['ef','Failure strain εf','%',.001,100,'primary'],
    ['span','Initial length sB','µm',.01,100000,'primary'],
    ['eta','Strain tolerance η','%',.001,100,'primary'],
    ['limit','Maximum lead','µm',1,100000,'blade'],
    ['theta','Bevel angle','°',1,70,'blade'],
    ['c','Bevel span','µm',1,100000,'blade'],
    ['ratio','Modulus ratio Eeff / E′','',.001,1000,'extra'],
    ['beta','Combined factor β','',0,1000,'extra'],
    ['loss','Other losses 𝒟','J/m²',0,1e6,'extra']
  ];
  let result;
  const offline=location.protocol==='file:';
  if(offline){$('home').href='index.html';$('offline').hidden=true}
  for(const [key,name,unit,min,max,group] of fields){
    const label=document.createElement('label');
    const caption=name.replace('Gc','<i>G</i><sub>c</sub>').replace('sB','<i>s</i><sub>B</sub>').replace('Eeff','<i>E</i><sub>eff</sub>').replace('εf','ε<sub>f</sub>');
    label.innerHTML='<span>'+caption+'</span><span class="field"><input type="number" step="any" required min="'+min+'" max="'+max+'" id="'+key+'">'+unit+'</span>';
    $(group).append(label);
  }
  const view=DesignView.init($('map'),values=>{
    for(const [k,v] of Object.entries(values))$(k).value=v;
    render(false);
  });
  function shareLink(){
    const base=offline?'https://bastenefg.github.io/sectioning/design.html':location.href.split('#')[0];
    return base+'#'+new URLSearchParams(fields.map(([key])=>[key,result[key]]));
  }
  function render(fit=true){
    const invalid=fields.find(([k])=>!$(k).validity.valid);
    $('message').replaceChildren();
    $('map').hidden=$('bounds').hidden=$('share').disabled=$('export').disabled=!!invalid;
    if(invalid){
      const [key,name,unit,min,max]=invalid;
      const details=$(key).closest('details');if(details)details.open=true;
      $('invalid').textContent='Enter a value for '+name+' between '+min+' and '+max+' '+unit+'.';
      result=null;view.hide();return;
    }
    $('invalid').textContent='';
    const v=Object.fromEntries(fields.map(([key])=>[key,$(key).valueAsNumber]));
    result=CutWindow.solve(v);
    view.update(result,fit);
    const row=(title,value)=>'<div><span>'+title+'</span><b>'+value+'</b></div>';
    $('bounds').innerHTML='<h2>Energy limits at '+fmt(v.E,6)+' MPa</h2>'+
      row('Minimum for lead','≥ '+fmt(result.lo,6)+' J/m²')+
      row('Tensile failure','&lt; '+fmt(result.hi,6)+' J/m²')+
      row('Maximum for imaging',!v.beta?'No limit':result.cap<0?'No overlap':'≤ '+fmt(result.cap,6)+' J/m²')+
      '<p class="hint">Total work per area at this point is '+fmt(v.gc+v.loss,6)+' J/m². The thickness is '+fmt(100*v.h/result.d,3)+'% of the calculated lead.</p>'+
      '<p class="hint">'+(result.minE===Infinity?'No modulus allows all three limits to be met with these inputs.':
        result.minE===0?'At each positive modulus, some separation energies meet all three limits.':
        'The three limits first overlap at about <b>'+fmt(result.minE,4)+' MPa</b>.')+
      (result.switchE?' Above '+fmt(result.switchE,4)+' MPa, bending sets the upper limit.':'')+'</p>';
  }
  function load(shared){
    const params=new URLSearchParams(shared?location.hash.slice(1):'');
    for(const [key] of fields){
      const raw=params.get(key);
      $(key).value=raw===null?CutWindow.defaults[key]:raw;
    }
    render();
  }
  $('form').oninput=()=>render();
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
      ['Lead within limit',!r.leadFail],['Below failure strain',!r.bendFail],['Within tolerance',!r.imageFail],
      ['Limits overlap at this modulus',!r.empty],['Thin section or small strain warning',!r.thin]];
    rows.push(['Minimum bending modulus for overlap',r.minE===Infinity?'no overlap':r.minE,'MPa'],
      ['Transition from imaging to bending limit',r.switchE??'none','MPa']);
    const url=URL.createObjectURL(new Blob(['\uFEFF'+rows.map(row=>row.join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
    const link=document.createElement('a');link.href=url;link.download='embedding-design.csv';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),10000);
  };
  load(true);
})();

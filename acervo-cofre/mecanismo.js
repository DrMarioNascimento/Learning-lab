// O editor local e o visor autenticado compartilham este adaptador. O HTML gerado
// contém o catálogo e desenha a máquina, suas engrenagens, o relógio e a lupa.
export function configurarCofre(html) {
  const tag = 'id="cofre-angular"';
  const start = html.indexOf('<script ' + tag + '>');
  const end = start < 0 ? html.lastIndexOf('</body>') : html.indexOf('</script>', start);
  if (end < 0) throw Error('Estrutura do Cofre incompatível.');
  const script = '<script ' + tag + '>(' + instalar.toString() + ')();</script>';
  return html.slice(0, start < 0 ? end : start) + script + html.slice(start < 0 ? end : end + 9);
}

// Executado no próprio documento do catálogo, inclusive no iframe isolado.
// O segredo é uma interação do mostrador. A autorização continua no Firebase.
function instalar() {
  'use strict';
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const format = value => (mod(value,360) || 360) + '°';
  const snap = value => mod(Math.round(value/5)*5,360);
  const rotate = a => 'rotate(' + a + ' ' + CX + ' ' + CY + ')';
  const names = ['Área','Formato','Contexto','Setor'];
  const pins = ['#4de4fc','#c7a3ff','#ffbf63','#57ebaf'];
  const quick = ['quickArea','quickMode','quickContext','quickItem'];
  const memory = new Map();
  const titles = rows => rows.map(([key,label])=>({key,label,short:label,valid:true}));
  const ui = document.createElement('style');
  ui.textContent = `
    :root[data-vault] [hidden] {display:none!important}
    #stage [data-ring],#stage [data-pin],#stage [data-degree],#vault-close{touch-action:none}
    #stage [data-ring]{cursor:grab}
    #stage [data-pin],#vault-close{cursor:pointer}
    #stage [data-degree],#stage [data-pin],#vault-close{pointer-events:all}
    #stage .selected-label{font-weight:850;fill:#f5ffff;stroke:none}
    #stage :is([data-label-ring="1"],[data-label-ring="3"]):not(.selected-label){
      paint-order:stroke;stroke:#0b202a;stroke-width:2.4;fill:#c6dee1;opacity:.92
    }
    #vault-close:focus-visible,#vault-close:hover{filter:brightness(1.45)}
    #stage #vault-marker{filter:drop-shadow(0 0 3px #ffcc6c)}
    [data-vault=open] #stage #vault-marker{filter:drop-shadow(0 0 5px #23dbc1)}
    #stage .cell.active:focus-visible .top>g:first-child,#stage .cell.active:hover .top>g:first-child{filter:brightness(1.2)}
    #stage .cell.active{cursor:pointer}
    #stage .vault-note{font-family:system-ui,sans-serif;pointer-events:none;letter-spacing:.4px;font-weight:800}
    #readout>div{min-height:27px;grid-template-columns:24px minmax(0,1fr) auto}
    #readout>div.current{background:#203b4a;border-radius:5px}
    #readout strong{font:700 17px ui-monospace,monospace}
    #readout code{font-size:15px;text-align:center}
    .pins button[aria-pressed=true]{color:#efffff;box-shadow:inset 0 0 0 2px #4cdcc9}
    .pins button,.rotate button,#commit{min-height:40px}
    #status b{letter-spacing:.04em}
    .panel .controlnote{font-size:13px}
    :root[data-vault=locked] .quick-filters,:root[data-vault=locked] .toolbar-secondary .inline-control,
    :root[data-vault=locked] #legends,:root[data-vault=locked] #magnify,
    :root[data-vault=locked] #pages,:root[data-vault=locked] .panel>div:has(#inspect){display:none}
    :root[data-vault=locked][data-view=filtros] .quick-filters{display:grid}
    :root[data-vault=locked] .toolbar-secondary::before{content:'Gire os quatro anéis ou toque nos graus da escala.';flex:1;grid-column:1/-1;text-align:center;color:#c7dfec;font-size:14px}
    :root[data-vault=locked] #reset{grid-column:1/-1}
    #vault-angle{color:#eaffff;fill:currentColor}
    #stage #arm{transform-origin:560px 330px}
    #stage #arm.dragging{transition:none!important}
    #stage [data-arm]{cursor:grab}
    #stage [data-pin] .pin-halo{opacity:.5}
    #stage [data-pin].current .pin-halo{opacity:1;filter:url(#glow)}
    #stage [data-pin].current circle:nth-child(3){stroke:#fff;stroke-width:2.1}
    [data-vault=open] .toolbar-secondary #reset{grid-column:1/-1}
    @media(max-width:600px){[data-vault=open] .toolbar-secondary #magnify{grid-column:1/4}
      [data-vault=open] .toolbar-secondary #reset{grid-column:4/7}}
    @media(prefers-reduced-motion:no-preference){
      @keyframes vault-pulse{0%{opacity:.8}40%{filter:brightness(2) drop-shadow(0 0 10px #47ffed)}}
      @keyframes vault-wire{from{stroke-dasharray:0 350;stroke-dashoffset:0}to{stroke-dasharray:350 0;stroke-dashoffset:0}}
      #stage.changed #vault-marker {animation:vault-pulse .38s ease-out}
      #stage.changed .circuit-core{animation:vault-wire .32s ease-out}
      #stage.changed .cell.new .top{animation-delay:.1s}
      #stage #arm{transition:transform .18s ease-out;transform-origin:560px 330px}
      #stage #arm.release{transform:rotate(65deg) scale(.04);transition:transform .4s ease-in;opacity:.4}
      #stage #arm.return{animation:return-arm .42s ease-out}
      @keyframes return-arm{from{transform:rotate(65deg) scale(.04)}}
    }
  `;
  document.head.append(ui);
  // Os ângulos são verificados em conjunto. Nenhuma posição correta é indicada isoladamente.
  const key = {"salt":"18cba14f632e012e7c3a13cc0fdec8e6","hash":"fac6b29450d2f1270231bccf42fd3590d18c67cfc57398a3d4a0c4da1eba1737"};
  async function matches(values) {
    const enc = new TextEncoder();
    const base = await crypto.subtle.importKey('raw',enc.encode(values.join(',')),'PBKDF2',false,['deriveBits']);
    const bytes = await crypto.subtle.deriveBits({
      name:'PBKDF2',salt:enc.encode(key.salt),iterations:310000,hash:'SHA-256'
    },base,256);
    return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')===key.hash;
  }

  let open=false, checking=false, retry=false, generation=0, drag=null, sound=null;
  let route, rows=[], options=[], touched=new Set();
  const defaultRoute=area=>({area,mode:'',context:'',page:0,item:null});
  const pages=()=>Math.max(1,Math.ceil(rows.length/PAGE));
  const matching=(a,m)=>m ? modeIds(a,m) : areaIds(a);
  const courses=(ids,a)=>CONTEXTS.filter(c=>ids.some(id=>contextsFor(ITEMS[id],a).includes(c)));
  const inContext=(ids,a,c)=>c?ids.filter(id=>contextsFor(ITEMS[id],a).includes(c)):ids;
  const areas=()=>areaOptions().filter(a=>areaIds(a[0]).length);
  function updateRoute() {
    const a=route.area;
    const modes=MODES.filter(m=>modeIds(a,m).length);
    if(!modes.includes(route.mode))route.mode='';
    const pool=matching(a,route.mode);
    const contexts=courses(pool,a);
    if(!contexts.includes(route.context))route.context='';
    rows=inContext(pool,a,route.context);
    route.page=Math.max(0,Math.min(route.page,pages()-1));
    const available=areas();
    options=[titles(available.length?available:areaOptions()),titles([['','Todos'],...modes.map(m=>[m,m])]),
      titles([['','Todos'],...contexts.map(c=>[c,c])]),
      titles(Array.from({length:pages()},(_,i)=>[i,num(i+1)]))];
    for(const it of options[2])it.short=({'Educação Física':'Ed. Física','Game Design Solutions':'Game Design'})[it.label]||it.label;
    const values=[a,route.mode,route.context,route.page];
    S.rings=options.map((list,i)=>{
      const index=Math.max(0,list.findIndex(o=>o.key===values[i]));
      return {index,locked:true,angle:-360*index/list.length};
    });
    S.page=route.page;
    S.selected=route.item;
    S.hover=null;
  }

  // O mostrador continua usando a óptica, as células e as funções de desenho originais.
  getArea=()=>open?route.area:null;
  selectedMode=()=>open?route.mode:null;
  activeContext=()=>open?route.context:null;
  revealed=()=>open?rows:[];
  previewIds=revealed;
  optionList=i=>open?options[i]:[];
  canOperate=()=>true;
  clockRadius=()=>269;
  function pinSvg(g,i,a,color) {
    const y=CY-g.r;
    return `<g id="point-${i}" data-pin="${i}" transform="rotate(${-a} ${CX} ${y})">
      <circle cx="${CX}" cy="${y}" r="22" fill="transparent"/>
      <circle class="pin-halo" cx="${CX}" cy="${y}" r="18" stroke="${color}" stroke-width="3.6" fill="#091820"/>
      <circle cx="${CX}" cy="${y}" r="14.5" fill="${color}" stroke="#061520" stroke-width="1.6"/>
      <path d="M${CX-10} ${y-7} q10 -10 20 0" stroke="white" stroke-width="2" opacity=".7" fill="none"/>
      <text x="${CX}" y="${y+7}" text-anchor="middle" font-size="20" fill="#071c28" font-weight="900">${i+1}</text></g>`;
  }
  // As 72 divisões do bisel continuam fixas mesmo no modo vertical.
  function rimSvg(open, active) {
    const pt = (r, a) => polar(r, a).map(n => +n.toFixed(3)).join(' ');
    const band = (r, w, color) => `<circle cx="${CX}" cy="${CY}" r="${r}" fill="none" stroke="${color}" stroke-width="${w}"/>`;
    const label = (r, a, value, size, color) => {
      const rotation = a > 90 && a < 270 ? a - 180 : a >= 270 ? a - 360 : a;
      return `<text transform="translate(${pt(r, a)}) rotate(${rotation})" y="${size * .35}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="${size}" font-weight="800" fill="${color}">${value}</text>`;
    };
    const [edge, light, body, shade] = open
      ? ['#28ffe3', '#defff9', '#23dbc1', '#078780']
      : ['#ffcc68', '#fff4bd', '#ffb33d', '#ad5816'];
    let svg = `<g id="clockDial" pointer-events="none" aria-label="Escalas fixas de ângulo e minutos">
      <defs>
        <linearGradient id="vault-gold" x1="0" y1="0" x2=".72" y2="1">
          <stop stop-color="#cda464"/><stop offset=".17" stop-color="#ffe6ac"/>
          <stop offset=".37" stop-color="#d8b47c"/><stop offset=".56" stop-color="#f3d498"/>
          <stop offset=".76" stop-color="#d2ac70"/><stop offset=".91" stop-color="#f4d8a1"/>
          <stop offset="1" stop-color="#caa264"/>
        </linearGradient>
        <radialGradient id="vault-gem-light">
          <stop stop-color="${edge}" stop-opacity="${open ? .85 : .32}"/>
          <stop offset="1" stop-color="${edge}" stop-opacity="0"/>
        </radialGradient>
      </defs>`;
    svg += band(288.75, 34.5, '#291f14') + band(288.75, 32, 'url(#brass)')
      + band(288.5, 28, 'url(#vault-gold)') + band(303.1, 1, '#fff1c7')
      + band(301.9, .65, '#856039') + band(274.8, .85, '#fff0ba')
      + band(273.4, 1.1, '#71532f') + band(271, .8, '#49371e');
    let targets = '';
    for (let a = 0; a < 360; a += 5) {
      const major = a % 30 === 0;
      const r = major ? 281 : a % 15 === 0 ? 279.6 : 278;
      svg += `<path d="M${pt(275.5,a)}L${pt(r,a)}" stroke="#37230e" stroke-width="${major ? 2.4 : 1.25}" stroke-linecap="round"/>`;
      if (major) svg += label(291.7, a, a ? a + '°' : '0°/360°', a ? 19 : 18, '#201608');
      const left = a - 2.5, right = a + 2.5;
      targets += `<path data-degree="${a}" d="M${pt(272,left)}L${pt(306,left)}A306 306 0 0 1 ${pt(306,right)}L${pt(272,right)}A272 272 0 0 0 ${pt(272,left)}Z"/>`;
    }
    for (let i = 0; i < 60; i++) {
      const a = i * 6, major = i % 5 === 0;
      svg += `<path d="M${pt(268,a)}L${pt(major ? 262.8 : 265.3,a)}" stroke="#503f2b" stroke-width="${major ? 1.2 : .6}" stroke-opacity="${major ? .9 : .62}"/>`;
      if (i % 10 === 0) svg += label(259.3, a, String(i || 60), 7.3, '#4a3622');
    }
    return svg + `<g transform="translate(${CX} ${CY - 318})">
      <g id="vault-marker" pointer-events="none">
        <ellipse cy="5" rx="19" ry="7" fill="url(#vault-gem-light)"/>
        <path d="M-12 0H12L0 13.8Z" stroke="#15170f" stroke-width="2.3" stroke-linejoin="round" fill="${shade}"/>
        <path d="M-11.5 .2H11.5L0 13.2Z" stroke="${edge}" stroke-width="1.1" stroke-linejoin="round" fill="${body}"/>
        <path d="M-11.5 .2H11.5L0 4.4Z" fill="${light}"/>
        <path d="M0 4.4L11.5 .2 0 13.2Z" fill="${shade}"/>
        <path d="M0 4.4V11.7" stroke="${light}" stroke-width=".8" opacity=".85"/>
      </g>
    </g><g fill="transparent" pointer-events="fill"><rect x="544" y="11" width="32" height="15" data-degree="0"/></g>
    <g fill="transparent" pointer-events="fill" cursor="${active ? 'grabbing' : 'pointer'}">${targets}</g></g>`;
  }

  // O apoio da lupa fica fora da faixa graduada, inclusive em retrato.
  Object.assign(PIVOT,{x:438,y:626});
  clockFaceSvg=()=>rimSvg(open,false);
  const hub=()=>`<g ${open?'id="vault-close" role="button" tabindex="0" aria-label="Fechar cofre"':'id="vault-hub" pointer-events="none"'}>
    <circle cx="560" cy="330" r="37" fill="url(#brass)" stroke="#251b10" stroke-width="2"/>
    <circle cx="560" cy="330" r="32.5" fill="url(#hub)" stroke="${open?'#48edcf':'#eed49e'}" stroke-width="1.7"/>
    ${open?`<title>Fechar cofre</title>
      <path d="M550 327v-6a10 10 0 0 1 20 0" stroke="#99ffeb" fill="none" stroke-width="4.5" stroke-linecap="round"/>
      <rect x="546" y="326" width="28" height="21" rx="5" fill="#71efd8" stroke="#d3fff3"/>
      <path d="M560 335v5" stroke="#122631" stroke-width="4" stroke-linecap="round"/>
      <circle cx="560" cy="334" r="3.3" fill="#122631"/>`:
      `<text x="560" y="322" id="vault-pin" class="vault-note" font-size="13" text-anchor="middle"/>
       <text x="560" y="344" id="vault-angle" class="vault-note" font-size="20" text-anchor="middle"/>`}
    </g>`;

  function build() {
    root.dataset.vault=open?'open':'locked';
    draw();
    const dial=$('clockDial'), arm=$('arm');
    // Troque os antigos indicadores e o braço único de quatro pinos.
    while(dial.nextElementSibling && dial.nextElementSibling!==$('clockHands'))dial.nextElementSibling.remove();
    while(arm.nextElementSibling && arm.nextElementSibling!==$('lensArm'))arm.nextElementSibling.remove();
    if(open) {
      arm.remove();
    } else {
      arm.removeAttribute('transform');
      arm.innerHTML=`<path data-arm="1" d="M550 336L554 74 560 63 566 74 570 336Z" stroke="#4d3623" stroke-width="2" fill="url(#brass)"/>
        <path d="M560 79V302" stroke="#69492c" stroke-width="4" pointer-events="none"/>
        <path d="M558 77V301" stroke="#fff1bd" stroke-width="1.6" pointer-events="none"/>`;
      const points=ringsGeom().map((g,i)=>`<g id="rotor-${i}">${pinSvg(g,i,S.rings[i].angle,pins[i])}</g>`);
      arm.insertAdjacentHTML('afterend',points.join(''));
    }
    $('lensArm').insertAdjacentHTML('beforebegin',hub());
    svg.querySelector('text[y="650"]')?.remove();
    if(!open)displayAngles();
  }

  function displayAngles() {
    const i=S.selectedPin;
    S.rings.forEach(({angle},j)=>{
      const point=$('point-'+j);
      point.parentNode.setAttribute('transform',rotate(angle));
      point.setAttribute('transform',`rotate(${-angle} ${CX} ${CY-ringsGeom()[j].r})`);
      point.classList.toggle('current',i===j);
      $('ring'+j).setAttribute('transform',rotate(angle));
    });
    const a=S.rings[i].angle;
    S.arm+=norm(a-S.arm);
    $('arm').classList.toggle('dragging',!!drag);
    $('arm').style.transform='rotate('+S.arm+'deg)';
    $('vault-pin').textContent='P'+(i+1);
    $('vault-pin').setAttribute('fill',pins[i]);
    $('vault-angle').textContent=format(a);
    $('vault-angle').setAttribute('fill','#f9fafb');
  }

  function pulse() {
    svg.classList.remove('changed');
    requestAnimationFrame(()=>svg.classList.add('changed'));
  }

  // Mantém o relógio e a lupa vivos enquanto os anéis mudam de setor.
  function repaintRoute() {
    ringsGeom().forEach((geom,i)=>{
      const ring=$('ring'+i);
      ring.nextElementSibling.remove();
      ring.outerHTML=ringSvg(geom,i);
    });
    $('matrixLayer').innerHTML=cellSvg();
    prevPreview=JSON.stringify(rows.slice(0,PAGE));
    refreshEnergy();
    syncOptics();
    pulse();
  }

  syncQuick=()=>{
    const values=open?[route.area,route.mode,route.context,S.selected]:[];
    const labels=['Área','Todos os formatos','Todos os contextos','Selecione o projeto'];
    quick.forEach((id,i)=>{
      let opts=[];
      if(open)opts=i===3?rows.map(k=>[k,ITEMS[k].title]):options[i].slice(i?1:0).map(o=>[o.key,o.label]);
      fillQuick(id,opts,values[i],labels[i]);
    });
    $('quickArea').options[0].disabled=true;
    $('quickOpen').disabled=!open||!quickLink(S.selected);
  };

  renderReadout=()=>{
    $('readout').innerHTML=S.rings.map((r,i)=>{
      const label=open?esc(options[i][r.index].label):'Ponto '+(i+1);
      return `<div class="${i===S.selectedPin?'current':''}"><code style="color:${pins[i]}">${i+1}</code>
        <span>${label}</span>${open?`<small>${names[i]}</small>`:`<strong>${format(r.angle)}</strong>`}</div>`;
    }).join('');
    $('coupling').textContent=open?'ANÉIS LIVRES':checking?'CONFERINDO…':'PONTO '+(S.selectedPin+1);
    $('comb').textContent=open?pathLabels().slice(0,3).join(' · '):S.rings.map(r=>format(r.angle)).join(' · ');
    $('clusterCount').textContent=open?`${rows.length} ${rows.length===1?'projeto':'projetos'} · ${S.page+1}/${pages()}`:`${touched.size} de 4 pontos`;
  };
  render=()=>{
    renderReadout();
    syncQuick();
    $('path').innerHTML=open?pathLabels().map(t=>`<span>${esc(t)}</span>`).join(''):'';
    $('pins').innerHTML=S.rings.map((r,i)=>`<button data-choose="${i}" aria-pressed="${S.selectedPin===i}">${open?names[i]:'P'+(i+1)}</button>`).join('');
    $('commit').textContent=open?'Fechar cofre':'Conferir combinação';
    $('commit').disabled=checking;
    $('prevStep').textContent=open?'‹ Anterior':'↶ −5°';
    $('nextStep').textContent=open?'Seguinte ›':'+5° ↷';
    $('prevStep').disabled=$('nextStep').disabled=checking||(open&&options[S.selectedPin].length<2);
    $('prevPage').disabled=S.page<=0;
    $('nextPage').disabled=!open||S.page+1>=pages();
    $('pageText').textContent=open?`${S.page+1} / ${pages()}`:'—';
    $('magnify').disabled=!open;
    $('magnify').setAttribute('aria-pressed',String(open&&S.lens));
    $('magnify').textContent=!open?'Lupa travada':S.lens?'Lupa liberada':'Lupa recolhida';
    $('reset').textContent=open?'Fechar cofre':'Embaralhar';
    $('search').disabled=!open;
    $('arch').disabled=!open;
    document.querySelector('.controlnote').textContent=open?
      'Gire qualquer anel. O triângulo marca as opções ativas. Toque em um projeto iluminado para abrir e no cadeado central para fechar o cofre.':
      'Toque nos graus da borda em sequência, do ponto 1 ao 4. Para corrigir, escolha o ponto e toque no novo ângulo. Você também pode arrastá-lo.';
    if(open&&S.selected)inspect(S.selected);
    else $('inspect').textContent=open?'Passe a lupa sobre um projeto ou toque nele para abrir.':'A lupa será liberada ao abrir o cofre.';
  };

  function navigate(i,value) {
    S.selectedPin=i;
    if(i===0) {
      memory.set(route.area,{...route});
      route={...(memory.get(value)||defaultRoute(value))};
    }else {
      if(i===1)route.mode=value;
      if(i===2)route.context=value;
      route.page=i===3?value:0;
      route.item=null;
    }
    updateRoute();
    repaintRoute();
    setNotice('COFRE ABERTO',`${options[0][S.rings[0].index].label} · ${rows.length} ${rows.length===1?'projeto':'projetos'}`);
    render();
  }

  function shuffle(initial=false) {
    generation++;
    retry=checking=open=false;
    drag=null;
    const old=S.rings.map(r=>r.angle);
    const drawn=new Set(old);
    S.rings=Array.from({length:4},()=>{
      let a;
      do {a=5*Math.floor(Math.random()*72)}while(drawn.has(a)||a%30===0);
      drawn.add(a);
      return {...ringState(),angle:a};
    });
    touched.clear();
    memory.clear();
    rows=options=[];
    aux=false;
    $('arch').value='4';
    $('search').value='';
    $('results').replaceChildren();
    Object.assign(S,{n:4,page:0,selected:null,hover:null,selectedPin:0,gesture:null,keyDrive:null,lens:true,arm:S.rings[0].angle});
    build();
    setNotice('COFRE FECHADO','Posicione os quatro pontos, de fora para dentro.');
    render();
    if(!initial)$('arm').classList.add('return');
  }

  // Dois estalos mecânicos curtos no encaixe, após um gesto do usuário.
  function prepareSound() {
    if(reduced.matches||sound)return;
    try {
      sound=new AudioContext();
      if(sound.state==='suspended')sound.resume().catch(()=>{});
    } catch {}
  }
  function clickLock() {
    if(sound?.state!=='running'||reduced.matches)return;
    const b=sound.createBuffer(1,Math.floor(.046*sound.sampleRate),sound.sampleRate);
    const wave=b.getChannelData(0);
    for(let n=0;n<wave.length;n++)wave[n]=(Math.random()-.5)*.32*Math.exp(-n/(sound.sampleRate*.009));
    for(const delay of [0,.09]) {
      const source=sound.createBufferSource();
      source.buffer=b;
      source.connect(sound.destination);
      source.start(sound.currentTime+delay);
    }
  }
  async function verify(correction=false) {
    if(checking||open)return;
    const run=++generation;
    if(!correction) {
      checking=true;
      render();
    }
    try {
      const valid=await matches(S.rings.map(r=>r.angle));
      if(run!==generation)return;
      if(!valid) {
        if(correction)return;
        checking=false;
        retry=true;
        touched.clear();
        S.selectedPin=0;
        setNotice('COMBINAÇÃO INCORRETA','Tente novamente ou selecione um ponto para corrigi-lo.');
        displayAngles();
        $('vault-pin').textContent='ERRO';
        $('vault-pin').setAttribute('fill','#ff9f81');
        $('vault-angle').textContent='↺';
        render();
        return;
      }
      checking=true;
      clickLock();
      $('arm').style.removeProperty('transform');
      $('arm').classList.add('release');
      if(!reduced.matches)await new Promise(resolve=>setTimeout(resolve,410));
      if(run!==generation)return;
      open=true;
      checking=false;
      S.selectedPin=0;
      route=defaultRoute(areas()[0]?.[0]||'F');
      updateRoute();
      build();
      pulse();
      setNotice('COFRE ABERTO','Gire os anéis para navegar pelos projetos.');
      render();
    } catch(err) {
      if(run!==generation)return;
      checking=false;
      setNotice('VERIFICAÇÃO INDISPONÍVEL','Abra o Cofre em uma conexão segura e tente novamente.');
      render();
      console.error(err);
    }
  }

  function position(i,value) {
    const a=snap(value);
    S.gearAngle+=norm(a-S.rings[i].angle);
    S.rings[i].angle=a;
    updateGears();
    displayAngles();
    renderReadout();
  }
  function accept(i) {
    touched.add(i);
    if(touched.size===4) {
      verify();
      return;
    }
    // Ao corrigir uma tentativa, basta recolocar o ponto errado. Não é preciso
    // repetir os outros três. Um novo gesto cancela a conferência anterior.
    if(retry)verify(true);
    S.selectedPin=S.rings.findIndex((_,n)=>!touched.has(n));
    setNotice('PONTO '+(i+1)+' AJUSTADO',format(S.rings[i].angle)+' · Agora ajuste o ponto '+(S.selectedPin+1)+'.');
    displayAngles();
    render();
  }


  function choose(i) {
    if(checking)return;
    S.selectedPin=i;
    if(!open) {
      displayAngles();
      setNotice('PONTO '+(i+1),'Toque na escala ou arraste o ponto para ajustar o ângulo.');
    }
    render();
  }

  // A matriz gira no modo retrato. A transformação inversa do próprio mostrador
  // preserva o zero no alto e o sentido horário em todas as orientações.
  function dialPoint(e) {
    return new DOMPoint(e.clientX,e.clientY).matrixTransform($('clockDial').getScreenCTM().inverse());
  }
  function angle(e) {
    const p=dialPoint(e);
    return Math.atan2(p.x-CX,CY-p.y)*180/Math.PI;
  }
  function ringAt(el,radius) {
    if(el.hasAttribute('data-pin'))return Number(el.dataset.pin);
    if(el.hasAttribute('data-arm'))return S.selectedPin;
    // Alguns navegadores ajustam o alvo de um toque para um anel vizinho.
    // O raio fornece a posição física, mesmo quando os discos estão girando.
    if(radius>=271.5)return open?0:S.selectedPin;
    const index=ringsGeom().findIndex(g=>radius>=g.r-g.w/2);
    return index<0?3:index;
  }
  function stop(e) {
    e.stopImmediatePropagation();
    if(e.cancelable)e.preventDefault();
  }
  svg.addEventListener('pointerdown',e=>{
    const targets='[data-pin],[data-arm],[data-ring],[data-degree]';
    const el=document.elementFromPoint(e.clientX,e.clientY)?.closest(targets)||e.target.closest(targets);
    if(!el)return;
    stop(e);
    if(checking||drag||OPT.drag||!e.isPrimary||e.button!==0)return;
    generation++;
    const p=dialPoint(e), radius=Math.hypot(p.x-CX,p.y-CY);
    const rim=el.hasAttribute('data-degree')||radius>=271.5;
    if(!open)prepareSound();
    const i=rim?(open?0:S.selectedPin):ringAt(el,radius);
    const last=angle(e);
    drag={i,rim,last,id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,start:S.rings[i].angle,
      initial:open?options[i][S.rings[i].index].key:null,delta:0};
    svg.setPointerCapture(e.pointerId);
    choose(i);
    if(rim&&!open) {
      // No celular o texto de 0°/360° ocupa mais de uma divisão. Toda a
      // extensão de uma legenda responde ao toque como um único número.
      const major=Math.round(last/30)*30;
      position(i,radius>281&&Math.abs(last-major)<=(major===0?7:5)?major:last);
    }
  },true);

  function move(e) {
    const g=drag;
    if(!g||g.id!==e.pointerId)return;
    stop(e);
    const a=angle(e);
    g.delta+=norm(a-g.last);
    g.last=a;
    if(!g.moved&&Math.hypot(e.clientX-g.x,e.clientY-g.y)<3)return;
    g.moved=true;
    const i=g.i;
    if(!open) {
      if(snap(a)!==S.rings[i].angle)position(i,a);
      return;
    }
    const list=options[i];
    if(list.length<2)return;
    const rotation=g.start+g.delta;
    const index=mod(Math.round(-rotation*list.length/360),list.length);
    if(S.rings[i].index!==index)navigate(i,list[index].key);
    $('ring'+i).setAttribute('transform',rotate(rotation));
    S.gearAngle+=norm(rotation-(g.previous??g.start));
    g.previous=rotation;
    updateGears();
  }
  svg.addEventListener('pointermove',move,true);
  function finish(e,cancel) {
    if(!drag||drag.id!==e.pointerId)return;
    if(!cancel)move(e);
    stop(e);
    const {i,start,initial,rim,moved}=drag;
    drag=null;
    if(svg.hasPointerCapture(e.pointerId))svg.releasePointerCapture(e.pointerId);
    if(open) {
      if(cancel&&options[i][S.rings[i].index].key!==initial)navigate(i,initial);
      $('ring'+i).setAttribute('transform',rotate(S.rings[i].angle));
    }else if(cancel)position(i,start);
    else if(moved||rim) {
      if(moved&&e.pointerType==='touch') {
        const last=angle(e), major=Math.round(last/30)*30;
        if(Math.abs(last-major)<4)position(i,major);
      }
      accept(i);
    }
    else displayAngles();
  }
  svg.addEventListener('pointerup',e=>finish(e,false),true);
  svg.addEventListener('pointercancel',e=>finish(e,true),true);
  svg.addEventListener('lostpointercapture',e=>finish(e,true),true);

  function activate(e) {
    if(!open||drag)return;
    if(e.target.closest('#vault-close')) {
      stop(e);
      shuffle();
      return;
    }
    const c=e.target.closest('.cell.active');
    if(!c)return;
    stop(e);
    const i=Number(c.dataset.cell),t=getTiles()[i];
    if(!t)return;
    S.selected=route.item=t.id;
    lensOn(i);
    syncQuick();
    const link=quickLink(t.id);
    if(link)window.open(link,'_blank','noopener,noreferrer');
    else setNotice('PROJETO SELECIONADO','Consulte os detalhes no painel de leitura.');
  }
  svg.addEventListener('click',activate,true);
  svg.addEventListener('keydown',e=>{
    if(e.key==='Enter'||e.key===' ')activate(e);
  },true);

  function step(direction) {
    if(checking)return;
    generation++;
    const i=S.selectedPin;
    if(open) {
      const list=options[i];
      navigate(i,list[mod(S.rings[i].index+direction,list.length)].key);
    }else {
      position(i,S.rings[i].angle+direction*5);
      touched.add(i);
      renderReadout();
      setNotice('AJUSTE FINO','Selecione o próximo ponto ou confira a combinação.');
    }
  }
  quick.forEach((id,i)=>$(id).onchange=e=>{
    if(!open)return;
    const value=e.target.value;
    if(i<3) {
      if(options[i].some(o=>o.key===value))navigate(i,value);
      return;
    }
    const n=rows.indexOf(value);
    if(n>=0)navigate(3,Math.floor(n/PAGE));
    S.selected=route.item=n>=0?value:null;
    render();
  });
  $('arch').onchange=e=>{
    if(!open)return;
    aux=e.target.value==='5';
    navigate(0,aux?'X':'F');
  };
  $('pins').onclick=e=>{
    const b=e.target.closest('[data-choose]');
    if(b)choose(+b.dataset.choose);
  };
  $('prevStep').onclick=()=>step(-1);
  $('nextStep').onclick=()=>step(1);
  $('prevPage').onclick=()=>navigate(3,S.page-1);
  $('nextPage').onclick=()=>navigate(3,S.page+1);
  $('commit').onclick=()=>{if(open)shuffle();else{prepareSound();verify()}};
  $('reset').onclick=()=>shuffle();
  $('magnify').onclick=()=>{if(open){S.lens=!S.lens;syncOptics();render()}};
  for(const id of ['example','gear','drill']) {
    $(id).hidden=true;
    $(id).onclick=null;
  }
  svg.setAttribute('role','group');
  svg.setAttribute('aria-label','Cofre de quatro anéis, relógio e matriz de projetos');
  delete window.COFRE_TEST;
  document.querySelector('.guide').innerHTML=`<summary>Como usar o Cofre</summary>
    <p>Comece pelo ponto 1, no anel externo. Toque no ângulo desejado na escala dourada e prossiga até o ponto 4. No alto, 0° e 360° são a mesma posição. Os pontos também podem ser arrastados em passos de 5°.</p>
    <p>Quando o triângulo acender em verde, gire os anéis. De fora para dentro, eles selecionam área, formato, contexto e setor. Cada setor mostra até 24 projetos. Ao voltar a uma área, você retoma a seleção anterior.</p>
    <p>Toque em um projeto iluminado para abrir seu endereço, se disponível. Para ler sua descrição, mova a lupa pela borda. Use o cadeado central para fechar e embaralhar os pontos.</p>
    <p>O inventário complementar inclui as bancadas e as páginas técnicas. Os contextos sugerem caminhos de consulta. O acesso à edição online continua protegido pelo login do Google.</p>`;
  shuffle(true);
}

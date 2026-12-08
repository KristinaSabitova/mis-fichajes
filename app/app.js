if(window.top!==window.self){document.documentElement.innerHTML='';throw new Error('framed')}
{
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const dk=t=>{const d=new Date(t);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const hm=t=>{const d=new Date(t);return pad(d.getHours())+':'+pad(d.getMinutes())};
const dur=ms=>{const m=Math.round(Math.max(0,ms)/60000);return Math.floor(m/60)+'h '+pad(m%60)+'m'};
const hh=h=>dur(h*36e5);
const hmm=ms=>{const m=Math.round(Math.max(0,ms)/6e4);return Math.floor(m/60)+':'+pad(m%60)};
const hrs=ms=>(Math.max(0,ms)/36e5).toFixed(2).replace('.',',');
const eur=n=>(+n||0).toLocaleString('es-ES',{style:'currency',currency:'EUR'});
const dt=s=>new Date(s+'T00:00');
const addD=(s,n)=>{const d=dt(s);d.setDate(d.getDate()+n);return dk(d)};
const monday=t=>{const d=new Date(t);const w=(d.getDay()+6)%7;d.setDate(d.getDate()-w);return dk(d)};
const fdate=s=>dt(s).toLocaleDateString('es-ES',{weekday:'short',day:'numeric',month:'short'});
const ME='yo';
const CUT=dk(Date.now()-100*864e5);
const KL={in:'Entrada',pb:'Inicio de pausa',pe:'Fin de pausa',out:'Salida'};
const DT={festivo:'Festivo',vacaciones:'Vacaciones',libre:'Libre',baja:'Baja',propios:'Asuntos propios'};
const ABS=['vacaciones','baja','propios'];
const S={db:null,dl:null,punch:[],days:{},plans:{},notes:{},cfg:{},tab:'fichar',ready:false,extra:null,r:{from:monday(Date.now()),to:dk(Date.now())},per:'month',pm:dk(Date.now()).slice(0,7),cm:dk(Date.now()).slice(0,7)};
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const dec=v=>v?esc(String(v).replace('.',',')):'';
const num=v=>{const n=parseFloat(String(v).replace(',','.'));return isNaN(n)?0:n};


/* validación estricta de datos (defensa en profundidad) */
const DATE=/^\d{4}-\d{2}-\d{2}$/,TIME=/^\d{2}:\d{2}$/;
const isObj=o=>o!==null&&typeof o==='object'&&!Array.isArray(o);
const nb=(v,min,max)=>{const n=Number(v);return Number.isFinite(n)?Math.min(max,Math.max(min,n)):0};
const str=(v,max)=>typeof v==='string'?v.slice(0,max):'';
const TMIN=Date.UTC(2000,0,1),TMAX=Date.UTC(2100,0,1);
function sanEv(a){return Array.isArray(a)?a.slice(0,200).filter(e=>isObj(e)&&Number.isFinite(e.t)&&e.t>TMIN&&e.t<TMAX&&Object.hasOwn(KL,e.k)).map(e=>({t:e.t,k:e.k})):[]}
function sanP(p){
  if(!isObj(p)||!DATE.test(p.date))return null;
  const o={date:p.date,staff:ME,ev:sanEv(p.ev)};
  if(p.pm)o.pm=nb(p.pm,0,1440);if(p.note)o.note=str(p.note,140);if(p.tips)o.tips=nb(p.tips,0,1e5);if(p.plus)o.plus=nb(p.plus,0,1e5);
  if(p.edited)o.edited=nb(p.edited,0,TMAX);if(p.orig)o.orig=sanEv(p.orig);
  return o;
}
function sanNote(x){return isObj(x)&&typeof x.text==='string'?{text:x.text.slice(0,1000)}:null}
function sanPlan(x){if(!isObj(x)||!TIME.test(x.start))return null;return {start:x.start,end:TIME.test(x.end)?x.end:'',remind:[0,5,10,15,30].includes(x.remind)?x.remind:5}}
function sanDay(d){if(!isObj(d)||!(d.type===''||Object.hasOwn(DT,d.type)))return null;return {type:d.type,note:str(d.note,100)}}
function sanRate(r){if(!isObj(r)||!(DATE.test(r.from)))return null;return {from:r.from,mode:r.mode==='fijo'?'fijo':'hora',rate:nb(r.rate,0,1e4),salary:nb(r.salary,0,1e6),ot:nb(r.ot,0,1e4),night:nb(r.night,0,1e4),hol:nb(r.hol,0,1e4)}}
function sanCfg(c){
  if(!isObj(c))return {};
  const o={name:str(c.name,40),h:nb(c.h,0,80),vac:nb(c.vac,0,366)||30,disc:nb(c.disc,0,100),nf:TIME.test(c.nf)?c.nf:'22:00',nt:TIME.test(c.nt)?c.nt:'06:00',sun:c.sun===true,lock:[1,2,5,10,15].includes(c.lock)?c.lock:5};
  o.rates=(Array.isArray(c.rates)?c.rates:[]).slice(0,100).map(sanRate).filter(Boolean);
  o.slips={};if(isObj(c.slips))for(const [k,v] of Object.entries(c.slips).slice(0,600))if(/^\d{4}-\d{2}$/.test(k))o.slips[k]=nb(v,-1e6,1e6);
  return o;
}
/* rates */
const DEF_RATE={from:'2000-01-01',mode:'hora',rate:0,salary:0,ot:0,night:0,hol:0};
const rates=()=>(S.cfg.rates&&S.cfg.rates.length?[...S.cfg.rates]:[DEF_RATE]).sort((a,b)=>a.from.localeCompare(b.from));
const rateAt=d=>{let r=rates()[0];for(const x of rates())if(x.from<=d)r=x;return r};
const tod=s=>{const [h,m]=String(s||'0:0').split(':').map(Number);return (h||0)*36e5+(m||0)*6e4};
const isHol=d=>S.days[d]?.type==='festivo'||(S.cfg.sun&&dt(d).getDay()===0);

function overlap(a,b,c,d){return Math.max(0,Math.min(b,d)-Math.max(a,c))}
function nightMs(a,b){
  const nf=tod(S.cfg.nf||'22:00'),nt=tod(S.cfg.nt||'06:00');let t=0;
  for(let d=addD(dk(a),-1);d<=dk(b);d=addD(d,1)){const s=dt(d).getTime()+nf;const e=dt(d).getTime()+nt+(nt<=nf?864e5:0);t+=overlap(a,b,s,e)}
  return t;
}
function holMs(a,b){let t=0;for(let d=dk(a);d<=dk(b);d=addD(d,1)){if(isHol(d)){const s=dt(d).getTime();t+=overlap(a,b,s,dt(addD(d,1)).getTime())}}return t}

function calc(p,now=Date.now()){
  const ev=[...(p.ev||[])].sort((a,b)=>a.t-b.t);let st=null,en=null,w=0,pa=0,seg=null,ps=null,state='out',since=null;const segs=[];
  for(const e of ev){
    if(e.k==='in'){st??=e.t;seg=e.t;state='in';since=e.t}
    else if(e.k==='pb'){if(seg!=null){w+=e.t-seg;segs.push([seg,e.t])}seg=null;ps=e.t;state='pause';since=e.t}
    else if(e.k==='pe'){if(ps!=null)pa+=e.t-ps;ps=null;seg=e.t;state='in';since=e.t}
    else if(e.k==='out'){if(seg!=null){w+=e.t-seg;segs.push([seg,e.t])}if(ps!=null)pa+=e.t-ps;seg=ps=null;en=e.t;state='out'}
  }
  if(seg!=null){w+=now-seg;segs.push([seg,now])}if(ps!=null)pa+=now-ps;
  const pm=(p.pm||0)*6e4;const raw=w;const ww=Math.max(0,w-pm);const f=raw?ww/raw:0;
  let nw=0,hw=0;for(const [a,b] of segs){nw+=nightMs(a,b);hw+=holMs(a,b)}
  return {st,en,w:ww,pa:pa+pm,state,since,ev,nw:nw*f,hw:hw*f};
}
function allP(){const seen=new Set();return [...S.punch,...(S.extra||[])].filter(p=>p.staff===ME&&!seen.has(p.id)&&seen.add(p.id))}
function openShift(){return allP().map(p=>({p,c:calc(p)})).filter(x=>x.c.state!=='out').sort((a,b)=>b.p.date.localeCompare(a.p.date))[0]||null}
function rows(from,to){return allP().filter(p=>p.date>=from&&p.date<=to).sort((a,b)=>a.date.localeCompare(b.date))}
const sumW=l=>l.reduce((a,p)=>a+calc(p).w,0);
const goalH=()=>+S.cfg.h||0;
function shiftPay(p,c){const r=rateAt(p.date);return (r.mode==='hora'?c.w/36e5*r.rate:0)+c.nw/36e5*r.night+c.hw/36e5*r.hol+(+p.plus||0)}

/* pay for a period */
function pay(f,t){
  const list=rows(f,t);const days=Math.round((dt(t)-dt(f))/864e5)+1;
  let H=0,N=0,F=0,base=0,night=0,hol=0,tips=0,plus=0;
  for(const p of list){const c=calc(p);const r=rateAt(p.date);const h=c.w/36e5;H+=h;N+=c.nw/36e5;F+=c.hw/36e5;
    if(r.mode==='hora')base+=h*r.rate;night+=c.nw/36e5*r.night;hol+=c.hw/36e5*r.hol;tips+=+p.tips||0;plus+=+p.plus||0}
  let abs=0;for(let d=f;d<=t;d=addD(d,1))if(ABS.includes(S.days[d]?.type))abs++;
  const exp=goalH()*(days-abs)/7;const ot=goalH()?Math.max(0,H-exp):0;
  const r=rateAt(t);let otPay=0;
  if(r.mode==='fijo'){
    const sm=f.slice(0,8)==t.slice(0,8)&&f.endsWith('-01');
    const dim=new Date(dt(f).getFullYear(),dt(f).getMonth()+1,0).getDate();
    base=sm?r.salary*days/dim:r.salary*12/365*days;otPay=ot*r.ot;
  }else if(r.ot>0)otPay=ot*Math.max(0,r.ot-r.rate);
  const gross=base+otPay+night+hol+plus;const net=gross*(1-num(S.cfg.disc)/100);
  return {list,days,abs,H,N,F,exp,ot,base,otPay,night,hol,plus,tips,gross,net,mode:r.mode,hasRate:!!(r.rate||r.salary)};
}

let tt,undoFn=null;
function toast(m,undo){$('#tmsg').textContent=m;undoFn=undo||null;$('#tundo').hidden=!undo;$('#toast').classList.add('on');clearTimeout(tt);tt=setTimeout(()=>{$('#toast').classList.remove('on');undoFn=null},undo?8000:2800)}
$('#tundo').addEventListener('click',async()=>{const f=undoFn;undoFn=null;$('#toast').classList.remove('on');if(f)await f()});
function fail(e){const c=e?.code;toast(c==='invalid_argument'?'No se pudo guardar: esta cuenta no tiene permiso':c==='quota_exceeded'?'La base de datos está llena':'No se pudo guardar. Prueba otra vez')}
const sheetOpen=()=>$('#ov').classList.contains('on');
const open=h=>{$('#sheet').innerHTML=h;$('#ov').classList.add('on')};
const close=()=>{$('#ov').classList.remove('on');render()};
$('#ov').addEventListener('click',e=>{if(e.target.id==='ov')close()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sheetOpen())close()});
async function saveCfg(patch){try{await S.db.doc('config/main').set(sanCfg({...structuredClone(S.cfg),...patch}));return true}catch(e){fail(e);return false}}

function tick(){const n=new Date();$('#clock').textContent=pad(n.getHours())+':'+pad(n.getMinutes());$('#today').textContent=n.toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'})}
tick();setInterval(tick,1000);
setInterval(()=>{if(S.tab==='fichar'&&!sheetOpen())render()},30000);

/* ---------- Fichar ---------- */
function weekBlock(){
  const w=sumW(rows(monday(Date.now()),dk(Date.now())));const g=goalH()*36e5;const max=Math.max(w,g,1);
  return `<div class="card"><h3>Esta semana</h3><div class="num" style="font-size:40px;line-height:1">${dur(w)}</div>
  ${g?`<div class="track"><div class="fill ${w>g?'over':''}" style="width:${(w/max*100).toFixed(1)}%"></div><div class="goal" style="left:calc(${(g/max*100).toFixed(1)}% - 2px)"></div></div><p class="muted" style="margin:6px 0 0">${w>=g?'+'+dur(w-g)+' por encima de tus '+goalH()+' h':'Faltan '+dur(g-w)+' para tus '+goalH()+' h'}</p>`:`<p class="muted" style="margin:6px 0 0">Pon tus horas de contrato en Ajustes para ver cuánto te falta.</p>`}</div>`;
}
/* ---------- Turnos previstos ---------- */
const planStart=d=>new Date(d+'T'+S.plans[d].start).getTime();
function nextPlan(){
  const now=Date.now();const worked=new Set(allP().map(p=>p.date));
  return Object.keys(S.plans).filter(d=>!worked.has(d)&&planStart(d)>now-3*36e5).sort((a,b)=>planStart(a)-planStart(b))[0]||null;
}
const until=ms=>{const m=Math.max(0,Math.round(ms/6e4));return m>=1440?Math.floor(m/1440)+' d '+Math.floor(m%1440/60)+' h':m>=60?Math.floor(m/60)+' h '+pad(m%60)+' min':m+' min'};
function planCard(){
  const d=nextPlan();if(!d)return `<button class="linkb" data-plan="">+ Programar el próximo turno</button>`;
  const x=S.plans[d],t=planStart(d),left=t-Date.now(),soon=left<=x.remind*6e4;
  const when=d===dk(Date.now())?'hoy':d===addD(dk(Date.now()),1)?'mañana':fdate(d);
  return `<div class="plan ${soon?'soon':''}"><span class="pill">Turno previsto</span><div style="font-size:20px;font-weight:600;margin-top:6px">${esc(cap(when))} a las <span class="num">${esc(x.start)}</span>${x.end?' – <span class="num">'+esc(x.end)+'</span>':''}</div>
  <div class="muted">${left>0?(soon?'¡Es casi la hora! Pulsa Entrar al empezar':'Empieza en '+until(left)):'Era a las '+esc(x.start)+': pulsa Entrar cuando empieces'}</div>
  <div class="row-btns" style="margin-top:10px"><button data-ics="${d}">Añadir aviso al calendario</button><button data-plan="${d}">Cambiar</button></div></div>`;
}
function openPlan(d){
  const x=d?S.plans[d]:null;S.planD=d||null;
  const def=d||dk(Date.now());
  open(`<h3>${x?'Cambiar turno previsto':'Programar turno'}</h3><p class="muted">No cuenta horas: solo te recuerda cuándo fichar. Las horas empiezan a contar cuando pulsas <b>Entrar</b>.</p>
  <label for="pd">Día</label><input type="date" id="pd" value="${esc(def)}" ${x?'disabled':''}>
  <div class="two"><div><label for="ps">Entrada</label><input type="time" id="ps" value="${esc(x?.start||'')}" required></div><div><label for="pe">Salida (opcional)</label><input type="time" id="pe" value="${esc(x?.end||'')}"></div></div>
  <label for="pr">Avisarme antes</label><select id="pr">${[5,10,15,30,0].map(m=>`<option value="${m}" ${(x?.remind??5)===m?'selected':''}>${m?m+' minutos antes':'A la hora justa'}</option>`).join('')}</select>
  <p class="muted" style="font-size:14px">El aviso lo da el Calendario de tu móvil: con <b>Guardar y crear aviso</b> se abre el evento para añadirlo, y así suena aunque la app esté cerrada. Si no quieres aviso, usa <b>Guardar sin aviso</b>; podrás añadirlo más tarde.</p>
  <div class="acts"><button class="pri" data-do="plan">Guardar y crear aviso</button><button data-do="plannoalarm">Guardar sin aviso</button>${x?'<button data-do="unplan" class="warn">Quitar turno previsto</button>':''}<button data-do="cancel">Cancelar</button></div>`);
}
async function savePlan(alarm=true){
  const d=S.planD||$('#pd').value,st=$('#ps').value,en=$('#pe').value,r=+$('#pr').value;
  if(!DATE.test(d)||!TIME.test(st))return toast('Falta el día o la hora de entrada');
  if(new Date(d+'T'+st).getTime()<Date.now()-36e5)return toast('Esa hora ya ha pasado');
  try{await S.db.doc('plan/'+d).set(sanPlan({start:st,end:en,remind:r}));close();toast(alarm?'Turno previsto guardado':'Turno previsto guardado, sin aviso');if(alarm)icsOpen(d)}catch(e){fail(e)}
}
function icsFor(d){
  const x=S.plans[d];const a=new Date(d+'T'+x.start);let b=x.end?new Date(d+'T'+x.end):new Date(a.getTime()+36e5);if(b<=a)b=new Date(b.getTime()+864e5);
  const z=t=>new Date(t).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
  const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Mis fichajes//ES','CALSCALE:GREGORIAN','METHOD:PUBLISH','BEGIN:VEVENT',
    'UID:turno-'+d+'@mis-fichajes','DTSTAMP:'+z(Date.now()),'DTSTART:'+z(a),'DTEND:'+z(b),
    'SUMMARY:Turno de trabajo · fichar entrada','DESCRIPTION:Abre Mis fichajes y pulsa Entrar al empezar.'];
  if(location.protocol==='https:')L.push('URL:'+location.origin+'/');
  L.push('BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Ficha la entrada en Mis fichajes','TRIGGER:'+(x.remind?'-PT'+x.remind+'M':'PT0M'),'END:VALARM','END:VEVENT','END:VCALENDAR');
  return L.join('\r\n')+'\r\n';
}
function icsOpen(d){
  if(!S.plans[d])return;const blob=new Blob([icsFor(d)],{type:'text/calendar'});
  if(/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)){
    const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4);
  }else dlText('Turno '+d+'.ics',blob);
}

function vFichar(){
  if(!S.ready)return `<div class="empty">Conectando con tus datos…</div>`;
  const o=openShift();const c=o?.c;const st=c?.state||'out';const today=dk(Date.now());
  const shown=o?o.p:allP().find(p=>p.date===today);const sc=shown?calc(shown):null;
  const old=o&&Date.now()-c.st>16*36e5;
  const lab=st==='in'?'Trabajando':st==='pause'?'En pausa':'Fuera';
  const sub=st==='in'?'Desde las '+hm(c.since):st==='pause'?'Pausa desde las '+hm(c.since):sc?'Turno de hoy cerrado':S.days[today]?DT[S.days[today].type]+' hoy':'Aún no has fichado hoy';
  const btn=st==='out'?`<button class="a-in" data-p="in">Entrar</button>`:st==='in'?`<button class="a-pa" data-p="pb">Empezar pausa</button><button class="a-out" data-p="out">Salir</button>`:`<button class="a-in" data-p="pe">Volver de la pausa</button><button class="a-out" data-p="out">Salir</button>`;
  const tl=sc?sc.ev.map(e=>`<li><span class="num">${hm(e.t)}</span><span>${KL[e.k]||''}</span></li>`).join(''):'';
  const earn=sc&&rateAt(shown.date).mode==='hora'&&rateAt(shown.date).rate?`<div class="muted" style="margin-top:4px">≈ <b class="num" style="font-size:20px;color:var(--ink)">${eur(shiftPay(shown,sc))}</b> brutos en este turno${sc.nw>6e4?' · '+dur(sc.nw)+' nocturnas':''}${sc.hw>6e4?' · '+dur(sc.hw)+' festivas':''}</div>`:'';
  return `<div class="duo"><div class="stat ${st==='out'?'':st}"><span class="pill">${lab}</span>
  <div class="big num">${dur(sc?sc.w:0)}</div><div class="muted ${old?'warn':''}">${old?'Turno sin cerrar desde '+fdate(o.p.date)+': corrígelo en Registro':sub}${sc&&sc.pa>0?' · pausas '+dur(sc.pa):''}</div>${earn}
  <div class="acts">${btn}</div>${st==='out'?'<div style="margin-top:14px">'+planCard()+'</div>':''}</div>
  <div style="display:grid;gap:16px">${weekBlock()}<div class="card"><h3>${o&&o.p.date!==today?'Turno de '+fdate(o.p.date):'Hoy'}</h3>${tl?`<ul class="tl">${tl}</ul>`:'<p class="muted" style="margin:0">Sin fichajes todavía.</p>'}${shown&&(shown.tips||shown.note)?`<p class="muted" style="margin:8px 0 0">${shown.tips?'Propinas: '+eur(shown.tips):''}${shown.tips&&shown.note?' · ':''}${esc(shown.note||'')}</p>`:''}${shown?`<div class="row-btns" style="margin-top:12px"><button data-ed="${esc(shown.id)}">Corregir</button><button class="delb" data-delp="${esc(shown.id)}">Borrar turno</button></div>`:''}</div></div></div>`;
}
async function punch(k){
  if(!S.db)return;const o=openShift();const now=Date.now();
  const id=k==='in'?dk(now)+'_'+ME:o?.p.id;if(!id)return;
  try{
    const ref=S.db.doc('punch/'+id);const snap=await ref.get();
    const before=snap.exists?structuredClone(snap.data()):null;
    const cur=before?structuredClone(before):{date:dk(now),staff:ME,ev:[]};
    cur.ev=[...(cur.ev||[]),{t:now,k}];await ref.set(cur);
    toast(KL[k]+' a las '+hm(now),async()=>{try{before?await ref.set(before):await ref.delete();toast('Deshecho');close()}catch(e){fail(e)}});
    if(k==='out'){S.tipId=id;open(`<h3>Turno cerrado</h3><p class="muted">Si quieres, apunta las propinas o una nota. Puedes saltarlo.</p><label for="tp">Propinas (€)</label><input id="tp" inputmode="decimal" placeholder="0,00" value="${dec(cur.tips)}"><label for="tn">Nota</label><input id="tn" maxlength="140" value="${esc(cur.note||'')}" placeholder="Ej.: cerré yo, hubo evento"><div class="acts"><button class="pri" data-do="tips">Guardar</button><button data-do="cancel">Saltar</button></div>`)}
  }catch(e){fail(e)}
}
async function saveTips(){
  try{const ref=S.db.doc('punch/'+S.tipId);const s=await ref.get();if(!s.exists)return close();const d=structuredClone(s.data());d.tips=num($('#tp').value);d.note=$('#tn').value.trim();await ref.set(d);toast('Guardado');close()}catch(e){fail(e)}
}

/* ---------- Calendario ---------- */
function vCal(){
  const [y,m]=S.cm.split('-').map(Number);const first=dk(new Date(y,m-1,1));const last=dk(new Date(y,m,0));
  const start=monday(dt(first));const end=addD(monday(dt(last)),6);const today=dk(Date.now());
  const byDate={};for(const p of rows(start,end)){byDate[p.date]=(byDate[p.date]||0)+calc(p).w}
  let cells='';for(let d=start;d<=end;d=addD(d,1)){const k=S.days[d]?.type||'';const w=byDate[d];
    cells+=`<button class="day ${d.slice(0,7)!==S.cm?'o':''} ${d===today?'td':''}" data-day="${d}" data-k="${esc(k)}" aria-label="${fdate(d)}${k?', '+DT[k]:''}"><span class="d">${+d.slice(8)}</span>${w?`<span class="num">${hmm(w)}</span>`:S.plans[d]?`<span class="num pl">${esc(S.plans[d].start)}</span>`:''}<span class="t">${esc(DT[k]||'')}</span></button>`}
  const yr=String(y);let vac=0;for(const [d,v] of Object.entries(S.days))if(d.startsWith(yr)&&v.type==='vacaciones')vac++;
  const P=pay(first,last);
  const title=dt(first).toLocaleDateString('es-ES',{month:'long',year:'numeric'});
  return `<div class="sec-h"><h2>${cap(title)}</h2><div class="row-btns"><button data-cm="-1" aria-label="Mes anterior">‹</button><button data-cm="0">Hoy</button><button data-cm="1" aria-label="Mes siguiente">›</button></div></div>
  <div class="cal">${['L','M','X','J','V','S','D'].map(x=>`<div class="h">${x}</div>`).join('')}${cells}</div>
  <div class="legend"><span><i style="background:color-mix(in srgb,var(--vac) 40%,transparent)"></i>Vacaciones</span><span><i style="background:var(--soft)"></i>Libre</span><span><i style="background:color-mix(in srgb,var(--baja) 40%,transparent)"></i>Baja</span><span><i style="background:color-mix(in srgb,var(--pa) 40%,transparent)"></i>Asuntos propios</span><span><i style="background:var(--fest)"></i>Festivo (número en rojo)</span><span><i style="background:none;border:1px dashed var(--mut)"></i>Turno previsto (hora en gris)</span></div>
  <div class="kpis"><div><span class="muted">Horas del mes</span><b class="num">${hh(P.H)}</b></div><div><span class="muted">Días trabajados</span><b class="num">${new Set(P.list.map(p=>p.date)).size}</b></div><div><span class="muted">Vacaciones ${yr}</span><b class="num">${vac} / ${S.cfg.vac||30}</b></div></div>
  <p class="muted">Toca un día para marcar vacaciones, libre, baja o festivo, o para añadir o corregir un turno.</p>`;
}
function openDay(d){
  const list=rows(d,d);const cur=S.days[d];S.dayD=d;
  open(`<h3>${cap(dt(d).toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'}))}</h3>
  ${list.length?`<ul class="tl" style="margin-top:10px">${list.map(p=>{const c=calc(p);return `<li><span class="num">${c.st?hm(c.st):'—'}</span><span style="flex:1">${c.state==='out'&&c.en?'hasta '+hm(c.en):'abierto'} · ${dur(c.w)}</span><button data-ed="${esc(p.id)}">Editar</button><button class="delb" data-delp="${esc(p.id)}" aria-label="Borrar turno">Borrar</button></li>`}).join('')}</ul>`:'<p class="muted">Sin turnos este día.</p>'}
  ${list.length?'':`<div class="row-btns" style="margin-top:4px"><button data-new="${d}">+ Turno ya trabajado</button><button data-plan="${S.plans[d]?d:'@'+d}">${S.plans[d]?'Turno previsto: '+esc(S.plans[d].start):'+ Programar turno'}</button></div>`}
  <label for="dty">Tipo de día</label><select id="dty"><option value="">Normal</option>${Object.entries(DT).map(([k,v])=>`<option value="${k}" ${cur?.type===k?'selected':''}>${v}</option>`).join('')}</select>
  <label for="dno">Nota del día</label><input id="dno" maxlength="100" value="${esc(cur?.note||'')}">
  <div class="acts"><button class="pri" data-do="day">Guardar día</button><button data-do="cancel">Cerrar</button></div>`);
}
async function saveDay(){
  const t=$('#dty').value,n=$('#dno').value.trim();const ref=S.db.doc('day/'+S.dayD);
  try{if(!t&&!n)await ref.delete();else await ref.set({type:t,note:n});toast('Día guardado');close()}catch(e){fail(e)}
}

/* ---------- Registro ---------- */
function vRegistro(){
  const r=S.r;const list=rows(r.from,r.to);let tw=0,tp=0,ti=0;
  const tr=list.map(p=>{const c=calc(p);tw+=c.w;tp+=c.pa;ti+=+p.tips||0;return `<tr><td data-l="Fecha">${fdate(p.date)}${p.edited?'<span class="tag">corregido</span>':''}</td><td data-l="Entrada" class="num">${c.st?hm(c.st):'—'}</td><td data-l="Salida" class="num">${c.en&&c.state==='out'?hm(c.en):'<span class="warn">abierto</span>'}</td><td data-l="Pausas" class="r num">${dur(c.pa)}</td><td data-l="Trabajado" class="r num"><b>${dur(c.w)}</b></td><td data-l="Propinas" class="r num">${p.tips?eur(p.tips):''}</td><td data-l="Nota">${esc(p.note||'')}</td><td data-l=""><div class="row-btns"><button data-ed="${esc(p.id)}">Editar</button><button class="delb" data-delp="${esc(p.id)}" aria-label="Borrar turno del ${fdate(p.date)}">Borrar</button></div></td></tr>`}).join('');
  return `<div class="sec-h"><h2>Registro</h2><div class="row-btns"><button data-new="">+ Añadir turno</button><button data-csv="1">CSV</button></div></div>
  <div class="filters"><div><label for="rf">Desde</label><input type="date" id="rf" value="${esc(r.from)}"></div><div><label for="rt">Hasta</label><input type="date" id="rt" value="${esc(r.to)}"></div></div>
  ${r.from<CUT&&!S.extra?'<p class="muted">Cargando fechas antiguas…</p>':''}
  ${list.length?`<div class="scroll"><table class="stack"><thead><tr><th>Fecha</th><th>Entrada</th><th>Salida</th><th class="r">Pausas</th><th class="r">Trabajado</th><th class="r">Propinas</th><th>Nota</th><th></th></tr></thead><tbody>${tr}</tbody><tfoot><tr><td data-l="Total">${list.length} turnos</td><td></td><td></td><td data-l="Pausas" class="r num">${dur(tp)}</td><td data-l="Trabajado" class="r num">${dur(tw)}</td><td data-l="Propinas" class="r num">${eur(ti)}</td><td></td><td></td></tr></tfoot></table></div>`:'<div class="empty">No hay fichajes en estas fechas.</div>'}
  <textarea id="csvbox" style="display:none;width:100%;height:160px;margin-top:12px" readonly></textarea>`;
}
async function loadExtra(){
  S.extra=null;if(S.r.from>=CUT||!S.db)return;
  try{const q=await S.db.collection('punch').where('date','>=',S.r.from).get();S.extra=q.docs.map(d=>({id:d.id,...d.data()}))}catch(e){S.extra=[]}
  render();
}
function csv(f,t){
  const q=s=>{let v=String(s??'');if(/^[=+\-@\t\r]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};
  return ['Fecha;Entrada;Salida;Pausas (h);Horas trabajadas;Horas nocturnas;Horas festivas;Propinas (€);Plus (€);Corregido;Nota',...rows(f,t).map(p=>{const c=calc(p);return [p.date,c.st?hm(c.st):'',c.state==='out'&&c.en?hm(c.en):'',hrs(c.pa),hrs(c.w),hrs(c.nw),hrs(c.hw),String(+p.tips||0).replace('.',','),String(+p.plus||0).replace('.',','),p.edited?'sí':'',q(p.note)].join(';')})].join('\n');
}
function openEdit(id,date){
  const p=id?allP().find(x=>x.id===id):null;const c=p?calc(p):null;S.edit=p;S.del=0;
  open(`<h3>${p?'Corregir turno':'Añadir turno'}</h3><p class="muted">${p?fdate(p.date):'Para cuando se te olvide fichar.'}</p>
  ${p?'':`<label for="ed">Fecha de entrada</label><input type="date" id="ed" value="${esc(date||dk(Date.now()))}">`}
  <div class="two"><div><label for="ei">Entrada</label><input type="time" id="ei" value="${c?.st?hm(c.st):''}"></div><div><label for="eo">Salida</label><input type="time" id="eo" value="${c?.state==='out'&&c?.en?hm(c.en):''}"></div></div>
  <label for="ep">Pausas en total (minutos)</label><input type="number" id="ep" min="0" step="5" value="${c?Math.round(c.pa/6e4):0}">
  <div class="two"><div><label for="et">Propinas (€)</label><input id="et" inputmode="decimal" value="${dec(p?.tips)}" placeholder="0,00"></div><div><label for="eb">Plus o bonus (€)</label><input id="eb" inputmode="decimal" value="${dec(p?.plus)}" placeholder="0,00"></div></div>
  <label for="en">Nota</label><input id="en" maxlength="140" value="${esc(p?.note||'')}" placeholder="Ej.: olvidé fichar la salida">
  <p class="muted" style="font-size:14px">Si la salida es menor que la entrada, cuenta como día siguiente. Deja la salida vacía si sigues trabajando. Al corregir, las pausas se guardan como un total.</p>
  <div class="acts"><button class="pri" data-do="save">Guardar</button>${p?'<button data-do="del" class="delb">Borrar turno</button>':''}<button data-do="cancel">Cancelar</button></div>`);
}
async function saveEdit(){
  const p=S.edit;const date=p?p.date:$('#ed').value;
  const i=$('#ei').value,o=$('#eo').value,pm=Math.max(0,+$('#ep').value||0),note=$('#en').value.trim();
  if(!date||!i)return toast('Falta la fecha o la hora de entrada');
  const ti=new Date(date+'T'+i).getTime();let to=o?new Date(date+'T'+o).getTime():null;if(to!=null&&to<=ti)to+=864e5;
  if(ti>Date.now()+6e4||(to!=null&&to>Date.now()+6e4)){if(!p&&!o&&ti>Date.now()){close();S.plans[date]?openPlan(date):(openPlan(null),$('#pd').value=date,$('#ps').value=i);return toast('Es una hora futura: guárdalo como turno previsto')}return toast('No se pueden registrar horas futuras')}
  if(to!=null&&pm*6e4>=to-ti)return toast('Las pausas no pueden ocupar todo el turno');
  const id=p?p.id:date+'_'+ME;
  try{
    const ref=S.db.doc('punch/'+id);
    if(!p){const ex=await ref.get();if(ex.exists)return toast('Ya hay un turno ese día: edítalo en la lista')}
    const body={date,staff:ME,ev:[{t:ti,k:'in'},...(to!=null?[{t:to,k:'out'}]:[])],pm,note,tips:num($('#et').value),plus:num($('#eb').value),edited:Date.now()};
    if(p)body.orig=p.orig||p.ev||[];
    await ref.set(body);toast('Turno guardado');close();
  }catch(e){fail(e)}
}

/* ---------- Sueldo ---------- */
function period(){
  const n=new Date();const t=dk(n);
  if(S.per==='week')return [monday(n),t,'Esta semana'];
  if(S.per==='lweek'){const m=monday(n);return [addD(m,-7),addD(m,-1),'Semana pasada']}
  const [y,m]=S.pm.split('-').map(Number);const f=dk(new Date(y,m-1,1)),l=dk(new Date(y,m,0));
  return [f,l<t||f>t?l:t,dt(f).toLocaleDateString('es-ES',{month:'long',year:'numeric'})];
}
function vResumen(){
  const [f,t,lab]=period();const P=pay(f,t);const wk=S.per!=='month';
  const groups=[];
  if(wk){for(let d=f;d<=t;d=addD(d,1))groups.push({l:fdate(d),w:sumW(P.list.filter(p=>p.date===d))*1,g:0})}
  else{let m=monday(dt(f));while(m<=t){const e=addD(m,6);const a=m<f?f:m,b=e>t?t:e;const nd=Math.round((dt(b)-dt(a))/864e5)+1;groups.push({l:fdate(a)+' – '+fdate(b),w:sumW(P.list.filter(p=>p.date>=a&&p.date<=b)),g:goalH()*36e5*nd/7});m=addD(m,7)}}
  const max=Math.max(1,...groups.map(x=>Math.max(x.w,x.g)));
  const ym=f.slice(0,7);const slip=S.cfg.slips?.[ym];
  const longest=P.list.reduce((a,p)=>Math.max(a,calc(p).w),0);
  const line=(l,v,show=true)=>show?`<tr><td>${l}</td><td class="r num">${v}</td></tr>`:'';
  return `<div class="sec-h"><h2>Horas y sueldo</h2><div class="row-btns"><select id="per" style="width:auto">${[['week','Esta semana'],['lweek','Semana pasada'],['month','Mes']].map(([v,l])=>`<option value="${v}" ${S.per===v?'selected':''}>${l}</option>`).join('')}</select>${wk?'':`<input type="month" id="pm" value="${esc(S.pm)}" style="width:auto">`}</div></div>
  <p class="muted" style="margin:0">${cap(lab)} · ${fdate(f)} – ${fdate(t)}</p>
  <div class="duo" style="margin-top:6px"><div>
   <div class="big num">${hh(P.H)}</div>
   <div class="kpis"><div><span class="muted">Turnos</span><b class="num">${P.list.length}</b></div><div><span class="muted">Horas sobre contrato</span><b class="num">${goalH()?hh(P.ot):'—'}</b></div><div><span class="muted">Nocturnas (${esc(S.cfg.nf||'22:00')}–${esc(S.cfg.nt||'06:00')})</span><b class="num">${hh(P.N)}</b></div><div><span class="muted">En festivo</span><b class="num">${hh(P.F)}</b></div><div><span class="muted">Media por turno</span><b class="num">${dur(P.list.length?P.H*36e5/P.list.length:0)}</b></div><div><span class="muted">Turno más largo</span><b class="num">${dur(longest)}</b></div></div>
   <p class="muted" style="font-size:15px">Son <b>horas</b>, no dinero: la app las cuenta sola según cuándo trabajas, aunque no marques nada. Solo suman dinero si les pones un precio en <b>Ajustes → Lo que cobras</b>.</p>
   ${goalH()?`<p class="muted">Contrato en el periodo: ${hh(P.exp)}${P.abs?' (descontado'+(P.abs>1?'s ':' ')+P.abs+' día'+(P.abs>1?'s':'')+' de vacaciones, baja o asuntos propios)':''}.</p>`:''}
  </div>
  <div class="card"><h3>Lo que te correspondería</h3><p class="muted" style="margin:0 0 8px;font-size:15px">Cálculo orientativo con tus horas y lo que pusiste en Ajustes. No es tu nómina: sirve para comprobarla.</p>
   ${P.hasRate?`<table class="money">${line(P.mode==='fijo'?'Sueldo fijo (parte del periodo)':'Horas normales',eur(P.base))}${line('Horas sobrantes ('+hh(P.ot)+')',P.otPay>0?eur(P.otPay):'<span class="muted" style="font-family:Barlow;font-size:14px">sin precio en Ajustes</span>',P.ot>0.01)}${line('Plus nocturnidad',eur(P.night),P.night>0)}${line('Plus festivos',eur(P.hol),P.hol>0)}${line('Plus y bonus',eur(P.plus),P.plus>0)}<tr class="tot"><td>Bruto</td><td class="r num">${eur(P.gross)}</td></tr>${num(S.cfg.disc)?line('Neto aprox. (−'+num(S.cfg.disc)+' %)',eur(P.net)):''}${line('Propinas',eur(P.tips),P.tips>0)}${line('Total en mano aprox.',eur((num(S.cfg.disc)?P.net:P.gross)+P.tips),P.tips>0)}</table>`:`<p class="muted" style="margin:0">Pon tu precio por hora o tu sueldo en <b>Ajustes</b> para ver cuánto te corresponde.${P.tips?' Propinas: '+eur(P.tips):''}</p>`}
   ${!wk?`<label for="mnote">Notas del mes</label><textarea id="mnote" maxlength="1000" rows="3" placeholder="Ej.: horas sobrantes pagadas a final de mes, adelantos, acuerdos con el encargado…">${esc(S.notes[ym]||'')}</textarea><p class="muted" style="font-size:13px;margin:2px 0 0">Se guarda sola al salir del cuadro y sale en el informe PDF.</p>`:''}
   ${!wk&&P.hasRate?`<label for="slip">Neto que pone tu nómina de este mes (€)</label><input id="slip" inputmode="decimal" value="${slip!=null?dec(slip):''}" placeholder="Para comparar">${slip!=null?`<p style="margin:8px 0 0" class="${Math.abs(slip-(num(S.cfg.disc)?P.net:P.gross))>5?'warn':'muted'}">Diferencia con la estimación: <b class="num">${eur(slip-(num(S.cfg.disc)?P.net:P.gross))}</b></p>`:''}`:''}
  </div></div>
  <div class="bars">${groups.map(x=>`<div class="bar"><div class="hd"><span>${x.l}</span><span class="num">${dur(x.w)}</span></div><div class="track"><div class="fill ${x.g&&x.w>x.g?'over':''}" style="width:${(x.w/max*100).toFixed(1)}%"></div>${x.g?`<div class="goal" style="left:calc(${(x.g/max*100).toFixed(1)}% - 2px)"></div>`:''}</div></div>`).join('')}</div>
  <div class="row-btns" style="margin-top:16px"><button class="pri" data-pdf="1">Descargar informe PDF</button><button data-csvp="1">Descargar CSV</button></div>
  <p class="muted">Es una estimación: el convenio, el IRPF y la Seguridad Social reales pueden cambiar las cifras. Las horas extra salen de comparar las horas trabajadas con las de contrato en el periodo.</p>`;
}

/* ---------- PDF ---------- */
const SRI={'lib/jspdf.umd.min.js':'sha384-qovJwSBbRDPP5cEjCp8S0UP66wrvnjaa60XMOGzTNanrThcrGfXfnZkvgY8N1KT3','lib/jspdf.plugin.autotable.min.js':'sha384-A77YsHWitrPuAj8E0AuB033EXzymUxIajnWKPzrrzqFoYYSCEpFennDUjMG2R1L3'};
const loadJs=src=>new Promise((ok,ko)=>{if(document.querySelector(`script[src="${src}"]`))return ok();const s=document.createElement('script');s.src=src;s.integrity=SRI[src];s.onload=ok;s.onerror=ko;document.head.appendChild(s)});
async function pdf(){
  if(!S.dl)return toast('Las descargas no están disponibles aquí');
  toast('Preparando el PDF…');
  try{
    await loadJs('lib/jspdf.umd.min.js');
    await loadJs('lib/jspdf.plugin.autotable.min.js');
  }catch(e){return toast('No se pudo cargar el generador de PDF')}
  const [f,t,lab]=period();const P=pay(f,t);
  const doc=new window.jspdf.jsPDF({unit:'mm',format:'a4'});const W=doc.internal.pageSize.getWidth();const M=14;
  doc.setFillColor(122,31,43);doc.rect(0,0,W,26,'F');doc.setTextColor(255);doc.setFont('helvetica','bold');doc.setFontSize(16);
  doc.text(doc.splitTextToSize('Registro de jornada · '+(S.cfg.name||'Mis fichajes'),W-2*M),M,12);
  doc.setFont('helvetica','normal');doc.setFontSize(10);doc.text(doc.splitTextToSize(lab.charAt(0).toUpperCase()+lab.slice(1)+'  ('+f+' a '+t+')',W-2*M),M,20);
  doc.setTextColor(30);
  const sum=[['Horas trabajadas',hh(P.H)],['Turnos',String(P.list.length)]];
  if(goalH())sum.push(['Horas de contrato en el periodo',hh(P.exp)],['Horas sobre contrato',hh(P.ot)]);
  sum.push(['Horas nocturnas',hh(P.N)],['Horas festivas',hh(P.F)]);
  if(P.hasRate){sum.push([P.mode==='fijo'?'Sueldo fijo (parte del periodo)':'Horas normales',eur(P.base)]);if(P.otPay)sum.push(['Horas sobrantes (€)',eur(P.otPay)]);if(P.night)sum.push(['Plus nocturnidad',eur(P.night)]);if(P.hol)sum.push(['Plus festivos',eur(P.hol)]);if(P.plus)sum.push(['Plus y bonus',eur(P.plus)]);sum.push(['Bruto estimado',eur(P.gross)]);if(num(S.cfg.disc))sum.push(['Neto estimado',eur(P.net)])}
  if(P.tips)sum.push(['Propinas',eur(P.tips)]);
  doc.autoTable({startY:32,margin:{left:M,right:M},head:[['Resumen','']],body:sum,theme:'grid',styles:{fontSize:10,cellPadding:2.2,overflow:'linebreak'},headStyles:{fillColor:[122,31,43]},columnStyles:{0:{cellWidth:(W-2*M)*0.6},1:{halign:'right'}}});
  const body=P.list.map(p=>{const c=calc(p);return [fdate(p.date),c.st?hm(c.st):'',c.state==='out'&&c.en?hm(c.en):'abierto',dur(c.pa),dur(c.w),p.tips?eur(p.tips):'',(p.note||'')+(p.edited?(p.note?' ':'')+'(corregido)':'')]});
  doc.autoTable({startY:doc.lastAutoTable.finalY+8,margin:{left:M,right:M},head:[['Fecha','Entrada','Salida','Pausas','Trabajado','Propinas','Nota']],body:body.length?body:[['Sin turnos','','','','','','']],theme:'striped',styles:{fontSize:9,cellPadding:1.8,overflow:'linebreak'},headStyles:{fillColor:[122,31,43]},columnStyles:{0:{cellWidth:24},1:{cellWidth:16},2:{cellWidth:16},3:{cellWidth:18},4:{cellWidth:20},5:{cellWidth:20},6:{cellWidth:'auto'}}});
  const nt=S.per==='month'&&S.notes[f.slice(0,7)];
  if(nt)doc.autoTable({startY:doc.lastAutoTable.finalY+8,margin:{left:M,right:M},head:[['Notas del mes']],body:[[nt]],theme:'grid',styles:{fontSize:9,cellPadding:2,overflow:'linebreak'},headStyles:{fillColor:[122,31,43]}});
  const offs=[];for(let d=f;d<=t;d=addD(d,1))if(S.days[d])offs.push([fdate(d),DT[S.days[d].type]||'',S.days[d].note||'']);
  if(offs.length)doc.autoTable({startY:doc.lastAutoTable.finalY+8,margin:{left:M,right:M},head:[['Día','Tipo','Nota']],body:offs,theme:'striped',styles:{fontSize:9,cellPadding:1.8,overflow:'linebreak'},headStyles:{fillColor:[122,31,43]}});
  const n=doc.getNumberOfPages();for(let i=1;i<=n;i++){doc.setPage(i);doc.setFontSize(8);doc.setTextColor(110);doc.text(doc.splitTextToSize('Importes estimados; el convenio, el IRPF y la Seguridad Social reales pueden variar. Página '+i+' de '+n,W-2*M),M,doc.internal.pageSize.getHeight()-8)}
  try{await S.dl.save({filename:'Fichajes '+f+' a '+t+'.pdf',data:doc.output('blob')})}catch(e){if(e?.code!=='declined')toast(e?.code==='host_unavailable'?'Esta app no puede guardar archivos: ábrela en el navegador':'No se pudo descargar')}
}
async function dlText(name,txt){
  if(!S.dl){const x=$('#csvbox');if(x){x.style.display='block';x.value=txt}try{await navigator.clipboard.writeText(txt);toast('Copiado al portapapeles')}catch(e){}return}
  try{await S.dl.save({filename:name,data:txt})}catch(e){if(e?.code!=='declined')toast(e?.code==='host_unavailable'?'Esta app no puede guardar archivos: ábrela en el navegador':'No se pudo descargar')}
}

/* ---------- Ajustes ---------- */
function vAjustes(){
  const r=rateAt(dk(Date.now()));const rs=rates();
  return `<h2 style="margin:0 0 10px">Ajustes</h2><div class="duo"><div style="display:grid;gap:16px">
  <div class="card"><h3>Tu trabajo</h3>
   <label for="bn">Dónde trabajas (sale arriba)</label><input id="bn" maxlength="40" value="${esc(S.cfg.name||'')}" placeholder="Mis fichajes">
   <div class="two"><div><label for="hh">Horas de contrato / semana</label><input id="hh" inputmode="decimal" value="${dec(S.cfg.h)}" placeholder="40"></div><div><label for="vc">Días de vacaciones / año</label><input id="vc" inputmode="numeric" value="${esc(S.cfg.vac??'')}" placeholder="30"></div></div>
   <div class="two"><div><label for="nf">Nocturnidad desde</label><input type="time" id="nf" value="${esc(S.cfg.nf||'22:00')}"></div><div><label for="nt">hasta</label><input type="time" id="nt" value="${esc(S.cfg.nt||'06:00')}"></div></div>
   <label style="display:flex;gap:8px;align-items:center;color:var(--ink)"><input type="checkbox" id="sun" style="width:22px;min-height:22px" ${S.cfg.sun?'checked':''}> Contar los domingos como festivos</label>
   <label for="dc">Descuentos de la nómina (Seguridad Social + IRPF, %)</label><input id="dc" inputmode="decimal" value="${dec(S.cfg.disc)}" placeholder="Ej.: 12">
   <div class="acts"><button class="pri" data-cfg="job">Guardar</button></div></div>
  ${V.isDevice()?`<div class="card"><h3>Seguridad</h3><label class="sw"><span>Pedir contraseña al abrir</span><button class="tg" data-sec="on" role="switch" aria-checked="false" aria-label="Pedir contraseña al abrir"><i></i></button></label><p class="muted" style="margin:8px 0 0">Desactivada: la app se abre directamente. Tus datos siguen cifrados (AES-256) con una clave que solo existe en este navegador, pero <b>cualquiera que use tu móvil desbloqueado podría verlos</b>.</p></div>`
  :`<div class="card"><h3>Seguridad</h3><label class="sw"><span>Pedir contraseña al abrir</span><button class="tg on" data-sec="off" role="switch" aria-checked="true" aria-label="Pedir contraseña al abrir"><i></i></button></label><p class="muted" style="margin:8px 0 10px">Tus datos están cifrados (AES-256) con tu contraseña. La app se bloquea sola tras ${S.cfg.lock||5} min sin usarla o en segundo plano.</p><label for="lk">Bloqueo automático</label><select id="lk">${[1,2,5,10,15].map(m=>`<option value="${m}" ${(S.cfg.lock||5)===m?'selected':''}>${m} min</option>`).join('')}</select><div class="row-btns" style="margin-top:12px"><button data-sec="lock">Bloquear ahora</button><button data-sec="pw">Cambiar contraseña</button></div></div>`}
  <div class="card"><h3>Copia de seguridad</h3><p class="muted" style="margin:0 0 10px">Descarga una copia cifrada con tu contraseña y guárdala donde quieras. Para restaurarla te pedirá la contraseña que tenías al hacerla.${S.lastBk?' Última copia: '+fdate(S.lastBk)+'.':' Aún no has hecho ninguna.'}</p><div class="row-btns"><button data-bk="1">Descargar copia</button><label class="muted" style="margin:0"><span class="pri" style="display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border-radius:10px;cursor:pointer;font-weight:600">Restaurar copia</span><input type="file" id="rst" accept=".json,application/json" hidden></label></div></div>
  </div><div style="display:grid;gap:16px">
  <div class="card"><h3>Lo que cobras</h3><p class="muted" style="margin:0">Tarifa vigente desde ${r.from==='2000-01-01'?'siempre':fdate(r.from)}.</p>
   <label for="rm">Cómo cobras</label><select id="rm"><option value="hora" ${r.mode==='hora'?'selected':''}>Por horas</option><option value="fijo" ${r.mode==='fijo'?'selected':''}>Sueldo fijo al mes</option></select>
   <div class="two"><div><label for="rr">Precio por hora (€)</label><input id="rr" inputmode="decimal" value="${dec(r.rate)}" placeholder="9,50"></div><div><label for="rs">Sueldo bruto al mes (€)</label><input id="rs" inputmode="decimal" value="${dec(r.salary)}" placeholder="1.381"></div></div>
   <p class="muted" style="font-size:14px;margin:12px 0 0">Rellena solo lo que te paguen. Lo que dejes vacío no suma nada. Por ejemplo, si te pagan las horas sobrantes a final de mes, pon aquí el precio de cada una.</p><label for="ro">Hora extra o sobrante (€ por hora)</label><input id="ro" inputmode="decimal" value="${dec(r.ot)}" placeholder="Si te pagan las extras">
   <div class="two"><div><label for="rn">Plus nocturno (€ extra/hora)</label><input id="rn" inputmode="decimal" value="${dec(r.night)}" placeholder="0"></div><div><label for="rh">Plus festivo (€ extra/hora)</label><input id="rh" inputmode="decimal" value="${dec(r.hol)}" placeholder="0"></div></div>
   <label for="rf2">Aplicar desde (para subidas de sueldo)</label><input type="date" id="rf2" value="${r.from==='2000-01-01'?'':esc(r.from)}">
   <p class="muted" style="font-size:14px">Deja la fecha vacía para cambiar la tarifa actual. Pon una fecha para crear una tarifa nueva a partir de ese día: los turnos anteriores conservan la tarifa de entonces.</p>
   <div class="acts"><button class="pri" data-cfg="rate">Guardar tarifa</button></div>
   ${rs.length>1?`<p class="muted" style="margin:10px 0 0">Historial: ${rs.map(x=>(x.from==='2000-01-01'?'inicial':fdate(x.from))+' → '+(x.mode==='fijo'?eur(x.salary)+'/mes':eur(x.rate)+'/h')).join(' · ')}</p>`:''}
  </div>
  <div class="card"><h3>Instalar la app</h3><p class="muted" style="margin:0">iPhone: en Safari → Compartir → <b>Añadir a pantalla de inicio</b>.<br>Android: en Chrome → menú ⋮ → <b>Instalar app</b>.</p><p class="muted" style="margin:10px 0 0">Tus datos se guardan solo en este móvil, cifrados. Nada sale del teléfono.</p></div>
  </div></div>`;
}
async function saveRate(){
  const from=$('#rf2').value;const cur=rateAt(dk(Date.now()));
  const x={from:from||cur.from,mode:$('#rm').value,rate:num($('#rr').value),salary:num($('#rs').value),ot:num($('#ro').value),night:num($('#rn').value),hol:num($('#rh').value)};
  const list=rates().filter(r=>r.from!==x.from);list.push(x);
  if(await saveCfg({rates:list}))toast('Tarifa guardada');
}
async function backup(){
  try{
    const data={app:'mis-fichajes',v:2,at:new Date().toISOString(),config:S.cfg,punch:(await S.db.collection('punch').get()).docs.map(d=>({id:d.id,...d.data()})),day:(await S.db.collection('day').get()).docs.map(d=>({id:d.id,...d.data()})),plan:(await S.db.collection('plan').get()).docs.map(d=>({id:d.id,...d.data()})),note:(await S.db.collection('note').get()).docs.map(d=>({id:d.id,...d.data()}))};
    if(V.isDevice()){S.bdata=data;return open(`<h3>Contraseña para la copia</h3><p class="muted">La app no tiene contraseña, pero la copia sí debe tenerla: sale del móvil y cualquiera podría abrirla. Te la pedirá al restaurarla.</p><form id="bpf"><input type="text" autocomplete="username" value="mis-fichajes" hidden><label for="bp1">Contraseña de la copia (mínimo 10 caracteres)</label><input type="password" id="bp1" autocomplete="new-password" required><label for="bp2">Repítela</label><input type="password" id="bp2" autocomplete="new-password" required><p class="warn" id="bpe" style="min-height:22px;margin:8px 0 0"></p><div class="acts"><button class="pri" type="submit">Cifrar y descargar</button><button type="button" data-do="cancel">Cancelar</button></div></form>`)}
    const env=await V.sealWithVault(data);
    await dlText('Copia cifrada fichajes '+dk(Date.now())+'.json',JSON.stringify({app:'mis-fichajes',enc:1,...env}));
    await S.db.doc('meta/backup').set({at:dk(Date.now())});S.lastBk=dk(Date.now());render();
  }catch(e){toast('No se pudo preparar la copia')}
}
async function backupDevice(){
  const a=$('#bp1').value,b=$('#bp2').value,err=m=>{$('#bpe').textContent=m};
  if(!V.strong(a))return err('Mínimo 10 caracteres');if(a!==b)return err('Las contraseñas no coinciden');
  const btn=document.querySelector('#bpf button[type=submit]');btn.disabled=true;btn.textContent='Cifrando…';
  try{const env=await V.sealWithPassword(S.bdata,a);S.bdata=null;close();
    await dlText('Copia cifrada fichajes '+dk(Date.now())+'.json',JSON.stringify({app:'mis-fichajes',enc:1,...env}));
    await S.db.doc('meta/backup').set({at:dk(Date.now())});S.lastBk=dk(Date.now());render()}catch(e){btn.disabled=false;btn.textContent='Cifrar y descargar';err('No se pudo preparar la copia')}
}
async function setPwFromDevice(){
  const a=$('#ap1').value,b=$('#ap2').value,err=m=>{$('#ape').textContent=m};
  if(!V.strong(a))return err('Mínimo 10 caracteres. Mejor una frase de 3 o 4 palabras.');if(a!==b)return err('Las contraseñas no coinciden');
  const btn=document.querySelector('#apf button[type=submit]');btn.disabled=true;btn.textContent='Cifrando…';
  try{await V.rekey(a);close();toast('Contraseña activada')}catch(e){btn.disabled=false;btn.textContent='Activar contraseña';err('No se pudo activar')}
}
async function removePw(){
  const cur=$('#rp0').value,err=m=>{$('#rpe0').textContent=m};const btn=document.querySelector('#rpf0 button[type=submit]');btn.disabled=true;btn.textContent='Comprobando…';
  try{if(!await V.check(cur)){btn.disabled=false;btn.textContent='Quitar contraseña';return err('La contraseña no es correcta')}
    await V.toDevice();close();toast('Contraseña desactivada')}catch(e){btn.disabled=false;btn.textContent='Quitar contraseña';err('No se pudo desactivar')}
}
async function restore(file){
  if(file.size>5e6)return toast('El archivo es demasiado grande');let data;try{data=JSON.parse(await file.text())}catch(e){return toast('Ese archivo no es una copia válida')}
  if(!isObj(data)||data.app!=='mis-fichajes')return toast('Ese archivo no es una copia válida');
  if(data.enc===1){S.renv=data;return open(`<h3>Copia cifrada</h3><p class="muted">Escribe la contraseña que tenías cuando hiciste esta copia.</p><form id="rpf"><input type="text" autocomplete="username" value="mis-fichajes" hidden><label for="rpw">Contraseña de la copia</label><input type="password" id="rpw" autocomplete="current-password" required><p class="warn" id="rpe" style="min-height:22px;margin:8px 0 0"></p><div class="acts"><button class="pri" type="submit">Abrir copia</button><button type="button" data-do="cancel">Cancelar</button></div></form>`)}
  if(!Array.isArray(data.punch))return toast('Ese archivo no es una copia válida');
  showRestore(data,true);
}
function showRestore(data,plain){
  S.rdata=data;open(`<h3>Restaurar copia</h3><p class="muted">Copia del ${esc(String(data.at||'').slice(0,10))}: ${data.punch.filter(x=>sanP(x)).length} turnos y ${(Array.isArray(data.day)?data.day:[]).filter(x=>sanDay(x)).length} días marcados. Los turnos con la misma fecha se sustituyen; el resto se mantiene.</p>${plain?'<p class="warn" style="font-size:15px">Esta copia no está cifrada (por ejemplo, la de la versión de Claude). Después de restaurarla, bórrala de donde la tengas guardada.</p>':''}<div class="acts"><button class="pri" data-do="restore">Restaurar</button><button data-do="cancel">Cancelar</button></div>`);
}
async function openEncBackup(){
  const pw=$('#rpw').value;const b=document.querySelector('#rpf button[type=submit]');b.disabled=true;b.textContent='Descifrando…';
  try{const data=await V.unsealWithPassword(S.renv,pw);if(!isObj(data)||!Array.isArray(data.punch))throw 0;showRestore(data,false)}
  catch(e){b.disabled=false;b.textContent='Abrir copia';$('#rpe').textContent='Contraseña incorrecta o copia dañada'}
}
async function doRestore(b){
  const d=S.rdata;b.disabled=true;b.textContent='Restaurando…';const ok=x=>x&&typeof x==='object'&&/^[\w.:@+~-]+$/.test(String(x.id||''));
  try{for(const p of d.punch){const s=sanP(p);if(s&&ok(p))await S.db.doc('punch/'+s.date+'_'+ME).set(s)}
    for(const p of (Array.isArray(d.day)?d.day:[])){const s=sanDay(p);if(s&&ok(p)&&DATE.test(p.id))await S.db.doc('day/'+p.id).set(s)}
    for(const p of (Array.isArray(d.note)?d.note:[])){const x=sanNote(p);if(x&&ok(p)&&/^\d{4}-\d{2}$/.test(p.id))await S.db.doc('note/'+p.id).set(x)}
    for(const p of (Array.isArray(d.plan)?d.plan:[])){const x=sanPlan(p);if(x&&ok(p)&&DATE.test(p.id))await S.db.doc('plan/'+p.id).set(x)}
    if(d.config&&typeof d.config==='object')await S.db.doc('config/main').set(sanCfg(d.config));
    S.rdata=null;toast('Copia restaurada');close();loadExtra();
  }catch(e){fail(e)}
}
async function changePw(){
  const a=$('#np1').value,b=$('#np2').value,cur=$('#np0').value;const err=m=>{$('#npe').textContent=m};
  if(!V.strong(a))return err('Mínimo 10 caracteres. Mejor una frase de 3 o 4 palabras.');if(a!==b)return err('Las dos contraseñas nuevas no coinciden');
  const btn=document.querySelector('#npf button[type=submit]');btn.disabled=true;btn.textContent='Cifrando…';
  try{if(!await V.check(cur)){btn.disabled=false;btn.textContent='Cambiar contraseña';return err('La contraseña actual no es correcta')}
    await V.rekey(a);toast('Contraseña cambiada');close()}catch(e){btn.disabled=false;btn.textContent='Cambiar contraseña';err('No se pudo cambiar')}
}
function askDel(id){
  const p=allP().find(x=>x.id===id);if(!p)return;const c=calc(p);S.delId=id;
  open(`<h3>¿Borrar este turno?</h3><p class="muted">${esc(cap(fdate(p.date)))} · ${c.st?hm(c.st):'—'}${c.state==='out'&&c.en?' – '+hm(c.en):' (abierto)'} · ${dur(c.w)}${p.tips?' · propinas '+eur(p.tips):''}</p><p class="muted" style="font-size:15px">Podrás deshacerlo durante unos segundos.</p><div class="acts"><button class="a-out" data-do="delok">Sí, borrar turno</button><button data-do="cancel">Cancelar</button></div>`);
}
async function delShift(id){
  const ref=S.db.doc('punch/'+id);try{const s0=await ref.get();if(!s0.exists)return close();const before=structuredClone(s0.data());
    await ref.delete();close();toast('Turno borrado',async()=>{try{await ref.set(before);toast('Turno recuperado')}catch(e){fail(e)}})}catch(e){fail(e)}
}
async function sheetAct(d,b){
  if(d==='delok')return delShift(S.delId);
  if(d==='cancel')return close();
  if(d==='save')return saveEdit();
  if(d==='tips')return saveTips();
  if(d==='day')return saveDay();
  if(d==='plan')return savePlan(true);
  if(d==='plannoalarm')return savePlan(false);
  if(d==='unplan'){try{await S.db.doc('plan/'+S.planD).delete();toast('Turno previsto quitado');close()}catch(e){fail(e)}return}
  if(d==='restore')return doRestore(b);
  if(d==='del')return askDel(S.edit.id);
}
$('#sheet').addEventListener('submit',e=>{e.preventDefault();const i=e.target.id;if(i==='rpf')openEncBackup();if(i==='npf')changePw();if(i==='bpf')backupDevice();if(i==='apf')setPwFromDevice();if(i==='rpf0')removePw()});
$('#sheet').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.do)return sheetAct(b.dataset.do,b);if(b.dataset.ed)return openEdit(b.dataset.ed);if(b.dataset.delp)return askDel(b.dataset.delp);if(b.dataset.new!==undefined)return openEdit(null,b.dataset.new);if(b.dataset.plan!==undefined)return planBtn(b.dataset.plan)});
function planBtn(v){if(v.startsWith('@')){openPlan(null);$('#pd').value=v.slice(1);return}openPlan(v||null)}

function render(){
  if(document.body.classList.contains('locked'))return;
  document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-current',b.dataset.t===S.tab));
  $('#biz').textContent=S.cfg.name||'Mis fichajes';
  let h;
  if(S.ready===null)h=`<div class="empty">Este navegador no deja guardar datos. Sal del modo privado o usa otro navegador.</div>`;
  else if(!S.ready&&S.tab!=='fichar')h=`<div class="empty">Conectando con tus datos…</div>`;
  else h={fichar:vFichar,calendario:vCal,registro:vRegistro,resumen:vResumen,ajustes:vAjustes}[S.tab]();
  const ib=isIOS()&&!standalone()?'<p class="note">Estás usando Mis fichajes en Safari. Sus datos están separados de los de la app instalada en tu pantalla de inicio.</p>':'';
  $('#main').innerHTML=ib+(S.slow?'<p class="muted warn">Los datos tardan en llegar; lo que ves puede no estar al día.</p>':'')+h;
}
$('#tabs').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;S.tab=b.dataset.t;render()});
$('#main').addEventListener('click',async e=>{
  const t=e.target.closest('button');if(!t)return;const d=t.dataset;
  if(d.p){t.disabled=true;await punch(d.p);if(!sheetOpen())render();return}
  if(d.day)return openDay(d.day);
  if(d.plan!==undefined)return planBtn(d.plan);
  if(d.ics)return icsOpen(d.ics);
  if(d.cm){if(d.cm==='0')S.cm=dk(Date.now()).slice(0,7);else{const [y,m]=S.cm.split('-').map(Number);S.cm=dk(new Date(y,m-1+(+d.cm),1)).slice(0,7)}if(S.cm+'-01'<CUT&&!S.extra){S.r.from=S.cm+'-01';loadExtra()}return render()}
  if(d.ed)return openEdit(d.ed);
  if(d.delp)return askDel(d.delp);
  if(d.new!==undefined)return openEdit(null,d.new);
  if(d.csv)return dlText('Fichajes '+S.r.from+' a '+S.r.to+'.csv',csv(S.r.from,S.r.to));
  if(d.csvp){const [f,tt]=period();return dlText('Fichajes '+f+' a '+tt+'.csv',csv(f,tt))}
  if(d.pdf){t.disabled=true;await pdf();t.disabled=false;return}
  if(d.bk)return backup();
  if(d.sec==='lock')return V.lock();
  if(d.sec==='on')return open(`<h3>Activar contraseña</h3><p class="muted">La app te la pedirá al abrirla y se bloqueará sola. <b>No se puede recuperar</b>: si la olvidas, los datos se pierden.</p><form id="apf"><input type="text" autocomplete="username" value="mis-fichajes" hidden><label for="ap1">Contraseña (mínimo 10 caracteres)</label><input type="password" id="ap1" autocomplete="new-password" required><label for="ap2">Repítela</label><input type="password" id="ap2" autocomplete="new-password" required><p class="warn" id="ape" style="min-height:22px;margin:8px 0 0"></p><div class="acts"><button class="pri" type="submit">Activar contraseña</button><button type="button" data-do="cancel">Cancelar</button></div></form>`);
  if(d.sec==='off')return open(`<h3>Quitar la contraseña</h3><p class="muted">La app se abrirá sin pedir nada. Los datos seguirán cifrados con una clave guardada en este navegador, pero <b>cualquiera que tenga tu móvil desbloqueado podrá verlos</b>.</p><form id="rpf0"><input type="text" autocomplete="username" value="mis-fichajes" hidden><label for="rp0">Escribe tu contraseña actual para confirmarlo</label><input type="password" id="rp0" autocomplete="current-password" required><p class="warn" id="rpe0" style="min-height:22px;margin:8px 0 0"></p><div class="acts"><button class="a-out" type="submit">Quitar contraseña</button><button type="button" data-do="cancel">Cancelar</button></div></form>`);
  if(d.sec==='pw')return open(`<h3>Cambiar contraseña</h3><form id="npf"><input type="text" autocomplete="username" value="mis-fichajes" hidden><label for="np0">Contraseña actual</label><input type="password" id="np0" autocomplete="current-password" required><label for="np1">Nueva contraseña</label><input type="password" id="np1" autocomplete="new-password" required minlength="10"><label for="np2">Repite la nueva</label><input type="password" id="np2" autocomplete="new-password" required><p class="muted" style="font-size:14px">Las copias que ya tengas seguirán abriéndose con la contraseña antigua.</p><p class="warn" id="npe" style="min-height:22px;margin:0"></p><div class="acts"><button class="pri" type="submit">Cambiar contraseña</button><button type="button" data-do="cancel">Cancelar</button></div></form>`);
  if(d.cfg==='rate')return saveRate();
  if(d.cfg==='job'){const ok=await saveCfg({name:$('#bn').value.trim(),h:num($('#hh').value),vac:num($('#vc').value)||30,nf:$('#nf').value||'22:00',nt:$('#nt').value||'06:00',sun:$('#sun').checked,disc:num($('#dc').value)});if(ok)toast('Ajustes guardados')}
});
$('#main').addEventListener('change',async e=>{
  const id=e.target.id;
  if(id==='rf'||id==='rt'){S.r={from:$('#rf').value||S.r.from,to:$('#rt').value||S.r.to};if(id==='rf')loadExtra();render()}
  if(id==='per'){S.per=e.target.value;render()}
  if(id==='pm'&&e.target.value){S.pm=e.target.value;if(S.pm+'-01'<CUT){S.r.from=S.pm+'-01';loadExtra()}render()}
  if(id==='mnote'){const [f]=period();const ym=f.slice(0,7);const v=e.target.value.trim().slice(0,1000);try{v?await S.db.doc('note/'+ym).set({text:v}):await S.db.doc('note/'+ym).delete();toast('Nota guardada')}catch(er){fail(er)}}
  if(id==='slip'){const v=e.target.value.trim();const slips={...(S.cfg.slips||{})};const [f]=period();if(v)slips[f.slice(0,7)]=num(v);else delete slips[f.slice(0,7)];if(await saveCfg({slips}))toast('Nómina guardada')}
  if(id==='rst'&&e.target.files[0]){restore(e.target.files[0]);e.target.value=''}
  if(id==='lk'){if(await saveCfg({lock:+e.target.value}))toast('Bloqueo guardado')}
});

/* ================= Bóveda cifrada =================
   AES-GCM 256 con clave derivada por PBKDF2-SHA256 (600.000 iteraciones, sal aleatoria de 16 bytes).
   La clave nunca se guarda ni se puede exportar; la contraseña no se guarda en ningún sitio.
   Cada escritura usa un IV aleatorio nuevo de 12 bytes. Datos autenticados: AAD fija de la app. */
const V=(()=>{
  const KEY='misfichajes.vault.v1',OLD='misfichajes.db.v1',AAD=new TextEncoder().encode('mis-fichajes/v1'),ITER=600000;
  const te=new TextEncoder(),td=new TextDecoder();
  const b64=u=>{u=new Uint8Array(u);let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
  const ub=s=>{const b=atob(s);const u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
  const rnd=n=>crypto.getRandomValues(new Uint8Array(n));
  async function derive(pw,salt,iter){
    const base=await crypto.subtle.importKey('raw',te.encode(String(pw).normalize('NFC')),'PBKDF2',false,['deriveKey']);
    return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:iter,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  }
  async function seal(key,obj,salt,iter){const iv=rnd(12);const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:AAD},key,te.encode(JSON.stringify(obj)));
    return salt?{v:1,kdf:'PBKDF2-SHA256',iter,salt:b64(salt),iv:b64(iv),ct:b64(ct)}:{v:1,kdf:'DEVICE',iv:b64(iv),ct:b64(ct)}}
  function parseEnv(env){
    if(isObj(env)&&env.v===1&&env.kdf==='DEVICE'){const iv=ub(env.iv),ct=ub(env.ct);if(iv.length!==12||ct.length<17)throw new Error('env');return {device:true,iv,ct}}
    if(!isObj(env)||env.v!==1||env.kdf!=='PBKDF2-SHA256'||!Number.isInteger(env.iter)||env.iter<100000||env.iter>5e6)throw new Error('env');
    const salt=ub(env.salt),iv=ub(env.iv),ct=ub(env.ct);if(salt.length<16||iv.length!==12||ct.length<17)throw new Error('env');return {salt,iv,ct,iter:env.iter};
  }
  async function unseal(key,e){return JSON.parse(td.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:e.iv,additionalData:AAD},key,e.ct)))}
  let key=null,salt=null,iter=ITER,mem=null,chain=Promise.resolve();
  /* Modo sin contraseña: clave AES-256 aleatoria, NO exportable, guardada en IndexedDB de este navegador */
  const IDB='misfichajes-keys';
  const idb=(mode,fn)=>new Promise((ok,ko)=>{const r=indexedDB.open(IDB,1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onerror=()=>ko(r.error);
    r.onsuccess=()=>{const tx=r.result.transaction('k',mode);const st=tx.objectStore('k');const q=fn(st);tx.oncomplete=()=>{r.result.close();ok(q&&q.result)};tx.onerror=()=>{r.result.close();ko(tx.error)}}});
  const idbGet=()=>idb('readonly',st=>st.get('device'));
  const idbPut=k=>idb('readwrite',st=>st.put(k,'device'));
  const idbDel=()=>idb('readwrite',st=>st.delete('device')).catch(()=>{});
  const newDeviceKey=()=>crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  const envKdf=()=>{try{return JSON.parse(localStorage.getItem(KEY)).kdf}catch(e){return null}};
  const isDevice=()=>key!==null&&salt===null;
  const has=()=>{try{return !!localStorage.getItem(KEY)}catch(e){return false}};
  const usable=()=>{try{localStorage.setItem(KEY+'.t','1');localStorage.removeItem(KEY+'.t');return !!(crypto&&crypto.subtle)}catch(e){return false}};
  function persist(){
    const snapshot=JSON.parse(JSON.stringify(mem));
    chain=chain.then(async()=>{const env=await seal(key,snapshot,salt,iter);try{localStorage.setItem(KEY,JSON.stringify(env))}catch(e){throw {code:'quota_exceeded'}}});
    return chain;
  }
  async function unlock(pw){
    const e=parseEnv(JSON.parse(localStorage.getItem(KEY)));const k=await derive(pw,e.salt,e.iter);
    const data=await unseal(k,e);if(!isObj(data))throw new Error('data');
    key=k;salt=e.salt;iter=e.iter;mem=Object.assign(Object.create(null),data);
  }
  async function unlockDevice(){
    const e=parseEnv(JSON.parse(localStorage.getItem(KEY)));if(!e.device)throw new Error('mode');
    const k=await idbGet();if(!k)throw new Error('nokey');
    const data=await unseal(k,e);if(!isObj(data))throw new Error('data');
    key=k;salt=null;mem=Object.assign(Object.create(null),data);
  }
  async function create(pw){
    if(pw===null){key=await newDeviceKey();await idbPut(key);salt=null}else{salt=rnd(16);iter=ITER;key=await derive(pw,salt,iter)}
    mem=Object.create(null);
    try{const old=JSON.parse(localStorage.getItem(OLD)||'null');if(isObj(old))for(const [k,v] of Object.entries(old))if(/^(punch|day|config|meta|plan|note)\/[\w.:@+~-]+$/.test(k))mem[k]=v}catch(e){}
    await persist();try{localStorage.removeItem(OLD);localStorage.removeItem('misfichajes.lastBackup')}catch(e){}
  }
  async function check(pw){try{const e=parseEnv(JSON.parse(localStorage.getItem(KEY)));if(e.device)return false;await unseal(await derive(pw,e.salt,e.iter),e);return true}catch(x){return false}}
  /* poner o cambiar contraseña: nueva sal y clave derivada; se elimina la clave del dispositivo */
  async function rekey(pw){await chain;const s=rnd(16);const k=await derive(pw,s,ITER);salt=s;iter=ITER;key=k;await persist();await idbDel()}
  /* quitar contraseña: clave nueva aleatoria y no exportable en este navegador */
  async function toDevice(){await chain;const k=await newDeviceKey();await idbPut(k);key=k;salt=null;await persist()}
  async function sealWithVault(obj){if(!salt)throw new Error('device');return seal(key,obj,salt,iter)}
  async function sealWithPassword(obj,pw){const s=rnd(16);return seal(await derive(pw,s,ITER),obj,s,ITER)}
  async function unsealWithPassword(env,pw){const e=parseEnv(env);return unseal(await derive(pw,e.salt,e.iter),e)}
  function lock(){key=null;mem=null;try{sessionStorage.setItem('mf.locked','1')}catch(e){}location.reload()}
  async function wipe(){try{localStorage.removeItem(KEY);localStorage.removeItem(OLD);localStorage.removeItem('mf.fails');localStorage.removeItem('mf.until')}catch(e){}await idbDel();location.reload()}
  const strong=pw=>typeof pw==='string'&&pw.length>=10;
  /* misma interfaz de base de datos que antes, sobre la memoria descifrada */
  function db(){
    const subs=new Set();const clone=o=>o==null?o:JSON.parse(JSON.stringify(o));const meta={fromCache:false,hasPendingWrites:false};
    const snap=p=>({id:p.split('/').pop(),exists:Object.hasOwn(mem,p),data:()=>clone(mem[p]),metadata:meta});
    const emit=()=>{for(const f of subs)queueMicrotask(f)};
    const doc=p=>({id:p.split('/').pop(),path:p,get:async()=>snap(p),
      set:async d=>{mem[p]=clone(d);emit();await persist()},
      update:async d=>{mem[p]={...mem[p],...clone(d)};emit();await persist()},
      delete:async()=>{delete mem[p];emit();await persist()},
      onSnapshot:n=>{const f=()=>n(snap(p));subs.add(f);queueMicrotask(f);return()=>subs.delete(f)}});
    const query=(col,fl=[])=>({
      where:(f,op,v)=>query(col,[...fl,[f,op,v]]),orderBy(){return this},limit(){return this},
      _d(){const n=col.split('/').length+1;return Object.keys(mem).filter(k=>k.startsWith(col+'/')&&k.split('/').length===n).filter(k=>fl.every(([f,op,v])=>{const x=mem[k][f];return op==='>='?x>=v:op==='<='?x<=v:op==='=='?x===v:true})).sort().map(snap)},
      get:async function(){const d=this._d();return {docs:d,size:d.length,empty:!d.length,metadata:meta}},
      onSnapshot:function(n){const f=()=>{const d=this._d();n({docs:d,size:d.length,empty:!d.length,docChanges:()=>[],metadata:meta})};subs.add(f);queueMicrotask(f);return()=>subs.delete(f)},
      doc:id=>doc(col+'/'+(id||b64(rnd(9)).replace(/[+/=]/g,'x'))),path:col});
    return {doc,collection:c=>query(c)};
  }
  return {has,usable,unlock,unlockDevice,create,check,rekey,toDevice,isDevice,envKdf,lock,wipe,strong,db,sealWithVault,sealWithPassword,unsealWithPassword,KEY};
})();

const saver={async save({filename,data}){
  const file=new File([data instanceof Blob?data:new Blob([data])],filename,{type:filename.endsWith('.pdf')?'application/pdf':filename.endsWith('.json')?'application/json':'text/csv'});
  if(navigator.canShare&&navigator.canShare({files:[file]})&&/iPhone|iPad|Android/i.test(navigator.userAgent)){
    try{await navigator.share({files:[file],title:filename});return {status:'saved'}}catch(e){if(e.name==='AbortError')throw {code:'declined'}}
  }
  const u=URL.createObjectURL(file);const a=document.createElement('a');a.href=u;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);
  return {status:'saved'};
}};

/* ---------- pantalla de bloqueo ---------- */
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const isIOS=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function gate(mode,msg){
  document.body.classList.add('locked');
  if(mode==='nokey'){$('#main').innerHTML=`<div class="card lockc"><h2 style="margin:0 0 6px">No se puede abrir</h2><p class="muted">Los datos de este navegador están cifrados con una clave del propio navegador que ya no está (suele pasar si se borran los datos de Safari). Sin ella no se pueden descifrar.</p><p class="muted">Si tienes una copia de seguridad, puedes empezar de cero y restaurarla después.</p><label for="wp">Escribe BORRAR para empezar de cero</label><input id="wp" autocomplete="off"><div class="acts"><button class="a-out" id="wb" type="button">Borrar y empezar de cero</button></div></div>`;
    $('#wb').addEventListener('click',()=>{if($('#wp').value.trim()==='BORRAR')V.wipe();else $('#wp').focus()});return}
  const setup=mode==='setup';
  $('#main').innerHTML=`<div class="card lockc"><h2 style="margin:0 0 6px">${setup?'Protege tus datos':'Mis fichajes está bloqueada'}</h2>
  <p class="muted" style="margin:0">${setup?'Crea una contraseña. Con ella se cifran todos tus datos en este móvil. <b>No se puede recuperar</b>: si la olvidas, los datos se pierden.':'Escribe tu contraseña para abrir la app.'}</p>
  ${setup&&isIOS()&&!standalone()?'<p class="note">Estás en <b>Safari</b>, no en la app del icono. Safari y la app instalada guardan los datos por separado: si ya usabas Mis fichajes desde el icono de tu pantalla de inicio, <b>ábrela desde allí</b> y tus datos seguirán intactos.</p>':setup?'<p class="note">Si ya usabas Mis fichajes en este móvil, comprueba que la abres desde el mismo sitio (el icono de la pantalla de inicio o el mismo navegador): cada uno guarda sus datos por separado. Aquí no hay nada borrado; es otro espacio vacío.</p>':''}
  <form id="gf"><input type="text" autocomplete="username" value="mis-fichajes" hidden>
  <label for="g1">${setup?'Nueva contraseña (mínimo 10 caracteres)':'Contraseña'}</label><input type="password" id="g1" autocomplete="${setup?'new-password':'current-password'}" required autofocus>
  ${setup?'<label for="g2">Repítela</label><input type="password" id="g2" autocomplete="new-password" required><p class="muted" style="font-size:14px">Consejo: una frase de 3 o 4 palabras que no tengan que ver contigo es fácil de recordar y muy difícil de adivinar.</p>':''}
  <p class="warn" id="ge" style="min-height:22px;margin:8px 0 0">${esc(msg||'')}</p>
  <div class="acts"><button class="pri" type="submit">${setup?'Cifrar y empezar':'Desbloquear'}</button></div></form>
  ${setup?'<button class="linkb" id="nopw" type="button">Usar sin contraseña</button>':'<button class="linkb" id="forgot" type="button">¿Has olvidado la contraseña?</button>'}</div>`;
  const f=$('#gf');f.addEventListener('submit',async e=>{
    e.preventDefault();const b=f.querySelector('button');const pw=$('#g1').value;const err=m=>{$('#ge').textContent=m};
    if(setup){if(!V.strong(pw))return err('Mínimo 10 caracteres');if(pw!==$('#g2').value)return err('Las contraseñas no coinciden')}
    const wait=+(localStorage.getItem('mf.until')||0)-Date.now();if(!setup&&wait>0)return err('Demasiados intentos. Espera '+Math.ceil(wait/1000)+' s');
    b.disabled=true;b.textContent=setup?'Cifrando…':'Comprobando…';
    try{if(setup)await V.create(pw);else await V.unlock(pw);localStorage.removeItem('mf.fails');localStorage.removeItem('mf.until');start()}
    catch(x){const n=+(localStorage.getItem('mf.fails')||0)+1;localStorage.setItem('mf.fails',n);if(n>=3)localStorage.setItem('mf.until',Date.now()+Math.min(300,2**(n-2))*1000);
      b.disabled=false;b.textContent=setup?'Cifrar y empezar':'Desbloquear';err(setup?'No se pudo cifrar en este navegador':'Contraseña incorrecta'+(n>=3?'. Espera unos segundos antes de reintentar':''))}
    $('#g1').value='';if($('#g2'))$('#g2').value='';
  });
  $('#nopw')?.addEventListener('click',()=>{
    $('#main').querySelector('.lockc').insertAdjacentHTML('beforeend',`<div class="card" style="margin-top:14px"><p style="margin:0">Sin contraseña, la app se abre directamente. Los datos se cifran igualmente con una clave que solo existe en este navegador, pero cualquiera con tu móvil desbloqueado podrá verlos. Puedes activar la contraseña cuando quieras en <b>Ajustes</b>.</p><div class="acts"><button class="pri" id="nopwok" type="button">Empezar sin contraseña</button></div></div>`);
    $('#nopw').remove();$('#nopwok').addEventListener('click',async e=>{e.target.disabled=true;try{await V.create(null);start()}catch(x){e.target.disabled=false;$('#ge').textContent='No se pudo preparar el almacenamiento en este navegador'}});
  });
  $('#forgot')?.addEventListener('click',()=>{
    $('#main').querySelector('.lockc').insertAdjacentHTML('beforeend',`<div class="card" style="margin-top:14px;border-color:var(--bad)"><p style="margin:0">La contraseña no se puede recuperar: nadie, ni siquiera tú, puede descifrar los datos sin ella. Puedes borrarlo todo y empezar de cero (y luego restaurar una copia de seguridad si la tienes y recuerdas su contraseña).</p><label for="wp">Escribe BORRAR para confirmar</label><input id="wp" autocomplete="off"><div class="acts"><button class="a-out" id="wb" type="button">Borrar todos los datos</button></div></div>`);
    $('#forgot').remove();$('#wb').addEventListener('click',()=>{if($('#wp').value.trim()==='BORRAR')V.wipe();else $('#wp').focus()});
  });
  setTimeout(()=>$('#g1')?.focus(),50);
}

/* turnos con entrada futura guardados por error como fichajes: pasan a ser turnos previstos */
async function migrateFuture(){
  try{const q=await S.db.collection('punch').get();const now=Date.now();
    for(const d of q.docs){const p=sanP(d.data());if(!p||p.ev.length!==1||p.ev[0].k!=='in'||p.ev[0].t<=now+6e4)continue;
      await S.db.doc('plan/'+p.date).set({start:hm(p.ev[0].t),end:'',remind:5});await S.db.doc('punch/'+d.id).delete()}
  }catch(e){}
}
/* ---------- arranque ---------- */
let started=false;
function start(){
  if(started)return;started=true;document.body.classList.remove('locked');
  S.dl=saver;S.db=V.db();
  S.db.collection('punch').where('date','>=',CUT).onSnapshot(q=>{S.punch=q.docs.map(d=>{const s=sanP(d.data());return s&&{id:d.id,...s}}).filter(Boolean);S.ready=true;if(!sheetOpen())render()});
  S.db.collection('day').onSnapshot(q=>{const o={};for(const d of q.docs){const s=sanDay(d.data());if(s&&DATE.test(d.id))o[d.id]=s}S.days=o;if(!sheetOpen())render()});
  S.db.doc('config/main').onSnapshot(d=>{S.cfg=d.exists?sanCfg(d.data()):{};if(!sheetOpen())render()});
  S.db.collection('plan').onSnapshot(q=>{const o={};for(const d of q.docs){const x=sanPlan(d.data());if(x&&DATE.test(d.id))o[d.id]=x}S.plans=o;if(!sheetOpen())render()});
  S.db.collection('note').onSnapshot(q=>{const o={};for(const d of q.docs){const x=sanNote(d.data());if(x&&/^\d{4}-\d{2}$/.test(d.id))o[d.id]=x.text}S.notes=o;if(!sheetOpen()&&document.activeElement?.id!=='mnote')render()});
  migrateFuture();
  S.db.doc('meta/backup').get().then(d=>{const a=d.data()?.at;if(typeof a==='string'&&DATE.test(a))S.lastBk=a});
  /* autobloqueo: inactividad o segundo plano */
  let last=Date.now(),hidAt=0;const mins=()=>(S.cfg.lock||5)*6e4;
  ['pointerdown','keydown','touchstart'].forEach(ev=>addEventListener(ev,()=>{last=Date.now()},{passive:true}));
  setInterval(()=>{if(!V.isDevice()&&Date.now()-last>mins())V.lock()},15000);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){hidAt=Date.now();document.body.classList.add('veil')}else{document.body.classList.remove('veil');if(!V.isDevice()&&hidAt&&Date.now()-hidAt>Math.min(mins(),12e4))V.lock();last=Date.now()}});
  addEventListener('storage',e=>{if(e.key===V.KEY)V.lock()});
}
(()=>{
  if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
  if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js').catch(()=>{});
  if(!window.isSecureContext||!V.usable()){S.ready=null;return render()}
  if(!V.has())return gate('setup');
  if(V.envKdf()==='DEVICE'){V.unlockDevice().then(start).catch(()=>gate('nokey'));return}
  gate('unlock');
})();
}

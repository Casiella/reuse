/* ReUse · Beranda, filter, pencarian. Semua file js/app/*.js berbagi satu ruang lingkup global (classic script), dimuat berurutan di index.html. */
/* ---------- PBI-05 · Beranda: listing terbaru per kampus ---------- */
const priceTxt=i=>i.m==='Sell'?rp(i.p):i.m==='Swap'?'Tukar':'Gratis';
function ago(ts){const m=Math.max(1,Math.round((Date.now()-ts)/6e4));return m<60?m+' mnt':m<1440?Math.round(m/60)+' jam':Math.round(m/1440)+' hari'}
const skel=n=>Array.from({length:n},()=>'<div class="skel"></div>').join('');
function cardHTML(i){const c=campusOf(i.campus);
  return `<button class="card" data-id="${i.id}"><div class="thumb"><img src="${esc(i.img[0])}" alt="" loading="lazy"><span class="mtag m-${i.m}">${i.m}</span>${i.sample?'<span class="smp">Contoh</span>':''}${boosted(i)?`<span class="bump">${svg('up')}Disundul</span>`:''}</div>
   <div class="ci"><b>${esc(i.t)}</b><div class="pr">${priceTxt(i)}</div><div class="meta">${svg('pin')}${esc(i.area?i.area+' · '+codName(i):codName(i))}</div>
   <div class="meta">${i.sv||i.sample?`<span class="vb">${VB}</span>`:''}${esc(i.by)}${i.mine?' (kamu)':''} · ${ago(i.ts)}</div></div></button>`;}
let homeTok=0,homePage=0,homeSeen=new Set();
// Tombol "Muat lagi" + otomatis saat tombol terlihat (infinite scroll)
const moreIO='IntersectionObserver' in window?new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)e.target.click()}),{rootMargin:'300px'}):null;
function moreBtn(sel,has,fn){const m=$(sel);m.innerHTML=has?`<button class="btn ghost" type="button">Muat lagi</button>`:'';
  const b=m.querySelector('button');if(!b)return;b.onclick=async()=>{if(b.disabled)return;b.disabled=true;b.textContent='Memuat…';moreIO?.unobserve(b);await fn()};moreIO?.observe(b)}
async function loadMoreHome(){const tok=homeTok;let list;
  try{list=await fetchItems({...S.filter,page:++homePage})}catch(e){toast(errMsg(e));moreBtn('#hMore',true,loadMoreHome);return}
  if(tok!==homeTok)return;const fresh=list.filter(i=>!homeSeen.has(i.id));fresh.forEach(i=>homeSeen.add(i.id));
  $('#grid').insertAdjacentHTML('beforeend',fresh.map(cardHTML).join(''));moreBtn('#hMore',list.more,loadMoreHome)}
async function renderHome(){const f=S.filter,c=campusOf(f.campus),mine=f.campus===S.me.campus;
  $('#hCamp').textContent=c.s+' · '+c.loc;$('#hHi').textContent='Halo, '+S.me.name+'!';
  $('#chips').innerHTML=MODES.map(m=>`<button class="chip ${f.mode===m?'on':''}" data-f="${m}">${m}</button>`).join('');
  const tags=[!mine&&`Kampus: ${c.s}`,f.area&&`Area: ${f.area}`].filter(Boolean);
  $('#fSum').innerHTML=tags.length?tags.map(t=>`<span>${esc(t)}</span>`).join('')+'<button id="fClr">Hapus filter</button>':'';
  $('#fDot').hidden=!tags.length;
  const g=$('#grid');g.innerHTML=skel(4);$('#hMore').innerHTML='';const tok=++homeTok;homePage=0;paintAcctBars();
  let list;try{list=await fetchItems(f)}catch(e){if(tok===homeTok)g.innerHTML=`<div class="empty">Gagal memuat barang.<br>${esc(errMsg(e))}</div>`;return}
  if(tok!==homeTok)return;homeSeen=new Set(list.map(i=>i.id));
  if(list.length){g.innerHTML=list.map(cardHTML).join('');moreBtn('#hMore',list.more,loadMoreHome);return}
  const label=f.mode==='Semua'?'':' '+f.mode;
  g.innerHTML=`<div class="empty">Belum ada barang${esc(label)} di ${esc(c.s)}${f.area?' area '+esc(f.area):''}.${mine?'<br>Jadilah yang pertama posting lewat tombol +.':''}</div>`;
}
$('#chips').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(b){S.filter.mode=b.dataset.f;renderHome()}});
$('#fSum').addEventListener('click',e=>{if(e.target.id==='fClr'){S.filter={campus:S.me.campus,area:'',mode:S.filter.mode};renderHome()}});
let prev={s:'home',o:{}};
function openDetail(id){prev={s:cur,o:cur==='chat'?{id:curConv}:{}};go('detail',{id})}
['#grid','#sGrid'].forEach(s=>$(s).addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(b)openDetail(b.dataset.id)}));

/* ---------- PBI-07 · Filter: kampus, area kos, mode ---------- */
$('#filterBtn').onclick=()=>{let m=S.filter.mode;
  const areaOpts=cid=>'<option value="">Semua area</option>'+campusOf(cid).area.map(a=>`<option ${S.filter.area===a&&S.filter.campus===cid?'selected':''}>${esc(a)}</option>`).join('');
  modal(`<div class="fsheet"><h2>Filter barang</h2>
   <label class="lbl" for="fC">Kampus</label><select class="field" id="fC">${activeCampuses().map(c=>`<option value="${c.id}" ${c.id===S.filter.campus?'selected':''}>${esc(c.n)}${c.id===S.me.campus?' (kampusmu)':''}</option>`).join('')}</select>
   <label class="lbl" for="fA">Area kos</label><select class="field" id="fA">${areaOpts(S.filter.campus)}</select>
   <span class="lbl">Mode</span><div class="chips" id="fM"></div>
   <div class="row2"><button class="btn ghost" id="fReset">Reset</button><button class="btn" id="fApply">Terapkan</button></div></div>`);
  const drawM=()=>$('#fM').innerHTML=MODES.map(x=>`<button type="button" class="chip ${m===x?'on':''}" data-m="${x}">${x}</button>`).join('');drawM();
  $('#fM').onclick=e=>{const b=e.target.closest('[data-m]');if(b){m=b.dataset.m;drawM()}};
  $('#fC').onchange=()=>$('#fA').innerHTML=areaOpts($('#fC').value);
  $('#fReset').onclick=()=>{S.filter={campus:S.me.campus,area:'',mode:'Semua'};closeModal();renderHome()};
  $('#fApply').onclick=()=>{S.filter={campus:$('#fC').value,area:$('#fA').value,mode:m};closeModal();renderHome()};
};

/* ---------- PBI-06 · Search kata kunci + chip kategori ---------- */
let sTok=0,sT,sPage=0,sSeen=new Set(),SOPT={sort:'baru',min:0,max:0};
function renderSearch(){const c=campusOf(S.filter.campus);$('#sSort').value=SOPT.sort;paintPrice();
  $('#sCamp').textContent=`Mencari di ${c.s} · ${c.loc}`+(S.filter.campus!==S.me.campus?' (dari filter beranda)':'');
  $('#sCats').innerHTML=['Semua',...CATS].map(k=>`<button class="chip ${S.cat===k?'on':''}" data-k="${esc(k)}">${esc(k)}</button>`).join('');
  $('#sQ').value=S.q;runSearch();}
const sArgs=page=>({campus:S.filter.campus,cat:S.cat,q:S.q,...SOPT,page});
async function runSearch(){const g=$('#sGrid');g.innerHTML=skel(4);$('#sMore').innerHTML='';const tok=++sTok;sPage=0;
  let list;try{list=await fetchItems(sArgs(0))}catch(e){if(tok===sTok)g.innerHTML=`<div class="empty">${esc(errMsg(e))}</div>`;return}
  if(tok!==sTok)return;sSeen=new Set(list.map(i=>i.id));
  const syn=searchTerms(S.q).filter(w=>w!==S.q.toLowerCase().trim()&&!S.q.toLowerCase().includes(w)).slice(0,4);
  g.innerHTML=list.length?`<div class="empty" style="padding:0;text-align:left;font-size:12px">${list.more?'Lebih dari '+list.length:list.length} barang ditemukan${syn.length?` · termasuk “${syn.map(esc).join('”, “')}”`:''}</div>`+list.map(cardHTML).join('')
    :`<div class="empty">Tidak ada barang${S.q?` untuk “${esc(S.q)}”`:''}${S.cat!=='Semua'?` di kategori ${esc(S.cat)}`:''}${SOPT.min||SOPT.max?' di rentang harga itu':''}.<br>Coba kata kunci lain.</div>`;
  moreBtn('#sMore',list.more,loadMoreSearch)}
async function loadMoreSearch(){const tok=sTok;let list;
  try{list=await fetchItems(sArgs(++sPage))}catch(e){toast(errMsg(e));moreBtn('#sMore',true,loadMoreSearch);return}
  if(tok!==sTok)return;const fresh=list.filter(i=>!sSeen.has(i.id));fresh.forEach(i=>sSeen.add(i.id));
  $('#sGrid').insertAdjacentHTML('beforeend',fresh.map(cardHTML).join(''));moreBtn('#sMore',list.more,loadMoreSearch)}
function paintPrice(){const b=$('#sPrice');const on=SOPT.min||SOPT.max;b.classList.toggle('on',!!on);
  b.textContent=on?(SOPT.min&&SOPT.max?`${rp(SOPT.min)}–${rp(SOPT.max)}`:SOPT.min?`≥ ${rp(SOPT.min)}`:`≤ ${rp(SOPT.max)}`):'Harga'}
$('#sSort').onchange=()=>{SOPT.sort=$('#sSort').value;runSearch()};
$('#sPrice').onclick=()=>{const num=v=>+String(v).replace(/\D/g,'')||0;
  modal(`<h2>Rentang harga</h2><p class="muted">Hanya untuk barang mode Sell. Kosongkan untuk tanpa batas.</p>
   <div class="row2"><input class="field" id="prMin" inputmode="numeric" placeholder="Min (Rp)" value="${SOPT.min?SOPT.min.toLocaleString('id-ID'):''}"><input class="field" id="prMax" inputmode="numeric" placeholder="Maks (Rp)" value="${SOPT.max?SOPT.max.toLocaleString('id-ID'):''}"></div>
   <div class="chips" id="prQ" style="padding:10px 0 0">${[[0,50000],[0,100000],[100000,300000],[300000,0]].map(([a,b])=>`<button type="button" class="chip" data-a="${a}" data-b="${b}">${a&&b?rp(a)+'–'+rp(b):a?'≥ '+rp(a):'≤ '+rp(b)}</button>`).join('')}</div>
   <div class="err" id="prE"></div><div class="row2" style="margin-top:12px"><button class="btn ghost" id="prClr">Hapus</button><button class="btn" id="prOk">Terapkan</button></div>`);
  ['#prMin','#prMax'].forEach(s=>$(s).oninput=e=>{const n=num(e.target.value);e.target.value=n?n.toLocaleString('id-ID'):''});
  $('#prQ').onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;$('#prMin').value=+b.dataset.a?(+b.dataset.a).toLocaleString('id-ID'):'';$('#prMax').value=+b.dataset.b?(+b.dataset.b).toLocaleString('id-ID'):''};
  $('#prClr').onclick=()=>{SOPT.min=SOPT.max=0;closeModal();paintPrice();runSearch()};
  $('#prOk').onclick=()=>{const a=num($('#prMin').value),b=num($('#prMax').value);
    if(a&&b&&a>b){$('#prE').textContent='Harga minimum lebih besar dari maksimum.';return}
    SOPT.min=a;SOPT.max=b;closeModal();paintPrice();runSearch()}};
$('#sQ').addEventListener('input',()=>{S.q=$('#sQ').value.trim();clearTimeout(sT);sT=setTimeout(runSearch,300)});
$('#sF').onsubmit=e=>{e.preventDefault();clearTimeout(sT);S.q=$('#sQ').value.trim();$('#sQ').blur();runSearch()};
$('#sCats').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;S.cat=b.dataset.k;
  document.querySelectorAll('#sCats .chip').forEach(x=>x.classList.toggle('on',x===b));runSearch()};


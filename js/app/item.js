/* ReUse · Detail barang, tandai selesai, sundul. Semua file js/app/*.js berbagi satu ruang lingkup global (classic script), dimuat berurutan di index.html. */
/* ---------- PBI-04 · Detail ---------- */
async function renderDetail(id){const el=$('#detail');
  let i=S.cache[id];
  if(!i){el.innerHTML=`<div class="body"><div class="skel" style="aspect-ratio:1"></div></div>`;
    const {data}=await sb.from('items').select(ITEM_SEL).eq('id',id).maybeSingle();
    if(!data){toast('Barang tidak ditemukan');go('home');return}i=cacheIt(mapItem(data));}
  const c=campusOf(i.campus);
  el.innerHTML=`<div class="gal"><div class="track" id="trk">${i.img.map(s=>`<img src="${esc(s)}" alt="">`).join('')}</div>
   <div class="tb"><button id="dBack" aria-label="Kembali">${svg('left')}</button><span class="tbr">${!i.mine&&!i.sample?`<button id="dFav" aria-label="Simpan ke favorit" aria-pressed="false">${svg('heart')}</button><button id="dFlag" aria-label="Laporkan barang">${svg('flag')}</button>`:''}<button id="dShare" aria-label="Bagikan barang">${svg('share')}</button></span></div>
   <span class="cnt" id="cnt">1/${i.img.length}</span></div>
  <div class="dbody">
   ${i.mine&&i.pay!=='approved'?`<div class="paybar ${i.pay}" id="dPayBar">${svg('qr')}<span><b>${i.pay==='rejected'?'Pembayaran ditolak':'Belum tampil ke pembeli'}</b><br>${i.pay==='rejected'?'Kirim ulang bukti bayar.':'Menunggu pembayaran biaya posting '+rp(FEE)+'.'}</span></div>`:''}
   ${i.status==='done'?`<div class="donebar">${svg('check')}<span><b>Barang sudah selesai</b><br>Sudah berpindah tangan${i.doneAt?' '+ago(i.doneAt)+' lalu':''}.</span></div>`:''}
   <div class="dtags"><span class="mtag m-${i.m}">${i.m}</span><span>${esc(i.k)}</span><span>${esc(i.c)}</span>${i.area?`<span>Area ${esc(i.area)}</span>`:''}${i.sample?'<span>Contoh</span>':''}</div>
   <h1>${esc(i.t)}</h1>
   <div class="dpr">${i.m==='Sell'?rp(i.p):i.m==='Swap'?'Tukar barang':'Gratis'}</div>
   ${i.m==='Swap'?`<div style="font-size:13px;color:var(--mut);margin-top:2px">Ingin ditukar dengan: <b style="color:var(--swap)">${esc(i.w)}</b></div>`:''}
   <div style="font-size:11.5px;color:var(--mut);margin-top:6px">Diposting ${ago(i.ts)} lalu${i.edited?' · diedit '+ago(i.edited)+' lalu':''}<span id="dFavN"></span></div>
   <div class="box"><div class="seller"><div class="av">${esc(i.by[0])}</div><div style="flex:1"><b>${esc(i.by)}${i.mine?' (kamu)':''} ${i.sv||i.sample?`<span class="vb">${VB}</span>`:''}</b><small>${c.s}</small></div><button class="rate" id="dRate" data-seller="${i.owner}" data-name="${esc(i.by)}" ${i.sample?'hidden':''}></button></div>
    ${i.sv||i.sample?`<div class="verif">${VB}<span><b>Mahasiswa terverifikasi</b><br>Pemilik email kampus @${esc(c.dom)} sudah membuktikan lewat link yang dikirim ke emailnya.</span></div>`
      :`<div class="verif warn">${svg('mail')}<span><b>Email belum diverifikasi</b><br>Akun ini belum membuktikan kepemilikan email kampusnya. Lebih berhati-hati saat COD.</span></div>`}</div>
   <div class="box"><h3>Titik COD</h3><a class="codrow" href="${mapsUrl(codName(i),c)}" target="_blank" rel="noopener"><div class="ic">${svg('pin')}</div><div><b>${esc(codName(i))}</b><span>${esc(c.n)} · ${esc(c.loc)}</span></div><span class="maplink">${svg('map')}Peta</span></a></div>
   ${i.d?`<div class="box"><h3>Deskripsi</h3><p>${esc(i.d)}</p></div>`:''}
  </div>
  <div class="dfoot">${i.sample?`<button class="btn" disabled>Barang contoh · tidak bisa chat</button>`
    :i.mine&&i.pay!=='approved'?`<button class="btn ghost sq" id="dDel" aria-label="Hapus barang">${svg('trash')}</button><button class="btn ghost sq" id="dEdit" aria-label="Edit barang">${svg('edit')}</button><button class="btn" id="dPay">${svg('qr')}${i.pay==='rejected'?'Kirim ulang bukti':'Bayar / lihat status'}</button>`
    :i.mine?`<button class="btn ghost sq" id="dDel" aria-label="Hapus barang">${svg('trash')}</button>${i.status==='done'?'':`<button class="btn ghost sq" id="dEdit" aria-label="Edit barang">${svg('edit')}</button>`}`+(i.status==='done'
        ?`<button class="btn ghost" id="dReopen">Tersedia lagi</button><button class="btn" data-tab="profile">${svg('chart')}Lihat dampak</button>`
        :`<button class="btn ghost sundul ${boosted(i)?'on':''}" id="dSundul">${svg('up')}${boosted(i)?'Disundul · '+leftTxt(i.bumpUntil-Date.now()):'Sundul'}</button><button class="btn" id="dDone">${svg('check')}Tandai selesai</button>`)
    :i.status==='done'&&i.takenBy===S.uid?`<button class="btn" id="dReview">${svg('star')}Beri rating penjual</button>`
    :i.status==='done'?`<button class="btn" disabled>Barang sudah selesai</button>`
    :BLOCKED.has(i.owner)?`<button class="btn ghost" id="dUnblock">${svg('shield')}Kamu memblokir ${esc(i.by)} · Buka blokir</button>`
    :`${S.admin?`<button class="btn ghost sq" id="dDel" aria-label="Hapus barang (admin)">${svg('trash')}</button>`:''}<button class="btn" id="dChat">${svg('chat')}Chat pemilik</button>`}</div>`;
  $('#dBack').onclick=()=>go(prev.s,prev.o);
  if($('#dChat'))$('#dChat').onclick=()=>gate()&&openChatFor(i);
  if($('#dDone'))$('#dDone').onclick=()=>gate()&&markDone(i);
  if($('#dPay'))$('#dPay').onclick=()=>gate()&&go('pay',{id:i.id});
  if($('#dReopen'))$('#dReopen').onclick=()=>gate()&&reopenItem(i);
  if($('#dSundul'))$('#dSundul').onclick=()=>gate()&&sundul(i);
  if($('#dEdit'))$('#dEdit').onclick=()=>go('post',{edit:i.id});
  if($('#dUnblock'))$('#dUnblock').onclick=()=>unblockUser(i.owner,i.by,()=>renderDetail(i.id));
  if($('#dFlag'))$('#dFlag').onclick=()=>gate()&&reportModal({target:i.owner,name:i.by,item:i.id,title:i.t});
  if(!i.sample)favState(i);
  if($('#dDel'))$('#dDel').onclick=()=>{modal(`<h2>Hapus barang ini?</h2><p>“${esc(i.t)}” akan hilang dari beranda semua orang, termasuk chat terkait.${i.mine?'':' Kamu menghapus sebagai <b>admin</b>.'}</p><div class="row2"><button class="btn ghost" data-close>Batal</button><button class="btn" id="delOk" style="background:#B3261E">Hapus</button></div>`);
    $('#delOk').onclick=async()=>{$('#delOk').disabled=true;const {error}=await sb.from('items').delete().eq('id',i.id);
      if(error){toast(errMsg(error));$('#delOk').disabled=false;return}
      const paths=i.mine?i.img.map(pathFromUrl).filter(Boolean):[];if(paths.length)sb.storage.from(BUCKET).remove(paths);
      delete S.cache[i.id];closeModal();toast('Barang dihapus');go('home')}};
  $('#dShare').onclick=async()=>{const url=location.origin+'/';const text=`${i.t} · ${i.m==='Sell'?rp(i.p):i.m==='Swap'?'Tukar':'Gratis'} di ReUse (${c.s})`;
    try{if(navigator.share){await navigator.share({title:i.t,text,url});return}await navigator.clipboard.writeText(text+' '+url);toast('Info barang disalin')}catch(_){}};
  if(!i.sample)loadRateBtn($('#dRate'),i.owner);
  if($('#dReview'))myReview(i.id).then(r=>{const b=$('#dReview');if(!b)return;if(r)b.innerHTML=svg('star')+'Ubah rating ('+r.stars+'★)';b.onclick=()=>gate()&&rateModal({id:i.id,t:i.t,owner:i.owner,by:i.by},r)});
  const trk=$('#trk');trk.onscroll=()=>{$('#cnt').textContent=(Math.round(trk.scrollLeft/trk.clientWidth)+1)+'/'+i.img.length};}

/* ---------- PBI-10 · Tandai selesai + ringkasan dampak ---------- */
async function markDone(i){
  modal(`<h2>Tandai selesai</h2><p>Memuat siapa saja yang chat soal barang ini…</p>`);
  const {data:cvs}=await sb.from('conversations').select('buyer_id, buyer:profiles!conversations_buyer_id_fkey(name)').eq('item_id',i.id);
  const opts=(cvs||[]).map(c=>`<label><input type="radio" name="taker" value="${c.buyer_id}"><span><b style="font-weight:500">${esc(c.buyer?.name||'Mahasiswa')}</b><span>Pernah chat soal barang ini</span></span></label>`).join('');
  modal(`<div class="mi" data-ic="check"></div><h2>“${esc(i.t)}” sudah ${i.m==='Sell'?'terjual':i.m==='Swap'?'ditukar':'diberikan'}?</h2>
   <p>Barang akan hilang dari beranda dan pencarian. Pilih siapa yang mendapatkannya.</p>
   <div class="cods" id="takers">${opts}<label><input type="radio" name="taker" value="" ${opts?'':'checked'}><span><b style="font-weight:500">Orang lain / tidak dicatat</b><span>Di luar chat ReUse</span></span></label></div>
   <div class="err" id="doneE"></div>
   <div class="row2"><button class="btn ghost" data-close>Batal</button><button class="btn" id="doneOk">Selesai</button></div>`);
  $('#doneOk').onclick=async()=>{const v=document.querySelector('input[name=taker]:checked');
    if(!v){$('#doneE').textContent='Pilih salah satu dulu.';return}
    $('#doneOk').disabled=true;
    const {data,error}=await sb.from('items').update({status:'done',taken_by:v.value||null}).eq('id',i.id).select(ITEM_SEL).single();
    if(error){$('#doneE').textContent=errMsg(error);$('#doneOk').disabled=false;return}
    cacheIt(mapItem(data));showImpact(true);renderDetail(i.id);};
}
async function reopenItem(i){
  const {data,error}=await sb.from('items').update({status:'available'}).eq('id',i.id).select(ITEM_SEL).single();
  if(error){toast(errMsg(error));return}cacheIt(mapItem(data));toast('Barang tampil lagi di beranda');renderDetail(i.id);}
async function myImpact(){
  const [{data:mine},{count:got},{count:deals}]=await Promise.all([
    sb.from('items').select(ITEM_SEL).eq('owner',S.uid).order('created_at',{ascending:false}),
    sb.from('items').select('id',{count:'exact',head:true}).eq('taken_by',S.uid),
    sb.from('deals').select('id',{count:'exact',head:true}).eq('status','accepted')]);
  const items=(mine||[]).map(mapItem).map(cacheIt),done=items.filter(x=>x.status==='done');
  return {items,posted:items.length,done:done.length,got:got||0,deals:deals||0,
    earned:done.filter(x=>x.m==='Sell').reduce((a,x)=>a+(x.p||0),0),
    donated:done.filter(x=>x.m==='Donate').length,swapped:done.filter(x=>x.m==='Swap').length};
}
const impactText=d=>[d.done?`<b>${d.done}</b> barang dapat pemilik baru, tidak berakhir di tempat sampah`:'',
  d.earned?`<b>${rp(d.earned)}</b> uang tambahan dari barang yang terjual`:'',
  d.donated?`<b>${d.donated}</b> barang didonasikan ke sesama mahasiswa`:'',
  d.swapped?`<b>${d.swapped}</b> barang ditukar dengan yang lebih kamu butuhkan`:'',
  d.got?`<b>${d.got}</b> barang bekas kamu pakai lagi`:''].filter(Boolean);
async function showImpact(fresh){const d=await myImpact();const lines=impactText(d);
  modal(`<div class="mi" data-ic="${fresh?'gift':'chart'}"></div><h2>${fresh?`Barang ke-${d.done} yang kamu selamatkan!`:'Dampakmu di ReUse'}</h2>
   <div class="impact">${lines.length?lines.map(l=>`<div>${svg('check')}<span>${l}</span></div>`).join(''):'<p>Belum ada barang yang selesai.</p>'}</div>
   <button class="btn" data-close>Mantap</button>`);}

/* ---------- Sundul · naik ke urutan teratas beranda kampus 24 jam ---------- */
async function sundul(i){
  sb.from('sundul_clicks').insert({item_id:i.id,user_id:S.uid}).then(()=>{});
  if(boosted(i)){modal(`<div class="mi" data-ic="up"></div><h2>Barangmu sedang disundul</h2>
     <p>“${esc(i.t)}” tampil paling atas di beranda ${esc(campusOf(i.campus).s)} dengan lencana <b>Disundul</b> sampai <b>${fmtMeet(i.bumpUntil)}</b> (sisa ${leftTxt(i.bumpUntil-Date.now())}).</p>
     <p class="muted">Setelah masa itu habis kamu bisa menyundul lagi.</p><button class="btn" data-close>Oke</button>`);return}
  await loadSettings();
  const last=SFEE>0?await lastPayment(i.id,'sundul'):null;
  if(last&&last.status==='pending'){go('pay',{id:i.id,kind:'sundul'});return}
  modal(`<div class="mi" data-ic="up"></div><h2>Sundul barang ini?</h2>
   <div class="impact"><div>${svg('up')}<span>Naik ke <b>urutan paling atas</b> beranda ${esc(campusOf(i.campus).s)}</span></div>
    <div>${svg('clock')}<span>Berlaku <b>24 jam</b>, lalu kembali ke urutan biasa</span></div>
    <div>${svg('star')}<span>Diberi lencana <b>Disundul</b> supaya lebih dilirik</span></div></div>
   <div class="row2"><button class="btn ghost" data-close>Nanti</button><button class="btn" id="sdOk">${SFEE>0?'Bayar '+rp(SFEE):'Sundul sekarang'}</button></div>`);
  $('#sdOk').onclick=async()=>{if(SFEE>0){closeModal();go('pay',{id:i.id,kind:'sundul'});return}
    $('#sdOk').disabled=true;const {data,error}=await sb.rpc('sundul_free',{p_item:i.id});
    if(error){toast(errMsg(error));$('#sdOk').disabled=false;return}
    delete S.cache[i.id];closeModal();toast('Barangmu sudah disundul ke atas selama 24 jam');renderDetail(i.id)};}


/* ---------- Favorit & peta COD ---------- */
const mapsUrl=(place,c)=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(`${place}, ${c.n}${c.loc?', '+c.loc:''}`);
async function favState(i){
  if(i.mine){const {data:n}=await sb.rpc('fav_count',{p_item:i.id});const el=$('#dFavN');if(el&&n)el.textContent=` · disimpan ${n} orang`;return}
  const b=$('#dFav');if(!b)return;
  const {data}=await sb.from('favorites').select('item_id').eq('item_id',i.id).maybeSingle();
  const paint=on=>{b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',on?'Hapus dari favorit':'Simpan ke favorit')};paint(!!data);
  b.onclick=async()=>{const on=b.classList.contains('on');paint(!on);
    const {error}=on?await sb.from('favorites').delete().eq('item_id',i.id):await sb.from('favorites').insert({user_id:S.uid,item_id:i.id});
    if(error&&error.code!=='23505'){paint(on);toast(errMsg(error));return}
    toast(on?'Dihapus dari favorit':'Disimpan ke favorit. Lihat di Profil.')}}

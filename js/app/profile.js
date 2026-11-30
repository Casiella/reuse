/* ReUse · Profil & komplain. Semua file js/app/*.js berbagi satu ruang lingkup global (classic script), dimuat berurutan di index.html. */
/* ---------- Profil ---------- */
async function renderProfile(){const c=myCampus(),v=!!ACCT?.verified;$('#pfAv').textContent=S.me.name[0];$('#pfN').innerHTML=esc(S.me.name)+(v?` <span class="vb">${VB}</span>`:'');
  $('#pfE').textContent=S.email;
  $('#pfV').innerHTML=v?VB+`<span><b>Email kampus terverifikasi</b><br>Lencana ini tampil di setiap barang yang kamu posting.</span>`
    :svg('mail')+`<span><b>Email belum diverifikasi</b><br>Barangmu tampil tanpa lencana terverifikasi.</span>`;
  $('#pfV').classList.toggle('warn',!v);
  $('#pfC').textContent=c.s;$('#adminBtn').hidden=!S.admin;paintAcctBars();
  paintNotif();  $('#blkCount').textContent=BLOCKED.size;$('#blkCount').hidden=!BLOCKED.size;
  $('#pfStats').innerHTML=skel(3);$('#pfItems').innerHTML='';
  const [d,rt,todo,reps,favs]=await Promise.all([myImpact(),sellerRating(S.uid),toRate(),myReports(),myFavs()]);if(cur!=='profile')return;
  $('#pfFavs').hidden=!favs.length;
  $('#pfFavs').innerHTML=favs.length?`<h3>Favorit</h3>`+favs.map(x=>`<button class="myi" data-id="${x.id}"><img src="${esc(x.img[0])}" alt=""><span><b>${esc(x.t)}</b><small>${priceTxt(x)} · ${esc(x.by)}</small></span><em class="${x.status==='done'?'done':''}">${x.status==='done'?'Selesai':'Tersedia'}</em></button>`).join(''):'';
  $('#pfReports').hidden=!reps.length;
  $('#pfReports').innerHTML=reps.length?`<h3>Komplain & bantuan</h3>`+reps.map(r=>`<div class="rep"><div class="rh"><b>${r.reason==='Bantuan'?'Pertanyaan ke admin':esc(r.reason)}</b><em class="rst ${r.status}">${RSTAT[r.status]}</em></div>
    <small>${r.reason==='Bantuan'?esc((r.detail||'').slice(0,80)):'Terhadap '+esc(r.tg?.name||'pengguna')}${r.item_title?' · '+esc(r.item_title):''} · ${ago(Date.parse(r.created_at))} lalu${r.photos?.length?' · '+r.photos.length+' foto bukti':''}${r.include_chat?' · isi chat dilampirkan':''}</small>
    ${r.admin_note?`<p class="anote">${svg('shield')}<span><b>Admin:</b> ${esc(r.admin_note)}</span></p>`:''}</div>`).join(''):'';
  $('#pfRate').innerHTML=rt&&rt.total?`${starRow(rt.avg_stars)}<b>${fmtStar(rt.avg_stars)}</b><span>dari ${rt.total} ulasan pembeli</span>${svg('right')}`:`${starRow(0)}<span>Belum ada rating sebagai penjual</span>`;
  $('#pfRate').onclick=()=>rt&&rt.total&&reviewsModal(S.uid,S.me.name);
  $('#pfTodo').hidden=!todo.length;
  $('#pfTodo').innerHTML=todo.length?`<h3>Beri rating</h3>`+todo.map(x=>`<div class="myi"><img src="${esc(x.photos?.[0]||'')}" alt=""><span><b>${esc(x.title)}</b><small>dari ${esc(x.profiles?.name||'penjual')}</small></span><button class="btn sm" data-rate="${x.id}">${svg('star')}Nilai</button></div>`).join(''):'';
  $('#pfTodo').onclick=e=>{const b=e.target.closest('[data-rate]');if(!b)return;const x=todo.find(t=>t.id===b.dataset.rate);rateModal({id:x.id,t:x.title,owner:x.owner,by:x.profiles?.name},null)};
  $('#pfStats').innerHTML=[['Diposting',d.posted],['Selesai',d.done],['Didapat',d.got],['COD disepakati',d.deals]].map(([l,n])=>`<div><b>${n}</b><small>${l}</small></div>`).join('');
  const lines=impactText(d);
  $('#pfImpact').innerHTML=lines.length?lines.map(l=>`<div>${svg('check')}<span>${l}</span></div>`).join(''):'<p>Belum ada barang yang selesai. Tandai barangmu “selesai” setelah berpindah tangan untuk melihat dampaknya di sini.</p>';
  $('#pfItems').innerHTML=d.items.length?d.items.map(x=>`<button class="myi" data-id="${x.id}"><img src="${esc(x.img[0])}" alt=""><span><b>${esc(x.t)}</b><small>${x.m} · ${ago(x.ts)} lalu</small></span><em class="${x.pay!=='approved'?'wait':x.status==='done'?'done':''}">${x.pay==='pending'?'Belum tampil':x.pay==='rejected'?'Bayar ditolak':x.status==='done'?'Selesai':boosted(x)?'Disundul':'Tersedia'}</em></button>`).join('')
    :'<p class="muted">Belum ada barang. Posting lewat tombol +.</p>';}
['#pfItems','#pfFavs'].forEach(s=>$(s).onclick=e=>{const b=e.target.closest('[data-id]');if(b)openDetail(b.dataset.id)});
async function myFavs(){const {data}=await sb.from('favorites').select('item_id, items('+ITEM_SEL+')').order('created_at',{ascending:false}).limit(50);
  return (data||[]).filter(f=>f.items).map(f=>cacheIt(mapItem(f.items)))}
$('#pwBtn').onclick=()=>newPasswordModal(false);
$('#helpBtn').onclick=()=>helpModal();
$('#blkBtn').onclick=async()=>{const {data}=await sb.from('blocks').select('blocked, p:profiles!blocks_blocked_fkey(name), created_at').order('created_at',{ascending:false});
  const L=data||[];
  modal(`<h2>Pengguna diblokir</h2>${L.length?`<div class="menu" id="blkL">${L.map(b=>`<div class="blkrow"><span><b>${esc(b.p?.name||'Pengguna')}</b><small>diblokir ${ago(Date.parse(b.created_at))} lalu</small></span><button class="btn sm ghost" data-unb="${b.blocked}" data-n="${esc(b.p?.name||'')}">Buka blokir</button></div>`).join('')}</div>`
    :'<p class="muted">Belum ada pengguna yang kamu blokir. Blokir lewat menu di pojok kanan atas chat.</p>'}<button class="btn ghost" data-close>Tutup</button>`);
  if($('#blkL'))$('#blkL').onclick=e=>{const b=e.target.closest('[data-unb]');if(b)unblockUser(b.dataset.unb,b.dataset.n,()=>{b.closest('.blkrow').remove();renderProfile()})}};
$('#adminBtn').onclick=()=>{if(PEND_PAY>0)admTab='bayar';else if(PEND_REP>0)admTab='komplain';go('admin')};
let PEND=0;
let PEND_PAY=0,PEND_REP=0;
async function refreshPending(){if(!S.admin)return;const {data}=await sb.rpc('admin_pay_stats');PEND_PAY=data?.pending||0;PEND_REP=data?.reports_open||0;PEND=PEND_PAY+PEND_REP;
  $('#pfDot').hidden=!PEND;$('#admCount').textContent=[PEND_PAY&&PEND_PAY+' bayar',PEND_REP&&PEND_REP+' komplain'].filter(Boolean).join(' · ');$('#admCount').hidden=!PEND}
$('#editName').onclick=()=>{modal(`<h2>Ubah nama</h2><p>Nama ini tampil di barang dan chat kamu.</p><input class="field" id="enI" maxlength="40" value="${esc(S.me.name)}"><div class="err" id="enE"></div><div class="row2"><button class="btn ghost" data-close>Batal</button><button class="btn" id="enOk">Simpan</button></div>`);
  $('#enOk').onclick=async()=>{const v=$('#enI').value.trim();if(v.length<2){$('#enE').textContent='Nama minimal 2 huruf.';return}
    $('#enOk').disabled=true;const {data,error}=await sb.from('profiles').update({name:v}).eq('id',S.uid).select(PROF_COLS).single();
    if(error){$('#enE').textContent=errMsg(error);$('#enOk').disabled=false;return}
    S.me=data;S.cache={};closeModal();toast('Nama disimpan');renderProfile()}};

/* ---------- Komplain ---------- */
const REASONS=['Penipuan','Barang tidak sesuai','Tidak datang saat COD','Kata-kata kasar','Konten tidak pantas','Lainnya'];
const RSTAT={open:'Terkirim',process:'Sedang diproses',resolved:'Selesai',rejected:'Ditolak'};
const REP_SEL='*, rp:profiles!reports_reporter_fkey(name), tg:profiles!reports_target_fkey(name)';
async function myReports(){const {data}=await sb.from('reports').select(REP_SEL).eq('reporter',S.uid).order('created_at',{ascending:false}).limit(20);return data||[]}
function reportModal({target,name,item,title,conv}){let why='';const pics=[];
  modal(`<div class="mi" data-ic="flag"></div><h2>Komplain</h2><p>Laporkan <b>${esc(name)}</b>${title?` terkait “${esc(title)}”`:''}. Hanya admin yang bisa membaca komplain ini, ${esc(name)} tidak diberi tahu siapa pelapornya.</p>
   <span class="lbl">Masalahnya apa?</span><div class="rsn" id="rsn">${REASONS.map(r=>`<button type="button" data-r="${esc(r)}">${esc(r)}</button>`).join('')}</div>
   <label class="lbl" for="rpD">Ceritakan singkat <small>(opsional)</small></label><textarea class="field" id="rpD" rows="3" maxlength="1000" placeholder="Mis. barang yang datang beda dengan foto, penjual tidak datang di titik COD…"></textarea>
   <span class="lbl">Foto bukti <small>(opsional, maks. 3, mis. screenshot atau foto barang)</small></span>
   <div class="rpics" id="rpPics"></div><input type="file" id="rpI" accept="image/*" multiple hidden>
   ${conv?`<label class="cfchk" style="margin-top:10px"><input type="checkbox" id="rpChat" checked> <span><b>Lampirkan isi chat ini</b><br><small>60 pesan terakhir disalin otomatis oleh server (tidak bisa diubah) supaya admin bisa memeriksanya.</small></span></label>`:''}
   <div class="err" id="rpE"></div><div class="row2"><button class="btn ghost" data-close>Batal</button><button class="btn" id="rpOk">Kirim komplain</button></div>`);
  const drawPics=()=>{$('#rpPics').innerHTML=pics.map((p,k)=>`<div class="ph"><img src="${p.url}" alt=""><button type="button" class="x" data-rmp="${k}">${svg('x')}</button></div>`).join('')+(pics.length<3?`<button type="button" class="addph" id="rpAdd">${svg('camera')}Tambah</button>`:'')};drawPics();
  $('#rpPics').onclick=e=>{const x=e.target.closest('[data-rmp]');if(x){pics.splice(+x.dataset.rmp,1);drawPics();return}if(e.target.closest('#rpAdd'))$('#rpI').click()};
  $('#rpI').onchange=async e=>{for(const f of [...e.target.files].slice(0,3-pics.length)){if(!f.type.startsWith('image/')||f.size>10*1024*1024)continue;try{pics.push(await shrinkTo(f,1280))}catch(_){}}e.target.value='';drawPics()};
  $('#rsn').onclick=e=>{const b=e.target.closest('[data-r]');if(!b)return;why=b.dataset.r;$('#rsn').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));$('#rpE').textContent=''};
  $('#rpOk').onclick=async()=>{if(!why){$('#rpE').textContent='Pilih salah satu masalah dulu.';return}
    $('#rpOk').disabled=true;const paths=[];
    for(const [k,p] of pics.entries()){$('#rpOk').textContent=`Mengunggah bukti ${k+1}/${pics.length}…`;const path=`${S.uid}/${Date.now()}-${k}.jpg`;
      const {error}=await sb.storage.from('report-evidence').upload(path,p.blob,{contentType:'image/jpeg'});if(error){$('#rpE').textContent=errMsg(error);$('#rpOk').disabled=false;$('#rpOk').textContent='Kirim komplain';return}paths.push(path)}
    $('#rpOk').textContent='Mengirim…';
    const {error}=await sb.from('reports').insert({reporter:S.uid,target,item_id:item||null,conversation_id:conv||null,reason:why,detail:$('#rpD').value.trim()||null,photos:paths,include_chat:!!$('#rpChat')?.checked});
    if(error){if(paths.length)sb.storage.from('report-evidence').remove(paths);$('#rpOk').textContent='Kirim komplain';$('#rpE').textContent=error.code==='23505'||/duplicate|reports_one_open/.test(error.message)?'Kamu sudah punya komplain aktif untuk ini. Lihat statusnya di Profil.':errMsg(error);$('#rpOk').disabled=false;return}
    closeModal();toast('Komplain terkirim. Admin akan menindaklanjuti, pantau statusnya di Profil.')}}


/* ReUse · Panel admin. Semua file js/app/*.js berbagi satu ruang lingkup global (classic script), dimuat berurutan di index.html. */
/* ---------- Panel admin ---------- */
let admTab='ringkas';
async function renderAdmin(){if(!S.admin){go('profile');return}
  document.querySelectorAll('#admTabs button').forEach(b=>b.classList.toggle('on',b.dataset.at===admTab));
  const B=$('#admBody');B.innerHTML=skel(4);
  try{({ringkas:admSummary,bayar:admPay,komplain:admReports,barang:admItems,pengguna:admUsers,sundul:admSundul,kampus:admCampus}[admTab])(B)}catch(e){B.innerHTML=`<div class="empty">${esc(errMsg(e))}</div>`}}
$('#admTabs').onclick=e=>{const b=e.target.closest('[data-at]');if(b){admTab=b.dataset.at;renderAdmin()}};
$('#admBack').onclick=()=>go('profile');
const tile=(n,l,s2)=>`<div class="tile"><b>${n}</b><small>${l}</small>${s2?`<em>${s2}</em>`:''}</div>`;
async function admSummary(B){const {data:st,error}=await sb.rpc('admin_stats');if(error)throw error;
  const bm=st.by_mode||{},tot=(bm.Sell||0)+(bm.Swap||0)+(bm.Donate||0)||1;
  B.innerHTML=`<div class="tiles">${tile(st.users,'Pengguna',`+${st.users_7d} dalam 7 hari`)}${tile(st.items_active,'Barang aktif')}${tile(st.items_done,'Barang selesai',st.value_done?rp(st.value_done)+' terjual':'')}
    ${tile(st.conversations,'Percakapan',`${st.messages} pesan`)}${tile(st.deals_accepted,'COD disepakati',`dari ${st.deals_total} ajakan`)}${tile(st.sundul_clicks,'Tombol Sundul',`${st.sundul_users} pengguna`)}</div><div id="admPend"></div>
   <h3 class="ah">Barang per mode</h3><div class="bars">${['Sell','Swap','Donate'].map(m=>`<div><span>${m}</span><i style="--w:${Math.round((bm[m]||0)/tot*100)}%" class="m-${m}"></i><b>${bm[m]||0}</b></div>`).join('')}</div>
   <h3 class="ah">Per kampus</h3><div class="atable"><div class="ar head"><span>Kampus</span><span>Pengguna</span><span>Barang</span></div>${(st.by_campus||[]).map(r=>`<div class="ar"><span>${esc(campusOf(r.campus).s)}</span><span>${r.users}</span><span>${r.items}</span></div>`).join('')}</div>
   <p class="muted">Isi chat tidak bisa dibaca admin. Yang terlihat hanya jumlahnya.</p>`;
  const {data:ps}=await sb.rpc('admin_pay_stats');if(ps&&ps.pending)$('#admPend').innerHTML=`<button class="pendbar" id="goPay">${svg('qr')}<span><b>${ps.pending} pembayaran menunggu verifikasi</b><br>Ketuk untuk memeriksa bukti bayar.</span></button>`;
  if($('#goPay'))$('#goPay').onclick=()=>{admTab='bayar';renderAdmin()};
  const req=REQUIRE_VERIFIED;
  B.insertAdjacentHTML('afterbegin',`<div class="secbox ${req?'':'warn'}"><label class="cfchk"><input type="checkbox" id="rqV" ${req?'checked':''}> <span><b>Wajib verifikasi email</b><br><small>${req?'Aktif: hanya akun yang sudah membuka link verifikasi di emailnya yang bisa posting, chat, COD, dan bayar.':'Nonaktif: akun belum terverifikasi tetap bisa bertransaksi (tanpa lencana hijau). Nyalakan <b>setelah</b> SMTP sendiri terpasang di Supabase, karena server email bawaan Supabase hanya mengirim ke anggota tim proyek.'}</small></span></label></div>`);
  $('#rqV').onchange=async e=>{const on=e.target.checked;
    if(on&&!confirm('Nyalakan wajib verifikasi? Pastikan SMTP sendiri sudah terpasang dan sudah dites mengirim link verifikasi. Kalau belum, pengguna baru tidak akan menerima email dan tidak bisa bertransaksi.')){e.target.checked=false;return}
    const {error}=await sb.from('settings').update({value:on}).eq('key','require_verified');
    if(error){toast(errMsg(error));e.target.checked=!on;return}REQUIRE_VERIFIED=on;toast(on?'Verifikasi email sekarang wajib':'Verifikasi email tidak wajib');renderAdmin()}}

async function admItems(B){const {data,error}=await sb.from('items').select(ITEM_SEL).order('created_at',{ascending:false}).limit(100);if(error)throw error;
  const items=data.map(mapItem).map(cacheIt);
  B.innerHTML=`<p class="muted">${items.length} barang terbaru dari semua kampus. Hapus barang yang melanggar aturan.</p>`+items.map(x=>`<div class="myi"><img src="${esc(x.img[0])}" alt="" data-id="${x.id}"><span data-id="${x.id}"><b>${esc(x.t)}</b><small>${esc(x.by)} · ${esc(campusOf(x.campus).s)} · ${x.m} · ${ago(x.ts)} lalu</small></span><em class="${x.pay!=='approved'?'wait':x.status==='done'?'done':''}">${x.pay==='pending'?'Belum bayar':x.pay==='rejected'?'Ditolak':x.status==='done'?'Selesai':'Aktif'}</em><button class="adel" data-del="${x.id}" aria-label="Hapus">${svg('trash')}</button></div>`).join('');
  B.onclick=async e=>{const o=e.target.closest('[data-id]');if(o&&!e.target.closest('[data-del]')){openDetail(o.dataset.id);return}
    const d=e.target.closest('[data-del]');if(!d)return;const x=S.cache[d.dataset.del];
    modal(`<h2>Hapus sebagai admin?</h2><p>“${esc(x.t)}” milik ${esc(x.by)} akan dihapus dari semua akun, termasuk chat terkait. Tindakan ini tidak bisa dibatalkan.</p><div class="row2"><button class="btn ghost" data-close>Batal</button><button class="btn" id="adOk" style="background:#B3261E">Hapus</button></div>`);
    $('#adOk').onclick=async()=>{$('#adOk').disabled=true;const {error}=await sb.from('items').delete().eq('id',x.id);
      if(error){toast(errMsg(error));$('#adOk').disabled=false;return}delete S.cache[x.id];closeModal();toast('Barang dihapus');renderAdmin()}};}
async function admPay(B){await loadSettings();
  const [{data:pend,error},{data:done},{data:st}]=await Promise.all([
    sb.from('payments').select('*, items(title,photos,campus), owner_p:profiles!payments_owner_fkey(name)').eq('status','pending').order('created_at',{ascending:true}),
    sb.from('payments').select('*, items(title), owner_p:profiles!payments_owner_fkey(name)').neq('status','pending').order('decided_at',{ascending:false}).limit(15),
    sb.rpc('admin_pay_stats')]);
  if(error)throw error;
  const urls={};await Promise.all((pend||[]).map(async p=>{const {data}=await sb.storage.from(PAY_BUCKET).createSignedUrl(p.proof_path,600);urls[p.id]=data?.signedUrl}));
  B.innerHTML=`<div class="tiles">${tile(st?.pending??0,'Menunggu verifikasi')}${tile(rp(st?.revenue??0),'Pemasukan asli',`${st?.approved??0} pembayaran · ${st?.sundul_paid??0} sundul`)}${st?.revenue_demo?tile(rp(st.revenue_demo),'Transaksi demo','tidak ada uang masuk'):''}</div>
   <h3 class="ah">Pengaturan QRIS</h3>
   <div class="cpc"><div class="qrset">${QRIS&&!QRIS_DEMO?`<img src="${esc(QRIS)}" alt="QRIS">`:`<div class="qrnone">${svg('qr')}<span>${QRIS_DEMO?'QRIS demo':'Belum ada QRIS'}</span></div>`}
    <div><div class="row2"><div><label class="lbl" for="stFee">Biaya posting (Rp)</label><input class="field" id="stFee" inputmode="numeric" value="${FEE_SET}"></div>
    <div><label class="lbl" for="stSFee">Biaya sundul (Rp)</label><input class="field" id="stSFee" inputmode="numeric" value="${SFEE_SET}"></div></div>
    <label class="lbl" for="stName">Nama di QRIS</label><input class="field" id="stName" maxlength="60" value="${esc(QRIS_NAME)}"></div></div>
    <label class="proof sm"><input type="file" accept="image/png,image/jpeg,image/webp" id="stQr" hidden><span id="stQrT">${svg('qr')}${QRIS?'Ganti gambar QRIS':'Upload gambar QRIS'}</span></label>
    <label class="cfchk autochk ${QRIS_DEMO?'':'off'}"><input type="checkbox" id="stAuto" ${PAY_AUTO?'checked':''} ${QRIS_DEMO?'':'disabled'}> <span><b>Konfirmasi otomatis (khusus QRIS demo)</b><br><small>${QRIS_DEMO?'Pembayaran langsung disetujui saat pengguna menekan “Saya sudah bayar”, tanpa bukti. Hanya untuk demo: tidak ada uang yang benar-benar masuk dan dicatat sebagai “Transaksi demo”.':'Nonaktif karena QRIS asli terpasang. Dengan uang sungguhan, setiap bukti bayar wajib diverifikasi admin supaya tidak bisa dicurangi.'}</small></span></label>
    ${QRIS_DEMO?`<div class="demotag">QRIS demo sedang aktif (tidak menerima uang). Upload QRIS asli untuk menerima pembayaran sungguhan.</div>`:''}<p class="muted">${QRIS_PAYLOAD?'Nominal otomatis aktif: pembeli tidak perlu mengetik nominal.':QRIS?'QRIS ini belum terbaca, jadi penjual harus mengetik nominal. Upload ulang gambar yang lebih jelas.':''} Isi 0 untuk menggratiskan posting atau sundul. Barang yang diposting admin selalu langsung tampil.</p>
    <div class="err" id="stE"></div><button class="btn" id="stSave">Simpan pengaturan</button></div>
   <h3 class="ah">Menunggu verifikasi (${(pend||[]).length})</h3>`+
   ((pend||[]).length?pend.map(p=>`<div class="payrow" data-pid="${p.id}" data-kind="${p.kind||'post'}">
     <a href="${esc(urls[p.id]||'#')}" target="_blank" rel="noopener" class="proofimg">${urls[p.id]?`<img src="${esc(urls[p.id])}" alt="Bukti bayar">`:'Bukti'}</a>
     <div class="pinfo"><b>${p.kind==='sundul'?'<em class="kind">Sundul</em>':'<em class="kind post">Posting</em>'}${esc(p.items?.title||'Barang dihapus')}</b><small>${esc(p.owner_p?.name||'Mahasiswa')} · ${esc(campusOf(p.items?.campus).s)} · ${ago(Date.parse(p.created_at))} lalu</small>
      <div class="amt sm">${rp(p.amount)}</div>
      <div class="da"><button class="btn ghost" data-pdec="rejected">Tolak</button><button class="btn" data-pdec="approved">Setujui</button></div></div></div>`).join('')
    :`<p class="muted">${PAY_AUTO?'Konfirmasi otomatis aktif, jadi tidak ada yang perlu diverifikasi.':'Tidak ada pembayaran yang menunggu.'}</p>`)+
   `<h3 class="ah">Riwayat</h3><div class="atable">${(done||[]).map(p=>`<div class="ar"><span>${p.kind==='sundul'?'<em class="kind">Sundul</em>':''}${esc(p.items?.title||'Barang dihapus')}<small style="display:block;color:var(--mut)">${esc(p.owner_p?.name||'')}${p.note&&p.note!=='Otomatis'?' · '+esc(p.note):''}</small></span><span>${rp(p.amount)}</span><span><em class="pst ${p.status}">${p.status==='approved'?(p.note==='Otomatis'?'Otomatis':'Setuju'):'Tolak'}</em></span></div>`).join('')||'<div class="ar"><span>Belum ada</span></div>'}</div>`;
  let newQr=null;
  let newPayload=null;
  $('#stQr').onchange=async e=>{const f=e.target.files[0],E=$('#stE');if(!f)return;if(f.size>3*1024*1024){E.textContent='Maksimal 3 MB.';return}
    E.textContent='';$('#stQrT').textContent='Membaca QRIS…';
    try{await loadScript('js/vendor/jsqr.js');const code=await readQr(f);
      const bad=code?window.QRIS.check(code):'Kode QR tidak terbaca. Pakai gambar QRIS yang jelas dan tidak terpotong.';
      if(bad){E.textContent=bad;$('#stQrT').textContent='Upload ulang gambar QRIS';return}
      newQr=f;newPayload=code;const m=window.QRIS.merchant(code);if(m)$('#stName').value=m;
      $('#stQrT').textContent='QRIS terbaca: '+(m||f.name)+' · nominal akan otomatis'}catch(_){E.textContent='Gagal membaca gambar.'}};
  $('#stSave').onclick=async()=>{const fee=+$('#stFee').value.replace(/\D/g,''),sfee=+$('#stSFee').value.replace(/\D/g,''),name=$('#stName').value.trim()||'ReUse',E=$('#stE');
    if(!(fee>=0&&fee<=1000000&&sfee>=0&&sfee<=1000000)){E.textContent='Biaya tidak valid.';return}
    $('#stSave').disabled=true;let url=QRIS;
    if(newQr){const path=`qris-${Date.now()}.${(newQr.type.split('/')[1]||'png').replace('jpeg','jpg')}`;
      const up=await sb.storage.from('site').upload(path,newQr,{contentType:newQr.type});
      if(up.error){E.textContent=errMsg(up.error);$('#stSave').disabled=false;return}
      url=sb.storage.from('site').getPublicUrl(path).data.publicUrl}
    for(const [key,value] of [['post_fee',fee],['sundul_fee',sfee],...(QRIS_DEMO?[['pay_auto',$('#stAuto').checked]]:[]),['qris_name',name],['qris_url',url],...(newPayload?[['qris_payload',newPayload],['qris_demo',false]]:[])]){
      const {error}=await sb.from('settings').update({value}).eq('key',key);
      if(error){E.textContent=errMsg(error);$('#stSave').disabled=false;return}}
    toast('Pengaturan pembayaran disimpan');renderAdmin()};
  B.onclick=async e=>{const b=e.target.closest('[data-pdec]');if(!b)return;const row=b.closest('[data-pid]'),pid=row.dataset.pid,st=b.dataset.pdec,sd=row.dataset.kind==='sundul';
    const decide=async note=>{const {error}=await sb.from('payments').update({status:st,note:note||null}).eq('id',pid);
      if(error){toast(errMsg(error));return}closeModal();toast(st==='approved'?(sd?'Disetujui. Barang naik ke atas 24 jam.':'Disetujui. Barang sudah tampil.'):'Pembayaran ditolak');refreshPending();renderAdmin()};
    if(st==='approved'){b.disabled=true;decide(null);return}
    modal(`<h2>Tolak pembayaran?</h2><p>Penjual akan melihat alasan ini dan bisa mengirim ulang bukti.</p><input class="field" id="rjI" maxlength="200" value="Nominal atau bukti tidak sesuai"><div class="row2" style="margin-top:14px"><button class="btn ghost" data-close>Batal</button><button class="btn" id="rjOk" style="background:#B3261E">Tolak</button></div>`);
    $('#rjOk').onclick=()=>{$('#rjOk').disabled=true;decide($('#rjI').value.trim())}};}
async function admCampus(B){await loadCampuses();
  B.innerHTML=`<p class="muted">Daftar kampus, titik COD, dan area kos yang muncul di aplikasi. Kampus nonaktif tidak bisa dipilih pengguna baru.</p>
   <button class="btn" id="cpAdd" style="margin-bottom:12px">${svg('plus')}Tambah kampus</button>`+
   CAMPUS.map(c=>`<div class="cpc ${c.active===false?'off':''}"><div class="cph"><span class="ini">${esc(c.s)}</span><span><b>${esc(c.n)}</b><small>${esc(c.loc)} · @${esc(c.dom)}${c.active===false?' · nonaktif':''}</small></span><button class="btn ghost" data-cp="${esc(c.id)}">Ubah</button></div>
    <div class="cpl">${svg('pin')}<span>${c.cod.map(esc).join(' · ')}</span></div>
    ${c.area.length?`<div class="cpl">${svg('home')}<span>${c.area.map(esc).join(' · ')}</span></div>`:''}</div>`).join('');
  $('#cpAdd').onclick=()=>campusForm(null);
  B.onclick=e=>{const b=e.target.closest('[data-cp]');if(b)campusForm(CAMPUS.find(c=>c.id===b.dataset.cp))};}
function campusForm(c){const isNew=!c;c=c||{id:'',n:'',s:'',loc:'',dom:'',cod:[],area:[],active:true};
  modal(`<h2>${isNew?'Tambah kampus':'Ubah '+esc(c.s)}</h2>
   ${isNew?`<label class="lbl" for="cfId">Kode kampus <small>(huruf kecil, tidak bisa diubah)</small></label><input class="field" id="cfId" maxlength="20" placeholder="mis. unair">`:''}
   <label class="lbl" for="cfN">Nama lengkap</label><input class="field" id="cfN" maxlength="80" value="${esc(c.n)}" placeholder="Universitas Airlangga">
   <div class="row2"><div><label class="lbl" for="cfS">Singkatan</label><input class="field" id="cfS" maxlength="16" value="${esc(c.s)}" placeholder="Unair"></div>
    <div><label class="lbl" for="cfL">Lokasi</label><input class="field" id="cfL" maxlength="40" value="${esc(c.loc)}" placeholder="Surabaya"></div></div>
   <label class="lbl" for="cfD">Domain email</label><input class="field" id="cfD" maxlength="60" value="${esc(c.dom)}" placeholder="unair.ac.id">
   <label class="lbl" for="cfC">Titik COD <small>(satu per baris, maks. 8)</small></label><textarea class="field" id="cfC" rows="5">${esc(c.cod.join('\n'))}</textarea>
   <label class="lbl" for="cfA">Area kos <small>(satu per baris, boleh kosong)</small></label><textarea class="field" id="cfA" rows="4">${esc(c.area.join('\n'))}</textarea>
   <label class="cfchk"><input type="checkbox" id="cfOn" ${c.active!==false?'checked':''}> Aktif (bisa dipilih pengguna)</label>
   <p class="muted">Mengubah titik COD tidak mengubah barang yang sudah diposting.</p>
   <div class="err" id="cfE"></div>
   <div class="row2"><button class="btn ghost" data-close>Batal</button><button class="btn" id="cfOk">Simpan</button></div>`);
  $('#cfOk').onclick=async()=>{const lines=v=>[...new Set(v.split('\n').map(x=>x.trim()).filter(Boolean))];
    const row={name:$('#cfN').value.trim(),short:$('#cfS').value.trim(),loc:$('#cfL').value.trim(),domain:$('#cfD').value.trim().toLowerCase().replace(/^@/,''),
      cod:lines($('#cfC').value),areas:lines($('#cfA').value),active:$('#cfOn').checked};
    const E=$('#cfE');
    if(isNew){row.id=$('#cfId').value.trim().toLowerCase();if(!/^[a-z0-9-]{2,20}$/.test(row.id)){E.textContent='Kode kampus 2–20 huruf kecil/angka, tanpa spasi.';return}
      if(CAMPUS.some(x=>x.id===row.id)){E.textContent='Kode kampus sudah dipakai.';return}}
    if(row.name.length<3){E.textContent='Isi nama kampus.';return}
    if(row.short.length<2){E.textContent='Isi singkatan.';return}
    if(!/\.ac\.id$/.test(row.domain)){E.textContent='Domain email harus berakhiran .ac.id.';return}
    if(!row.cod.length||row.cod.length>8){E.textContent='Isi 1–8 titik COD.';return}
    if(row.areas.length>12){E.textContent='Maksimal 12 area kos.';return}
    $('#cfOk').disabled=true;
    const {error}=isNew?await sb.from('campuses').insert({...row,sort:100}):await sb.from('campuses').update(row).eq('id',c.id);
    if(error){E.textContent=errMsg(error);$('#cfOk').disabled=false;return}
    closeModal();toast(isNew?'Kampus ditambahkan':'Kampus disimpan');renderAdmin()};}
let usrQ='';
async function admUsers(B){const {data,error}=await sb.rpc('admin_users');if(error)throw error;
  const flt=u=>!usrQ||(u.name+' '+u.email).toLowerCase().includes(usrQ);
  const nV=data.filter(u=>!u.verified).length,nS=data.filter(u=>u.suspended_at).length,nC=data.filter(u=>!u.campus_ok).length;
  B.innerHTML=`<div class="tiles">${tile(data.length,'Pengguna')}${tile(nV,'Belum verifikasi email')}${tile(nS,'Ditangguhkan')}${nC?tile(nC,'Kampus ≠ email'):''}</div>
   <input class="field" id="usrQ" placeholder="Cari nama atau email…" value="${esc(usrQ)}" style="margin-bottom:10px">
   <div class="ulist">${data.filter(flt).map(u=>`<div class="urow ${u.suspended_at?'sus':''}" data-uid="${u.id}" data-n="${esc(u.name)}">
     <div><b>${esc(u.name)}${u.is_admin?' <em class="adm">admin</em>':''}</b><small>${esc(u.email)} · ${esc(campusOf(u.campus).s)} · gabung ${ago(Date.parse(u.created_at))} lalu</small>
      <div class="ubadges">${u.verified?`<span class="ok">${svg('check')}Terverifikasi</span>`:`<span class="warn">Belum verifikasi</span>`}${u.campus_ok?'':`<span class="bad">Kampus ≠ email</span>`}${u.suspended_at?`<span class="bad">Ditangguhkan: ${esc(u.suspend_reason||'')}</span>`:''}${u.reports_against?`<span class="warn">${u.reports_against} komplain</span>`:''}<span>${u.items} barang${u.done?` · ${u.done} selesai`:''}</span></div></div>
     ${u.is_admin?'':u.suspended_at?`<button class="btn sm ghost" data-sus="0">Pulihkan</button>`:`<button class="btn sm ghost" data-sus="1">Tangguhkan</button>`}</div>`).join('')||'<p class="muted">Tidak ada yang cocok.</p>'}</div>`;
  $('#usrQ').oninput=e=>{usrQ=e.target.value.trim().toLowerCase();clearTimeout(admUsers.t);admUsers.t=setTimeout(()=>{admUsers(B).then(()=>{const i=$('#usrQ');i.focus();i.setSelectionRange(i.value.length,i.value.length)})},250)};
  B.onclick=e=>{const b=e.target.closest('[data-sus]');if(!b)return;const row=b.closest('[data-uid]'),uid=row.dataset.uid,name=row.dataset.n;
    if(b.dataset.sus==='0'){b.disabled=true;sb.rpc('admin_set_suspend',{p_user:uid,p_reason:null}).then(({error})=>{if(error){toast(errMsg(error));b.disabled=false;return}toast(name+' dipulihkan');admUsers(B)});return}
    modal(`<h2>Tangguhkan ${esc(name)}?</h2><p>Akun tidak bisa posting, chat, COD, atau membayar. Semua barangnya disembunyikan dari pengguna lain. Alasan ini ditampilkan ke pengguna.</p>
     <input class="field" id="susR" maxlength="200" value="Melanggar Ketentuan Penggunaan ReUse."><div class="err" id="susE"></div>
     <div class="row2" style="margin-top:12px"><button class="btn ghost" data-close>Batal</button><button class="btn" id="susOk" style="background:#B3261E">Tangguhkan</button></div>`);
    $('#susOk').onclick=async()=>{const r=$('#susR').value.trim();if(r.length<5){$('#susE').textContent='Tulis alasan yang jelas.';return}
      $('#susOk').disabled=true;const {error}=await sb.rpc('admin_set_suspend',{p_user:uid,p_reason:r});
      if(error){$('#susE').textContent=errMsg(error);$('#susOk').disabled=false;return}closeModal();toast(name+' ditangguhkan');admUsers(B)}};}
let repView='aktif';
async function admReports(B){const act=repView==='aktif';
  let q=sb.from('reports').select(REP_SEL).order('created_at',{ascending:act}).limit(100);
  q=act?q.in('status',['open','process']):q.in('status',['resolved','rejected']);
  const {data,error}=await q;if(error)throw error;
  B.innerHTML=`<div class="chips sub"><button class="chip ${act?'on':''}" data-rv="aktif">Perlu ditangani</button><button class="chip ${act?'':'on'}" data-rv="selesai">Riwayat</button></div>
   <p class="muted">Komplain hanya terlihat oleh pelapor dan admin. Isi chat hanya tersedia bila pelapor melampirkannya.</p>`+
   (data.length?data.map(r=>`<div class="rep arep" data-rid="${r.id}"><div class="rh"><b>${esc(r.reason)}</b><em class="rst ${r.status}">${RSTAT[r.status]}</em></div>
     <small><b>${esc(r.rp?.name||'Pengguna')}</b> ${r.reason==='Bantuan'?'bertanya ke admin':`melaporkan <b>${esc(r.tg?.name||'pengguna')}</b>`} · ${ago(Date.parse(r.created_at))} lalu${r.conversation_id?' · dari chat':''}</small>
     ${r.item_title?`<button class="ritem" ${r.item_id?`data-id="${r.item_id}"`:'disabled'}>${svg('box')}${esc(r.item_title)}${r.item_id?'':' (sudah dihapus)'}</button>`:''}
     ${r.detail?`<p class="rdet">${esc(r.detail)}</p>`:''}
     ${r.photos?.length?`<div class="rpics ev">${r.photos.map(p=>`<button type="button" class="ph" data-ev="${esc(p)}"><img alt="Bukti"></button>`).join('')}</div>`:''}
     ${r.chat_log?.length?`<button class="ritem" data-log="${r.id}">${svg('chat')}Lihat isi chat (${r.chat_log.length} pesan)</button>`:''}
     ${r.target&&act?`<button class="ritem" data-susp="${r.target}" data-n="${esc(r.tg?.name||'')}">${svg('shield')}Tangguhkan ${esc(r.tg?.name||'terlapor')}</button>`:''}
     ${r.admin_note?`<p class="anote">${svg('shield')}<span>${esc(r.admin_note)}</span></p>`:''}
     ${act?`<div class="da">${r.status==='open'?`<button class="btn ghost" data-rs="process">Proses</button>`:''}<button class="btn ghost" data-rs="rejected">Tolak</button><button class="btn" data-rs="resolved">Selesai</button></div>`:''}</div>`).join('')
    :`<p class="muted">${act?'Tidak ada komplain yang perlu ditangani.':'Belum ada riwayat komplain.'}</p>`);
  B.querySelectorAll('[data-ev] img').forEach(async im=>{const {data:u}=await sb.storage.from('report-evidence').createSignedUrl(im.parentElement.dataset.ev,3600);if(u)im.src=u.signedUrl});
  B.onclick=e=>{const v=e.target.closest('[data-rv]');if(v){repView=v.dataset.rv;renderAdmin();return}
    const ev=e.target.closest('[data-ev]');if(ev){const src=ev.querySelector('img').src;if(src)modal(`<img src="${src}" alt="Bukti" style="width:100%;border-radius:12px"><button class="btn" data-close style="margin-top:12px">Tutup</button>`);return}
    const lg=e.target.closest('[data-log]');if(lg){chatLogModal(data.find(r=>r.id===lg.dataset.log));return}
    const sp=e.target.closest('[data-susp]');if(sp){admTab='pengguna';usrQ=(sp.dataset.n||'').toLowerCase();renderAdmin();return}
    const it=e.target.closest('[data-id]');if(it){openDetail(it.dataset.id);return}
    const b=e.target.closest('[data-rs]');if(!b)return;const rid=b.closest('[data-rid]').dataset.rid,st=b.dataset.rs;
    const save=async note=>{const {error}=await sb.from('reports').update(note!==undefined?{status:st,admin_note:note||null}:{status:st}).eq('id',rid);
      if(error){toast(errMsg(error));return}closeModal();toast('Komplain '+RSTAT[st].toLowerCase());refreshPending();renderAdmin()};
    if(st==='process'){b.disabled=true;save();return}
    modal(`<h2>${st==='resolved'?'Selesaikan komplain':'Tolak komplain'}</h2><p>Catatan ini dikirim ke pelapor.</p>
     <input class="field" id="rnI" maxlength="300" value="${st==='resolved'?'Sudah kami tindak lanjuti. Terima kasih sudah melapor.':'Belum ada bukti pelanggaran.'}">
     <div class="row2" style="margin-top:14px"><button class="btn ghost" data-close>Batal</button><button class="btn" id="rnOk">${st==='resolved'?'Selesai':'Tolak'}</button></div>`);
    $('#rnOk').onclick=()=>{$('#rnOk').disabled=true;save($('#rnI').value.trim())}};}
async function admSundul(B){const now=new Date().toISOString();
  const [{data:act,error},{data:clk},{data:st},{data:pays}]=await Promise.all([
    sb.from('items').select(ITEM_SEL).gt('bumped_until',now).eq('status','available').order('bumped_until',{ascending:true}),
    sb.from('sundul_clicks').select('user_id').limit(5000),sb.rpc('admin_pay_stats'),
    sb.from('payments').select('*, items(title), owner_p:profiles!payments_owner_fkey(name)').eq('kind','sundul').order('created_at',{ascending:false}).limit(15)]);
  if(error)throw error;
  const live=(act||[]).map(mapItem).filter(boosted),users=new Set((clk||[]).map(r=>r.user_id)).size;
  B.innerHTML=`<div class="tiles">${tile(live.length,'Sedang disundul')}${tile(rp(st?.sundul_revenue??0),'Pemasukan sundul',`${st?.sundul_paid??0} kali dibayar`)}${tile((clk||[]).length,'Tombol diketuk',`${users} pengguna`)}</div>
   <p class="muted">Sundul menaikkan barang ke urutan teratas beranda kampusnya selama 24 jam. Biaya ${SFEE?rp(SFEE):'gratis'} (ubah di tab Bayar). Bukti bayar sundul diverifikasi di tab Bayar, sama seperti biaya posting.</p>
   <h3 class="ah">Sedang disundul</h3>${live.length?live.map(x=>`<button class="myi" data-id="${x.id}"><img src="${esc(x.img[0])}" alt=""><span><b>${esc(x.t)}</b><small>${esc(x.by)} · ${esc(campusOf(x.campus).s)}</small></span><em>sisa ${leftTxt(x.bumpUntil-Date.now())}</em></button>`).join(''):'<p class="muted">Belum ada barang yang disundul.</p>'}
   <h3 class="ah">Pembayaran sundul terbaru</h3><div class="atable">${(pays||[]).map(p=>`<div class="ar"><span>${esc(p.items?.title||'Barang dihapus')}<small style="display:block;color:var(--mut)">${esc(p.owner_p?.name||'')} · ${ago(Date.parse(p.created_at))} lalu</small></span><span>${rp(p.amount)}</span><span><em class="pst ${p.status}">${p.status==='approved'?'Setuju':p.status==='rejected'?'Tolak':'Menunggu'}</em></span></div>`).join('')||'<div class="ar"><span>Belum ada</span></div>'}</div>`;
  B.onclick=e=>{const b=e.target.closest('[data-id]');if(b)go('detail',{id:b.dataset.id})};}
$('#logout').onclick=async()=>{if(channel){sb.removeChannel(channel);channel=null}await sb.auth.signOut();S.admin=false;
  S=fresh();$('#emailI').value='';$('#pwI').value='';$('#cList').innerHTML='';$('#nDot').hidden=true;go('onb')};


// Isi chat yang dilampirkan pelapor (disalin server saat komplain dibuat)
function chatLogModal(r){const L=r.chat_log||[];
  modal(`<h2>Isi chat</h2><p class="muted">Kanan = ${esc(r.rp?.name||'pelapor')} (pelapor), kiri = ${esc(r.tg?.name||'terlapor')}. Disalin otomatis saat komplain dibuat.</p>
   <div class="msgs logbox">${L.map(m=>`<div class="msg ${m.me?'me':''}">${m.img?`<button type="button" class="mimg" data-limg="${esc(m.img)}"><img alt="Foto"></button>`:''}${m.img&&m.body==='📷 Foto'?'':esc(m.body)}<time>${new Date(m.at).toLocaleString('id-ID',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</time></div>`).join('')}</div>
   <button class="btn ghost" data-close>Tutup</button>`);
  document.querySelectorAll('#modal [data-limg] img').forEach(async im=>{const {data:u}=await sb.storage.from('chat-images').createSignedUrl(im.parentElement.dataset.limg,3600);if(u)im.src=u.signedUrl})}

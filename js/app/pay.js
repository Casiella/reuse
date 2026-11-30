/* ReUse · Pembayaran QRIS. Semua file js/app/*.js berbagi satu ruang lingkup global (classic script), dimuat berurutan di index.html. */
/* ---------- Biaya posting · QRIS manual ---------- */
let payItem=null,payKind='post',payProof=null;
async function lastPayment(itemId,kind='post'){const {data}=await sb.from('payments').select('*').eq('item_id',itemId).eq('kind',kind).order('created_at',{ascending:false}).limit(1);return data?.[0]||null}
async function renderPay(id,kind){kind=kind||'post';payItem=id;payKind=kind;payProof=null;const B=$('#payBody');B.innerHTML=skel(2);
  const SD=kind==='sundul';$('#pay h1').textContent=SD?'Sundul barang':'Biaya posting';
  await loadSettings();
  const [{data},last]=await Promise.all([sb.from('items').select(ITEM_SEL).eq('id',id).maybeSingle(),lastPayment(id,kind)]);
  if(payItem!==id||payKind!==kind)return;
  if(!data){toast('Barang tidak ditemukan');go('profile');return}
  const i=cacheIt(mapItem(data)),AMT=SD?SFEE:FEE;
  const head=`<div class="payitem"><img src="${esc(i.img[0])}" alt=""><span><b>${esc(i.t)}</b><small>${i.m} · ${esc(campusOf(i.campus).s)}</small></span></div>`;
  if(SD&&boosted(i)){B.innerHTML=head+`<div class="paystate ok">${svg('up')}<b>Barangmu sedang disundul</b><p>Tampil paling atas di beranda kampus sampai ${fmtMeet(i.bumpUntil)}.</p></div><button class="btn" id="payGo">Lihat barang</button>`;
    $('#payGo').onclick=()=>go('detail',{id});return}
  if(SD&&(i.pay!=='approved'||i.status!=='available')){B.innerHTML=head+`<div class="paystate bad"><b>Barang ini belum bisa disundul</b><p>${i.status!=='available'?'Barang sudah selesai.':'Selesaikan dulu pembayaran biaya posting.'}</p></div><button class="btn ghost" id="payGo">Kembali</button>`;
    $('#payGo').onclick=()=>go('detail',{id});return}
  if(!SD&&i.pay==='approved'){B.innerHTML=head+`<div class="paystate ok">${svg('check')}<b>Pembayaran disetujui</b><p>Barangmu sudah tampil di beranda kampus.</p></div><button class="btn" id="payGo">Lihat barang</button>`;
    $('#payGo').onclick=()=>go('detail',{id});return}
  if(last&&last.status==='pending'){B.innerHTML=head+`<div class="paystate">${svg('qr')}<b>Bukti terkirim, menunggu verifikasi admin</b><p>Dikirim ${ago(Date.parse(last.created_at))} lalu · ${rp(last.amount)}. ${SD?'Barang otomatis naik ke atas 24 jam setelah disetujui.':'Barang otomatis tampil setelah disetujui.'}</p></div><button class="btn ghost" data-tab="home">Kembali ke beranda</button>`;return}
  B.innerHTML=head+(last&&last.status==='rejected'?`<div class="paystate bad"><b>Pembayaran sebelumnya ditolak</b><p>Alasan: ${esc((last.note||'Bukti tidak sesuai').replace(/[.\s]+$/,''))}. Silakan bayar lagi dan kirim ulang bukti.</p></div>`:'')+
   `<div class="qrbox">${QRIS_DEMO?`<div class="demotag">Mode demo · QRIS contoh, tidak menerima uang sungguhan.${PAY_AUTO?' Langsung tekan “Saya sudah bayar”.':' Upload screenshot apa saja sebagai bukti.'}</div>`:''}<small>${SD?'Bayar sundul 24 jam':'Bayar biaya posting'}</small><div class="amt">${rp(AMT)}</div>
     ${QRIS_PAYLOAD?`<img id="dynQr" alt="QRIS ${esc(QRIS_NAME)} nominal ${rp(AMT)}"><p>Scan QRIS a.n. <b>${esc(QRIS_NAME)}</b> dari m-banking atau e-wallet. <b>Nominal ${rp(AMT)} sudah otomatis terisi</b>, tinggal konfirmasi bayar${PAY_AUTO?', lalu kembali ke sini':''}.</p>
       <a class="btn ghost" id="dynDl" download="QRIS-ReUse-${AMT}.png">Simpan gambar QRIS</a>`
     :QRIS?`<img src="${esc(QRIS)}" alt="QRIS ${esc(QRIS_NAME)}"><p>Scan QRIS a.n. <b>${esc(QRIS_NAME)}</b> dari m-banking atau e-wallet, lalu ketik nominal <b>${rp(AMT)}</b>.</p>
       <a class="btn ghost" href="${esc(QRIS)}" download="QRIS-ReUse">Simpan gambar QRIS</a>`
     :`<div class="qrnone">${svg('qr')}<span>QRIS belum dipasang admin. Coba lagi nanti.</span></div>`}</div>
   ${PAY_AUTO?`<div class="paysteps"><span>1</span>Scan & bayar ${rp(AMT)}<span>2</span>Tekan tombol di bawah</div>`:`<span class="lbl">Bukti pembayaran <small>(screenshot transaksi berhasil)</small></span>
   <label class="proof" id="proofL"><input type="file" accept="image/*" id="proofI" hidden><span id="proofT">${svg('camera')}Upload screenshot bukti bayar</span></label>`}
   <div class="err" id="payE"></div>
   <button class="btn" id="paySend" ${QRIS||QRIS_PAYLOAD?'':'disabled'}>${PAY_AUTO?svg('check')+'Saya sudah bayar':'Kirim bukti bayar'}</button>`;
  if(QRIS_PAYLOAD){try{await loadScript('js/vendor/qrcode.js');const qr=qrcode(0,'M');qr.addData(window.QRIS.withAmount(QRIS_PAYLOAD,AMT));qr.make();
    const url=qr.createDataURL(8,4);$('#dynQr').src=url;$('#dynDl').href=url}catch(e){$('#payE').textContent='QRIS tidak bisa dibuat: '+e.message}}
  if($('#proofI'))$('#proofI').onchange=async e=>{const f=e.target.files[0];if(!f)return;
    try{payProof=await shrinkTo(f,1400);$('#proofT').innerHTML=`<img src="${payProof.url}" alt="">`;$('#payE').textContent=''}catch(_){$('#payE').textContent='Gagal membaca gambar.'}};
  const LBL=$('#paySend').innerHTML;
  $('#paySend').onclick=async()=>{const btn=$('#paySend');
    if(PAY_AUTO){btn.disabled=true;btn.textContent='Mengecek pembayaran…';
      const {data:pd,error}=await sb.from('payments').insert({item_id:id,owner:S.uid,amount:AMT,kind}).select().single();
      if(error){$('#payE').textContent=errMsg(error);btn.disabled=false;btn.innerHTML=LBL;return}
      delete S.cache[id];
      if(pd.status!=='approved'){toast('Pembayaran tercatat, menunggu verifikasi admin.');renderPay(id,kind);return}
      toast(SD?'Pembayaran berhasil. Barangmu di urutan teratas 24 jam!':'Pembayaran berhasil. Barangmu sudah tampil!');go('detail',{id});return}
    if(!payProof){$('#payE').textContent='Upload screenshot bukti bayar dulu.';return}
    btn.disabled=true;btn.textContent='Mengirim…';
    const path=`${S.uid}/${kind}-${id}-${Date.now()}.jpg`;
    const up=await sb.storage.from(PAY_BUCKET).upload(path,payProof.blob,{contentType:'image/jpeg'});
    if(up.error){$('#payE').textContent=errMsg(up.error);btn.disabled=false;btn.textContent='Kirim bukti bayar';return}
    const {error}=await sb.from('payments').insert({item_id:id,owner:S.uid,amount:AMT,proof_path:path,kind});
    if(error){$('#payE').textContent=errMsg(error);btn.disabled=false;btn.textContent='Kirim bukti bayar';return}
    toast('Bukti terkirim. Admin akan memverifikasi.');renderPay(id,kind)};
}
function readQr(file){return new Promise((res,rej)=>{const u=URL.createObjectURL(file);const im=new Image();im.onerror=()=>{URL.revokeObjectURL(u);rej()};im.onload=()=>{
  const tries=[1,Math.min(1,1000/Math.max(im.width,im.height)),Math.min(1,600/Math.max(im.width,im.height))];
  for(const k of tries){const cv=document.createElement('canvas');cv.width=Math.round(im.width*k);cv.height=Math.round(im.height*k);
    const cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);cx.drawImage(im,0,0,cv.width,cv.height);
    const d=cx.getImageData(0,0,cv.width,cv.height);const r=window.jsQR(d.data,cv.width,cv.height,{inversionAttempts:'attemptBoth'});
    if(r&&r.data){URL.revokeObjectURL(u);return res(r.data.trim())}}
  URL.revokeObjectURL(u);res(null)};im.src=u})}
function shrinkTo(file,max){return new Promise((res,rej)=>{const u=URL.createObjectURL(file);const im=new Image();im.onerror=()=>{URL.revokeObjectURL(u);rej()};im.onload=()=>{
  const k=Math.min(1,max/Math.max(im.width,im.height));const cv=document.createElement('canvas');cv.width=Math.round(im.width*k);cv.height=Math.round(im.height*k);
  cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);URL.revokeObjectURL(u);cv.toBlob(b=>b?res({blob:b,url:URL.createObjectURL(b)}):rej(),'image/jpeg',.85)};im.src=u})}
$('#payBack').onclick=()=>payItem?go('detail',{id:payItem}):go('profile');


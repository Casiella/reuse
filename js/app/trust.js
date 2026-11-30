/* ReUse · Keamanan akun: verifikasi email, reset/ubah password, ketentuan & privasi, akun ditangguhkan,
   blokir pengguna, tiket bantuan ke admin. Semua file js/app/*.js berbagi satu ruang lingkup global. */

/* ---------- Status akun ---------- */
// ACCT: {verified, suspended_at, suspend_reason, terms, campus_ok, domain}
let ACCT=null,BLOCKED=new Set(),vCool=0;
async function loadAccount(){
  // Sesi yang dibuka lewat link email (verifikasi/reset) otomatis memverifikasi akun
  try{await sb.rpc('verify_me')}catch(_){}
  const [{data},{data:bl}]=await Promise.all([sb.rpc('my_account'),sb.from('blocks').select('blocked')]);
  ACCT=data||null;BLOCKED=new Set((bl||[]).map(b=>b.blocked));return ACCT}
const canAct=()=>!!(S.admin||ACCT&&(ACCT.verified||!ACCT.required)&&!ACCT.suspended_at&&ACCT.terms&&ACCT.campus_ok);
// Dipanggil sebelum aksi tulis (posting, chat, COD, bayar, rating, komplain). true = boleh lanjut.
function gate(){if(canAct())return true;
  if(ACCT?.suspended_at){suspendedModal();return false}
  if(ACCT&&!ACCT.terms){termsModal();return false}
  if(ACCT&&!ACCT.campus_ok){modal(`<div class="mi" data-ic="pin"></div><h2>Kampus belum sesuai</h2><p>Kampus di profilmu tidak sesuai dengan email <b>@${esc(ACCT.domain)}</b>. Pilih kampus yang sesuai dulu.</p><button class="btn" id="gcOk">Pilih kampus</button>`);$('#gcOk').onclick=()=>{closeModal();go('campus')};return false}
  verifyModal();return false}

function acctBarHTML(){if(!ACCT||S.admin&&ACCT.verified)return '';
  if(canAct())return ACCT.verified?'':`<button class="acctbar soft" data-acct="verify">${svg('mail')}<span><b>Verifikasi email kampusmu</b><br>Dapatkan lencana terverifikasi supaya pembeli lebih percaya.</span>${svg('right')}</button>`;
  if(ACCT.suspended_at)return `<div class="acctbar bad">${svg('shield')}<span><b>Akun ditangguhkan</b><br>${esc(ACCT.suspend_reason||'Hubungi admin lewat CS.')}</span></div>`;
  if(!ACCT.campus_ok)return `<button class="acctbar" data-acct="campus">${svg('pin')}<span><b>Kampus belum sesuai email</b><br>Ketuk untuk memilih kampus @${esc(ACCT.domain)}.</span>${svg('right')}</button>`;
  if(!ACCT.terms)return `<button class="acctbar" data-acct="terms">${svg('shield')}<span><b>Setujui Ketentuan & Privasi</b><br>Wajib sebelum posting dan chat.</span>${svg('right')}</button>`;
  return `<button class="acctbar" data-acct="verify">${svg('mail')}<span><b>Verifikasi email kampusmu</b><br>Supaya bisa posting, chat, dan COD.</span>${svg('right')}</button>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-acct]');if(!b)return;
  ({campus:()=>go('campus'),terms:termsModal,verify:verifyModal})[b.dataset.acct]()});
function paintAcctBars(){document.querySelectorAll('.acctslot').forEach(s=>{s.innerHTML=acctBarHTML();s.hidden=!s.innerHTML})}

/* ---------- Verifikasi email (link dikirim ke email kampus) ---------- */
function verifyModal(){
  modal(`<div class="mi" data-ic="mail"></div><h2>Verifikasi email kampus</h2>
   <p>Kami kirim link ke <b>${esc(S.email)}</b>. Buka emailnya lalu ketuk link tersebut. Setelah itu akunmu terverifikasi dan bisa posting, chat, serta COD.</p>
   <p class="muted">Cek juga folder spam/promosi. Link hanya berlaku sekali.</p>
   <div class="err" id="vfE"></div>
   <div class="row2"><button class="btn ghost" data-close>Nanti</button><button class="btn" id="vfOk">Kirim link</button></div>
   <button class="linkb" id="vfDone">Sudah ketuk link? Cek ulang</button>`);
  const tick=()=>{const b=$('#vfOk');if(!b)return;const s=Math.ceil((vCool-Date.now())/1000);
    if(s>0){b.disabled=true;b.textContent=`Kirim ulang (${s}s)`;setTimeout(tick,1000)}else{b.disabled=false;b.textContent='Kirim link'}};tick();
  $('#vfOk').onclick=async()=>{const b=$('#vfOk');b.disabled=true;b.textContent='Mengirim…';
    const {error}=await sb.auth.signInWithOtp({email:S.email,options:{shouldCreateUser:false,emailRedirectTo:location.origin+'/'}});
    if(error){$('#vfE').textContent=errMsg(error);b.disabled=false;b.textContent='Kirim link';return}
    vCool=Date.now()+60e3;toast('Link verifikasi dikirim ke '+S.email);tick()};
  $('#vfDone').onclick=async()=>{await loadAccount();paintAcctBars();
    if(ACCT?.verified){closeModal();toast('Akun terverifikasi ✓')}else $('#vfE').textContent='Belum terverifikasi. Pastikan link dibuka di perangkat ini, lalu aplikasi dimuat ulang.'}}

/* ---------- Lupa password & ubah password ---------- */
function forgotModal(prefill){
  modal(`<div class="mi" data-ic="lock"></div><h2>Lupa password</h2><p>Masukkan email kampusmu. Kami kirim link untuk membuat password baru.</p>
   <input class="field" id="fgI" type="email" placeholder="nama@kampus.ac.id" value="${esc(prefill||'')}" autocomplete="email">
   <div class="err" id="fgE"></div><div class="row2"><button class="btn ghost" data-close>Batal</button><button class="btn" id="fgOk">Kirim link</button></div>`);
  $('#fgOk').onclick=async()=>{const v=$('#fgI').value.trim().toLowerCase();
    if(!EMRE.test(v)){$('#fgE').textContent='Gunakan email kampus yang berakhiran .ac.id.';return}
    $('#fgOk').disabled=true;const {error}=await sb.auth.resetPasswordForEmail(v,{redirectTo:location.origin+'/'});
    if(error){$('#fgE').textContent=errMsg(error);$('#fgOk').disabled=false;return}
    modal(`<div class="mi" data-ic="mail"></div><h2>Cek email kampusmu</h2><p>Kalau <b>${esc(v)}</b> terdaftar, link untuk membuat password baru sudah dikirim. Buka link itu di perangkat ini.</p><button class="btn" data-close>Oke</button>`)}}
function newPasswordModal(recovery){
  modal(`<div class="mi" data-ic="lock"></div><h2>${recovery?'Buat password baru':'Ubah password'}</h2>
   <input class="field" id="npI" type="password" placeholder="Password baru (min. 8 karakter)" autocomplete="new-password">
   <input class="field" id="npI2" type="password" placeholder="Ulangi password baru" autocomplete="new-password" style="margin-top:8px">
   <div class="err" id="npE"></div><div class="row2">${recovery?'':'<button class="btn ghost" data-close>Batal</button>'}<button class="btn" id="npOk">Simpan password</button></div>`);
  $('#npOk').onclick=async()=>{const a=$('#npI').value,b=$('#npI2').value;
    if(a.length<8){$('#npE').textContent='Password minimal 8 karakter.';return}
    if(!/[a-z]/i.test(a)||!/\d/.test(a)){$('#npE').textContent='Gabungkan huruf dan angka.';return}
    if(a!==b){$('#npE').textContent='Kedua password tidak sama.';return}
    $('#npOk').disabled=true;const {error}=await sb.auth.updateUser({password:a});
    if(error){$('#npE').textContent=/same|different/i.test(error.message)?'Password baru harus berbeda dari yang lama.':errMsg(error);$('#npOk').disabled=false;return}
    closeModal();toast('Password disimpan')}}

/* ---------- Ketentuan & Kebijakan Privasi ---------- */
const TERMS_VER='2026-11-30';
function termsHTML(){return `
 <h3>Ketentuan Penggunaan ReUse</h3>
 <ol>
  <li><b>Siapa yang boleh memakai.</b> ReUse khusus mahasiswa/sivitas kampus yang terdaftar, memakai email kampus (.ac.id) miliknya sendiri. Satu orang satu akun.</li>
  <li><b>Barang yang boleh diposting.</b> Barang bekas pribadi yang legal dan layak pakai. Dilarang: senjata, obat/narkoba, alkohol, rokok/vape, barang curian atau palsu, joki tugas/ujian, konten dewasa, hewan, dan jasa yang melanggar hukum.</li>
  <li><b>Jujur soal barang.</b> Foto, kondisi, dan harga harus sesuai kenyataan. Tandai barang <i>selesai</i> setelah berpindah tangan.</li>
  <li><b>Transaksi lewat COD.</b> ReUse mempertemukan penjual dan pembeli, tidak memegang uang atau barang, dan tidak menjamin transaksi. Cek barang sebelum membayar dan bertemu di titik COD yang ramai.</li>
  <li><b>Biaya.</b> Biaya posting dan Sundul yang tertera di aplikasi tidak dapat dikembalikan setelah barang tampil, kecuali barang dihapus admin karena kesalahan sistem.</li>
  <li><b>Sopan & aman.</b> Dilarang menipu, melecehkan, spam, atau meminta data pribadi di luar keperluan COD. Pengguna bisa memblokir dan melaporkan pengguna lain.</li>
  <li><b>Penindakan.</b> Admin dapat menghapus barang, menolak pembayaran, atau menangguhkan akun yang melanggar ketentuan ini.</li>
 </ol>
 <h3>Kebijakan Privasi</h3>
 <ol>
  <li><b>Data yang kami simpan:</b> email kampus, nama tampilan, kampus, barang & foto yang kamu posting, chat dan foto di chat, ajakan COD, rating, komplain, serta catatan pembayaran (termasuk bukti bayar bila diunggah).</li>
  <li><b>Siapa yang bisa melihat:</b> nama, kampus, dan barangmu terlihat oleh pengguna lain yang login. <b>Email</b> hanya terlihat oleh admin. <b>Isi chat</b> hanya untuk kedua pihak; admin hanya bisa melihatnya bila salah satu pihak melampirkannya sebagai bukti komplain. Bukti bayar dan bukti komplain hanya untuk pengunggah dan admin.</li>
  <li><b>Untuk apa:</b> menjalankan fitur ReUse, menjaga keamanan, dan menangani komplain. Data tidak dijual atau dibagikan untuk iklan.</li>
  <li><b>Penyimpanan:</b> data disimpan di Supabase (server Asia Tenggara). Password disimpan terenkripsi dan tidak bisa dilihat siapa pun.</li>
  <li><b>Hakmu:</b> kamu bisa mengubah nama, menghapus barang, dan meminta penghapusan akun beserta datanya lewat CS → “Tanya admin”.</li>
 </ol>
 <p class="muted">Versi ${TERMS_VER}. Dengan memakai ReUse kamu menyetujui ketentuan ini.</p>`}
function renderTerms(){$('#termsBody').innerHTML=termsHTML()}
function termsModal(){
  modal(`<div class="termsbox">${termsHTML()}</div>
   <label class="cfchk" style="margin-top:10px"><input type="checkbox" id="tmChk"> <span>Saya sudah membaca dan menyetujui Ketentuan & Kebijakan Privasi.</span></label>
   <div class="err" id="tmE"></div><div class="row2"><button class="btn ghost" data-close>Nanti</button><button class="btn" id="tmOk">Setuju</button></div>`);
  $('#tmOk').onclick=async()=>{if(!$('#tmChk').checked){$('#tmE').textContent='Centang dulu persetujuannya.';return}
    $('#tmOk').disabled=true;const {error}=await sb.from('profiles').update({terms_at:new Date().toISOString()}).eq('id',S.uid);
    if(error){$('#tmE').textContent=errMsg(error);$('#tmOk').disabled=false;return}
    await loadAccount();paintAcctBars();closeModal();toast('Terima kasih, persetujuan tersimpan');if(!canAct())setTimeout(gate,300)}}

/* ---------- Akun ditangguhkan ---------- */
function suspendedModal(){
  modal(`<div class="mi" data-ic="shield"></div><h2>Akunmu ditangguhkan</h2>
   <p>Admin menangguhkan akunmu${ACCT?.suspended_at?' sejak '+new Date(ACCT.suspended_at).toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'}):''}.</p>
   ${ACCT?.suspend_reason?`<p class="anote">${svg('shield')}<span><b>Alasan:</b> ${esc(ACCT.suspend_reason)}</span></p>`:''}
   <p class="muted">Kamu masih bisa melihat barang, tapi tidak bisa posting, chat, atau COD. Barang-barangmu disembunyikan dari pengguna lain.</p>
   <div class="row2"><button class="btn ghost" data-close>Tutup</button><button class="btn" id="spAsk">Ajukan banding</button></div>`);
  $('#spAsk').onclick=()=>helpModal('Saya ingin mengajukan banding atas penangguhan akun saya karena …')}

/* ---------- Blokir pengguna ---------- */
async function blockUser(id,name,after){
  modal(`<div class="mi" data-ic="shield"></div><h2>Blokir ${esc(name)}?</h2>
   <ul class="plain"><li>Kalian tidak bisa saling mengirim pesan atau ajakan COD.</li><li>Barang ${esc(name)} tidak muncul lagi di berandamu.</li><li>${esc(name)} tidak diberi tahu, dan kamu bisa membuka blokir kapan saja di Profil.</li></ul>
   <div class="row2"><button class="btn ghost" data-close>Batal</button><button class="btn" id="blOk" style="background:#B3261E">Blokir</button></div>`);
  $('#blOk').onclick=async()=>{$('#blOk').disabled=true;const {error}=await sb.from('blocks').insert({blocker:S.uid,blocked:id});
    if(error&&error.code!=='23505'){toast(errMsg(error));$('#blOk').disabled=false;return}
    BLOCKED.add(id);closeModal();toast(name+' diblokir');after&&after()}}
async function unblockUser(id,name,after){const {error}=await sb.from('blocks').delete().eq('blocked',id);
  if(error){toast(errMsg(error));return}BLOCKED.delete(id);toast('Blokir '+(name||'pengguna')+' dibuka');after&&after()}

/* ---------- Tanya admin (tiket bantuan) ---------- */
function helpModal(prefill){
  modal(`<div class="mi" data-ic="headset"></div><h2>Tanya admin</h2><p>Pertanyaanmu dikirim ke admin ReUse. Jawabannya muncul di <b>Profil → Komplain & bantuan</b> dan kamu dapat notifikasi.</p>
   <textarea class="field" id="hpD" rows="4" maxlength="1000" placeholder="Tulis pertanyaan atau masalahmu…">${esc(prefill||'')}</textarea>
   <div class="err" id="hpE"></div><div class="row2"><button class="btn ghost" data-close>Batal</button><button class="btn" id="hpOk">Kirim</button></div>`);
  $('#hpOk').onclick=async()=>{const d=$('#hpD').value.trim();if(d.length<5){$('#hpE').textContent='Tulis pertanyaannya dulu.';return}
    $('#hpOk').disabled=true;const {error}=await sb.from('reports').insert({reporter:S.uid,reason:'Bantuan',detail:d});
    if(error){$('#hpE').textContent=error.code==='23505'||/reports_one_open/.test(error.message)?'Pertanyaanmu sebelumnya masih diproses admin. Lihat di Profil.':errMsg(error);$('#hpOk').disabled=false;return}
    closeModal();toast('Terkirim ke admin. Pantau jawabannya di Profil.')}}
$('#termsBack').onclick=()=>go(termsFrom==='terms'?(S.me?'profile':'onb'):termsFrom);

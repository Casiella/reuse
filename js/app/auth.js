/* ReUse · Onboarding, login/daftar, pilih kampus. Semua file js/app/*.js berbagi satu ruang lingkup global (classic script), dimuat berurutan di index.html. */
/* ---------- Onboarding ---------- */
function renderOnb(){$('#onb').scrollTop=0;$('#lpInT').textContent=S.me?'Buka app':'Masuk';$('#lpCtaT').textContent=S.me?'Lanjut ke beranda':'Mulai sekarang'}
document.addEventListener('click',e=>{const b=e.target.closest('[data-enter]');if(b)go(S.me?b.dataset.enter:'email')});
$('#lpSearch').onsubmit=e=>{e.preventDefault();const q=$('#lpQ').value.trim();if(q)S.q=q;if(S.me){go('search');return}go('email');if(q)toast('Masuk dulu untuk mencari “'+q+'”')};

/* ---------- PBI-01 · Email + OTP (Supabase Auth) ---------- */
const EMRE=/^[^\s@]+@([a-z0-9-]+\.)*[a-z0-9-]+\.ac\.id$/i;
// Mode login: 'in' (masuk) atau 'up' (daftar akun baru)
let authMode='in';
function setAuthMode(m){authMode=m;const up=m==='up';
  $('#emailF h1').textContent=up?'Daftar':'Masuk';
  $('#emailP').textContent=up?'Buat akun pakai email kampusmu (.ac.id).':'Selamat datang! Masuk pakai email kampusmu.';
  $('#pw2Wrap').hidden=!up||!PWMODE;$('#pwI').autocomplete=up?'new-password':'current-password';
  $('#pwI').placeholder=up?'Password (min. 8, huruf + angka)':'Password';
  $('#emailB').textContent=PWMODE?(up?'Daftar':'Masuk'):'Kirim kode OTP';
  $('#forgotB').parentElement.hidden=up||!PWMODE;
  $('#modeNote').innerHTML=up?'Sudah punya akun? <button type="button" class="glink" id="modeB"><b>Masuk</b></button>':'Belum punya akun? <button type="button" class="glink" id="modeB"><b>Daftar</b></button>';
  $('#emailE').textContent=''}
if(PWMODE){$('#pwWrap').hidden=false}
$('#modeNote').addEventListener('click',e=>{if(e.target.closest('#modeB'))setAuthMode(authMode==='in'?'up':'in')});
$('#forgotB').onclick=()=>forgotModal($('#emailI').value.trim());
setAuthMode('in');
$('#pwEye').onclick=()=>{const i=$('#pwI');i.type=i.type==='password'?'text':'password'};
function confirmSentModal(email){
  modal(`<div class="mi" data-ic="mail"></div><h2>Cek email kampusmu</h2><p>Link konfirmasi sudah dikirim ke <b>${esc(email)}</b>. Ketuk link itu di perangkat ini untuk mengaktifkan akun, lalu masuk.</p>
   <p class="muted">Tidak ada di kotak masuk? Cek folder spam/promosi.</p><div class="err" id="cfE"></div>
   <div class="row2"><button class="btn ghost" id="cfRe">Kirim ulang</button><button class="btn" data-close>Oke</button></div>`);
  $('#cfRe').onclick=async()=>{$('#cfRe').disabled=true;const {error}=await sb.auth.resend({type:'signup',email,options:{emailRedirectTo:location.origin+'/'}});
    $('#cfE').textContent=error?errMsg(error):'Link baru sudah dikirim.';setTimeout(()=>{const b=$('#cfRe');if(b)b.disabled=false},60e3)}}
$('#emailF').onsubmit=async e=>{e.preventDefault();const v=$('#emailI').value.trim().toLowerCase(),E=$('#emailE'),B=$('#emailB');
  if(!v){E.textContent='Email wajib diisi.';return}
  if(!EMRE.test(v)){E.textContent='Gunakan email kampus yang berakhiran .ac.id.';return}
  const pw=$('#pwI').value;
  if(PWMODE&&authMode==='up'){
    if(pw.length<8){E.textContent='Password minimal 8 karakter.';return}
    if(!/[a-z]/i.test(pw)||!/\d/.test(pw)){E.textContent='Password harus berisi huruf dan angka.';return}
    if(pw!==$('#pwI2').value){E.textContent='Kedua password tidak sama.';return}}
  else if(PWMODE&&pw.length<6){E.textContent='Masukkan password.';return}
  E.textContent='';S.email=v;const label=B.textContent;B.disabled=true;B.textContent=PWMODE?'Memproses…':'Mengirim kode…';
  try{
    if(PWMODE&&authMode==='up'){
      const r=await sb.auth.signUp({email:v,password:pw,options:{emailRedirectTo:location.origin+'/'}});
      if(r.error)throw r.error;
      if(r.data.user&&r.data.user.identities?.length===0){E.innerHTML='Email ini sudah terdaftar. <button type="button" class="glink" id="toIn"><b>Masuk</b></button>';$('#toIn').onclick=()=>setAuthMode('in');return}
      if(!r.data.session){confirmSentModal(v);setAuthMode('in');return}
      await afterLogin(r.data.user);
    }else if(PWMODE){
      const r=await sb.auth.signInWithPassword({email:v,password:pw});
      if(r.error){
        if(/not confirmed/i.test(r.error.message)){E.innerHTML='Email belum dikonfirmasi. <button type="button" class="glink" id="cfAgain"><b>Kirim ulang link</b></button>';$('#cfAgain').onclick=()=>confirmSentModal(v);return}
        if(/invalid login/i.test(r.error.message)){E.innerHTML='Email atau password salah. <button type="button" class="glink" id="fgAgain"><b>Lupa password?</b></button>';$('#fgAgain').onclick=()=>forgotModal(v);return}
        throw r.error}
      await afterLogin(r.data.user);
    }else{
      const {error}=await sb.auth.signInWithOtp({email:v,options:{shouldCreateUser:true}});
      if(error)throw error;go('otp');
    }
  }catch(err){E.textContent=errMsg(err)}
  finally{B.disabled=false;B.textContent=label}};
$('#emailI').oninput=()=>$('#emailE').textContent='';
/* slideshow barang yang sedang dijual (layar login) */
let slides=[],si=0,sTimer,showcaseLoaded=false;
const SAMPLE_SHOW=SEED.map(x=>({title:x.t,mode:x.m,price:x.p,photo:x.img[0],campus:'unpad'}));
function buildSlides(list){const S2=$('#slides');S2.querySelectorAll('figure').forEach(f=>f.remove());
  list.forEach(x=>S2.insertAdjacentHTML('afterbegin',`<figure><img src="${esc(x.photo)}" alt=""><figcaption><span class="mtag m-${esc(x.mode)}">${esc(x.mode)}</span><span class="ft"><b>${esc(x.title)}</b><small>${x.mode==='Sell'?rp(x.price):x.mode==='Swap'?'Tukar barang':'Gratis'} · ${esc(campusOf(x.campus).s)}</small></span></figcaption></figure>`));
  slides=[...S2.querySelectorAll('figure')].reverse();$('#sdots').innerHTML=slides.map((_,i)=>`<i data-s="${i}"></i>`).join('');showSlide(0);startSlides()}
const showSlide=i=>{if(!slides.length)return;si=(i+slides.length)%slides.length;slides.forEach((f,k)=>f.classList.toggle('on',k===si));[...$('#sdots').children].forEach((d,k)=>d.classList.toggle('on',k===si))};
$('#sdots').onclick=e=>{const d=e.target.closest('[data-s]');if(d){showSlide(+d.dataset.s);startSlides()}};
function startSlides(){clearInterval(sTimer);sTimer=setInterval(()=>{if(cur==='email')showSlide(si+1)},3200)}
async function loadShowcase(){if(showcaseLoaded)return;showcaseLoaded=true;
  try{const {data,error}=await sb.rpc('showcase',{n:8});if(error)throw error;
    buildSlides(data&&data.length?data:SAMPLE_SHOW)}catch(e){buildSlides(SAMPLE_SHOW)}}

let rt,cd=0,tries=0;
const box=$('#otpBox');box.innerHTML=Array.from({length:OTPN},(_,i)=>`<input inputmode="numeric" maxlength="${OTPN}" aria-label="Digit ${i+1}">`).join('');
const ins=[...box.children];
const otpVal=()=>ins.map(i=>i.value).join('');
ins.forEach((inp,i)=>{
  inp.addEventListener('input',()=>{const d=inp.value.replace(/\D/g,'');
    if(d.length>1){d.slice(0,OTPN).split('').forEach((c,j)=>{if(ins[i+j])ins[i+j].value=c});ins[Math.min(i+d.length,OTPN)-1].focus()}
    else{inp.value=d;if(d&&ins[i+1])ins[i+1].focus()}
    $('#otpE').textContent='';$('#otpB').disabled=otpVal().length!==OTPN;});
  inp.addEventListener('keydown',e=>{if(e.key==='Backspace'&&!inp.value&&ins[i-1])ins[i-1].focus()});
});
function tick(){const b=$('#resend');if(cd>0){b.disabled=true;b.textContent=`Kirim ulang (${cd--}s)`}else{b.disabled=false;b.textContent='Kirim ulang';clearInterval(rt)}}
function cooldown(){cd=60;tick();clearInterval(rt);rt=setInterval(tick,1000)}
function startOtp(){$('#otpTo').textContent=S.email;$('#otpP').textContent=`${OTPN} digit kode dikirim ke email kampusmu. Cek juga folder spam.`;
  ins.forEach(i=>i.value='');$('#otpB').disabled=true;$('#otpE').textContent='';tries=0;cooldown();setTimeout(()=>ins[0].focus(),50)}
$('#resend').onclick=async()=>{ins.forEach(i=>i.value='');$('#otpB').disabled=true;
  const {error}=await sb.auth.signInWithOtp({email:S.email,options:{shouldCreateUser:true}});
  if(error){$('#otpE').textContent=errMsg(error);return}tries=0;cooldown();toast('Kode baru dikirim ke '+S.email)};
$('#otpF').onsubmit=async e=>{e.preventDefault();const B=$('#otpB');B.disabled=true;B.textContent='Memverifikasi…';
  const {data,error}=await sb.auth.verifyOtp({email:S.email,token:otpVal(),type:'email'});
  B.textContent='Verifikasi';
  if(error){tries++;$('#otpE').textContent=tries>=3?'Terlalu banyak percobaan. Minta kode baru.':errMsg(error);
    if(tries>=3){cd=0;tick()}ins.forEach(i=>i.value='');ins[0].focus();return}
  clearInterval(rt);await afterLogin(data.user);};

async function afterLogin(user){
  S.uid=user.id;S.email=user.email;
  const {data:prof,error}=await sb.from('profiles').select(PROF_COLS).eq('id',user.id).maybeSingle();
  if(error){toast(errMsg(error))}
  const {data:adm}=await sb.rpc('is_admin');S.admin=!!adm;refreshPending();
  if(prof?.campus){S.me=prof;S.filter.campus=prof.campus;await loadAccount();startRealtime();
    go(S.q?'search':'home');paintAcctBars();consumeLink();refreshPush();
    if(RECOVERY)newPasswordModal(true);
    else if(ACCT?.suspended_at)suspendedModal();
    else if(ACCT&&!ACCT.campus_ok)gate();
    else if(ACCT&&!ACCT.terms)termsModal();}
  else go('campus');
  RECOVERY=false;
}

/* ---------- Pilih kampus → simpan profil ---------- */
function renderCampus(){const dom=(S.email.split('@')[1]||'').toLowerCase();
  // Hanya kampus yang domainnya cocok dengan email (boleh subdomain)
  const ok=activeCampuses().filter(c=>c.dom&&(dom===c.dom||dom.endsWith('.'+c.dom)));
  $('#campT').hidden=!!S.me;$('#campTI').checked=false;$('#campB').hidden=!ok.length;
  $('#campL').innerHTML=ok.length?ok.map((c,k)=>`<label><input type="radio" name="camp" value="${c.id}" ${(S.me?.campus===c.id||k===0)?'checked':''}><span class="ini">${esc(c.s)}</span><span><b>${esc(c.n)}</b><span>${esc(c.loc)}</span></span><em class="sug" style="font-style:normal">Sesuai email</em></label>`).join('')
    :`<div class="empty" style="text-align:left;padding:4px 0">Kampus untuk <b>@${esc(dom)}</b> belum terdaftar di ReUse.<br><br>Minta admin menambahkannya. Sementara itu kamu belum bisa memakai ReUse dengan email ini.</div>
      <button class="btn ghost" id="campAsk" type="button">${svg('headset')}Minta kampusku ditambahkan</button>
      <button class="btn ghost" id="campOut" type="button" style="margin-top:8px">Keluar</button>`;
  if($('#campAsk'))$('#campAsk').onclick=()=>modal(`<h2>Kampus belum terdaftar</h2><p>Kirim email ke admin ReUse atau minta temanmu yang sudah terdaftar menghubungi admin lewat “Tanya admin”. Sebutkan nama kampus dan domain <b>@${esc(dom)}</b>.</p><button class="btn" data-close>Oke</button>`);
  if($('#campOut'))$('#campOut').onclick=async()=>{await sb.auth.signOut();S=fresh();go('onb')};
  $('#campE').textContent='';}
$('#campL').addEventListener('change',()=>$('#campE').textContent='');
$('#campB').onclick=async()=>{const v=document.querySelector('input[name=camp]:checked');
  if(!v){$('#campE').textContent='Pilih satu kampus dulu.';return}
  if(!S.me&&!$('#campTI').checked){$('#campE').textContent='Setujui Ketentuan & Kebijakan Privasi dulu.';return}
  const local=S.email.split('@')[0].split(/[._\d-]/).filter(Boolean)[0]||'mahasiswa';
  const name=S.me?.name||local[0].toUpperCase()+local.slice(1);
  const B=$('#campB');B.disabled=true;
  const {data,error}=S.me?await sb.from('profiles').update({campus:v.value}).eq('id',S.uid).select(PROF_COLS).single()
    :await sb.from('profiles').insert({id:S.uid,email:S.email,name,campus:v.value,terms_at:new Date().toISOString()}).select(PROF_COLS).single();
  B.disabled=false;
  if(error){$('#campE').textContent=errMsg(error);return}
  S.me=data;S.filter={campus:data.campus,area:'',mode:'Semua'};await loadAccount();startRealtime();
  go(S.q?'search':'home');paintAcctBars();
  if(ACCT?.verified)toast('Akun terverifikasi · '+myCampus().s);else setTimeout(verifyModal,400)};

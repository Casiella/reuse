/* ReUse · PWA: service worker, pasang aplikasi, notifikasi push, buka tautan dari notifikasi.
   Semua file js/app/*.js berbagi satu ruang lingkup global. */
let SWREG=null,installEvt=null;
const isStandalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const isIOS=()=>/iphone|ipad|ipod/i.test(navigator.userAgent);
const pushSupported=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;

if('serviceWorker' in navigator&&location.protocol==='https:'){
  navigator.serviceWorker.register('/sw.js').then(r=>{SWREG=r;paintNotif()}).catch(e=>console.warn('SW',e));
  // Klik notifikasi saat aplikasi sudah terbuka
  navigator.serviceWorker.addEventListener('message',e=>{if(e.data?.type==='open')openLink(new URL(e.data.url).searchParams)});
}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;$('#installBtn').hidden=false});
addEventListener('appinstalled',()=>{installEvt=null;$('#installBtn').hidden=true;toast('ReUse terpasang di perangkatmu')});
$('#installBtn').onclick=async()=>{
  if(installEvt){installEvt.prompt();await installEvt.userChoice;installEvt=null;$('#installBtn').hidden=true;return}
  modal(`<div class="mi" data-ic="up"></div><h2>Pasang ReUse di HP</h2>${isIOS()
    ?'<ol class="plain"><li>Buka ReUse di <b>Safari</b>.</li><li>Ketuk tombol <b>Bagikan</b> (kotak dengan panah ke atas).</li><li>Pilih <b>Tambahkan ke Layar Utama</b>.</li></ol><p class="muted">Di iPhone, notifikasi hanya bisa diterima setelah ReUse dipasang dengan cara ini (iOS 16.4 ke atas).</p>'
    :'<ol class="plain"><li>Buka menu browser (⋮).</li><li>Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.</li></ol>'}<button class="btn" data-close>Oke</button>`)};
function paintInstall(){$('#installBtn').hidden=isStandalone()||!(installEvt||isIOS())}

/* ---------- Notifikasi push ---------- */
const b64u=s=>{const p='='.repeat((4-s.length%4)%4),b=atob((s+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(b,c=>c.charCodeAt(0))};
async function pushSub(){const r=SWREG||await navigator.serviceWorker?.getRegistration();return r?r.pushManager.getSubscription():null}
async function paintNotif(){const el=$('#notifSt');if(!el)return;paintInstall();
  if(!pushSupported()){el.textContent=isIOS()&&!isStandalone()?'pasang dulu':'tidak didukung';el.hidden=false;return}
  const on=Notification.permission==='granted'&&!!(await pushSub().catch(()=>null));
  el.textContent=Notification.permission==='denied'?'diblokir':on?'aktif':'mati';el.hidden=false;el.classList.toggle('on',on)}
async function enablePush(){
  if(!VAPID){await loadSettings();if(!VAPID){toast('Notifikasi belum disiapkan di server');return false}}
  const perm=await Notification.requestPermission();
  if(perm!=='granted'){toast(perm==='denied'?'Izin notifikasi diblokir. Ubah di pengaturan browser.':'Izin notifikasi belum diberikan');return false}
  const reg=SWREG||await navigator.serviceWorker.ready;
  let sub=await reg.pushManager.getSubscription();
  if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(VAPID)});
  const j=sub.toJSON();
  const {error}=await sb.rpc('push_subscribe',{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth});
  if(error){toast(errMsg(error));return false}
  return true}
$('#notifBtn').onclick=async()=>{
  if(!pushSupported()){
    modal(`<div class="mi" data-ic="bell"></div><h2>Notifikasi</h2><p>${isIOS()&&!isStandalone()?'Di iPhone/iPad, pasang ReUse ke Layar Utama dulu (Safari → Bagikan → Tambahkan ke Layar Utama), lalu buka dari ikon itu untuk menyalakan notifikasi.':'Browser ini tidak mendukung notifikasi push. Coba Chrome, Edge, Firefox, atau Safari terbaru.'}</p><button class="btn" data-close>Oke</button>`);return}
  const sub=await pushSub().catch(()=>null),on=Notification.permission==='granted'&&!!sub;
  modal(`<div class="mi" data-ic="bell"></div><h2>Notifikasi</h2>
   <p>Dapat kabar walau ReUse sedang ditutup: pesan & foto chat baru, ajakan COD, barang yang jadi milikmu, rating, status pembayaran, dan jawaban admin.</p>
   <p class="muted">Status di perangkat ini: <b>${Notification.permission==='denied'?'diblokir browser':on?'aktif':'mati'}</b></p>
   <div class="row2">${on?'<button class="btn ghost" id="ntOff">Matikan</button><button class="btn" id="ntTest">Kirim tes</button>':'<button class="btn ghost" data-close>Nanti</button><button class="btn" id="ntOn">Nyalakan</button>'}</div>`);
  if($('#ntOn'))$('#ntOn').onclick=async()=>{$('#ntOn').disabled=true;const ok=await enablePush().catch(e=>{toast('Gagal: '+(e.message||e));return false});closeModal();paintNotif();if(ok)toast('Notifikasi aktif di perangkat ini')};
  if($('#ntOff'))$('#ntOff').onclick=async()=>{const s=await pushSub();if(s){await sb.from('push_subscriptions').delete().eq('endpoint',s.endpoint);await s.unsubscribe()}closeModal();paintNotif();toast('Notifikasi dimatikan')};
  if($('#ntTest'))$('#ntTest').onclick=async()=>{const reg=SWREG||await navigator.serviceWorker.ready;
    await reg.showNotification('ReUse',{body:'Notifikasi di perangkat ini berfungsi ✓',icon:'/img/icons/icon-192.png',tag:'test'});closeModal()}};
// Perbarui langganan diam-diam bila izin sudah ada (mis. setelah ganti akun di perangkat yang sama)
async function refreshPush(){try{if(pushSupported()&&Notification.permission==='granted'&&VAPID)await enablePush()}catch(_){}}

/* ---------- Tautan dari notifikasi / shortcut: /?open=chat&id=… ---------- */
const LINK=new URLSearchParams(location.search);
function openLink(q){const o=q.get('open'),id=q.get('id');if(!o||!S.me)return false;
  if(o==='chat'&&id)go('chat',{id});else if(o==='item'&&id)openDetail(id);
  else if(o==='admin'&&S.admin){admTab='komplain';go('admin')}else if(['profile','chats','post','search'].includes(o))go(o);else return false;
  return true}
function consumeLink(){if(!LINK.get('open'))return;const ok=openLink(LINK);history.replaceState(null,'',location.pathname);LINK.delete('open');return ok}

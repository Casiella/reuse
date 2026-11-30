/* ReUse · Ikon, koneksi Supabase, data, state, navigasi. Semua file js/app/*.js berbagi satu ruang lingkup global (classic script), dimuat berurutan di index.html. */
const IC={
cycle:'<path d="M21 12a9 9 0 0 0-15-6.7L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 15 6.7l3-2.7"/><path d="M16 16h5v5"/>',
book:'<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
table:'<path d="M3 7h18"/><path d="M5 7v13M19 7v13"/><path d="M5 12h14"/>',
shirt:'<path d="M20.4 6.6 16 4a4 4 0 0 1-8 0L3.6 6.6a1 1 0 0 0-.5 1.2l1 3a1 1 0 0 0 1.3.6L7 11v9a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-9l1.6.4a1 1 0 0 0 1.3-.6l1-3a1 1 0 0 0-.5-1.2z"/>',
laptop:'<rect x="4" y="4" width="16" height="11" rx="2"/><path d="M2 20h20"/>',
mail:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
left:'<path d="m15 18-6-6 6-6"/>',right:'<path d="m9 18 6-6-6-6"/>',
pin:'<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
headset:'<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="13" width="4" height="7" rx="2"/><rect x="17" y="13" width="4" height="7" rx="2"/><path d="M19 20a3 3 0 0 1-3 3h-3"/>',
edit:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
img:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
map:'<path d="M9 18l-6 3V6l6-3 6 3 6-3v15l-6 3z"/><path d="M9 3v15M15 6v15"/>',
bell:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
flag:'<path d="M4 22V4a1 1 0 0 1 1-1h12l-2 4 2 4H5"/>',
search:'<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
x:'<path d="M18 6 6 18M6 6l12 12"/>',plus:'<path d="M12 5v14M5 12h14"/>',
home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
chat:'<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
tag:'<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
swap:'<path d="M16 3h5v5"/><path d="M21 3 14 10"/><path d="M8 21H3v-5"/><path d="m3 21 7-7"/>',
gift:'<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v9H5v-9"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
camera:'<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>',
check:'<path d="M20 6 9 17l-5-5"/>',share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
heart:'<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z"/>',
box:'<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
out:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
sliders:'<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
send:'<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
cal:'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
up:'<path d="M12 19V5M5 12l7-7 7 7"/>',
flag:'<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
dbl:'<path d="M2 13l4 4L15 8"/><path d="M10 15.5l1.5 1.5L21 8"/>',
clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
chart:'<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
users:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-6 7-6s7 2.5 7 6M16 4.5a3.5 3.5 0 0 1 0 7M22 20c0-3-2-5.2-5-5.8"/>',
qr:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 17h4v4h-4"/>',
star:'<path d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.5L12 17.3l-5.9 3.1 1.3-6.5L2.5 9.3l6.6-.8z"/>',
trash:'<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>'
};
const svg=(n,c='i')=>`<svg class="${c}" viewBox="0 0 24 24">${IC[n]||''}</svg>`;
const VB='<svg viewBox="0 0 24 24"><path d="M12 2l2.4 1.8 3-.2.9 2.9 2.5 1.7-1 2.8 1 2.8-2.5 1.7-.9 2.9-3-.2L12 22l-2.4-1.8-3 .2-.9-2.9-2.5-1.7 1-2.8-1-2.8 2.5-1.7.9-2.9 3 .2z"/><path d="m8.5 12 2.5 2.5 4.5-5" fill="none"/></svg>';
const hydrate=root=>root.querySelectorAll('[data-ic]').forEach(e=>{if(!e.dataset.done){e.insertAdjacentHTML('afterbegin',svg(e.dataset.ic));e.dataset.done=1}});
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rp=n=>'Rp'+Number(n).toLocaleString('id-ID');

/* ---------- Supabase ---------- */
// Dibaca sebelum supabase-js memproses & menghapus token di URL
let RECOVERY=/type=recovery/.test(location.hash);
const CFG=window.REUSE_CONFIG||{};
const configured=!!(window.supabase&&CFG.SUPABASE_URL&&CFG.SUPABASE_ANON_KEY&&!/YOUR-/.test(CFG.SUPABASE_URL+CFG.SUPABASE_ANON_KEY));
const sb=configured?window.supabase.createClient(CFG.SUPABASE_URL,CFG.SUPABASE_ANON_KEY):null;
const PWMODE=CFG.AUTH_MODE==='password';
const OTPN=+CFG.OTP_LENGTH||6;
const BUCKET='item-photos';
const ITEM_SEL='*, profiles!items_owner_fkey(name,verified_at)';
const PROF_COLS='id,name,campus,created_at';
const CONV_SEL='*, items(id,title,photos,mode,price,wish,cod,cod_place,campus,status,owner,taken_by), buyer:profiles!conversations_buyer_id_fkey(name), seller:profiles!conversations_seller_id_fkey(name)';
function errMsg(e){const m=String(e?.message||e||'');
  if(/rate limit|too many|security purposes/i.test(m))return 'Terlalu sering meminta kode. Tunggu sebentar lalu coba lagi.';
  if(/expired|invalid.*(otp|token)|token.*(expired|invalid)/i.test(m))return 'Kode salah atau sudah kedaluwarsa.';
  if(/failed to fetch|network/i.test(m))return 'Tidak bisa terhubung ke server. Cek koneksi internet.';
  if(/row-level security/i.test(m))return 'Ditolak oleh server (aturan keamanan).';
  if(/Verifikasi email kampusmu/i.test(m)){setTimeout(()=>{loadAccount().then(()=>{paintAcctBars();gate()})},50);return 'Verifikasi email kampusmu dulu.'}
  if(/ditangguhkan/i.test(m)){setTimeout(()=>{loadAccount().then(()=>{paintAcctBars();gate()})},50);return 'Akunmu sedang ditangguhkan admin.'}
  if(/Email rate limit|over_email_send_rate_limit/i.test(m))return 'Server email sedang sibuk (batas kirim tercapai). Coba lagi dalam beberapa menit.';
  if(/coerce the result|JSON object requested|0 rows/i.test(m))return 'Tidak bisa disimpan. Muat ulang halaman lalu coba lagi.';
  if(/dijawab oleh pihak lain|sudah (accepted|declined|cancelled)/i.test(m))return 'Ajakan COD ini sudah dijawab. Muat ulang chat.';
  return m||'Terjadi kesalahan.';}

/* ---------- Data statis ---------- */
// Daftar kampus hanya dari database (tabel campuses, diatur admin). Dimuat saat start di boot.js.
let CAMPUS=[];
const PINPOS=[[22,30],[70,26],[34,74],[78,70],[50,50],[12,58],[88,44],[56,14]];
const CATS=['Buku & Modul','Elektronik','Pakaian','Perabot Kos','Alat Tulis','Lainnya'];
const MODES=['Semua','Sell','Swap','Donate'];
const SEED=[
 {t:'Buku Pengantar Ekonomi Mankiw',k:'Buku & Modul',c:'Baik',m:'Sell',p:45000,cod:0,by:'Rani A.',d:'Edisi 7 bahasa Indonesia. Ada stabilo di bab 1–3, sisanya bersih.',img:['img/mankiw-pengantar-ekonomi.jpg']},
 {t:'Meja Lipat Laptop',k:'Perabot Kos',c:'Seperti baru',m:'Swap',w:'Rak buku kecil / kipas angin',cod:1,by:'Dimas P.',d:'Dipakai 1 semester, kaki masih kokoh.',img:['img/folding-laptop-table.jpg']},
 {t:'Kemeja PMB Putih (M)',k:'Pakaian',c:'Baik',m:'Donate',cod:2,by:'Salsa N.',d:'Buat maba yang butuh kemeja putih untuk PMB. Sudah dicuci & disetrika.',img:['img/white-shirt-pmb.jpg']},
 {t:'Charger Laptop 65W USB-C',k:'Elektronik',c:'Layak pakai',m:'Sell',p:120000,cod:3,by:'Fajar H.',d:'Original, kabel ada sedikit lecet tapi normal.',img:['img/usb-c-laptop-charger-65w.jpg']},
 {t:'Kalkulator Casio fx-991ID',k:'Alat Tulis',c:'Baik',m:'Swap',w:'Buku Statistika Dasar',cod:0,by:'Nadia K.',d:'Semua tombol berfungsi, baterai baru diganti.',img:['img/casio-fx-991id-calculator.jpg']}
];

/* ---------- State ---------- */
const fresh=()=>({onb:0,email:'',uid:null,me:null,filter:{campus:null,area:'',mode:'Semua'},cache:{},q:'',cat:'Semua'});
let S=fresh();
const campusOf=id=>CAMPUS.find(c=>c.id===id)||{id,n:id||'Kampus',s:id||'Kampus',loc:'',dom:'',cod:[],area:[]};
const activeCampuses=()=>CAMPUS.filter(c=>c.active!==false||c.id===S.me?.campus);
const codName=i=>i.codPlace||campusOf(i.campus).cod[i.cod]||'Titik COD';
const PAY_BUCKET='payment-proofs';
let FEE=0,FEE_SET=0,SFEE=0,SFEE_SET=0,QRIS=null,QRIS_NAME='ReUse',QRIS_PAYLOAD=null,QRIS_DEMO=false,PAY_AUTO=false,REQ_V=false,REQUIRE_VERIFIED=false,VAPID=null;
const loadScript=src=>new Promise((res,rej)=>{if(document.querySelector(`script[src="${src}"]`))return res();const el=document.createElement('script');el.src=src;el.onload=res;el.onerror=rej;document.head.appendChild(el)});
async function loadSettings(){try{const {data}=await sb.from('settings').select('key,value');
  (data||[]).forEach(r=>{if(r.key==='post_fee')FEE_SET=+r.value||0;if(r.key==='sundul_fee')SFEE_SET=+r.value||0;if(r.key==='qris_url')QRIS=r.value||null;if(r.key==='qris_name')QRIS_NAME=r.value||'ReUse';if(r.key==='qris_payload')QRIS_PAYLOAD=r.value||null;if(r.key==='qris_demo')QRIS_DEMO=r.value===true;if(r.key==='pay_auto')PAY_AUTO=r.value===true;if(r.key==='require_verified')REQ_V=r.value===true;if(r.key==='vapid_public')VAPID=r.value});
  PAY_AUTO=PAY_AUTO&&QRIS_DEMO;REQUIRE_VERIFIED=REQ_V;FEE=QRIS||QRIS_PAYLOAD?FEE_SET:0;SFEE=QRIS||QRIS_PAYLOAD?SFEE_SET:0}catch(_){}}
async function loadCampuses(){try{const {data,error}=await sb.from('campuses').select('*').order('sort').order('name');
  if(!error&&data&&data.length)CAMPUS=data.map(c=>({id:c.id,n:c.name,s:c.short,loc:c.loc,dom:c.domain,cod:c.cod,area:c.areas||[],active:c.active,sort:c.sort}))}catch(_){}}
const myCampus=()=>campusOf(S.me?.campus);
const mapItem=r=>({id:r.id,owner:r.owner,t:r.title,k:r.category,c:r.condition,m:r.mode,p:r.price,w:r.wish,cod:r.cod,codPlace:r.cod_place,area:r.area,d:r.description,
  img:r.photos||[],by:r.profiles?.name||'Mahasiswa',sv:!!r.profiles?.verified_at,edited:r.edited_at?Date.parse(r.edited_at):0,campus:r.campus,ts:Date.parse(r.created_at),mine:r.owner===S.uid,
  status:r.status||'available',pay:r.pay_status||'approved',takenBy:r.taken_by,doneAt:r.done_at?Date.parse(r.done_at):null,bumpUntil:r.bumped_until?Date.parse(r.bumped_until):0,bumpAt:r.bumped_at?Date.parse(r.bumped_at):0});
const boosted=i=>i.bumpUntil>Date.now();
const leftTxt=ms=>{const h=Math.floor(ms/3600e3),m=Math.max(1,Math.round(ms%3600e3/60e3));return h?`${h} jam${m&&h<6?' '+m+' mnt':''}`:`${m} mnt`};
const cacheIt=i=>(S.cache[i.id]=i);
const seedFor=cid=>SEED.map((x,i)=>cacheIt({...x,id:'sample-'+cid+'-'+i,campus:cid,ts:Date.now()-(i+1)*3600e3*(i+2),sample:true}));

// Sinonim pencarian: kata di satu grup saling menemukan (mis. "rice cooker" ↔ "magic com")
const SYN=[['rice cooker','magic com','magicom','penanak nasi'],['kipas','fan'],['laptop','notebook'],['hp','handphone','ponsel','smartphone'],
  ['charger','casan','adaptor','adapter'],['buku','modul','diktat'],['kemeja','baju','kaos','atasan'],['celana','jeans'],['jaket','hoodie','sweater'],
  ['meja','desk'],['kursi','bangku'],['lemari','rak'],['kasur','matras'],['setrika','strika'],['dispenser','galon'],['kalkulator','calculator','casio'],
  ['sepatu','sneakers'],['tas','ransel','backpack'],['lampu','lamp'],['jas lab','snelli'],['headset','earphone','headphone','tws'],['monitor','layar'],
  ['sepeda','bike'],['helm','helmet'],['mouse','tetikus'],['keyboard','papan ketik']];
function searchTerms(q){const k=(q||'').toLowerCase().replace(/[%,()*"\\.:]/g,' ').replace(/\s+/g,' ').trim();if(!k)return[];
  const t=new Set([k]);SYN.forEach(g=>{if(g.some(w=>k.includes(w)))g.forEach(w=>t.add(w))});
  k.split(' ').filter(w=>w.length>=4).forEach(w=>t.add(w));return [...t].slice(0,14)}
const PAGE=24;
async function fetchItems({campus,area,mode,cat,q,min,max,sort='baru',page=0}){
  const terms=searchTerms(q);
  const base=()=>{let qb=sb.from('items').select(ITEM_SEL).eq('campus',campus).eq('status','available');
    if(area)qb=qb.eq('area',area);
    if(mode&&mode!=='Semua')qb=qb.eq('mode',mode);
    if(cat&&cat!=='Semua')qb=qb.eq('category',cat);
    if(min)qb=qb.gte('price',min);if(max)qb=qb.lte('price',max);
    if(terms.length)qb=qb.or(terms.flatMap(w=>[`title.ilike."%${w}%"`,`description.ilike."%${w}%"`]).join(','));
    return qb};
  let main=base();
  main=sort==='murah'?main.order('price',{ascending:true,nullsFirst:true}).order('created_at',{ascending:false})
      :sort==='mahal'?main.order('price',{ascending:false,nullsFirst:false}).order('created_at',{ascending:false})
      :main.order('created_at',{ascending:false});
  // Barang yang sedang disundul (24 jam) selalu di atas pada urutan "Terbaru", halaman pertama
  const withTop=sort==='baru'&&page===0;
  const [top,all]=await Promise.all([withTop?base().gt('bumped_until',new Date().toISOString()).order('bumped_at',{ascending:false}).limit(20):Promise.resolve({data:[]}),
    main.range(page*PAGE,page*PAGE+PAGE-1)]);
  if(all.error)throw all.error;
  const up=(top.data||[]).map(mapItem).filter(boosted),ids=new Set(up.map(i=>i.id));
  const list=[...up,...all.data.map(mapItem).filter(i=>!ids.has(i.id))].filter(i=>!BLOCKED.has(i.owner)).map(cacheIt);
  list.more=all.data.length===PAGE;list.skipIds=ids;return list;
}

/* ---------- Navigasi ---------- */
let cur='onb',curConv=null;
let termsFrom='onb';
function go(id,opts={}){
  if(S.me&&['onb','email','otp'].includes(id))id='home';
  if(id==='post'&&S.me&&!gate())return;
  if(id==='terms'&&cur!=='terms')termsFrom=cur;
  document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('on',s.id===id));
  cur=id;window.scrollTo(0,0);if(id!=='chat')curConv=null;
  $('#nav').hidden=!['home','search','chats','profile'].includes(id);window.csSync&&csSync(id);
  document.querySelectorAll('#nav [data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab===id));
  ({pay:()=>renderPay(opts.id,opts.kind),admin:renderAdmin,email:loadShowcase,onb:renderOnb,otp:startOtp,campus:renderCampus,home:renderHome,search:renderSearch,chats:renderChats,chat:()=>renderChat(opts.id),
    post:()=>resetPost(opts.edit),profile:renderProfile,terms:renderTerms,detail:()=>renderDetail(opts.id)}[id]||(()=>{}))();
}
document.addEventListener('click',e=>{
  const g=e.target.closest('[data-go]');if(g){e.preventDefault();go(g.dataset.go)}
  const t=e.target.closest('[data-tab]');if(t)go(t.dataset.tab);
  const l=e.target.closest('[data-lock]');if(l)e.preventDefault();
});

let tt;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2400)}
function modal(html){$('#modal').innerHTML=html;hydrate($('#modal'));$('#scrim').classList.add('on')}
const closeModal=()=>$('#scrim').classList.remove('on');
$('#scrim').addEventListener('click',e=>{if(e.target.id==='scrim'||e.target.closest('[data-close]'))closeModal()});




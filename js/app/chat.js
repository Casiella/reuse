/* ReUse · Chat & realtime. Semua file js/app/*.js berbagi satu ruang lingkup global (classic script), dimuat berurutan di index.html. */
/* ---------- PBI-08 · Chat realtime + 3 template pesan ---------- */
async function openChatFor(i){const B=$('#dChat');if(B)B.disabled=true;
  try{
    let {data,error}=await sb.from('conversations').select('id').eq('item_id',i.id).eq('buyer_id',S.uid).maybeSingle();
    if(error)throw error;
    if(!data){const r=await sb.from('conversations').insert({item_id:i.id,buyer_id:S.uid,seller_id:i.owner}).select('id').single();
      if(r.error&&r.error.code==='23505')({data}=await sb.from('conversations').select('id').eq('item_id',i.id).eq('buyer_id',S.uid).single());
      else if(r.error)throw r.error;else data=r.data;}
    go('chat',{id:data.id});
  }catch(e){toast(errMsg(e));if(B)B.disabled=false}}
const hm=ts=>new Date(ts).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'});
const dayTxt=ts=>{const d=new Date(ts),t=new Date();const y=new Date(t);y.setDate(t.getDate()-1);
  return d.toDateString()===t.toDateString()?'Hari ini':d.toDateString()===y.toDateString()?'Kemarin':d.toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'})};
const otherName=cv=>cv.buyer_id===S.uid?cv.seller?.name:cv.buyer?.name;

/* Tanda dibaca: ✓ terkirim, ✓✓ hijau = sudah dibaca lawan bicara */
const myReadAt=cv=>Date.parse(cv.buyer_id===S.uid?cv.buyer_read_at:cv.seller_read_at)||0;
const theirReadAt=cv=>Date.parse(cv.buyer_id===S.uid?cv.seller_read_at:cv.buyer_read_at)||0;
let UNREAD={};
async function refreshUnread(){const {data,error}=await sb.rpc('unread_counts');if(error)return UNREAD;
  UNREAD={};(data||[]).forEach(r=>UNREAD[r.conversation_id]=+r.n);
  const tot=Object.values(UNREAD).reduce((a,b)=>a+b,0);$('#nDot').hidden=!tot;$('#nDot').textContent=tot>9?'9+':tot||'';return UNREAD}
let chatsT;const renderChatsSoon=()=>{clearTimeout(chatsT);chatsT=setTimeout(()=>cur==='chats'&&renderChats(),250)};
async function renderChats(){const L=$('#cList');
  if(!L.children.length)L.innerHTML=`<div class="empty">Memuat chat…</div>`;
  const [{data,error}]=await Promise.all([sb.from('conversations').select(CONV_SEL).order('last_message_at',{ascending:false}),refreshUnread()]);
  if(cur!=='chats')return;
  if(error){L.innerHTML=`<div class="empty">${esc(errMsg(error))}</div>`;return}
  L.innerHTML=data.length?data.map(cv=>{const n=UNREAD[cv.id]||0,mineLast=cv.last_sender===S.uid,seen=mineLast&&theirReadAt(cv)>=Date.parse(cv.last_message_at);
    return `<button class="crow-i ${n?'unread':''}" data-cv="${cv.id}"><img src="${esc(cv.items?.photos?.[0]||'')}" alt="">
    <div class="tx"><b>${esc(otherName(cv)||'Mahasiswa')}</b><small>${cv.seller_id===S.uid?'Barangmu · ':''}${esc(cv.items?.title||'Barang dihapus')}</small>
    <p>${mineLast&&cv.last_message?`<i class="tk ${seen?'rd':''}" aria-label="${seen?'Dibaca':'Terkirim'}">${svg(seen?'dbl':'check')}</i>`:''}${cv.last_message?(mineLast?'Kamu: ':'')+esc(cv.last_message):'Belum ada pesan'}</p></div>
    <div class="cmeta"><time>${ago(Date.parse(cv.last_message_at))}</time>${n?`<em class="ub" aria-label="${n} pesan belum dibaca">${n>99?'99+':n}</em>`:''}</div></button>`}).join('')
   :`<div class="empty">Belum ada chat.<br>Buka barang di beranda lalu ketuk <b>Chat pemilik</b>.</div>`;}
$('#cList').onclick=e=>{const b=e.target.closest('[data-cv]');if(b)go('chat',{id:b.dataset.cv})};

let seenMsg=new Set(),lastDay='',OTHER_READ=0,readT;
function paintTicks(){document.querySelectorAll('#msgs .msg.me:not(.pending):not(.rd)').forEach(el=>{if(+el.dataset.ts<=OTHER_READ){el.classList.add('rd');const t=el.querySelector('.tk');if(t)t.innerHTML=svg('dbl')}})}
function markRead(id){clearTimeout(readT);readT=setTimeout(async()=>{if(cur!=='chat'||curConv!==id||document.hidden)return;await sb.rpc('mark_read',{p_conv:id});refreshUnread()},300)}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&cur==='chat'&&curConv)markRead(curConv)});
function appendMsg(m,pending){if(m.id&&seenMsg.has(m.id))return;if(m.id)seenMsg.add(m.id);
  const M=$('#msgs');M.querySelector('.chempty')?.remove();
  const d=dayTxt(m.created_at);if(d!==lastDay){lastDay=d;M.insertAdjacentHTML('beforeend',`<div class="mday">${d}</div>`)}
  const me=m.sender===S.uid,ts=Date.parse(m.created_at),rd=me&&!pending&&ts<=OTHER_READ;
  const img=m.image_path?`<button type="button" class="mimg" data-img="${esc(m.image_path)}"><img alt="Foto" ${m._local?`src="${m._local}"`:''}></button>`:'';
  const body=m.image_path&&m.body==='📷 Foto'?'':esc(m.body);
  M.insertAdjacentHTML('beforeend',`<div class="msg ${me?'me':''} ${pending?'pending':''} ${rd?'rd':''} ${img?'hasimg':''}" ${m.id?`data-mid="${m.id}"`:''} data-ts="${ts}">${img}${body}<time>${hm(m.created_at)}${me?`<i class="tk">${svg(rd?'dbl':'check')}</i>`:''}</time></div>`);
  if(m.image_path&&!m._local)loadChatImg(M.lastElementChild.querySelector('.mimg img'),m.image_path);
  M.scrollTop=M.scrollHeight;}
// Foto chat disimpan privat: ditampilkan lewat link bertanda tangan (berlaku 1 jam)
const IMGURL={};
async function loadChatImg(el,path){if(!el)return;
  if(!IMGURL[path]){const {data}=await sb.storage.from('chat-images').createSignedUrl(path,3600);IMGURL[path]=data?.signedUrl||''}
  el.src=IMGURL[path];el.onload=()=>{const M=$('#msgs');if(M.scrollHeight-M.scrollTop-M.clientHeight<260)M.scrollTop=M.scrollHeight}}
$('#msgs').addEventListener('click',e=>{const b=e.target.closest('[data-img]');if(!b)return;const src=b.querySelector('img')?.src;
  if(src)modal(`<img src="${src}" alt="Foto" style="width:100%;border-radius:12px;display:block"><button class="btn" data-close style="margin-top:12px">Tutup</button>`)});
function templates(cv){const it=cv.items||{},cod=it.cod_place||campusOf(it.campus).cod[it.cod]||'titik COD';
  if(cv.seller_id===S.uid)return['Masih ada, kak!',`Bisa ketemu di ${cod} ya.`,'Kapan kamu bisa COD?'];
  return[`Halo, ${it.title||'barang ini'} masih ada?`,`Bisa COD di ${cod}?`,
    it.mode==='Sell'?'Harganya masih bisa nego?':it.mode==='Swap'?`Aku punya barang buat ditukar, boleh kirim fotonya?`:'Boleh aku ambil barangnya?'];}
let chOther=null;
async function renderChat(id){curConv=id;seenMsg=new Set();lastDay='';OTHER_READ=0;$('#chFlag').hidden=true;$('#chBlock').hidden=true;$('#chComp').hidden=false;
  $('#msgs').innerHTML='<div class="chempty">Memuat pesan…</div>';$('#chHead').innerHTML='';$('#tpls').innerHTML='';$('#chI').value='';
  const [{data:cv,error},{data:msgs},{data:deals},{data:blk}]=await Promise.all([
    sb.from('conversations').select(CONV_SEL).eq('id',id).single(),
    sb.from('messages').select('*').eq('conversation_id',id).order('created_at',{ascending:true}).limit(500),
    sb.from('deals').select('*').eq('conversation_id',id).order('created_at',{ascending:true}),
    sb.rpc('chat_blocked',{p_conv:id})]);
  if(curConv!==id)return;
  if(error||!cv){toast('Chat tidak ditemukan');go('chats');return}
  curCv=cv;OTHER_READ=theirReadAt(cv);const it=cv.items||{};markRead(id);
  const other=cv.buyer_id===S.uid?cv.seller_id:cv.buyer_id,oname=otherName(cv)||'pengguna ini';chOther=other;
  const repArgs={target:other,name:oname,item:it.id&&(it.owner===S.uid?it.taken_by:it.owner)===other?it.id:null,title:it.title,conv:cv.id};
  $('#chFlag').hidden=false;$('#chFlag').onclick=()=>{const mine=BLOCKED.has(other);
    modal(`<h2>${esc(oname)}</h2><div class="menu">
      <button data-m="rep">${svg('flag')}<span><b>Laporkan ke admin</b><small>Bisa lampirkan isi chat & foto sebagai bukti</small></span></button>
      <button data-m="blk">${svg('shield')}<span><b>${mine?'Buka blokir':'Blokir'}</b><small>${mine?'Kalian bisa saling mengirim pesan lagi':'Hentikan pesan & sembunyikan barangnya'}</small></span></button>
      ${it.id?`<button data-m="item">${svg('box')}<span><b>Lihat barang</b><small>${esc(it.title||'')}</small></span></button>`:''}</div>
      <button class="btn ghost" data-close>Tutup</button>`);
    $('#modal .menu').onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;const m=b.dataset.m;
      if(m==='rep'){gate()&&reportModal(repArgs);return}
      if(m==='item'){closeModal();openDetail(it.id);return}
      if(mine)unblockUser(other,oname,()=>{closeModal();renderChat(id)});else blockUser(other,oname,()=>renderChat(id))}};
  if(blk){const mine=BLOCKED.has(other);$('#chComp').hidden=true;$('#chBlock').hidden=false;
    $('#chBlock').innerHTML=mine?`${svg('shield')}<span>Kamu memblokir ${esc(oname)}.</span><button class="btn sm ghost" id="chUnb">Buka blokir</button>`:`${svg('shield')}<span>Kamu tidak bisa membalas percakapan ini.</span>`;
    if($('#chUnb'))$('#chUnb').onclick=()=>unblockUser(other,oname,()=>renderChat(id))}
  $('#chHead').innerHTML=`<img src="${esc(it.photos?.[0]||'')}" alt=""><div><b>${esc(otherName(cv)||'Mahasiswa')} <span class="vb">${VB}</span></b><small>${esc(it.title||'Barang dihapus')} · ${it.mode==='Sell'?rp(it.price):it.mode==='Swap'?'Tukar':'Gratis'}</small></div>`;
  $('#chHead').onclick=()=>it.id&&openDetail(it.id);
  const feed=[...(msgs||[]).map(m=>({...m,_t:'m'})),...(deals||[]).map(d=>({...d,_t:'d'}))].sort((a,b)=>a.created_at<b.created_at?-1:1);
  $('#msgs').innerHTML=feed.length?'':`<div class="chempty">Mulai obrolan dengan ${esc(otherName(cv)||'pemilik')}.<br>Pakai template di bawah, atau ketuk ikon kalender untuk mengatur COD.</div>`;
  feed.forEach(x=>x._t==='m'?appendMsg(x):putDeal(x));
  $('#chCod').hidden=!it.id||it.status==='done';
  $('#chRate').hidden=true;
  if(it.status==='done'&&it.taken_by===S.uid)myReview(it.id).then(r=>{if(curConv!==id||r)return;const b=$('#chRate');b.hidden=false;
    b.onclick=()=>rateModal({id:it.id,t:it.title,owner:it.owner,by:otherName(cv)},null)});
  $('#tpls').innerHTML=templates(cv).map(t=>`<button type="button">${esc(t)}</button>`).join('');
}
$('#tpls').onclick=e=>{const b=e.target.closest('button');if(b&&gate()){sendMsg(b.textContent);$('#tpls').scrollTo({left:0,behavior:'smooth'})}};
$('#chF').onsubmit=e=>{e.preventDefault();const v=$('#chI').value.trim();if(v&&gate()){$('#chI').value='';sendMsg(v)}};
$('#chImg').onclick=()=>gate()&&$('#chImgI').click();
$('#chImgI').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f||!f.type.startsWith('image/'))return;
  if(f.size>10*1024*1024){toast('Foto lebih dari 10 MB');return}
  let ph;try{ph=await shrinkTo(f,1280)}catch(_){toast('Gagal membaca foto');return}
  const id=curConv,cap=$('#chI').value.trim();$('#chI').value='';
  const path=`${id}/${S.uid}-${Date.now()}.jpg`;
  const tmp={body:cap||'📷 Foto',image_path:path,_local:ph.url,sender:S.uid,created_at:new Date().toISOString()};appendMsg(tmp,true);const tmpEl=$('#msgs .msg.pending:last-child');
  const up=await sb.storage.from('chat-images').upload(path,ph.blob,{contentType:'image/jpeg'});
  if(up.error){tmpEl?.remove();toast('Foto gagal dikirim: '+errMsg(up.error));return}
  IMGURL[path]=ph.url;
  const {data,error}=await sb.from('messages').insert({conversation_id:id,sender:S.uid,body:cap||'📷 Foto',image_path:path}).select().single();
  if(error){tmpEl?.remove();sb.storage.from('chat-images').remove([path]);toast('Foto gagal dikirim: '+errMsg(error));return}
  if(seenMsg.has(data.id)){tmpEl?.remove();return}
  seenMsg.add(data.id);if(tmpEl){tmpEl.classList.remove('pending');tmpEl.dataset.mid=data.id;tmpEl.dataset.ts=Date.parse(data.created_at)}};
$('#chBack').onclick=()=>go('chats');
async function sendMsg(body){const id=curConv;if(!id)return;
  const tmp={body,sender:S.uid,created_at:new Date().toISOString()};appendMsg(tmp,true);const tmpEl=$('#msgs .msg.pending:last-child');
  const {data,error}=await sb.from('messages').insert({conversation_id:id,sender:S.uid,body}).select().single();
  if(error){tmpEl?.remove();toast('Pesan gagal terkirim: '+errMsg(error));$('#chI').value=body;if(/menghubungi pengguna ini/.test(error.message))renderChat(id);return}
  if(seenMsg.has(data.id)){tmpEl?.remove();return}
  seenMsg.add(data.id);if(tmpEl){tmpEl.classList.remove('pending');tmpEl.dataset.mid=data.id;tmpEl.dataset.ts=Date.parse(data.created_at)}}

/* ---------- Realtime: beranda live + pesan masuk ---------- */
let channel=null,homeT;
function startRealtime(){refreshUnread();if(channel)return;
  channel=sb.channel('reuse-live')
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'items'},({new:r})=>{
     if(r.owner===S.uid)return;
     if(cur==='home'&&r.campus===S.filter.campus){clearTimeout(homeT);homeT=setTimeout(renderHome,400);toast('Ada barang baru di '+campusOf(r.campus).s)}})
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'messages'},({new:m})=>{
     if(cur==='chat'&&m.conversation_id===curConv){appendMsg(m);if(m.sender!==S.uid)markRead(m.conversation_id);return}
     if(m.sender===S.uid)return;
     if(cur==='chats')renderChatsSoon();else{refreshUnread();toast('Pesan baru: '+(m.image_path&&m.body==='📷 Foto'?'📷 Foto':m.body.slice(0,40)))}})
   .on('postgres_changes',{event:'UPDATE',schema:'public',table:'conversations'},({new:cv})=>{
     if(cur==='chat'&&cv.id===curConv){const t=theirReadAt(cv);if(t>OTHER_READ){OTHER_READ=t;paintTicks()}}
     else if(cur==='chats')renderChatsSoon()})
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'reports'},({new:r})=>{if(!S.admin||r.reporter===S.uid)return;
     refreshPending();toast('Komplain baru masuk. Buka Profil → Panel admin.');if(cur==='admin'&&admTab==='komplain')renderAdmin()})
   .on('postgres_changes',{event:'UPDATE',schema:'public',table:'reports'},({new:r})=>{if(S.admin)refreshPending();if(r.reporter!==S.uid)return;
     toast(`Komplainmu ${RSTAT[r.status].toLowerCase()}${r.admin_note?': '+r.admin_note:''}`);if(cur==='profile')renderProfile()})
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'deals'},({new:d})=>onDeal(d,true))
   .on('postgres_changes',{event:'UPDATE',schema:'public',table:'deals'},({new:d})=>onDeal(d,false))
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'payments'},({new:p})=>{if(!S.admin||p.owner===S.uid||p.status!=='pending')return;
     refreshPending();toast('Bukti bayar baru masuk. Buka Profil → Panel admin.');if(cur==='admin'&&admTab==='bayar')renderAdmin()})
   .on('postgres_changes',{event:'UPDATE',schema:'public',table:'items'},({new:r,old:o})=>{
     if(r.taken_by===S.uid&&r.status==='done'&&r.owner!==S.uid){delete S.cache[r.id];$('#pfDot').hidden=false;
       toast(`“${r.title}” sudah jadi milikmu. Beri rating penjual di Profil.`);if(cur==='profile')renderProfile()}})
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'reviews'},({new:v})=>{if(v.seller!==S.uid)return;
     toast(`Kamu dapat rating ${v.stars}★ dari pembeli`);if(cur==='profile')renderProfile()})
   .on('postgres_changes',{event:'UPDATE',schema:'public',table:'payments'},({new:p})=>{if(S.admin)refreshPending();if(p.owner!==S.uid)return;
     delete S.cache[p.item_id];const sd=p.kind==='sundul';
     toast(p.status==='approved'?(sd?'Sundul disetujui. Barangmu di urutan teratas 24 jam!':'Pembayaran disetujui. Barangmu sudah tampil!'):(sd?'Bayar sundul ditolak':'Pembayaran ditolak')+(p.note?': '+p.note:''));
     if(cur==='pay'&&payItem===p.item_id)renderPay(p.item_id,payKind);else if(cur==='detail'&&sd)renderDetail(p.item_id);else if(cur==='profile')renderProfile();})
   .subscribe();}
function onDeal(d,isNew){
  if(cur==='chat'&&d.conversation_id===curConv){putDeal(d);return}
  const fromOther=isNew?d.proposer!==S.uid:d.proposer===S.uid;
  if(!fromOther)return;
  if(cur==='chats')renderChatsSoon();else{$('#nDot').hidden=false;toast(isNew?'Ajakan COD baru di chat':'Ajakan COD-mu '+DEAL_TXT[d.status].toLowerCase())}}


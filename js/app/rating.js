/* ReUse · Rating penjual. Semua file js/app/*.js berbagi satu ruang lingkup global (classic script), dimuat berurutan di index.html. */
/* ---------- Rating penjual ---------- */
const fmtStar=n=>Number(n).toLocaleString('id-ID',{minimumFractionDigits:1,maximumFractionDigits:1});
const starRow=n=>`<span class="stars">${[1,2,3,4,5].map(k=>`<i class="${n>=k-.25?'on':n>=k-.75?'half':''}">${svg('star')}</i>`).join('')}</span>`;
async function sellerRating(uid){const {data}=await sb.from('seller_ratings').select('avg_stars,total').eq('seller',uid).maybeSingle();return data}
async function myReview(itemId){const {data}=await sb.from('reviews').select('*').eq('item_id',itemId).eq('reviewer',S.uid).maybeSingle();return data}
async function toRate(){const [{data:got},{data:mine}]=await Promise.all([
  sb.from('items').select('id,title,photos,owner,profiles!items_owner_fkey(name)').eq('taken_by',S.uid).eq('status','done').order('done_at',{ascending:false}),
  sb.from('reviews').select('item_id').eq('reviewer',S.uid)]);
  const done=new Set((mine||[]).map(r=>r.item_id));return (got||[]).filter(x=>!done.has(x.id)&&x.owner!==S.uid)}
async function loadRateBtn(b,uid){if(!b)return;const r=await sellerRating(uid);if(!b.isConnected)return;
  b.innerHTML=r&&r.total?`${svg('star')}<b>${fmtStar(r.avg_stars)}</b><small>${r.total} ulasan</small>`:`<small>Belum ada ulasan</small>`;
  b.disabled=!(r&&r.total);b.onclick=()=>reviewsModal(uid,b.dataset.name)}
async function reviewsModal(uid,name){modal(`<h2>Ulasan untuk ${esc(name||'penjual')}</h2><p>Memuat…</p>`);
  const [r,{data}]=await Promise.all([sellerRating(uid),sb.from('reviews').select('*, items(title), rv:profiles!reviews_reviewer_fkey(name)').eq('seller',uid).order('created_at',{ascending:false}).limit(50)]);
  modal(`<h2>Ulasan untuk ${esc(name||'penjual')}</h2>
   ${r&&r.total?`<div class="rsum"><b>${fmtStar(r.avg_stars)}</b>${starRow(r.avg_stars)}<span>${r.total} ulasan</span></div>`:''}
   <div class="rlist">${(data||[]).map(v=>`<div class="rv" data-rv="${v.id}"><div class="rvh">${starRow(v.stars)}<small>${esc(v.rv?.name||'Pembeli')} · ${ago(Date.parse(v.created_at))} lalu</small>${S.admin||v.reviewer===S.uid?`<button class="adel" data-rvdel="${v.id}" aria-label="Hapus ulasan">${svg('trash')}</button>`:''}</div>
     ${v.comment?`<p>${esc(v.comment)}</p>`:''}<small class="rvi">Barang: ${esc(v.items?.title||'dihapus')}</small></div>`).join('')||'<p class="muted">Belum ada ulasan.</p>'}</div>
   <button class="btn" data-close>Tutup</button>`);
  $('#modal').onclick=async e=>{const d=e.target.closest('[data-rvdel]');if(!d)return;if(!confirm('Hapus ulasan ini?'))return;
    const {error}=await sb.from('reviews').delete().eq('id',d.dataset.rvdel);if(error){toast(errMsg(error));return}toast('Ulasan dihapus');reviewsModal(uid,name)}}
function rateModal(it,existing){let st=existing?.stars||0;
  modal(`<div class="mi" data-ic="star"></div><h2>Beri rating ${esc(it.by||'penjual')}</h2><p>Untuk “${esc(it.t)}”. Rating membantu mahasiswa lain memilih penjual yang terpercaya.</p>
   <div class="starpick" id="spk">${[1,2,3,4,5].map(k=>`<button type="button" data-k="${k}" aria-label="${k} bintang">${svg('star')}</button>`).join('')}</div>
   <div class="stl" id="stl"></div>
   <textarea class="field" id="rvC" rows="3" maxlength="300" placeholder="Ceritakan pengalamanmu (opsional)">${esc(existing?.comment||'')}</textarea>
   <div class="err" id="rvE"></div>
   <div class="row2"><button class="btn ghost" data-close>Nanti</button><button class="btn" id="rvOk">Kirim rating</button></div>`);
  const LBL=['','Buruk','Kurang','Cukup','Baik','Sangat baik'];
  const draw=()=>{[...$('#spk').children].forEach((b,k)=>b.classList.toggle('on',k<st));$('#stl').textContent=st?LBL[st]:'Ketuk bintang'};draw();
  $('#spk').onclick=e=>{const b=e.target.closest('[data-k]');if(b){st=+b.dataset.k;$('#rvE').textContent='';draw()}};
  $('#rvOk').onclick=async()=>{if(!st){$('#rvE').textContent='Pilih jumlah bintang dulu.';return}
    $('#rvOk').disabled=true;const comment=$('#rvC').value.trim()||null;
    const {error}=existing?await sb.from('reviews').update({stars:st,comment}).eq('id',existing.id)
      :await sb.from('reviews').insert({item_id:it.id,seller:it.owner,reviewer:S.uid,stars:st,comment});
    if(error){$('#rvE').textContent=errMsg(error);$('#rvOk').disabled=false;return}
    closeModal();toast('Terima kasih! Rating terkirim.');if(cur==='profile')renderProfile();else if(cur==='detail')renderDetail(it.id);else if(cur==='chat')$('#chRate').hidden=true}}


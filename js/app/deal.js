/* ReUse · Kartu kesepakatan COD. Semua file js/app/*.js berbagi satu ruang lingkup global (classic script), dimuat berurutan di index.html. */
/* ---------- PBI-09 · Kartu kesepakatan COD di chat ---------- */
let curCv=null;
const fmtMeet=ts=>new Date(ts).toLocaleString('id-ID',{weekday:'long',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const DEAL_TXT={proposed:'Menunggu jawaban',accepted:'Disepakati',declined:'Ditolak',cancelled:'Dibatalkan'};
function dealHTML(d){const mine=d.proposer===S.uid,open=d.status==='proposed';
  return `<div class="deal ${mine?'me':''} st-${d.status}" data-deal="${d.id}">
   <div class="dh">${svg('cal')}<b>${mine?'Ajakan COD kamu':'Ajakan COD'}</b><span class="dst">${DEAL_TXT[d.status]}</span></div>
   <div class="dr">${svg('cal')}<span>${esc(fmtMeet(d.meet_at))}</span></div>
   <div class="dr">${svg('pin')}<span>${esc(d.place)}</span><a class="maplink" href="${mapsUrl(d.place,campusOf(curCv?.items?.campus||S.me?.campus))}" target="_blank" rel="noopener">${svg('map')}Peta</a></div>
   ${open&&!mine?`<div class="da"><button class="btn ghost" data-dact="declined">Tolak</button><button class="btn" data-dact="accepted">Terima</button></div>`:''}
   ${open&&mine?`<div class="da"><button class="btn ghost" data-dact="cancelled">Batalkan</button></div>`:''}
   <time>${hm(d.created_at)}</time></div>`;}
function putDeal(d){const M=$('#msgs'),old=M.querySelector(`[data-deal="${d.id}"]`);
  if(old){old.outerHTML=dealHTML(d);return}
  M.querySelector('.chempty')?.remove();
  const day=dayTxt(d.created_at);if(day!==lastDay){lastDay=day;M.insertAdjacentHTML('beforeend',`<div class="mday">${day}</div>`)}
  M.insertAdjacentHTML('beforeend',dealHTML(d));M.scrollTop=M.scrollHeight;}
$('#msgs').addEventListener('click',async e=>{const b=e.target.closest('[data-dact]');if(!b)return;
  const id=b.closest('[data-deal]').dataset.deal;b.disabled=true;
  const {data,error}=await sb.from('deals').update({status:b.dataset.dact}).eq('id',id).select().single();
  if(error){toast(errMsg(error));b.disabled=false;return}putDeal(data);
  if(data.status==='accepted')toast('COD disepakati. Jangan lupa tandai selesai setelah barang berpindah tangan.');});
function proposeDeal(){if(!curCv)return;const it=curCv.items||{},c=campusOf(it.campus);
  const t=new Date(Date.now()+864e5);const dd=t.toISOString().slice(0,10);
  modal(`<div class="mi" data-ic="cal"></div><h2>Atur waktu & tempat COD</h2>
   <label class="lbl" for="dlD">Tanggal</label><input class="field" type="date" id="dlD" value="${dd}" min="${new Date().toISOString().slice(0,10)}">
   <label class="lbl" for="dlT">Jam</label><input class="field" type="time" id="dlT" value="13:00">
   <label class="lbl" for="dlP">Tempat</label><select class="field" id="dlP">${[...new Set([it.cod_place,...c.cod].filter(Boolean))].map(n=>`<option ${n===(it.cod_place||c.cod[it.cod])?'selected':''}>${esc(n)}</option>`).join('')}<option value="">Tempat lain…</option></select>
   <input class="field" id="dlO" placeholder="Tulis tempat lain" maxlength="80" hidden style="margin-top:8px">
   <div class="err" id="dlE"></div>
   <div class="row2"><button class="btn ghost" data-close>Batal</button><button class="btn" id="dlOk">Kirim ajakan</button></div>`);
  $('#dlP').onchange=()=>{$('#dlO').hidden=!!$('#dlP').value};
  $('#dlOk').onclick=async()=>{const place=($('#dlP').value||$('#dlO').value).trim();
    const when=new Date(`${$('#dlD').value}T${$('#dlT').value||'00:00'}`);
    if(isNaN(when)){$('#dlE').textContent='Isi tanggal dan jam.';return}
    if(when<Date.now()){$('#dlE').textContent='Waktu COD sudah lewat.';return}
    if(place.length<2){$('#dlE').textContent='Isi tempat COD.';return}
    $('#dlOk').disabled=true;
    const {data,error}=await sb.from('deals').insert({conversation_id:curConv,proposer:S.uid,meet_at:when.toISOString(),place}).select().single();
    if(error){$('#dlE').textContent=errMsg(error);$('#dlOk').disabled=false;return}
    closeModal();putDeal(data);};
}
$('#chCod').onclick=()=>gate()&&proposeDeal();


/* ReUse · Posting barang. Semua file js/app/*.js berbagi satu ruang lingkup global (classic script), dimuat berurutan di index.html. */
/* ---------- PBI-02 · Posting → Supabase (Storage + tabel items) ---------- */
let P;
// editId: barang milik sendiri yang sedang diedit (null = posting baru)
async function resetPost(editId){P={photos:[],mode:null,cod:null,busy:false,edit:null};['pT','pK','pC','pP','pW','pD'].forEach(id=>$('#'+id).value='');
  $('#pA').innerHTML='<option value="">Pilih area kos</option>'+myCampus().area.map(a=>`<option>${esc(a)}</option>`).join('');
  $('#post h1').textContent=editId?'Edit barang':'Posting barang';
  $('#postB').disabled=false;$('#postB').textContent=editId?'Simpan perubahan':'Posting barang';
  document.querySelectorAll('#postF .err').forEach(e=>e.textContent='');
  if(editId){let i=S.cache[editId];
    if(!i){const {data}=await sb.from('items').select(ITEM_SEL).eq('id',editId).maybeSingle();if(data)i=cacheIt(mapItem(data))}
    if(!i||!i.mine){toast('Barang tidak bisa diedit');go('home');return}
    P.edit=i;P.photos=i.img.map(u=>({url:u,existing:true}));P.mode=i.m;
    const c=myCampus();P.cod=i.codPlace&&c.cod.includes(i.codPlace)?c.cod.indexOf(i.codPlace):(i.cod<c.cod.length?i.cod:null);
    $('#pT').value=i.t;$('#pK').value=i.k;$('#pC').value=i.c;$('#pP').value=i.p?Number(i.p).toLocaleString('id-ID'):'';$('#pW').value=i.w||'';$('#pD').value=i.d||'';
    if(i.area&&![...$('#pA').options].some(o=>o.value===i.area))$('#pA').insertAdjacentHTML('beforeend',`<option>${esc(i.area)}</option>`);$('#pA').value=i.area||'';}
  renderPhotos();renderMode();renderCod();}
function renderPhotos(){$('#phC').textContent=`(${P.photos.length}/5 · minimal 1)`;
  $('#phL').innerHTML=P.photos.map((s,i)=>`<div class="ph"><img src="${s.url}" alt=""><button type="button" class="x" data-rm="${i}">${svg('x')}</button>${i===0?'<span class="cv">Sampul</span>':''}</div>`).join('')
   +(P.photos.length<5?`<button type="button" class="addph" id="addPh">${svg('camera')}Tambah</button>`:'');}
$('#phL').addEventListener('click',e=>{const r=e.target.closest('[data-rm]');if(r){const ph=P.photos[+r.dataset.rm];if(!ph.existing)URL.revokeObjectURL(ph.url);P.photos.splice(+r.dataset.rm,1);renderPhotos();return}
  if(e.target.closest('#addPh'))$('#phI').click();});
function shrinkTo(file,max){return new Promise((res,rej)=>{const u=URL.createObjectURL(file);const im=new Image();im.onerror=()=>{URL.revokeObjectURL(u);rej()};im.onload=()=>{
  const k=Math.min(1,max/Math.max(im.width,im.height));const cv=document.createElement('canvas');cv.width=Math.round(im.width*k);cv.height=Math.round(im.height*k);
  cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);URL.revokeObjectURL(u);
  cv.toBlob(b=>b?res({blob:b,url:URL.createObjectURL(b)}):rej(),'image/jpeg',.82)};im.src=u})}
function shrink(file){return new Promise((res,rej)=>{const u=URL.createObjectURL(file);const im=new Image();im.onerror=()=>{URL.revokeObjectURL(u);rej()};im.onload=()=>{
  const k=Math.min(1,800/Math.max(im.width,im.height));const cv=document.createElement('canvas');cv.width=Math.round(im.width*k);cv.height=Math.round(im.height*k);
  cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);URL.revokeObjectURL(u);
  cv.toBlob(b=>b?res({blob:b,url:URL.createObjectURL(b)}):rej(),'image/jpeg',.8)};im.src=u})}
$('#phI').onchange=async e=>{const files=[...e.target.files].filter(f=>f.type.startsWith('image/'));e.target.value='';
  const room=5-P.photos.length;if(files.length>room)toast('Maksimal 5 foto');
  for(const f of files.slice(0,room)){if(f.size>10*1024*1024){toast(f.name+' lebih dari 10 MB');continue}
    try{P.photos.push(await shrink(f))}catch(_){toast('Gagal membaca '+f.name)}}
  $('#e-photos').textContent='';renderPhotos();};
function renderMode(){document.querySelectorAll('#seg button').forEach(b=>b.classList.toggle('on',b.dataset.m===P.mode));
  ['Sell','Swap','Donate'].forEach(m=>$('#m'+m).hidden=P.mode!==m);}
$('#seg').onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;P.mode=b.dataset.m;$('#e-mode').textContent='';renderMode()};
$('#pP').oninput=e=>{const n=e.target.value.replace(/\D/g,'').slice(0,9);e.target.value=n?Number(n).toLocaleString('id-ID'):''};
function renderCod(){const c=myCampus();
  $('#map').innerHTML=`<svg class="bg" viewBox="0 0 100 60" preserveAspectRatio="none"><path d="M0 40 C25 34 40 48 60 38 S90 30 100 34" stroke="#fff" stroke-width="3.5" fill="none"/><path d="M48 0 C46 20 54 40 50 60" stroke="#fff" stroke-width="2.5" fill="none"/><rect x="8" y="6" width="22" height="12" rx="2" fill="#DCE8D4"/><rect x="62" y="44" width="26" height="12" rx="2" fill="#DCE8D4"/><circle cx="84" cy="12" r="7" fill="#CFE0C5"/></svg>`
   +c.cod.map((n,i)=>`<button type="button" class="pin ${P.cod===i?'on':''}" style="left:${PINPOS[i][0]}%;top:${PINPOS[i][1]+14}%" data-cod="${i}"><span class="dot">${svg('pin')}</span><small>${esc(n)}</small></button>`).join('');
  $('#cods').innerHTML=c.cod.map((n,i)=>`<label><input type="radio" name="cod" value="${i}" ${P.cod===i?'checked':''}><span><b style="font-weight:500">${esc(n)}</b><span>${c.s} · area kampus</span></span></label>`).join('');}
const pickCod=i=>{P.cod=i;$('#e-cod').textContent='';renderCod()};
$('#map').onclick=e=>{const p=e.target.closest('[data-cod]');if(p)pickCod(+p.dataset.cod)};
$('#cods').onchange=e=>pickCod(+e.target.value);
['pT','pK','pC','pP','pW'].forEach(id=>$('#'+id).addEventListener('input',()=>{const m={pT:'title',pK:'cat',pC:'cond',pP:'price',pW:'wish'}[id];$('#e-'+m).textContent=''}));
$('#postX').onclick=()=>{if(P.busy)return;const dirty=P.photos.length||$('#pT').value.trim();
  const back=()=>P.edit?go('detail',{id:P.edit.id}):go('home');
  if(P.edit){back();return}
  if(dirty){modal(`<h2>Batalkan posting?</h2><p>Foto dan isian yang sudah kamu buat akan hilang.</p><div class="row2"><button class="btn ghost" data-close>Lanjut isi</button><button class="btn" id="disc">Buang</button></div>`);$('#disc').onclick=()=>{closeModal();back()}}
  else back();};
const pathFromUrl=u=>{const k='/'+BUCKET+'/';const i=u.indexOf(k);return i<0?null:decodeURIComponent(u.slice(i+k.length))};
$('#postF').onsubmit=async e=>{e.preventDefault();if(P.busy)return;const er={};
  const t=$('#pT').value.trim(),k=$('#pK').value,c=$('#pC').value,price=+$('#pP').value.replace(/\D/g,''),w=$('#pW').value.trim();
  if(!P.photos.length)er.photos='Tambahkan minimal 1 foto barang.';
  if(t.length<3)er.title='Nama barang minimal 3 karakter.';
  if(!k)er.cat='Pilih kategori.';if(!c)er.cond='Pilih kondisi.';
  if(!P.mode)er.mode='Pilih mode Sell, Swap, atau Donate.';
  if(P.mode==='Sell'&&!(price>=1000))er.price='Isi harga minimal Rp1.000.';
  if(P.mode==='Swap'&&w.length<3)er.wish='Tulis barang yang ingin kamu dapatkan.';
  if(P.cod===null)er.cod='Pilih satu titik COD.';
  ['photos','title','cat','cond','mode','price','wish','cod'].forEach(f=>$('#e-'+f).textContent=er[f]||'');
  const first=Object.keys(er)[0];if(first){$('#e-'+first).scrollIntoView({block:'center',behavior:'smooth'});return}
  const B=$('#postB');P.busy=true;B.disabled=true;const uploaded=[];
  try{
    const fresh=P.photos.filter(p=>!p.existing);let up=0;const urls=[];
    for(const [n,ph] of P.photos.entries()){
      if(ph.existing){urls.push(ph.url);continue}
      B.textContent=`Mengunggah foto ${++up}/${fresh.length}…`;
      const path=`${S.uid}/${Date.now()}-${n}.jpg`;
      const {error}=await sb.storage.from(BUCKET).upload(path,ph.blob,{contentType:'image/jpeg'});if(error)throw error;
      uploaded.push(path);urls.push(sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl);}
    B.textContent='Menyimpan…';
    const row={title:t,category:k,condition:c,mode:P.mode,price:P.mode==='Sell'?price:null,wish:P.mode==='Swap'?w:null,
      cod:P.cod,cod_place:myCampus().cod[P.cod],area:$('#pA').value||null,description:$('#pD').value.trim()||null,photos:urls};
    if(P.edit){const old=P.edit;
      const {data,error}=await sb.from('items').update(row).eq('id',old.id).select(ITEM_SEL).single();if(error)throw error;
      const gone=old.img.filter(u=>!urls.includes(u)).map(pathFromUrl).filter(Boolean);if(gone.length)sb.storage.from(BUCKET).remove(gone);
      cacheIt(mapItem(data));P.busy=false;toast('Perubahan disimpan');go('detail',{id:old.id});return}
    const {data,error}=await sb.from('items').insert({owner:S.uid,campus:S.me.campus,...row}).select(ITEM_SEL).single();
    if(error)throw error;
    const it=cacheIt(mapItem(data));P.busy=false;prev={s:'home',o:{}};
    if(it.pay!=='approved'){toast('Barang tersimpan. Bayar biaya posting supaya tampil.');go('pay',{id:it.id})}else{toast('Barang berhasil diposting');go('detail',{id:it.id})}
  }catch(err){
    if(uploaded.length)sb.storage.from(BUCKET).remove(uploaded);
    P.busy=false;B.disabled=false;B.textContent=P.edit?'Simpan perubahan':'Posting barang';toast((P.edit?'Gagal menyimpan: ':'Gagal posting: ')+errMsg(err));
  }};


/* ReUse · Start aplikasi. Semua file js/app/*.js berbagi satu ruang lingkup global (classic script), dimuat berurutan di index.html. */
/* ---------- Boot ---------- */
hydrate(document);
(async()=>{
  if(!sb){go('setup');return}
  await Promise.all([loadCampuses(),loadSettings()]);
  sb.auth.onAuthStateChange((ev,session)=>{const uid=session?.user?.id||null;
    if(ev==='PASSWORD_RECOVERY'){if(S.uid&&uid===S.uid)setTimeout(()=>newPasswordModal(true),300);else RECOVERY=true}
    if(!S.uid)return;
    if(!uid){if(channel){sb.removeChannel(channel);channel=null}S=fresh();S.admin=false;$('#cList').innerHTML='';go('onb');return}
    if(uid!==S.uid){toast('Akun berganti di tab lain. Memuat ulang…');setTimeout(()=>location.reload(),700)}});
  const {data:{session}}=await sb.auth.getSession();
  if(session?.user)await afterLogin(session.user);else go('onb');
})();

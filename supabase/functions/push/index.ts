// ReUse · Edge Function "push": mengirim Web Push ke semua perangkat milik satu pengguna.
// Dipanggil oleh database (public.push_send) dengan header x-push-secret.
// Kunci VAPID dibuat otomatis saat pertama dipanggil dan disimpan di private.push_cfg.
import webpush from 'npm:web-push@3.6.7'
import { createClient } from 'npm:@supabase/supabase-js@2'

const url = Deno.env.get('SUPABASE_URL')!
let key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
try {
  const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}')
  if (keys.default) key = keys.default
} catch (_) { /* pakai kunci lama */ }
const sb = createClient(url, key, { auth: { persistSession: false } })

type Cfg = { secret: string; vapid_public: string | null; vapid_private: string | null }
let cfg: Cfg | null = null

async function config(): Promise<Cfg> {
  if (cfg?.vapid_public) return cfg
  const { data, error } = await sb.rpc('push_config')
  if (error) throw error
  cfg = data as Cfg
  if (!cfg.vapid_public || !cfg.vapid_private) {
    const k = webpush.generateVAPIDKeys()
    const { error: e2 } = await sb.rpc('push_save_vapid', { p_pub: k.publicKey, p_priv: k.privateKey })
    if (e2) throw e2
    const { data: again } = await sb.rpc('push_config') // ambil yang tersimpan (aman bila dua instance berjalan bersamaan)
    cfg = again as Cfg
  }
  webpush.setVapidDetails('mailto:admin@reuse-id.vercel.app', cfg.vapid_public!, cfg.vapid_private!)
  return cfg
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('ReUse push', { status: 200 })
  let c: Cfg
  try { c = await config() } catch (e) { console.error('config', e); return new Response('config error', { status: 500 }) }
  if (req.headers.get('x-push-secret') !== c.secret) return new Response('forbidden', { status: 403 })

  const p = await req.json().catch(() => ({}))
  if (p.action === 'init') return Response.json({ ok: true, vapid_public: c.vapid_public })
  if (!p.user_id) return Response.json({ sent: 0 })

  const { data: subs, error } = await sb.from('push_subscriptions').select('id, endpoint, p256dh, auth').eq('user_id', p.user_id)
  if (error) { console.error('subs', error); return new Response('db error', { status: 500 }) }

  const payload = JSON.stringify({ title: p.title || 'ReUse', body: p.body || '', url: p.url || '/', tag: p.tag || undefined })
  let sent = 0, removed = 0
  await Promise.all((subs ?? []).map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 86400, urgency: 'high' })
      sent++
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode
      if (code === 404 || code === 410) { await sb.from('push_subscriptions').delete().eq('id', s.id); removed++ }
      else console.error('send', code, (e as { body?: string }).body)
    }
  }))
  return Response.json({ sent, removed })
})

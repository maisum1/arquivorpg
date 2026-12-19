// A.R.Q.U.I.V.O. — service worker
// 1) deixa o site ser instalado como app (não guarda cache: o site sempre abre atualizado)
// 2) recebe os avisos de live e mostra a notificação no celular
const PROJ = 'fichasrpg-7fc69';
const KEY = 'AIzaSyAzOGimCx5mgObg1ulI0SdnbyS0zlU-DkI';
const ICONE = 'https://cdn.phototourl.com/free/2026-07-16-3c7695de-5c46-4861-9bb6-87595740f0bd.png';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => { /* sem cache, de propósito */ });

const num = v => v ? Number(v.integerValue != null ? v.integerValue : (v.doubleValue || 0)) : 0;
const str = v => v && v.stringValue ? v.stringValue : '';

self.addEventListener('push', e => e.waitUntil(avisar()));
async function avisar() {
    let titulo = 'A.R.Q.U.I.V.O.', corpo = 'Os avisos de live estão funcionando neste aparelho.', url = 'aovivo.html', tag = 'arquivo-teste';
    try {
        const r = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJ}/databases/(default)/documents/aovivo?pageSize=100&key=${KEY}`, { cache: 'no-store' });
        const j = await r.json();
        const lives = (j.documents || []).map(d => ({ id: d.name.split('/').pop(), f: d.fields || {} }))
            .filter(x => x.f.aoVivo && x.f.aoVivo.booleanValue && Date.now() - num(x.f.inicio) < 6 * 3600e3)
            .sort((a, b) => num(b.f.inicio) - num(a.f.inicio));
        const l = lives[0];
        if (l) {
            titulo = '🔴 AO VIVO · ' + (str(l.f.nome) || l.id);
            corpo = str(l.f.titulo) || 'A sessão começou. Toque para assistir.';
            url = 'aovivo.html?ver=' + encodeURIComponent(l.id);
            tag = 'aovivo-' + l.id + '-' + num(l.f.inicio);
        }
    } catch (e) { /* sem internet para ler a live: mostra o aviso genérico */ }
    return self.registration.showNotification(titulo, { body: corpo, icon: ICONE, badge: ICONE, tag, data: { url } });
}

self.addEventListener('notificationclick', e => {
    e.notification.close();
    const alvo = new URL((e.notification.data && e.notification.data.url) || 'aovivo.html', self.registration.scope).href;
    e.waitUntil((async () => {
        const abertas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        for (const w of abertas) {
            if ('navigate' in w && 'focus' in w) { try { await w.navigate(alvo); return w.focus(); } catch (err) {} }
        }
        return self.clients.openWindow(alvo);
    })());
});

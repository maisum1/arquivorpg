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
        // resumo público da última live (escrito pelo carteiro); o resto do banco fica fechado
        const r = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJ}/databases/(default)/documents/avisos/ultimo?key=${KEY}`, { cache: 'no-store' });
        const f = r.ok ? ((await r.json()).fields || {}) : {};
        const camp = str(f.camp), inicio = num(f.inicio);
        if (camp && Date.now() - inicio < 30 * 60e3) {
            titulo = '🔴 AO VIVO · ' + (str(f.nome) || camp);
            corpo = str(f.titulo) || 'A sessão começou. Toque para assistir.';
            url = 'aovivo.html?ver=' + encodeURIComponent(camp);
            tag = 'aovivo-' + camp + '-' + inicio;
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

# Feroxa Bot

Siyah temalı, Türkçe biyografi bağlantısı ve kullanıcı adı pazarı. Next.js (App Router), Tailwind CSS, Lucide.

## Çalıştırma

    pnpm install
    pnpm dev

## Veri saklama (güncellemelerde silinmez)

- Sunucu: `KV_REST_API_URL` ve `KV_REST_API_TOKEN` tanımlıysa Upstash Redis (`feroxabot_v1_users`, `feroxabot_v1_market`), değilse `.data/profiles.json`.
- Tarayıcı yedeği: `feroxabot_v1_session`, `feroxabot_v1_users`, `feroxabot_v1_market` (localStorage).
- Eski anahtarlar (`feroxabot:v1:state`, `feroxa-bot:*`) ilk okumada otomatik taşınır.
- Üretimde `.data/` klasörünü silme ve kalıcı bir Redis kullan.

## Sayfalar

`/` `/login` `/register` `/dashboard` `/gorevler` `/market` `/kesfet` `/feroxy` `/oyunlar` `/dev-panel` `/{kullanici}`

## Feroxy, ödemeler ve Dev Panel

- Ortam değişkenleri için `.env.example` dosyasına bak. Kripto ödemeleri NOWPayments üzerinden gelir; webhook: `/api/nowpayments/webhook`.
- PayPal / Papara ödemeleri için kullanıcı ödeme bildirimi gönderir; `/dev-panel` içinde onaylayınca Feroxy + Jeton eklenir.
- Mevcut kullanıcı verisi (`feroxabot_v1_users`, `feroxabot_v1_market`) korunur; yeni alanlar okunurken otomatik eklenir.

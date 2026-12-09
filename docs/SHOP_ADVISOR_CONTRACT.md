# Shop Advisor Contract Summary (`https://voice-api.rgeeb.com`)

- **Console prefix:** `/api/customer/voice/shop-advisor` (`Authorization: Bearer <voice token>`, `voice.read` / `voice.manage`).
- **Public prefix:** `/api/public/voice/shop-advisor` (no auth, `Cache-Control: no-store`, must send `Origin` on POSTs).
- **Hosted route:** `/voice/[slug]` (must match `hosted_url` returned by `GET /shop-advisor`).
- **Key rules:**
  - Prices are **strings** (never floats — preserves 3 decimals for KWD/BHD/OMR and 0 for JPY).
  - `GET /shop-advisor` → `404` is the empty state (show create form, do NOT toast error).
  - Voice picker reads `GET /api/customer/voice/agents` → `data.voices` (empty `[]` means voice service temporarily unavailable).
  - Product identity = normalized `url` **including `#fragment`**. `image_url` must be `https://` or `null`.
  - `option_name: ""` stays `""` (single unnamed price). Every product keeps ≥ 1 option (max 20).
  - Excel import: `GET /import/template` (`.xlsx` blob), `POST /import/preview` (multipart `file`, ≤ 2MB, ≤ 1000 rows), `POST /import/confirm` (disabled while `errors.length > 0`).
  - Analytics: `GET /analytics?from&to` (read-only; max 92 days; `deleted: true` rows have `product_id: null`).
  - Public call: mic permission first → `POST /{slug}/grant` → immediately `POST /grant/redeem` (fixed path) → LiveKit 2.x (`rqeeb.events` data packets + `rqeeb.shop` text streams, `v === 1`, monotonic `seq`, agent-only sender, max 12 cards).
  - **Never build:** second advisor, publish button, cart/checkout, client-side analytics posting, float math on prices.

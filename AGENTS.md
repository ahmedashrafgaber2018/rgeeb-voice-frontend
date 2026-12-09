# rgeeb-voice-frontend — agent rules

- Product: Rgeeb Voice Agent & Shop Advisor. Domain: `voice.rgeeb.com`. API: `https://voice-api.rgeeb.com`.
- Stack: Next.js 15 App Router, React 19, TypeScript strict, Tailwind CSS v4, `@ahmedashrafgaber2018/ui` (moves to `@rgeeb/ui` if transferred to the `rgeeb` org), TanStack Query v5, i18next, LiveKit, Pusher, WaveSurfer.
- Source of truth for migrated UI code: `../rgeeb-saas-frontend` (read-only, never edit it).
- Source of truth for API paths/payloads: `docs/backend-contract/` (from `github.com/rgeeb/voice_agent/tree/main/docs`).
- UI primitives, `AppShell`, auth screens, `ThemeProvider`, and `createI18n` come ONLY from the UI kit. Never copy `src/components/ui/*` locally.
- Brand: `data-product="voice"` on `<html>`. Never hardcode hex/oklch colors. Never install `rsuite`.
- No signup, checkout, or verify pages — account creation and billing live in the Central Hub.
- Auth cookie: `voice.auth.token` (no SSO with core Rgeeb).
- RTL: logical classes only (`ms/me/ps/pe/start/end/rounded-s/rounded-e/border-s/border-e`). Every user-facing string in both `src/i18n/locales/en.json` and `ar.json`.
- Before finishing any task, all of these must pass:
  `pnpm typecheck && pnpm lint && pnpm i18n:check && pnpm rtl:check && pnpm secrets:check && pnpm test && pnpm build`

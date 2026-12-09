# rgeeb-voice-frontend

Standalone frontend for **Rgeeb Voice Agent** and **Shop Advisor** (`voice.rgeeb.com`), backed by `https://voice-api.rgeeb.com`.

## Setup

Requires Node 22 (`nvm use`) and `pnpm`.

```bash
cp .env.example .env.local
pnpm install
pnpm dev # http://localhost:3001
```

### Private UI Kit (`@ahmedashrafgaber2018/ui`)

Once `@ahmedashrafgaber2018/ui@0.1.0` is published on GitHub Packages:
1. Add your GitHub token (`read:packages`) to `~/.npmrc`:
   ```text
   //npm.pkg.github.com/:_authToken=ghp_xxx
   ```
2. Switch `"@ahmedashrafgaber2018/ui"` in `package.json` from `"file:../rgeeb-ui-kit"` to `"^0.1.0"` and run `pnpm install`.
3. Add `NPM_TOKEN` in GitHub Repo Secrets (for CI) and in Dokploy Build Arguments (for Docker builds).

## Quality Gates

```bash
pnpm typecheck && pnpm lint && pnpm i18n:check && pnpm rtl:check && pnpm secrets:check && pnpm test && pnpm build
```

# Deployment & Hardening

Operational items for taking the QF Talent Directory to a government-grade
production deployment. The app is built to slot these in without reworking the
core; each is env-gated or config-driven.

---

## 1. SSO — Microsoft Entra ID

The auth layer (`lib/auth/config.ts`) keeps providers in a thin array. A
Microsoft Entra ID provider is already wired and **activates automatically when
its env vars are present** — no code change:

```
AUTH_MICROSOFT_ENTRA_ID_ID=<application (client) id>
AUTH_MICROSOFT_ENTRA_ID_SECRET=<client secret>
AUTH_MICROSOFT_ENTRA_ID_ISSUER=https://login.microsoftonline.com/<tenant-id>/v2.0
```

Steps:
1. Register the app in Entra ID; add redirect URI `https://<entity>.qftalent.qa/api/auth/callback/microsoft-entra-id`.
2. Set the env vars above (per environment).
3. On first SSO login, map the Entra identity to a `User` row (email match), or
   provision via the admin Users screen. `User.passwordHash` is nullable, so SSO
   users need no password.
4. Sessions/JWT callbacks already carry `userId`/`qfEntityId`/`roleId` regardless
   of provider — nothing else changes.

Email/password (Credentials) stays available; both can run side by side during
migration.

## 2. Voice — Azure AI Speech (STT)

`lib/voice/engine.ts` is a `VoiceEngine` interface. Dev uses the browser Web
Speech API. For production on government-sensitive data, implement
`AzureSpeechEngine` behind the same interface so audio stays in the QF Azure
tenant/region. Languages: English + **Arabic (`ar-QA` — confirm the locale)**.
Swap point is the `createVoiceEngine` factory; no component changes.

## 3. AI matching — inference location & data residency

`lib/matching/engine.ts` is a `MatchEngine` interface. v1 ships the keyless
`HeuristicMatchEngine` (no external calls). The production
`PgVectorClaudeMatchEngine` (Supabase pgvector retrieval + Claude re-rank +
rationale) slots in behind the same interface. **Before enabling it, CONFIRM
where inference runs** (Anthropic API / AWS Bedrock / Azure) given Qatari
government data residency, and keep the exclude-protected-attributes default
(gender + demographic tags are already stripped in `lib/matching/signal.ts`).
Every run is audited.

## 4. Multi-entity subdomains + TLS

- Wildcard DNS `*.qftalent.qa` so new entities need no deploy.
- Wildcard TLS certificate for the subdomains.
- `proxy.ts` already resolves the subdomain → entity slug; the localhost dev
  override (`NEXT_PUBLIC_DEV_ENTITY_SLUG`) is dev-only.

## 5. Backups & audit retention

- Supabase Postgres: enable PITR / scheduled backups.
- `AuditLog` is append-only and government-sensitive — set a long retention
  (e.g. 7 years) and never hard-delete rows. Soft-delete already protects
  Person/Organization/Affiliation/Interaction.
- Import files are kept as bytes in `ImportBatch.rawFile`; include in backups.

## 6. Field gating (future switch)

`fieldGatingEnabled` (AppConfig, default off) is surfaced in Admin → Settings.
Turning it on requires implementing the field-level READ gating (sensitive
fields are already marked `/// @sensitive` in the schema); the switch exists so
that can ship without a migration.

## 7. Search performance

Postgres FTS (`tsvector` + GIN) + `pg_trgm` are in place. If the directory
outgrows them, move to a dedicated search service (Meilisearch/Typesense/Elastic)
behind the `lib/search` query layer — the UI reads from `searchDirectory`, so the
swap is isolated.

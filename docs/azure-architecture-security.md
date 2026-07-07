# Xperience on Microsoft Azure (Qatar): Architecture and Security

Version 1.0 · Prepared for the platform and security teams · Target region: **Qatar Central (`qatarcentral`)**

This document explains how the Xperience talent directory is deployed on Microsoft Azure inside Qatar, the security controls that protect it, and the process for deploying and operating it securely. It is written to be read by engineers who will build it and by reviewers who need to sign off on the security posture. It is specific to this application, not a generic template.

---

## 1. Executive summary

Xperience is a shared directory of external talent and organizations, used across several internal entities. The data is sensitive: personal contact details, career history, and the record of a public foundation's relationships. The governing rule of the product is **"data is shared, access is segmented"**, and the governing rule of the hosting is **"the data stays in Qatar"**.

The target design places every component that stores or processes directory data inside the Qatar Central Azure region, behind private networking, with no public path to the database. Users reach the application through Microsoft Entra ID single sign-on. Traffic enters through Azure Front Door with a Web Application Firewall. Secrets are held in Azure Key Vault and read at runtime through managed identities, so no credential is ever stored in code, in the pipeline, or on a developer machine. Every change to a profile is written to an immutable audit log inside the application, in addition to the platform audit logs Azure keeps.

The move to Azure is also a move off the current development stack (Vercel plus Supabase) and onto services the organization controls end to end within its own tenant and region.

---

## 2. Design principles

These principles drive every decision below.

1. **Data residency and sovereignty.** All directory data at rest, in transit, in backup, and in logs stays inside Qatar. No component that can read profile data is provisioned outside the region, and cross-border replication is turned off unless a specific, approved exception exists.
2. **Defense in depth.** No single control is trusted alone. Identity, network, application, and data controls each assume the layer in front of them can fail.
3. **Least privilege.** Every human and every service gets the minimum access needed, granted through role assignments that are auditable and time-scoped where possible.
4. **Zero standing secrets.** Human and machine identities authenticate through Entra ID and managed identities. Long-lived connection strings and API keys are eliminated where a managed identity can replace them, and the rest live only in Key Vault.
5. **Everything is auditable.** Both the application (its own `AuditLog`) and the platform (Azure activity and diagnostic logs) record who did what, when. Logs are retained in region.
6. **Reproducible and reviewed.** Infrastructure is code. Nothing reaches production without a pull request, an automated check, and a human approval.

---

## 3. Region and data residency

| Concern | Decision |
| --- | --- |
| Primary region | **Qatar Central** (`qatarcentral`) |
| Availability zones | Use zone-redundant configurations where the service and region support them (database, gateway, storage) |
| Cross-region replication | **Disabled by default.** Geo-redundant backup to a paired region outside Qatar is not enabled unless legal and the client explicitly approve it. See section 13 for the in-country DR approach. |
| Data classification | Directory data is treated as **confidential / government-sensitive** |

Before build, confirm that each service in section 4 is available in Qatar Central. Azure region feature coverage changes over time, and a small number of services (or specific SKUs) may not yet be present in the region. Where a service is missing, either choose an in-region alternative or hold the feature until it lands. Do not silently fail over to a non-Qatar region to gain a feature.

---

## 4. Target architecture

### 4.1 Component mapping

The application today is a Next.js 16 (App Router, React 19) server application using Prisma 7 against PostgreSQL, with Auth.js (NextAuth v5) for authentication, and an AI matching feature. Each piece maps to an Azure service as follows.

| Application concern | Azure service | Notes |
| --- | --- | --- |
| Web / API runtime (Next.js server) | **Azure Container Apps** (containerized Next.js) | Container Apps gives scale-to-load, revision-based deploys, and VNet integration. Azure App Service (Linux) is an acceptable alternative if the team prefers PaaS without containers. |
| Relational database (system of record) | **Azure Database for PostgreSQL, Flexible Server** | Zone-redundant HA, private access (VNet-injected or private endpoint), CMK. Holds the authoritative profile data. |
| Vector database / retrieval index | **Azure AI Search** | The dedicated vector database. Hybrid keyword + vector + semantic ranking, in region, private endpoint, **security-trimmed by entity** (see section 9). Indexed from PostgreSQL. |
| Object / file storage (imports, uploads) | **Azure Blob Storage** | Private endpoint, no public blob access, per-entity containers or prefixes. |
| Secrets | **Azure Key Vault** | Connection strings, `AUTH_SECRET`, third-party keys. Read via managed identity. |
| Identity provider | **Microsoft Entra ID** | SSO for all users; app registration per environment. |
| Edge, TLS, WAF | **Azure Front Door (Premium) with WAF** | Global entry, TLS termination, OWASP managed rules, bot protection, Private Link to the origin. |
| Private networking | **Azure Virtual Network** + Private Endpoints + NSGs | The data plane (database, storage, Key Vault) is reachable only from inside the VNet. |
| Speech to text (voice input) | **Azure AI Speech** (Qatar region or nearest in-country option) | Keeps audio in the tenant and region; replaces the browser Web Speech API used in dev. |
| Embeddings + AI re-ranking | **Azure OpenAI** in region, or Anthropic via a reviewed private path | Embeds profiles and criteria for Azure AI Search, and re-ranks the shortlist with a rationale. See section 9 for the residency decision. |
| Container images | **Azure Container Registry** | Private, image scanning enabled, pull via managed identity. |
| Monitoring / logs | **Azure Monitor + Log Analytics + Application Insights** | Metrics, traces, query. In-region workspace. |
| Threat protection | **Microsoft Defender for Cloud** (+ optional **Microsoft Sentinel**) | Posture management and threat detection. |

### 4.2 Network topology

```
                        Internet (users on Entra ID)
                                  |
                                  v
                    ┌───────────────────────────────┐
                    │   Azure Front Door (Premium)   │  TLS 1.2+, WAF (OWASP + bot),
                    │   + Web Application Firewall    │  rate limiting, geo rules
                    └───────────────┬────────────────┘
                                    | Private Link (no public origin)
================================ VNet (Qatar Central) ==========================
                                    v
                    ┌───────────────────────────────┐
                    │      Azure Container Apps       │  Next.js server, system-assigned
                    │   (internal ingress only)       │  managed identity, no secrets in image
                    └───┬───────────┬───────────┬─────┘
   private endpoint │        │         │         │ private endpoint
                    v        v         v         v
            ┌────────────┐ ┌────────┐ ┌───────┐ ┌──────────────┐
            │ PostgreSQL │ │ Azure  │ │  Key  │ │ Blob Storage │
            │ Flexible   │ │  AI    │ │ Vault │ │ (imports)    │
            │ (zone-HA)  │ │ Search │ └───────┘ └──────────────┘
            │ system of  │ │ vector │
            │ record     │ │  DB    │
            └─────┬──────┘ └───┬────┘
                  │  index sync │  hybrid + vector retrieval,
                  └────────────>┘  security-trimmed by entity
                        │  (private)
                        v
                ┌──────────────────────────┐
                │ Azure OpenAI / AI Speech  │  in-region: embeddings,
                │ (embeddings, re-rank,     │  shortlist re-rank, voice
                │  voice)                   │  (section 9)
                └──────────────────────────┘

  All resources: diagnostic logs -> Log Analytics (in region)
  Defender for Cloud watches posture and runtime across the subscription.
```

Key points of the topology:

- **The database, the Azure AI Search vector index, Key Vault, and storage have no public endpoint.** They are reached only through private endpoints inside the VNet. Public network access is disabled on each.
- **The only public surface is Front Door.** The Container Apps origin accepts traffic only from Front Door over Private Link, so the application cannot be reached by bypassing the WAF.
- **Egress is controlled.** Outbound traffic from the app subnet is restricted; calls to AI or Speech endpoints go over private connectivity where the service supports it.

---

## 5. Identity and access management

There are two distinct access systems, and they must not be confused.

### 5.1 Platform access (who can touch Azure)

- **Microsoft Entra ID** is the identity provider for the Azure control plane.
- Access to subscriptions and resource groups is granted through **Azure RBAC** using **Privileged Identity Management (PIM)**: standing access is minimized, and elevated roles (Owner, Contributor on production) are activated just in time with approval and time limits.
- **Multi-factor authentication** is enforced for all administrators through Conditional Access. Break-glass accounts are excluded, stored securely, and monitored.
- **Conditional Access** policies restrict admin sign-in by device compliance and, where required, by network location.
- Production and non-production live in **separate subscriptions or resource groups** with separate RBAC, so a non-prod credential cannot reach prod data.

### 5.2 Application access (who can use Xperience, and what they see)

- End users sign in through **Entra ID SSO**. The application already has the Entra ID provider scaffolded in its auth layer alongside the interim email/password credentials, so switching the production sign-in to Entra ID is a configuration change, not a rewrite. The interim credential logins are disabled in production once SSO is live.
- The sign-in establishes two facts the app needs: which **entity** the user belongs to and their **role**. These drive all in-app authorization.
- Inside the application, authorization is **entity-scoped**. An expert (Person) is visible only to entities linked to it, plus explicit per-profile access grants. `SUPER_ADMIN` (Qatar Foundation, the main entity) sees everything. This is enforced centrally in `lib/access/visibility.ts` as a SQL predicate, a Prisma filter, and a per-record check, applied across search, profiles, the AI search, the admin data pages, and the assistant. Organizations remain shared; only people are scoped.
- **The application's authorization is enforced server-side on every request.** It does not rely on hiding UI. Entra group membership can be mapped to app roles and entities during token exchange, so the directory's access model is driven by the same identity source as the rest of the tenant.

### 5.3 Machine identity

- The Container App uses a **system-assigned managed identity**. It reads secrets from Key Vault and (optionally) authenticates to PostgreSQL and Blob Storage through **Entra ID token auth** rather than a stored password. This is the mechanism that delivers the "zero standing secrets" principle.
- The CI/CD pipeline authenticates to Azure with **OIDC federated credentials** (workload identity federation), so there is no service principal secret stored in the pipeline. See section 12.

---

## 6. Network security

- **Web Application Firewall** on Front Door runs the managed OWASP core rule set plus bot protection. It is deployed in **Prevention** mode in production (Detection mode first during a short tuning window). Custom rules add rate limiting and, if required, geo-restriction.
- **TLS 1.2 or higher only**, end to end. HTTP redirects to HTTPS. HSTS is set. Front Door manages certificates.
- **Private endpoints** for PostgreSQL, Key Vault, Blob Storage, and Container Registry. Public network access is disabled on all four.
- **Network Security Groups** on each subnet allow only the flows that are needed (app subnet to database port, app subnet to Key Vault, and so on). Everything else is denied.
- **Private origin.** Container Apps ingress is internal; only Front Door reaches it over Private Link, so the WAF cannot be bypassed.
- **DDoS.** Front Door absorbs volumetric attacks at the edge; Azure DDoS Protection is enabled on the VNet for the standard tier of protection.
- **DNS** for private endpoints resolves through private DNS zones inside the VNet.

---

## 7. Data protection

### 7.1 At rest

- **PostgreSQL Flexible Server** encrypts all data, backups, and temporary files at rest. Enable **customer-managed keys (CMK)** held in Key Vault so the organization controls the key lifecycle and can revoke access.
- **Blob Storage** is encrypted at rest, also with customer-managed keys where policy requires it. Public access is disabled at the account level.
- **Key Vault** uses soft delete and purge protection so keys and secrets cannot be permanently destroyed by accident or by a compromised identity.

### 7.2 In transit

- All external traffic is TLS 1.2+. Internal traffic to the database and storage uses TLS and stays on the private network.

### 7.3 In the application

The application is built to protect institutional memory, and several of its own behaviors are data-protection controls:

- **Soft delete only.** People, organizations, affiliations, and interactions are never hard-deleted. This preserves the record and prevents destructive loss, whether accidental or malicious.
- **Immutable audit log.** Every mutation writes an `AuditLog` row (who, what, when). There are no silent edits. This is the application-level complement to Azure's platform logs.
- **Field-level sensitivity markers** exist in the schema. Field-level read gating is off in version 1 (authenticated, entitled users read full profiles), and can be switched on from the admin module later without a migration if the client requires tighter contact-detail gating.
- **Dates are stored as UTC**; affiliation dates are date-only, reducing incidental precision in personal timelines.

### 7.4 Backups

- PostgreSQL automated backups are enabled with a retention window agreed with the client (for example 7 to 35 days). Backups inherit the residency rule: they stay in region unless an approved exception exists.
- Test the restore path. A backup that has never been restored is not a backup.

---

## 8. Application security

- **Framework posture.** Next.js server components run server-side by default; mutations are server actions. Input is validated at the boundary (the codebase uses typed schemas, no untyped `any` without a documented reason).
- **OWASP Top 10.** SQL injection is mitigated by Prisma's parameterized queries and by never string-building the entity-visibility predicate from user input. Cross-site scripting is mitigated by React's default escaping. CSRF is handled by the framework's server-action model and same-site cookies. The WAF adds a second layer for injection and common attacks.
- **AuthZ is centralized.** The entity-scoped visibility helper is the single choke point for "can this viewer see this person". New queries call it rather than re-implementing access logic, which keeps the rule consistent and reviewable.
- **Session security.** Auth.js issues signed, `HttpOnly`, `Secure`, `SameSite` cookies. `AUTH_SECRET` lives in Key Vault. Session lifetime and rotation follow the organization's standard.
- **Secrets in the app.** The app reads configuration from environment variables that are injected from Key Vault references at deploy time. No secret is committed. The repository's `.env` is git-ignored, and this is verified in CI (a secret-scanning step fails the build on a detected credential).
- **Dependencies.** Dependency and container image scanning run in CI and in the registry; high-severity findings block promotion.
- **Rate limiting and abuse.** The WAF rate-limits at the edge. The AI search and assistant endpoints, which call an LLM, are additionally guarded against runaway usage.

---

## 9. AI features and data residency (decision required)

The application has two AI-touching features: **matching / ranking candidates for a position**, and **natural-language talent search**. Both retrieve from a vector database and then send a small amount of profile-derived text to a model. This is the single most important residency decision, because it is the one place where directory-derived data could leave the region if configured naively.

### 9.1 The vector database: Azure AI Search

The customer requires a dedicated vector database. The design uses **Azure AI Search** as that store, in region, rather than the in-database `pgvector` extension. PostgreSQL remains the authoritative system of record; Azure AI Search holds a search index built from it. This gives three things that matter here: **hybrid ranking** (keyword plus vector plus a semantic re-ranker, which suits talent search better than pure vector similarity), a **managed, named vector database** the customer can point to, and **security trimming** at the index level.

How it fits together:

- **Indexing.** On every profile change, the application embeds the profile's searchable text (via Azure OpenAI embeddings, in region) and upserts a document into the Azure AI Search index. Pushing on write keeps the index fresh and keeps the write path inside the audited application. The relational record in PostgreSQL stays the source of truth; the index is a derived, rebuildable projection.
- **Retrieval.** A query embeds the request and runs a hybrid vector-plus-keyword search against the index, returning a ranked shortlist. Only the top-N shortlist text is then sent to the model for re-ranking and a one-line rationale, which bounds both cost and exposure.

### 9.2 Entity-scoped access must hold inside the vector database

This is the subtle part, and it is non-negotiable. The product rule is that an expert is visible only to the entities linked to it (plus per-profile grants), with `SUPER_ADMIN` seeing all. That rule cannot be enforced only in the relational layer and then forgotten in the search layer, or the vector database becomes a way to leak experts across entities.

- Each Azure AI Search document carries the expert's **linked entity IDs and grant entity IDs** as a filterable field.
- Every query applies a **security-trimming filter** derived from the viewer's entity and role, so a search only ever retrieves experts the viewer is allowed to see. This mirrors the central visibility helper (`lib/access/visibility.ts`) that already governs the relational queries: the same rule, applied to the index.
- The filter is built server-side from the authenticated session, never from client input, and `SUPER_ADMIN` is the only role that bypasses it.

### 9.3 Guardrails carried over

- **Human in the loop.** The AI only suggests and ranks. A person creates the actual mapping. No automatic shortlisting.
- **Fairness by construction.** Protected and demographic attributes are excluded from the embedded and indexed content, so they never enter the ranking signal. Matching is on expertise, experience, and involvement, not identity.
- **Every run is audited.** The criteria used and the ranked output are logged, so any shortlist can be explained later.

### 9.4 Security of the vector database

- **Private only.** Azure AI Search is reached over a private endpoint; public network access is disabled. The Container App queries it through its **managed identity** with a data-plane role, so there is no admin key to store.
- **Encryption.** Data at rest is encrypted, with customer-managed keys where policy requires.
- **In region.** The index, and the embeddings that populate it, stay in Qatar Central. Confirm Azure AI Search (and the chosen embedding model) are available in the region at build time.

### 9.5 Where model inference runs (decision still required)

Retrieval is now firmly in region (Azure AI Search). The remaining residency choice is where the **embedding** and **re-ranking** models run:

| Option | Residency | Recommendation |
| --- | --- | --- |
| **Azure OpenAI in region** | Data stays in the Azure tenant and, subject to model availability in Qatar Central or the nearest approved region, in country | **Preferred** when a suitable model is available in an approved region, because it keeps inference inside the tenant boundary and under the same controls as everything else. |
| **Anthropic Claude via a reviewed private path** | Depends on routing; requires a documented, approved data path and a data-processing agreement | Acceptable only with explicit legal sign-off on the data path and residency. The app already abstracts the model call, so switching providers is configuration. |
| **Keyword-only fallback** | Fully in region, no external model | Run Azure AI Search in keyword / BM25 mode with no embedding or re-rank model, matching the app's existing local-scorer fallback. Lower matching quality, but zero external model flow. Useful as the default until the residency choice is signed off. |

**Action:** confirm with the client and legal where the embedding and re-ranking models may run for government-sensitive data, then set the provider accordingly. Retrieval itself is already in region in Azure AI Search. Until the model choice is signed off, run the keyword-only fallback so no profile-derived text leaves the region.

Voice input follows the same rule: production uses **Azure AI Speech** in region so audio stays in the tenant. The browser Web Speech API is for local development only and is never shipped to production.

---

## 10. Observability and threat detection

- **Application Insights** for the Next.js app: request traces, dependency calls, failures, and performance.
- **Log Analytics** workspace (in region) collects diagnostic logs from Front Door, WAF, Container Apps, PostgreSQL, Key Vault, and storage. Retention is set to the agreed period and kept in region.
- **Microsoft Defender for Cloud** provides secure-score posture management and runtime threat alerts across the subscription (Defender plans for databases, containers, Key Vault, and storage).
- **Microsoft Sentinel** (optional but recommended for government-sensitive data) sits on the Log Analytics workspace for SIEM correlation, hunting, and automated response.
- **Alerts** are wired for: WAF blocks spiking, database CPU or connection saturation, failed sign-ins and impossible-travel (from Entra ID Protection), Key Vault access anomalies, and Defender high-severity findings.
- **Application audit trail.** The app's own `AuditLog` is queryable for "who changed this profile", independent of platform logs, and can be exported for governance review.

---

## 11. Secure deployment (CI/CD)

### 11.1 Pipeline shape

- Source in Git. Change reaches production only through a **pull request** with review.
- **GitHub Actions** (or Azure DevOps) builds the container image, runs the checks below, pushes to Azure Container Registry, and deploys a new Container Apps revision.
- The pipeline authenticates to Azure with **OIDC federated credentials**. There is no stored Azure secret in the CI system.
- **Environment gates.** Deploying to production requires a manual approval from an authorized approver, configured as a protected environment.

### 11.2 Checks that gate a build

1. Type checking and linting (the project keeps TypeScript strict; `any` requires a documented reason).
2. The test suite. The project's rule is that no task is done without a passing, meaningful test (`npm run verify`), and this gate carries into CI.
3. Secret scanning (fails on any detected credential).
4. Dependency and container image vulnerability scanning (high severity blocks promotion).
5. Infrastructure plan review when infrastructure code changed.

### 11.3 Infrastructure as code

- All Azure resources are declared in **Bicep** (or Terraform). No resource is created by hand in the portal for production.
- Network, private endpoints, Key Vault, database, and RBAC assignments are all in code and reviewed like application changes.

### 11.4 Database migrations

- Schema is owned by **Prisma**; migrations are checked in.
- Migrations are applied with `prisma migrate deploy` as a controlled step in the release, not by developers against production directly. Production migrations are applied from the pipeline through the private network, using a short-lived, least-privilege identity.
- Migrations are written to be **backward compatible** (expand then contract) so a new revision and the old revision can coexist briefly during a zero-downtime rollout.

### 11.5 Rollout and rollback

- Container Apps deploys a new **revision** and shifts traffic to it. If health checks fail or metrics regress, traffic is shifted back to the previous revision. Rollback is a traffic switch, not a rebuild.

---

## 12. Environments

| Environment | Purpose | Data |
| --- | --- | --- |
| Development | Local and shared dev | Synthetic / test data only. Never a copy of production personal data. |
| Staging | Pre-production validation, migration rehearsal | Synthetic data, or a scrubbed subset if the client approves. |
| Production | Live | Real directory data, in Qatar Central, under all controls above. |

Non-production environments live in separate subscriptions or resource groups with their own identities. A non-production credential cannot reach production data.

---

## 13. Backup, disaster recovery, and business continuity

Residency constrains the usual DR playbook: the standard answer of "replicate to a paired region" would move data out of Qatar. The approach here keeps continuity in country.

- **High availability inside the region:** PostgreSQL Flexible Server in **zone-redundant HA**, Container Apps across zones, zone-redundant storage. This survives a datacenter/zone failure without leaving the region.
- **Backups** are retained in region for the agreed window, and restore is tested on a schedule.
- **Cross-region DR** (to a region outside Qatar) is **not enabled by default**. If the organization requires protection against a full-region outage, that is a deliberate, documented, legally approved exception, with the destination and controls named explicitly. Do not enable geo-redundancy silently to improve an RPO number.
- **RPO / RTO** targets are agreed with the client and matched to the HA and backup configuration, then verified by a restore drill.

---

## 14. Compliance and governance

- **Azure Policy** enforces guardrails as code: deny public network access on data services, deny resource creation outside Qatar Central, require encryption and diagnostic settings, require tags. Policy makes the residency and hardening rules automatic rather than reliant on reviewer vigilance.
- **Resource tagging** for owner, environment, data-classification, and cost center.
- **Qatar regulatory context.** Treat the directory as government-sensitive personal data and align with the applicable national data-protection and information-assurance requirements. Confirm the specific obligations (for example national information assurance standards and personal-data protection law) with the client's compliance function, and record how each control above maps to them.
- **Shared responsibility.** Microsoft secures the cloud (physical, host, region). The organization secures what is in the cloud: identity, data, access configuration, network rules, and application logic. This document covers the second part.

---

## 15. Migration from the current stack

The application currently runs on Vercel with a Supabase-hosted PostgreSQL, using Prisma and Auth.js. It was deliberately built to be portable (Prisma over the database, Auth.js for auth, no lock-in to Supabase-specific services), so the move is a re-host, not a re-write.

Suggested sequence:

1. Stand up the Azure landing zone: subscriptions, VNet, private DNS, Key Vault, RBAC, Azure Policy. All as Bicep.
2. Provision PostgreSQL Flexible Server in Qatar Central with private access and CMK. Provision Azure AI Search (private endpoint, managed-identity data-plane auth), define the index schema with the vector field and the filterable entity-ID field, and build the indexing pipeline that upserts from PostgreSQL on write.
3. Containerize the Next.js app and push to Azure Container Registry; deploy to Container Apps with VNet integration and a managed identity.
4. Move secrets into Key Vault; wire Container Apps to read them; remove all secrets from the app config.
5. Configure Entra ID app registration and switch production sign-in to SSO; disable the interim credential login in production.
6. Put Front Door and the WAF in front; lock the origin to Private Link.
7. Migrate data into the Azure database (a controlled export/import, validated against row counts and the audit trail), during a planned window.
8. Point DNS at Front Door, run smoke tests, keep the old environment on standby until the new one is confirmed healthy, then decommission it.
9. Turn on Defender plans, alerts, and (if adopted) Sentinel.

---

## 16. Security hardening checklist

Use this as the go-live gate. Every item is verified, not assumed.

- [ ] All data-storing resources are in Qatar Central; Azure Policy denies creation elsewhere.
- [ ] PostgreSQL, Azure AI Search, Key Vault, Blob Storage, and Container Registry have **public network access disabled** and are reached only via private endpoints.
- [ ] Azure AI Search applies the **entity security-trimming filter** on every query; a viewer cannot retrieve an expert they are not entitled to see; only `SUPER_ADMIN` bypasses it.
- [ ] Container Apps origin accepts traffic **only from Front Door** over Private Link.
- [ ] WAF is in **Prevention** mode with OWASP and bot rules; TLS 1.2+ enforced; HSTS on.
- [ ] No secrets in code, image, or pipeline. Secrets are in Key Vault; the app and pipeline use **managed identity / OIDC**.
- [ ] CMK enabled on the database (and storage where required); Key Vault has soft-delete and purge protection.
- [ ] Entra ID SSO is the production sign-in; interim credential login is disabled; MFA and Conditional Access enforced for admins; PIM for privileged roles.
- [ ] Diagnostic logs from every component flow to an **in-region** Log Analytics workspace; retention set; Defender plans on.
- [ ] Alerts wired for WAF, database, Key Vault, and identity anomalies.
- [ ] Backups configured and a **restore has been tested**; DR approach documented; residency of backups confirmed.
- [ ] CI gates pass: types, tests (`npm run verify`), secret scan, dependency and image scan.
- [ ] AI model (embedding + re-rank) location is signed off; until then the **keyword-only** Azure AI Search fallback is the default so no profile data leaves the region.
- [ ] Application audit log verified working end to end (a test edit produces an `AuditLog` row).
- [ ] Penetration test / security review completed and findings remediated.

---

## 17. Open items to confirm with the client and legal

1. **AI model residency.** Where may the embedding and re-ranking models run for government-sensitive data? Retrieval is already in region in Azure AI Search; this is only about the models. (Drives section 9.5.)
1b. **Azure AI Search availability.** Confirm Azure AI Search and the chosen embedding model are available in Qatar Central at build time, and the in-region alternative if not.
2. **Cross-region DR.** Is any replication outside Qatar permitted for continuity, or is in-region HA the hard boundary? (Drives section 13.)
3. **Backup retention window** and the residency of backups.
4. **Contact-detail gating.** Does the client want field-level read gating on in production (it is off in version 1)?
5. **Specific compliance obligations** (national information assurance and personal-data protection requirements) and how each maps to the controls here.
6. **Service availability** of every component in Qatar Central at build time, and the alternative for anything not yet available.

---

---

## Annex A. Azure landing zone alignment

Xperience is deployed into an **Azure landing zone** following the Cloud Adoption Framework (CAF). The landing zone is the governed foundation; this document's application design sits on top of it. Two deliberate scoping choices:

- Use a **platform landing zone** for shared governance (management groups, policy, identity, connectivity, monitoring) plus a **right-sized application landing zone** for this single workload. Do **not** deploy the full enterprise-scale accelerator for one app; it adds subscription and network machinery the workload does not need.
- Layer the **AI reference architecture** (Azure OpenAI / AI Foundry baseline, Azure AI Search, content safety, AI monitoring) on top for the AI tier. The centralized **AI gateway (API Management)** is optional on day one and is a phase-2 addition once there is more than one AI consumer or a need for token metering and chargeback.

The landing zone realizes the platform; it does **not** replace the application-specific controls (entity-scoped visibility and the Azure AI Search security-trimming filter), which remain owned by this design.

| CAF design area | Landing-zone building block | Xperience realization |
| --- | --- | --- |
| Governance | Management groups, Azure Policy | Policy denies non-Qatar regions and public data endpoints; requires encryption, diagnostic settings and tags |
| Identity | Entra ID, Azure RBAC, PIM | SSO for users; PIM just-in-time for admins; managed identities for services |
| Network / connectivity | Hub-spoke, private DNS, firewall | Spoke VNet, private endpoints, private DNS zones, Front Door + WAF, optional egress firewall |
| Security | Defender for Cloud, Sentinel, Key Vault | Defender plans across the estate; Sentinel SIEM; Key Vault for secrets and keys |
| Management | Log Analytics, Azure Monitor | In-region workspace; Application Insights; alerts |
| Platform automation / DevOps | IaC + CI/CD | Bicep for all resources; GitHub Actions with OIDC federation |
| AI landing zone (add-on) | Azure OpenAI / AI Foundry, AI gateway (APIM), AI Search, Content Safety, AI monitoring | The AI tier in section 9; APIM gateway is optional phase-2 |

## Annex B. Infrastructure bill of materials

Indicative resources and sizing for the **production** environment. The workload is modest (thousands of experts, tens of entities, hundreds of interactive operations per day), so the design is right-sized and scales up only if volumes grow. Dev/test uses smaller SKUs and drops HA. Confirm SKU and region availability in Qatar Central at build time.

| Layer | Azure resource | Production SKU / size | Dev/Test | Notes |
| --- | --- | --- | --- | --- |
| Governance | Subscriptions + management group | 1 platform + 1 application subscription | Shared | Separate prod and non-prod |
| Network | Virtual Network + subnets | /23 with app, data and private-endpoint subnets | /24 | Zone-aware |
| Network | Private DNS zones | One `privatelink` zone per PaaS service | Same | DB, Search, KV, Storage, ACR |
| Edge | Azure Front Door + WAF policy | **Premium** | Standard / skip | OWASP + bot; Private Link origin |
| Edge (optional) | Azure Firewall / DDoS Protection | Standard, if egress control required | Skip | Controlled outbound |
| Compute | Azure Container Apps environment | Workload profile, 2-3 replicas, autoscale | 1 replica | App Service P1v3 is an alternative |
| Compute | Azure Container Registry | **Premium** (Private Link, scanning) | Basic | Image scanning on |
| Data | PostgreSQL Flexible Server | General Purpose **D4ds_v5** (4 vCore / 16 GB), 256 GB, **zone-redundant HA**, CMK | GP D2ds_v5, no HA | System of record |
| Data | **Azure AI Search** | **Standard S1** (scale to S2), semantic ranker enabled, private endpoint | Basic | Vector + hybrid; security-trimmed |
| Data | Blob Storage | StorageV2, **ZRS/GZRS**, private endpoint | LRS | Imports and uploads |
| Security | Key Vault | Standard (Premium/HSM if key policy requires) | Standard | Soft-delete + purge protection |
| Security | Defender for Cloud | Plans: Containers, Databases, Storage, Key Vault, App/API, **AI** | Subset | See Annex C |
| Security | Microsoft Sentinel | On the Log Analytics workspace | Optional | SIEM/SOAR |
| AI | Azure OpenAI / AI Foundry | Model deployments per Annex D, standard quota | Small quota | Region caveat applies |
| AI | Azure AI Speech | Standard **S0**, EN + AR | F0/S0 | Voice input |
| AI | Azure AI Content Safety | Standard | Standard | Prompt Shields |
| AI (optional) | API Management | Premium v2 or Standard v2 (VNet) | Skip | AI gateway, phase-2 |
| Observability | Log Analytics workspace | Per-GB, in region, retention per policy | Shorter retention | Central logs |
| Observability | Application Insights | Workspace-based | Same | App telemetry |
| Identity | Entra ID app registration | One per environment | Per env | Enterprise app + groups |

## Annex C. Security components (platform stack)

The controls in sections 5 to 10 realized as a named service inventory, grouped by layer. This is the "what do we actually turn on" list for the security reviewer.

| Layer | Component | Purpose |
| --- | --- | --- |
| Identity & access | Entra ID (SSO), Conditional Access, PIM, Managed identities, Workload identity federation | Federated sign-in; MFA and device conditions for admins; just-in-time privileged roles; secretless service and pipeline auth |
| Network | Front Door Premium + WAF, Private Endpoints, Private DNS, NSGs, (optional) Azure Firewall, DDoS Protection | Edge filtering (OWASP, bot, rate, geo); private-only data plane; controlled egress; volumetric protection |
| Data protection | TLS 1.2+, PostgreSQL TDE + CMK, Storage/Search encryption + CMK, Key Vault (soft-delete, purge protection, RBAC) | Encryption in transit and at rest under customer-controlled keys |
| Secrets & keys | Key Vault + managed identity, key rotation | Zero standing secrets; no credential in code, image or pipeline |
| Threat & posture | Defender for Cloud (CSPM + workload plans incl. **AI threat protection**), Microsoft Sentinel, Entra ID Protection | Posture scoring, runtime threat alerts, SIEM correlation, risky sign-in / impossible-travel detection |
| Application | WAF, entity-scoped authorization + AI Search security trimming, immutable AuditLog, CI secret + dependency + image scanning | App-layer authZ enforced server-side; full audit; supply-chain checks |
| AI | Azure AI Content Safety (**Prompt Shields** for jailbreak / prompt-injection, harmful-content filters), grounding to retrieved candidates, protected-attribute exclusion, Azure OpenAI data-privacy configuration | Guardrails on model input/output; the model can only re-rank retrieved experts, not invent them; no protected attributes in the signal |
| Governance | Azure Policy, management groups, resource locks, tagging | Residency, encryption, diagnostics and public-access rules enforced as code |

## Annex D. LLM and AI service requirements

The AI tier has three model roles plus voice, all behind the in-region vector database (Azure AI Search). Retrieval is deterministic and in region; the generative model only re-ranks a small retrieved shortlist and writes a rationale.

### D.1 Models and services

| Function | Service / model | Recommendation | Notes |
| --- | --- | --- | --- |
| Embeddings | Azure OpenAI `text-embedding-3-large` (3072-dim) or `-small` (1536-dim) | `large` for quality; `small` to cut cost/storage | The vector dimension must match the Azure AI Search index field |
| Hybrid + semantic ranking | Azure AI Search (BM25 + vector + semantic ranker) | Standard tier with semantic ranker on | HNSW vector index; hybrid recall then L2 semantic re-rank |
| Generative re-rank + rationale | Azure OpenAI `GPT-4o` / `GPT-4.1` (or `GPT-4o-mini` for cost); Anthropic via an approved path | `GPT-4o-mini` is usually sufficient for shortlist re-rank | Small prompt over the top-N candidates |
| Speech to text | Azure AI Speech | Standard S0, English + Arabic | Production STT; browser API is dev-only |
| Guardrails | Azure AI Content Safety + Prompt Shields | On | Jailbreak / prompt-injection and harmful-content filtering |

### D.2 Capacity and throughput

- **Embeddings** run on profile write, are batchable and low-volume (thousands of profiles, incremental).
- **Re-rank** runs per search over a top-N of roughly 10 to 20 candidates: on the order of 3,000 to 6,000 input tokens and a few hundred output tokens per query, at hundreds of queries per day.
- Estimated peak is a few thousand tokens per minute. A **standard (pay-as-you-go) deployment with roughly 30,000 to 50,000 TPM quota is ample**. Provisioned Throughput Units (PTU) are **not** required at this scale; revisit only if concurrency grows materially.
- No long-context model is needed; the prompt is a small shortlist.

### D.3 Deployment, residency and data handling

- Deploy models **in region (Qatar Central) if available**; otherwise the nearest approved region with legal sign-off, otherwise the keyword-only fallback (open decision D-01 / section 9.5).
- Provision via **Azure AI Foundry** (hub + project) or a standalone **Azure OpenAI** resource behind a **private endpoint**; the app authenticates with its **managed identity**, optionally through an APIM AI gateway for token metering.
- **Data handling:** Azure OpenAI does **not** use your prompts or completions to train models, and data stays within your resource and tenant. For government-sensitive data, apply for **modified content filtering and abuse-monitoring opt-out** so prompts are not retained or human-reviewed.

### D.4 Responsible AI

- Protected and demographic attributes are excluded from the embedded content and the ranking signal.
- **Grounding:** the generative model only re-ranks candidates already retrieved from the directory; it cannot invent an expert.
- **Human in the loop** for every position mapping; the AI only suggests.
- **Evaluation:** offline evaluation of retrieval and re-rank quality (for example with Azure AI evaluation), plus an audit record of every run.

### D.5 Indicative cost shape

At this volume, embeddings and re-rank are a **small monthly line**; the larger fixed costs are the Azure AI Search Standard tier and the PostgreSQL Flexible Server. Front Door Premium and Defender plans are the next largest. Model the full estimate in the Azure pricing calculator for Qatar Central before commit.

---

*This document describes a target design. Confirm current Azure service availability in Qatar Central and the open items above before committing the build.*

# HANDOVER

Read this before anything else, then [`AGENTS.md`](./AGENTS.md). Delete this file (and the pointers at the top of `AGENTS.md` and `CLAUDE.md`) in a `docs(ai): ...` PR once every box below is ticked.

## Context

On 2026-10-24 Antonio Ventilii (`AntonioVentilii`) transferred this repository to Enrica Cipolloni (`EnricaCipolloni`). On 2026-12-09 Enrica transferred it back, because her account cannot hold a large app on its plan. Antonio is the owner again and manages settings, secrets, rulesets, Pages and the domain. Enrica is a collaborator with write access and publishes the apps: the store accounts are in her name. Talk to Enrica in Italian.

The repository stays public, under the MIT licence.

## 1. Transfer back to Antonio (done 2026-12-09)

- [x] Enrica starts the transfer; Antonio accepts it from the GitHub email.
- [x] Pages, the custom domain `tempra.ventilii.dev`, its certificate and the `main` ruleset came over with the repository; the ruleset is active with no bypass actors.
- [x] At Namecheap, `tempra.ventilii.dev CNAME enricacipolloni.github.io` changed back to `antonioventilii.github.io`.
- [x] Release bot back on Antonio's `av-automation` app (installed on all of his repositories): variable `RELEASE_BOT_APP_ID` and secret `RELEASE_BOT_PRIVATE_KEY` overwritten, "Release Please" re-run green. Enrica's `tempra-release-bot` app no longer has access and can be deleted from her account.
- [x] DNS line updated in [`docs/ai/pr-and-ci.md`](./docs/ai/pr-and-ci.md) section 6 and in `README.md`.

## 2. Own domain (Antonio)

Enrica chose `tempra.training` on 2026-12-10; Antonio also bought `tempra.coach`, which only redirects to it.

- [x] DNS for `tempra.training` as in [`docs/ai/pr-and-ci.md`](./docs/ai/pr-and-ci.md) section 6.
- [x] Repository Settings → Pages: custom domain `tempra.training`, **Enforce HTTPS** on (2026-12-10).
- [x] `tempra.coach` and the old `tempra.ventilii.dev` redirect to `https://tempra.training`, keeping the path and the query, through the `tempra-coach-redirect` and `tempra-legacy-redirect` Pages sites ([`docs/ai/pr-and-ci.md`](./docs/ai/pr-and-ci.md) section 6). The legacy one carries a saved coach session or squad over and retires the old offline worker; local game history stays on the old origin.
- [x] A mailbox on the new domain for `LEGAL_EMAIL` (section 4): `privacy@tempra.training`, a Namecheap forwarder to Enrica's inbox (2026-12-11).

## 3. Supabase

The backend project `tempra` (ref `znhomweyvdkkhvgcnvdc`) lives in Antonio's Supabase organisation and kept working through both GitHub transfers; nothing in the repo points to a GitHub owner. Decide with Enrica whether to:

- leave it in Antonio's organisation and invite her as a member (no downtime), or
- transfer the project to an organisation she owns (Supabase dashboard → Project settings → General → Transfer project). The URL and the publishable key stay the same.

Never add a service-role key or database password to the repo, whoever owns the project.

## 4. Publishing the Android and iOS apps

Nothing is in the stores yet. CI builds only a debug APK and an unsigned iOS simulator build (`mobile.yml`). The store accounts belong to Enrica, since she publishes the app.

Decide first:

- [ ] **App ID.** It is `dev.ventilii.tempra` (Antonio's domain) in `capacitor.config.ts`, `android/app/build.gradle` and the iOS project. It can still change, but once the first build is submitted to a store it is fixed forever. With the new domain the natural ID is `training.tempra.app`: if Enrica and Antonio switch to it, change it in all three places in one PR **before** the first submission.

Google Play:

- [ ] Google Play Console developer account in Enrica's name (one-time 25 USD, identity verification). In progress since 2026-12-09, developer name "Tempra Lab".
- [ ] New personal accounts must run a closed test with at least 12 testers for 14 consecutive days before they can publish to production. Plan for it.
- [ ] Create an upload keystore, keep it and its passwords outside the repo (password manager plus a backup), enrol in Play App Signing.
- [ ] Build a signed release AAB (`npm run cap:sync`, then `./gradlew bundleRelease` in `android/` with the signing config from environment variables, never committed).

Apple App Store:

- [ ] Apple Developer Program in Enrica's name (99 USD per year).
- [ ] Register the bundle ID, create the app in App Store Connect, archive from Xcode on a Mac (`npm run cap:ios`) and upload; TestFlight first.

Both stores:

- [ ] A privacy policy URL (the app stores athlete display names and game results in Supabase, see [`docs/ai/backend/README.md`](./docs/ai/backend/README.md)). A page on the site itself works. A draft lives at `/privacy`, with `/terms` next to it. Before submitting, set `LEGAL_OWNER` and `LEGAL_EMAIL` in `src/lib/constants/legal.constants.ts` (a mailbox someone reads, on the definitive domain: the draft notice then disappears by itself) and fill the bracketed placeholders left in the privacy copy (legal basis, role of the club).
- [ ] Have a lawyer review the privacy and terms copy: who is controller and who is processor when a club uses the app, minors, and whether cognitive scores tied to a name count as sensitive data.
- [ ] GDPR paperwork the code cannot do: sign the Supabase DPA (dashboard → Organization → Legal Documents) in the organisation that owns the project, keep a one-page record of processing, and, if clubs are the controllers, a short processing agreement for them to sign.
- [ ] Have the lawyer confirm the account points the privacy copy marks `[DA CONFERMARE]` (legal basis, what happens to unused accounts, from what age and how a parent agrees: decision 7 of the account plan). Then Antonio sets `ACCOUNTS_LEGAL` in `src/lib/constants/legal.constants.ts`: `guardianUnderAge` to the age decided, `inMenu` to `true` to show `/account` in the menu.
- [ ] Sign in with Apple: when someone deletes their account, Apple asks that their Apple token be revoked through its REST API. That needs the Apple client secret on a server (a Supabase Edge Function), never in the app: its own PR before the App Store submission.
- [ ] Ask the lawyer whether having no automatic expiry holds up for abandoned squads: with no accounts, a lost coach link leaves nobody able to delete one, and it can hold minors' names. Accounts would settle it.
- [ ] Data safety (Play) and App Privacy (Apple) forms answered from the same facts.
- [ ] Store listing: name, descriptions in it and en, screenshots at phone sizes, icon.

Every release already attaches the APK, AAB and IPA built by [`release-assets.yml`](./.github/workflows/release-assets.yml); until the signing secrets exist they are a debug APK and an unsigned IPA. Once the keystore and the Apple distribution certificate and profile exist, Antonio adds them as the repository secrets listed in [`docs/ai/pr-and-ci.md`](./docs/ai/pr-and-ci.md) section 7 and the next release is signed. Uploading to the stores (fastlane, App Store Connect API key) is a later `ci(mobile): ...` PR. Secrets are never exposed to fork pull requests, so this stays safe on a public repo.

## 5. State

- `main` is green; CI is `checks.yml` (`checks-pass` is the only required status), `deploy.yml`, `mobile.yml`, `release-please.yml`.
- `v0.1.6` is tagged. release-please keeps the next release PR open; merging it only tags a release and updates `CHANGELOG.md`, the deploy already happens on every merge to `main`.
- Licence: MIT ([`LICENSE`](./LICENSE)). Security reports: [`SECURITY.md`](./SECURITY.md).

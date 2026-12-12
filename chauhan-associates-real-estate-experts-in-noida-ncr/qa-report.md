# QA report — Chauhan Associates - Real Estate Experts in Noida · S07 Three Generations, One Roof (Phase 3, worker B04)

Client: Chauhan Associates - Real Estate Experts in Noida, Noida, Uttar Pradesh · phone +91 99906 92906 ·
story S07, cast hindi_belt, style fresh_monsoon, headline H3, accent #4E7D7A.
Built 2026-12-10 by Phase 3 worker B04. No push (coordinator pushes). Shared group S07-hindi_belt-fresh_monsoon-g1 (s3–s6 reused); s1–s2 unique to this client.

## QA gate (playbook §10) — honest verdicts

- [x] **PASS — Client name exact in headline, loader, and on the nameboard.** Headline
  "Every Dream Needs / a Home. Chauhan Associates - Real Estate Experts in Noida", loader-name wordmark unchanged, loader-sub
  "THREE GENERATIONS, ONE ROOF". Nameboard: composited 22px light.
- [~] **PARTIAL — No logo on file (NEEDS_LOGO).** clients.csv has no logo_path for
  this client, so the site uses its text wordmark. No logo was invented or drawn.
- [ ] **FAIL (not live-verified) — Seam test.** No live scroll probe was possible
  from this build (no browser in this subagent); still-image review of the 5
  composited scenes only — see "Seam verdict" below. The coordinator's live
  desktop + mobile scroll check is still required before this counts as passed.
- [~] **PARTIAL — Same family recognisable, with AI variation.** s1–s2 generated
  from a per-client character sheet derived from the shared group's sheet; the
  shared s3–s6 family matches the group sheet. Faces vary slightly scene to
  scene, as in every sample — same people, not identical renders.
  Hands and faces clean in all used images; no extra fingers or distorted hands
  visible. Children only in wholesome everyday settings, fully clothed.
- [x] **PASS — No stray AI text.** No legible text, logos or watermarks anywhere.
  Nameboard (s6) is blank except the composited client name. Any faint marks are illegible at site size.
- [x] **PASS — Ritual neutral.** No religious iconography in any scene (ritual neutral).
- [x] **PASS — No returns/appreciation claims anywhere** (no prices,
  no RERA number, no claims in text or images).
- [x] **PASS — Footer disclaimer present.** Footer now reads "Demo listings —
  real properties replace them after the owner shares them. Visuals are
  representative." No RERA number anywhere (none supplied).
- [~] **PARTIAL — Call/WhatsApp numbers verified in markup, not live-clicked.**
  tel and wa.me links present in the call card, visit card, footer and
  SITE_CONFIG (wa/tel 919990692906, displayPhone +91 99906 92906).
- [x] **PASS — Hero weight within target.** 771 KB total
  (s1–s6 all ≤150 KB); 6 × 1024×1024 webp; `node --check story-ring.js` OK. All 5 PIL
  composites pixel-diff 0 in the inner paste region.
- [~] **PARTIAL — Reduced-motion / no-WebGL fallbacks present in code, not
  live-tested.** Shared story-engine.js / story-style.css untouched (md5 matches
  the samples' copies); engine keeps the no-WebGL fallback (scene 1 still) and
  reduced-motion handling from the base build.

## Seam verdict (honest) — still-image review only, no live render

Still-image review of all 5 composites: comp1 drawing contains comp2 cleanly; comp2 plan contains comp3; comp3 gate contains comp4; comp4 door contains comp5; comp5 dinner contains comp6 with nameboard visible. No visible rectangle at 256px contact-sheet scale; full-size live scroll check still required. Note: composite ran before a service restart interrupted the batch command; ring/transform re-run after verifying comps existed.

## Defects / notes

- nameboard middle line reads '- Real Estate' (leading dash from the display-name hyphen) — legible, all on board
- pre-existing shared-group defects: comp3 paste's background is s4's plain white wall, gate-to-interior transition abrupt at paste edges; comp5 slight sky mismatch between paste top edge and window's own sky band

## Images

Generated 3 total, used 3. Wasted 0:
- None.

## Nameboard

Nameboard on s6 reads "Chauhan Associates / - Real Estate / Experts in Noida" (nameboard.py, rect [428, 40, 245, 150], 22 px Liberation Sans Bold, light text, board: wooden plaque on wall, top-centre, reads as painted on).

## Site edits (vs backup `index-backup.html` in the work dir)

- CSS `../new-style.css` → `../story-style.css`; scripts `../dive-ring.js` +
  `../dive-engine.js` → `./story-ring.js` + `../story-engine.js`
  (`../site.js`, `../effects-newstyle.js` kept). All references resolve.
- SITE_CONFIG: name/wa/tel/displayPhone/areas/photos/listings byte-identical to
  the backup; chapters replaced with the 3 story chapters; brand
  (#101A35 / #4E7D7A), story (S07 / hindi_belt / fresh_monsoon) and 6
  scenes added. Parses cleanly.
- Hero initial text = chapter 1 (Every Dream Needs / a Home. Chauhan Associates - Real Estate Experts in Noida / Scroll to begin your story.);
  Next card = scene 2 (Plan Sheets / Everyone around the table); loader-sub = THREE GENERATIONS, ONE ROOF.
- Section order now listings → insights → contact → about (verified by id
  order). The #about block moved byte-identical, including its
  comment; section numbers in comments were not renumbered (cosmetic only).
- No "Demo Homes" text anywhere; no RERA; no prices. Demo-listings
  wording kept as-is per the standing listings rule.
- Shared files untouched: story-engine.js / story-style.css md5-identical to the
  dive-story-samples copies.

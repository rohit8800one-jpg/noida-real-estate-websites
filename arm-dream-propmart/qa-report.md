# QA report — ARM Dream Propmart · S08 The Weekend Escape (pilot)

Client: **ARM Dream Propmart** (Noida, Uttar Pradesh) · phone +91 98102 73855 · story S08, cast hindi_belt, style soft_morning_pastel, headline H1 · project_type mixed (plots/farmland adaptation: registry papers, plot marker, final scene is the family ON their plot with the planned farmhouse as a sketch only — NO finished house).

## QA gate (playbook §10) — honest results

- [~] **Client name spelled exactly as `ARM Dream Propmart` in headline, loader, and on the nameboard** — PARTIAL. Headline ("Find Your Dream Home / with ARM Dream Propmart"), loader ("ARM DREAM PROPMART"), page title and wordmark are exact. The s6 nameboard is BLANK — no logo/name was composited onto it (no brand_slots step was in this build's scope; samples kept nameboards blank). Needs a compositing pass before this box can be ticked.
- [ ] **Real logo composited (or `NEEDS_LOGO` logged); correct aspect ratio; legible at mobile size** — FAIL / NEEDS_COMPOSITE. A `logo.webp` exists in the site folder and the top bar uses a text wordmark, but no logo was composited into any scene. Logged here as needing the §6 brand-prop compositing step.
- [~] **Seam test: scroll slowly through all 5 transitions on desktop and mobile, no visible rectangle, jump or colour pop** — NOT VERIFIED LIVE. No live scroll test was run in this build (no browser in this session; coordinator runs render checks). Static check of all 6 composited stills: pixel-diff 0 in every inner paste region; no hard rectangle anywhere. Soft feather edges are faintly visible in stills where the paste meets a brighter band (top of comp2/comp3), and the square paste corners extend slightly past the round telescope rim in s5 — same class of soft edge the S05 v2 probe accepted. The s4 v2 portal reads cleanly: the nested scene sits fully inside the marker board's wooden frame. Live scroll verdict still needed.
- [~] **Same person recognisable across scenes; hands and faces clean** — PARTIAL. Same family reads across s2–s6 (father short black hair, mother long braid, daughter ~8, son ~6; pastel clothes). Hands are clean everywhere, no extra fingers. Deviation: the s1 regen keeps all faces out of the paste zone, but the parents' faces are half-cropped at the frame edges and the father's face looks slightly different from the other scenes. Accepted — faces are never sliced by a paste edge.
- [x] **No stray AI text anywhere in the images** — PASS. No legible text, logos or watermarks in any of the 6 scenes. The registry folder in s4 shows only illegible paper lines; the s6 nameboard and sketch board are blank; the farmhouse exists only as a pencil sketch on the easel board.
- [x] **Ritual/iconography matches `ritual`** — PASS. Ritual neutral; no religious iconography anywhere (bonfire + stargazing only).
- [x] **No returns/appreciation claims anywhere** — PASS. None in images or text.
- [x] **Footer disclaimer present; RERA shown only if provided** — PASS. Footer contains "Visuals are representative." No RERA number anywhere (none provided). No prices anywhere (the only "price" strings are pre-existing template text: "Price on request" in the listing panel and "the right price" in an insights paragraph — no figures, unchanged from the backup).
- [~] **Call and WhatsApp buttons work with the right number** — NUMBERS VERIFIED IN MARKUP, NOT LIVE-CLICKED. SITE_CONFIG wa/tel `919810273855`, displayPhone `+91 98102 73855`; all tel:/wa.me links in the page use +919810273855. No live click test in this session.
- [x] **Hero asset weight within target** — PASS. Hero total 648,838 bytes (633.6 KB) ≤ 1.2 MB. s1 65,668 · s2 95,882 · s3 124,830 · s4 124,660 · s5 99,880 · s6 137,918 bytes — all ≤150 KB, all 1024×1024 square. `node --check story-ring.js` OK.
- [~] **Reduced-motion and no-WebGL fallbacks work** — NOT VERIFIED LIVE. Fallback code is untouched from the shared `story-engine.js` / `story-style.css` (not modified); no live test run in this session. Needs the coordinator's render probe.

## Images

Generated **8**, used **6**, wasted **2**:
- s1 v1 (wasted): strong traffic scene with full faces, but all four faces sat inside the central 50% paste zone — the mechanical paste would have sliced them. Regenerated once with everyone at the frame edges and the central half as plain windshield glass; the regen is used.
- s4 v1 (wasted): sapling + marker board scene, but both parents leaned into the paste zone and the composite sliced their faces at the paste edge. Regenerated once with the board large and centred and all four people fully outside the central square; the regen is used.
- All other scenes used first-try. Raw generations in `~/workspace/dive-story-rollout/pilot/arm-dream-propmart/raw/s1.webp…s6.webp` (wasted v1s kept as `s1-v1-wasted.webp`, `s4-v1-wasted.webp`); composited PNGs `raw/comp1.png…comp6.png`; 5 PIL composites all pixel-diff 0 in the inner paste region.

## Minor deviations accepted (not regenerated)

- s2: the square paste corners extend slightly past the round side-view mirror's curved top rim (soft feather edge, visible in the still). Portal still reads as the mirror.
- s3: the two kids running through the gate in the raw scene are replaced by the nested s4 scene inside the gate opening — that is the portal mechanism working as designed, not a defect.
- s5: same square-paste-vs-round-telescope corner effect as s2; the nested s6 scene reads as being inside the telescope.
- s6: the easel sketch shows a house only as a pencil drawing; no finished house anywhere. Nameboard blank (see box 1).

## Files

- Deploy site: `~/workspace/gh-deploy/noida-real-estate-websites/arm-dream-propmart/` — `index.html` (edited), `s1.webp…s6.webp`, `story-ring.js`, `story.json`, `qa-report.md`
- Work dir: `~/workspace/dive-story-rollout/pilot/arm-dream-propmart/` — `raw/` (generations + composites), `index-backup.html` (pre-edit backup)
- Shared files untouched: repo-root `story-engine.js`, `story-style.css` (verified present, not modified or re-copied); `~/workspace/gh-deploy/dive-story-samples/` untouched.
- Section order verified: listings → insights → contact → about. About block byte-identical to backup. No "Demo Homes" text, no demo ribbon anywhere. NOT pushed.

# EKASA Assessment & Member Platform: Project Package

Arch Point Wellness Pvt. Ltd. · 30 Nov 2026 · v1.0

## What's inside

| Files | Contents |
|---|---|
| Source files | Current-system files: SoftInput_1.1.xlsx (input + DMIT formula engine), FinalReport_5.1.xlsx (DMIT report template + text library), RidgeCounter.exe (Windows core/delta ridge-count tool), DMIT_Advance_Info_v3.pptx (pattern identification training deck), All_EKASA_Members_Tracker_export.txt (all 7 tabs of the members Google Sheet) |
| Documents | **EKASA_Platform_BRD_v1.0.docx** (business requirements) and **EKASA_Platform_SRS_v1.0.docx** (software requirements: modules, DMIT engine spec, data model, screens, NFRs, acceptance tests, build method) |
| Software flow | End-to-end flow diagram (PNG, SVG) and its editable Graphviz source (`flow.dot`) |
| Formula reference | `SoftInput_formula_map.csv`: every cell and formula (3,234 cells) of SoftInput.xlsx, for porting the engine to code |

## Software flow (summary)

1. Lead/enquiry → prospect record
2. One intake form (profile, DOB/TOB/POB, role/class, service, consent)
3. Member created with auto ID APG/####
4. Capture in the same session: 10 fingerprints + 2 palm (ATD) images, handwriting sample, photo
5. AI fingerprint analysis: enhance → pattern (21 codes) → core/delta → ridge count → ATD, with confidence
6. Operator confirms each finger, using reference images of the predicted and alternative patterns shown beside it → Lock
7. DMIT engine (exact port of SoftInput formulas) → lobes, MI, quotients, VAK, DISC, TFRC, ATD, Holland, stream, careers
8. Astrology + numerology from birth details; handwriting AI draft confirmed by the counsellor
9. Counsellor review & approve
10. DMIT report PDF + EKASA Seed (later Flower) report PDF from templates
11. Report given → TAT recorded (promise 5 days / target 3 days)
12. Journey tracking: counselling 1–3, BrainTap 1–3, follow-ups at 7/15/21/30/60/90/120 days, payments, testimonial
13. Table view + dashboard view for every data set, recent first, 10/20/50 per page

## Method we use to build it

1. **Freeze inputs:** approve BRD/SRS, resolve formula/text rights, collect 20 golden past clients
2. **Engine first:** port formulas to a TypeScript library and test against the Excel output until it matches 100%
3. **Data foundation:** Supabase schema, roles, storage; import and clean the 278 members
4. **Capture + AI:** upload grid, OpenCV enhancement, core/delta and ridge count, AI classifier, reference panel
5. **Reports:** HTML templates → PDF (Playwright), with a review/approve workflow
6. **Journey + dashboards:** activities, follow-up scheduler, TAT, payments, prospects
7. **Holistic:** astrology, numerology, handwriting, Flower report
8. **Test & launch:** UAT, 2-week parallel run with the sheet, then go-live

Stack: Next.js on Vercel (extends ekasa-assessments.vercel.app) · Supabase · Python/OpenCV image service · Claude vision · Swiss Ephemeris · Playwright PDF · WhatsApp API · Make/n8n hooks.

## Decisions needed before build
- Written rights to reuse the SoftInput/FinalReport formulas and report text (they carry third-party franchise branding and a licence-expiry check)
- CQ vs AQ: the Values sheet prints them swapped compared with the calculation sheet
- Scanner model and dpi; which delta is used for whorl ridge counts; how ATD is measured today

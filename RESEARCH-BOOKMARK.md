# Course Picker V2 — catalog research bookmark

**Checkpoint 2026-12-15 (US Eastern)** | Catalog year: 2026–27 | Repository branch: main

## Resume here

- **Completed list:** Undergraduate Ecology and Evolutionary Biology (EEB), 70/70 individual entries inspected using the official catalog's Course Descriptions prefix filter. Last record: **EEB 499**, catalog key `56:371317`. All 70 have a factual description summary and known credit range, including the zero-credit EEB 499. Also reviewed the five canonical cross-list records referenced by EEB 370, 402, 406, 454, and 479.
- **Next list:** Undergraduate Biology (BIOL), **26 indexed entries**. Start with **BIOL 100 — Discovering Biology at UT (`56:369796`)** at https://catalog.utk.edu/preview_course_nopop.php?catoid=56&coid=369796 . Filter the official [undergraduate course directory](https://catalog.utk.edu/content.php?catoid=56&navoid=12117) by prefix BIOL. Work in directory order; inspect the current records and skip only records already accompanied by an individually reviewed source and sufficient detail. Four BIOL records are already in the separate reviewed-detail store, but the planner has additional prior facts: reconcile rather than re-import blindly. Stop at a precise course key and update this file after each research batch. Do not begin another prefix before finishing BIOL.
- **Next prefixes after BIOL:** BCMB, CHEM, MATH, STAT, PHYS, MICR, ANSC, WFS, then remaining undergraduate subjects and graduate lists. This is a practical queue, not a priority requirement set; keep the catalog year fixed unless instructed otherwise.
- **Research method:** use official UI prefix filtering and reading each visible expanded course card. Cross-reference canonical records when the catalog delegates a description. No CAPTCHA/access-control bypass. Summarize instead of republishing catalog prose. Keep official source IDs, titles, credit ranges, prerequisites, corequisites, alternatives, recommendations, registration conditions, repeatability, major-credit limits, and documented equivalent courses distinct.

## Verified repository state after this batch

| Metric | Count |
|---|---:|
| Undergraduate indexed courses | 4,998 |
| Graduate indexed courses | 4,527 |
| Total indexed courses | 9,525 |
| Indexed program/concentration/minor/certificate entries (combined) | 1,165 |
| Captured program requirement records | 307 |
| Individual course details in dedicated store | 136 |
| Dedicated course description summaries | 135 |
| Planner course records | 1,965 |
| Planner course descriptions | 203 |
| Planner enrollment records marked verified | 254 |
| Directory course entries with known credit range (including zero) | 2,387 |

The earlier chat mentioned 407 captured program pages, but only 307 distinct program-detail keys were found in the checked-in three files. Do not count missing or uncommitted pages as present. All directory entries are searchable; most are not individually reviewed or fully encoded as degree audits.

## EEB exceptions and follow-up

- EEB 432 lists BIOL 158 and BIOL 168 among fifteen choices; EEB 473 lists BIOL 250. These legacy/inactive references are not present in the current directory. Keep the official dependency logic and flag both EEB courses partial; verify legacy equivalency before registration.
- EEB 304's course page excludes it from the EEB concentration while the program lists it; retain the existing advisor-approval guard.
- EEB 402 and WFS 405 require MATH 125 or approved equivalent (plus second composition). Do not automatically add MATH 125 when the equivalent needs approval. EEB 406/MATH 405 require MATH 142, 148 or 152; EEB 411 requires MATH 141 or 151, not STAT 201.
- EEB 476 catalog wording is represented as BIOL 260 plus either MATH 142 or MATH 152; confirm if advising interpretation differs.
- Cross-list pairs/groups are protected against duplicate selection, but automatic substitution of every alias into every program requirement is not yet comprehensively audited. Course credit caps, recurring credits, instructor permissions and other special restrictions are recorded as notes; not all are automatically enforced in the degree rule engine.
- Exact course availability, grade thresholds outside the reviewed records, program-specific restrictions, and external transfer equivalencies still need independent review. Undergrad and grad codes must not be conflated.
- The 70 EEB and five canonical source records are preserved in [catalog/review-eeb-2026-27.json](catalog/review-eeb-2026-27.json). The runtime changes are in index.html, catalog/index.js, catalog/course-details.js, and coverage.json.

## QA and publication procedure

1. Before editing again, retrieve latest main and compare coverage/checkpoint with this file.
2. Add researched facts without resetting saved S/M/V, goals, custom courses, or completed semesters. Preserve current catalog keys and explicitly migrate any superseded dependency rules.
3. Run `node tools/qa.cjs`. This batch passed the complete mock-DOM test suite, including new EEB-specific tests and saved plan/import tests.
4. Run `node tools/ui-qa.cjs` if a real Chromium executable is available. This execution environment's Chromium wrapper could not launch because its real executable was absent. Verify the live GitHub Pages deployment independently (search EEB 445 and inspect the newly reviewed EEB 406 requirements) before reporting deployment.
5. Update this bookmark after each verified, committed batch. Do not mark a course review complete from a title-only index, or assert that an unreviewed program is complete.

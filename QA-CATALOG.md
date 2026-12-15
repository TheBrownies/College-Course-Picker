# 2026–27 catalog and QA status

**Status: engineering and data quality improvements, not an official or complete university-wide degree audit.**

## Observed official scope (14 December 2026)

- [2026–27 undergraduate program directory](https://catalog.utk.edu/content.php?catoid=56&navoid=12115): 810 distinctive linked program/milestone entries observed.
- [2026–27 undergraduate course descriptions](https://catalog.utk.edu/content.php?catoid=56&navoid=12117): 50 paginated course-index pages.
- [2026–27 graduate major/minor directory](https://catalog.utk.edu/content.php?catoid=57&navoid=12418): 236 distinct program links observed.
- [2026–27 graduate certificate directory](https://catalog.utk.edu/content.php?catoid=57&navoid=12419): 119 distinct program links observed.
- [2026–27 graduate course descriptions](https://catalog.utk.edu/content.php?catoid=57&navoid=12417): 46 paginated course-index pages.

These are source-index observations, **not imported inventory totals**. Program index entries can include concentrations, tracks, milestones, or overlapping listings. The catalog server returned HTTP 202 with an AWS WAF challenge to automated development-environment retrieval; the alternative public Banner catalog URL returned HTTP 503. No access controls were circumvented.

## Seed inventory and gaps

1,680 course IDs; 1,127 direct official course URLs; 143 audited enrollment records, 7 partial, 1,530 not individually audited; 738 unknown credit ranges; 3 stored descriptions; 122 recorded dependency clauses. There are 9 source-linked program/admissions records and 8 pathways with 75 encoded requirement checks. These figures are neither a complete catalog inventory nor a certification of the encoded checks.

An independent static audit found no duplicate course IDs, duplicate pathway/requirement keys, dangling dependency or requirement references, or invalid stored credit ranges. This verifies data integrity, not substantive accuracy against all university records. EEB 311 was independently reviewed in the exact 2026–27 course listing, and its factual description and no-listed-prerequisites status were added.

## Regression tests

Run `node tools/qa.cjs` from the repository. Tests exercise fresh and saved plans, catalog schema validation, recursive prerequisites/corequisites, selection confirmation and cancellation, dependent removal cancellation, honors alternatives, active-path mandatory lab companions, explicit post-requisites, course details, active goals, subject and advanced search, pagination, scheduling, strict/same-term scheduling conditions, cycles, completed-course preservation, starting-year labels, custom courses/programs, manual requirements, import validation and non-destructive merge, plan-only and full backup restore, verification notes, and persistence. The Node harness mocks the DOM and native dialogs; it is not a full browser interaction test. Local Chromium could not launch because its actual executable was missing. Live deployment must be checked separately.

## Complete catalog ingestion plan

A sanctioned 2026–27 upstream export of active undergraduate and graduate courses, all programs and their requirement rules, course enrollment restrictions, equivalences, credit ranges, and catalog IDs is needed to complete the university-wide database. A PDF alone is less suitable than structured CSV/JSON/XML. Do not equate an official listing with offering every semester or guaranteed registration eligibility.

`tools/catalog_ingest.py` indexes *authorized, locally saved* current-year Acalog HTML and optionally recognizes matching detail pages. Example:

```sh
python tools/catalog_ingest.py ./catalog-html --output utk-catalog-index.json --review-output utk-catalog-review.json
```

The result is deliberately index-only or partial, not certified. The private review report tracks source pages, same-code title collisions, credit extraction, and unresolved enrollment clauses. It must be reviewed; never publish copyrighted catalog descriptions en masse. Confirm cross-catalog identity, credit equivalence, grades, enrollment restrictions, alternative logic, graduate-specific conditions, institutional residency and sharing constraints before signing off. No degree requirement is guessed from program course listings. Structured catalog JSON may be imported through the site; the importer validates every reference and merges without replacing selected/completed classes.

Import schema: `{kind:"utk-catalog", catalogYear:"2026-2027", data:{courses:[...],programs:[...],rules:[...],deps:[...]}}`. Use stable catalog IDs and official source URLs; missing credits use `h:0,max:0,unknown:true`. Each rule includes `p,n,t,mode,cs,cap` (optional `capLimit`). Dependency rows are `[courseCode,"pre"|"co"|"post","A,B|C",metadata]` (OR between AND groups). `metadata.timing:"same"` means an explicit simultaneous co-requisite. Include factual verified conditions and flag ambiguity. Imported records remain partial until academic review.

## 15 December 2026 continuation checkpoint

See [RESEARCH-BOOKMARK.md](RESEARCH-BOOKMARK.md) for current source-linked coverage counts, the completed undergraduate EEB list, unresolved caveats, test results and exact resume point. The older seed statistics above are historical, not current coverage.

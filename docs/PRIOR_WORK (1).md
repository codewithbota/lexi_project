# Prior-Work Snapshot: Lexi

The baseline is a documented specification and research package. No application code is claimed as finished.

| Item | Value |
| --- | --- |
| Snapshot date | 2026-12-13 |
| Repository | https://github.com/codewithbota/lexi_project |
| Branch | main |
| Baseline commit | `789d800` (merge of pull request #5, branch `LEX-9-research`) |
| Baseline commit link | https://github.com/codewithbota/lexi_project/commit/789d800 |
| Baseline commit date | [FILL IN: date from `git log -1 --format=%ad 789d800`] |
| Baseline tag | `baseline-2026-12-13` |
| Task board | https://botanw.youtrack.cloud/projects/LEX |
| Ticket | LEX-77 |


## Work completed before this iteration

| Asset | Status | Evidence / location |
| --- | --- | --- |
| Repository bootstrap (README, CONTRIBUTING, .gitignore, config/, .github/, tests/, src/) | Done; no application code | Commits `LEX-2: Bootstrap repository`, `LEX-23-submissions` |
| Project specification: problem, aim, objectives, scope, system limits, success criteria | Written | docs/02_technical_design |
| Research: four learner interviews, literature review (12 sources), existing-system comparison, research gap | Done; interviews are a convenience sample of 4. Kazakh support of competitors not yet checked | docs/01_research/ (PR #5, `LEX-9-research`) |
| Technology comparison (React Native + Expo, Supabase, PostgreSQL, Gemini API) | Decided, with weighted scoring | docs/01_research |
| AI calibration test, 21 to 22 October 2026: 14 runs, all valid JSON, about 86% rated correct by the authors (not independent) | Done; 25-item batch not run; 59 error-free requests still needed to support a 95% validity claim | docs/01_research |
| Requirements: 36 functional, 13 non-functional | Written | docs/01_research |
| Architecture and diagrams (context, use cases, components, data flow, ER) | Drafted | docs/01_research |
| UI screens (16) and clickable prototype | Screens done as PDF; Figma prototype linked in README | docs/03_ux_prototype/Lexi_app_screens.pdf |
| Verification plan: 35 test cases, 12 metrics | Planned, no results | docs/01_research |
| Project plan and risks | Written | docs/04_project_management/project-plan.md |
| Application code, database, Edge Functions | Not built yet | src/ |

## Risks at kickoff

- Gemini free-tier limits or terms can change; the backup model allows only 20 requests per day.
- Kazakh translation quality is only partly checked (pilot of at least 30 words by a native speaker still planned).
- Text selection in the WebView may behave differently on Android and iOS.
- Supabase free project pauses after a week of inactivity.
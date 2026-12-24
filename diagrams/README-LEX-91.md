# Diagrams added in LEX-91 (basic version, December 2026)

Source files are `.drawio` (open in draw.io / diagrams.net). Each has a `.png` export next to it for the report.

| File | What it shows | Based on |
|---|---|---|
| `sequence-generate-study-notes` | Generate study notes: consent, batches of 10, daily limit, Gemini call, validation and retries, Add to dictionary (FR-15, FR-17, FR-32, NFR-08) | Study notes screen, `notes-pipeline.ts`, Edge Function `generate-lesson` |
| `deployment-diagram` | Where each part runs: phone (Expo Go), Supabase (Auth, REST API, Edge Function, Postgres), Google Gemini, developer laptop, GitHub / YouTrack | Real setup of the basic version |
| `er-diagram` | 7 tables + `auth.users` with real columns, keys and relations; replaces the earlier ER diagram | Migrations in `src/supabase/migrations` (LEX-27, LEX-29, LEX-35) |
| `dfd-level-2-generate-study-notes` | Process 3 "Generate study notes" split into 3.1–3.7 with data stores D1–D5 | Same code as the sequence diagram |

The diagrams were drafted with AI help (Claude) from the project code and then checked and adjusted by hand in draw.io (see docs/AI_USAGE.md).

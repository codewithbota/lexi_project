# Diagrams

Editable draw.io sources (.drawio) are kept for diagrams 1–6; the other diagrams are PNG only.

| File | Diagram |
|---|---|
| `1_system_context_diagram.png` | system context |
| `2_use_case_diagram.png` | use cases |
| `3_component_diagram.png` | components |
| `4_er_diagram.png` | data model (ER): 7 tables + auth.users, updated to the real migrations (LEX-91) |
| `5_sequence_generate_notes.png` | sequence: how study notes are generated — consent, batches of 10, checks, Gemini, retries, Add to dictionary (LEX-91) |
| `6_deployment_diagram.png` | deployment: phone, Supabase (Auth, REST API, Edge Function, Postgres), Google Gemini, developer laptop, GitHub / YouTrack (LEX-91) |
| `DFD_level_0_context.png`, `DFD_level_1.png`, `DFD_level_2_generate_notes.png` | data flow diagrams (Gane-Sarson); level 2 shows process 5.0, the AI workflow that generates study notes |
| `Lexi_architecture_diagram.png` | architecture |
| `Lexi_system_context_pretty.png`, `Lexi_technology_scores.png` | versions for the slides |

Diagrams 4–6 were drafted with AI help (Claude) from the project code and migrations and checked by the team (see docs/AI_USAGE.md).

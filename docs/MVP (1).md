# Agreed MVP: Lexi

The MVP is the smallest end-to-end reading-to-review loop: read, highlight, get AI notes, save, practise. It contains the Must requirements from the Lexi specification. Should and Could items wait until the Must loop works.

| ID | Feature / MVP element | Priority | Requirements | Definition of Done |
| --- | --- | --- | --- | --- |
| MVP-1 | Registration and login (email and password) | Must Have | FR-01 | New user registers and logs in; wrong password shows an error; session persists after restart |
| MVP-2 | Library with search and article cards (CEFR level, reading time) | Must Have | FR-02, FR-04 | At least 30 articles in 8 categories; search returns matches within 1 s; empty state shown for no result |
| MVP-3 | Add text: paste text; upload text-based PDF (10 MB / 30 pages limit) | Must Have | FR-05 to FR-08 | Over-limit files rejected and not stored; scanned PDF shows a clear error; text over 60,000 characters marked red |
| MVP-4 | Reader with text parts (about 5,000 characters) and word / phrase highlighting in 5 colours, limit 50 items | Must Have | FR-10, FR-12, FR-13 | Highlights persist across parts and after reopening; the 51st item is blocked with a message |
| MVP-5 | AI study notes: consent notice, batches of up to 25, daily limit of 150 items, validated JSON | Must Have | FR-14, FR-16, FR-32 | Valid response with all fields in at least 95% of requests; AI blocked without consent, reading still works; limit refuses item 151 |
| MVP-6 | Study notes screen and Dictionary (save words, view lessons, remove words) | Must Have | FR-17, FR-18, FR-20 | Saved words appear in the lesson in Dictionary; removed words disappear from practice |
| MVP-7 | Flashcards with SM-2 scheduling shared across modes | Must Have | FR-21, FR-22, FR-25 | Interval and ease factor match SM-2 in unit tests; due words come first |
| MVP-8 | Interface language (KZ / EN / RU) and translation language (KZ or RU) | Must Have | FR-27 | All screens translated; no raw translation keys visible |
| MVP-9 | Row Level Security on all tables | Must Have | NFR-07 | User A cannot read user B's data (two-account test) |
| MVP-10 | Repository docs and board (README.md, CHARTER.md, MVP.md, PRIOR_WORK.md) | Must Have | CLO3 | Files up to date and linked to YouTrack tickets (LEX-75 to LEX-79) |
| MVP-11 | Insert a word, Match words, text cleaning hints, read-only confirmed text, day / night mode, translation editing, account deletion, admin import | Should Have | FR-09, FR-11, FR-15, FR-19, FR-23, FR-24, FR-28, FR-31, FR-33, FR-34 | Built after all Must items pass |
| MVP-12 | Practice summary, daily goal and reminders, statistics, synonyms / antonyms, collocations | Could Have | FR-26, FR-29, FR-30, FR-35, FR-36 | Only if time allows |
| MVP-13 | OCR, offline mode, pronunciation, own AI model, website article extraction | Won't Have (v1) | none | Deferred, see below |

## Why features are deferred

- **OCR, offline mode, pronunciation, AI model training:** each needs extra infrastructure or a different skill area, and the free-tier prototype has no budget for it. They would delay the core loop.
- **Insert a word and Match words:** the exercise engine and SM-2 are built once for Flashcards. The two extra modes reuse them, so they are cheaper to add after Flashcards work.
- **Synonyms, antonyms and collocations:** they increase AI output size and batch time, and the 60 s per batch target is not yet verified for 25 items.
- **Learning-effectiveness claims:** need a pre-test and post-test study, which belongs to a later stage.

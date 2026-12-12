# Lecture lifecycle (upload → processing → generated content)

**Verdict: BLOCKED for students.**

- The full upload-to-AI lifecycle has **not** been run with a real file through real services from this frontend.
- No end-to-end pass is claimed.

| #   | Step                   | Backend (VERIFIED in the team repository)                                 | Frontend today                                        | Gap                                                      |
| --- | ---------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------- | -------------------------------------------------------- |
| 1   | Pick the target course | `GET academic/.../courses`                                                | Not wired                                             | Wire the academic tree                                   |
| 2   | Create the lecture     | `POST academic/courses/{id}/lectures` (**admin**)                         | Not wired                                             | **Role decision**                                        |
| 3   | Upload the file        | `POST storage/upload`, multipart, 50 MB (**admin**)                       | Not merged (PR #123 is a local IndexedDB dev adapter) | **Role decision**. Progress and cancel need a BFF stream |
| 4   | Start processing       | `POST ai/materials/{id}/process` (**admin**), runs synchronously          | Not wired                                             | No job ID or status polling contract                     |
| 5   | Processing status      | none                                                                      | —                                                     | **Missing**: job status, progress and failure reason     |
| 6   | Transcript             | `ai/transcribe`, `ai/transcripts/{filename}`, `ai/materials/{id}/correct` | Not wired                                             | Response schema to confirm                               |
| 7   | Summary                | `ai/lectures/{id}/important-parts` only                                   | Unavailable state                                     | **Missing** summary contract                             |
| 8   | Questions              | `ai/lectures/{id}/quizzes`, generate, grade                               | Not wired                                             | —                                                        |
| 9   | Flashcards             | none                                                                      | Unavailable state                                     | **Missing**                                              |
| 10  | Shared identities      | Lecture and material IDs are strings in URLs                              | Frontend uses string IDs                              | Confirm stable IDs across modules                        |
| 11  | Tutor context          | `ai/ask` with RAG citations                                               | Not wired                                             | Confirm the lecture-scope parameter                      |
| 12  | Ownership              | Global academic tree, no per-user data                                    | —                                                     | **Missing** per-user library (favorites, folders, notes) |
| 13  | Retries                | Endpoints are synchronous; there is no retry contract                     | —                                                     | Idempotency and retry rules                              |
| 14  | Failure states         | Error envelope with `error_code`                                          | The client maps codes to a typed error kind           | Publish the complete list of `error_code` values         |

## PR #123 (reviewed, not merged)

- PR #123 is a Draft stacked on #122. It adds a **local IndexedDB upload dev adapter**.
- It must not be used in place of the real upload.
- Keep it as a reference for the upload UI and states only. When the role decision is made, rebuild it against `POST storage/upload` through the BFF.

## Explicit blockers (owner and backend team)

1. **Who may upload?** Today, upload, lecture creation and processing are admin-only.
2. **Processing contract:** asynchronous job ID, status, progress, failure codes and retry.
3. **Missing content contracts:** summary, flashcard, note, favorite and folder, plus dashboard statistics.

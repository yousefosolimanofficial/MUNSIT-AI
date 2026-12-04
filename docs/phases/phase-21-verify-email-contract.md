# Phase 21 — Email Verification contract (decisions, 2026-12-04)

- **Status:** **design direction APPROVED** by the owner, 2026-12-04, with the corrections in §3.
  No UI or BFF is implemented. Implementation waits for an approved Figma design (§5) and the
  backend answers in §6.
- **Scope:** Register → Email Verification → Login, development only (ADR-005).
  `AUTHENTICATION_AVAILABLE` stays `false`, and Phase 21 stays IN PROGRESS.
- **Sources:**
  - the backend contract [CONTRACT.md](../api/backend/v1-auth-2026-11-30/CONTRACT.md), source-verified at `abb0713` and not live-verified;
  - [BACKEND-HANDOFF.md](../api/backend/v1-auth-2026-11-30/BACKEND-HANDOFF.md) items B-6, B-7, B-9 and B-11;
  - [ADR-005](../decisions/ADR-005-auth-bff-sessions.md);
  - the Phase 08 design gap I-03 (Figma `2472:22`).

Labels used below:

- **VERIFIED:** read in the backend source.
- **BACKEND-CONFIRM:** needs a contract answer from the backend team.
- **OWNER:** needs an owner or design decision.

## 1. Approved decisions (owner, 2026-12-04)

| #     | Decision                                                                                         |
| ----- | ------------------------------------------------------------------------------------------------ |
| EV-1  | Route `/verify-email`                                                                            |
| EV-2  | Reuse the existing Auth layout (`AuthLayout`, `AuthFormCard`, marketing panel)                   |
| EV-3  | Six visually separated code boxes, **pending** backend confirmation of the code format (§6, Q-1) |
| EV-4  | Full-code paste, keyboard navigation, accessible input                                           |
| EV-5  | Partially masked email display                                                                   |
| EV-6  | Arabic and English                                                                               |
| EV-7  | Register success redirects to Verify Email                                                       |
| EV-8  | An unverified Login leads to Verify Email                                                        |
| EV-9  | Verification success leads to Login; the user is **not** signed in automatically                 |
| EV-10 | A dedicated sealed `HttpOnly` verification-context cookie, at most 24 hours (§4)                 |
| EV-11 | Production Authentication stays disabled                                                         |
| EV-12 | The inaccurate Register success copy is replaced or retired as part of this flow (§2.3)          |

## 2. Flow and copy

### 2.1 Journey

1. Register returns **201** (VERIFIED). The BFF sets the verification cookie, and the browser goes to `/verify-email`.
2. Login returns **403** (VERIFIED: email not verified). The BFF sets the cookie, and the Login screen shows the unverified state with a link to `/verify-email`.
3. A successful verify clears the cookie. The success state links to Login.

Register **409** does not go to Verify (§3.3). It keeps the existing Register "Failed" state until
the backend gives an unambiguous reason.

### 2.2 Copy basis for the Figma design (approved direction; final copy is set with the design)

| Key                        | Arabic                                                   | English                                                                          |
| -------------------------- | -------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Title                      | تأكيد البريد الإلكتروني                                  | Verify your email                                                                |
| Body                       | بعتنا كود تأكيد على {email}. اكتبه هنا علشان نفعّل حسابك. | We sent a verification code to {email}. Enter it below to activate your account. |
| Code group label           | كود التأكيد                                              | Verification code                                                                |
| Box label (screen readers) | الرقم {n} من {total}                                     | Digit {n} of {total}                                                             |
| Verify                     | تأكيد                                                    | Verify                                                                           |
| Resend action              | ابعت الكود تاني                                          | Resend code                                                                      |
| Invalid or expired         | الكود غلط أو انتهت صلاحيته. جرّب تاني أو اطلب كود جديد.   | That code is incorrect or has expired. Try again or request a new code.          |
| Rate limit                 | محاولات كتير. استنى شوية وجرّب تاني.                      | Too many attempts. Please wait a moment and try again.                           |
| Unavailable                | تأكيد البريد الإلكتروني غير متاح حاليًا.                  | Email verification is currently unavailable.                                     |
| Different email            | بريد إلكتروني مختلف؟                                     | Use a different email                                                            |
| Fallback text (owner text) | اكتب بريدك الإلكتروني علشان نساعدك في تأكيد حسابك.       | Enter your email to continue verifying your account.                             |
| Success heading            | تم تأكيد بريدك الإلكتروني                                | Your email is verified                                                           |
| Success body               | تقدر دلوقتي تسجّل دخولك.                                  | You can now sign in.                                                             |
| Login, unverified          | بريدك الإلكتروني لسه متأكدش. أكّده علشان تقدر تسجّل دخولك. | Your email isn't verified yet. Verify it to sign in.                             |
| Login, verify link         | تأكيد البريد الإلكتروني                                  | Verify email                                                                     |

- **Removed from the earlier proposal:** "بعتنالك كود جديد." / "We sent you a new code." See §3.1.
- **Copy still to be written (OWNER):** the resend result text (§3.1), in both languages.
- **Reused unchanged:** the existing email field label, the Login label and "إعادة المحاولة".

### 2.3 Register success copy to replace or retire

`authentication.register.success` currently reads:

- Arabic: "تم إنشاء حسابك بنجاح" / "تقدر دلوقتي تسجّل دخولك وتبدأ أول محاضرة."
- English: "Your account has been created" / "You can now sign in and start your first lecture."

This is inaccurate, because the backend refuses unverified sign-in (403). With EV-7, the BFF path
redirects instead of showing it. The owner decides between two options, together with the design:

- **Retire:** remove the copy and the Register success view.
- **Replace:** keep the view as a brief step before Verify, with new approved copy.

## 3. Contract corrections (owner, 2026-12-04)

### 3.1 Resend result

- **VERIFIED:** resend returns 200 `{ message }`, and 500 when sending the email fails.
- **No delivery claim:** the UI shows no "code sent" message unless the confirmed contract says a 200 means the code was dispatched (Q-4).
- **Generic responses:** if the backend adopts enumeration-safe generic responses (B-9), the UI uses **neutral** copy that does not claim delivery. That copy is OWNER, to be written with the design.

### 3.2 Already verified

- **VERIFIED:** verify returns 200 for an already verified account. Resend returns **400** for it, but 400 is also used for other causes.
- **Mapping:** a 400 is never treated as "already verified". The UI maps that condition to success only when the backend provides a distinct error code (B-7, Q-6).
- **Until then:** a verify 400 is "invalid or expired", and a resend 400 is "unavailable".

### 3.3 Duplicate registration

- **VERIFIED:** register returns 409 for an unverified duplicate in today's source. A status alone is not a stable reason.
- **Rule:** go straight to Verify only on a distinct, documented reason (B-7, Q-7).
- **Until then:** a 409 keeps the existing Register "Failed" state (BC-7).

## 4. Verification-context cookie (EV-10)

| Topic                        | Contract                                                                                                                                                                                                                                                      |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Purpose                      | Remembers **which email** is being verified between Register or Login and `/verify-email`, so the email never travels in a URL or browser storage                                                                                                             |
| Name and attributes          | `__Host-munsit_verify`; `HttpOnly`; `Secure`; `SameSite=Lax`; `Path=/`; no `Domain`                                                                                                                                                                           |
| Contents                     | `{ v: 1, email, createdAt }`. No token, password, code or user id                                                                                                                                                                                             |
| Protection                   | Sealed like the session cookie: AES-256-GCM with the HKDF key from `MUNSIT_SESSION_SECRET` and a random IV. The version and **this cookie's name** are authenticated data, so a session cookie can never be read as this one, and this one never as a session |
| Lifetime                     | `Max-Age` of **at most 24 hours** from `createdAt`, never extended. This is a frontend lifetime, **not** the code's expiry (unknown, Q-2)                                                                                                                     |
| Set                          | Register 201; Login 403; the fallback email form                                                                                                                                                                                                              |
| Cleared                      | After a successful verify, and whenever it is unreadable                                                                                                                                                                                                      |
| Missing, expired or tampered | Treated as absent: the cookie is cleared and the page shows the fallback email form. Nothing is inferred from it                                                                                                                                              |
| Display                      | The page reads it on the server and renders only the masked email (EV-5). The full email never appears in the HTML                                                                                                                                            |
| Not authorization            | It grants nothing. It never signs in, never reaches `(app)` routes, and is never read by the route guard. The proof of ownership is the emailed code, and the password is still required at Login (EV-9)                                                      |
| No enumeration               | Setting it does not reveal whether an account exists. The fallback form gives the same UI response for any email, and the BFF does not pass backend 404 text or status differences to the browser                                                             |
| No rate-limit bypass         | It does not replace or relax backend limits. Resend and verify always go to the backend, which enforces its own limits. The BFF adds no client-controlled way to reset them, and the cookie carries no attempt or cooldown state                              |

## 5. Designer handoff (Figma)

**Brief:** design `/verify-email` on the existing Auth page, with Arabic frames first at **1440, 768
and 390**. Do not change the existing approved Auth screens; add new frames only.

1. **Screen:**
   - title and body with the masked email (EV-5; the format is an OWNER decision, for example `y•••@example.com`);
   - the six-box code input;
   - a **Verify** button, reusing the Auth primary button;
   - **Resend code**, reusing the Auth text link;
   - the **Use a different email** link.
2. **Code boxes:** the empty, focused, filled, error and disabled looks. Box size, gap and radius use existing tokens and are chosen by the designer. Boxes stay left-to-right in Arabic.
3. **States (one frame each):**
   - default;
   - verifying (loading);
   - invalid or expired code (one shared state);
   - rate limit;
   - resend result (neutral, §3.1);
   - service unavailable;
   - fallback email form (owner copy, §2.2);
   - success with a Login call to action.
4. **Login:** one new frame for the "email not verified" state, with the Verify link (EV-8).
5. **Register:** the decision on the success view (§2.3, retire or replace).
6. **Copy:** §2.2 is the basis. Anything new, including the neutral resend text, is marked for owner approval.
7. **Not to design until the backend answers:** a resend countdown (Q-5) and an "already verified" state (Q-6).

## 6. Backend questions not yet in BACKEND-HANDOFF.md

B-6 (OTP rules), B-7 (distinct error codes), B-9 (enumeration) and B-11 (register when the email
fails) stay open as written. The questions below add only what they do not already ask.

| #   | Question                                                                                                                                           | Blocks                          |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| Q-1 | Is the verification code always **6 digits** (letters? leading zeros?) as a stable contract?                                                       | EV-3, input validation          |
| Q-2 | How long is a **verification** code valid? The contract states 10 minutes only for reset                                                           | Expired-state wording           |
| Q-3 | Is the attempt limit per code or per account? After it, is a new code required, or is there a lockout (for how long, and what does verify return)? | Rate-limit state                |
| Q-4 | Does resend 200 mean the code was **dispatched**? Does a resend invalidate the previous code and reset attempts? Is there an hourly or daily cap?  | Resend result copy (§3.1)       |
| Q-5 | Can 429 responses carry `Retry-After` (or the seconds left)?                                                                                       | Any countdown                   |
| Q-6 | A distinct code for "already verified" (on verify and resend)                                                                                      | §3.2                            |
| Q-7 | A distinct code for "duplicate email, unverified" on register                                                                                      | §3.3                            |
| Q-8 | A way to receive or read test codes on the development server                                                                                      | Live testing, with B-1 and B-12 |

## 7. Smallest independent BFF increment (after the decisions it depends on)

**Increment A (BFF only, no UI):**

- the verification-context cookie (§4);
- setting it on Register 201 and Login 403;
- `POST /api/auth/verify-email` taking `{ otp }`, with the email from the cookie.

| Backend answer       | BFF result                      | Basis                                       |
| -------------------- | ------------------------------- | ------------------------------------------- |
| 200                  | `ok`, and the cookie is cleared | VERIFIED                                    |
| 400 or 404           | `otp-rejected`                  | VERIFIED statuses; 404 is not revealed (§4) |
| 429                  | `rate-limited`                  | VERIFIED                                    |
| anything else        | `unavailable`                   | —                                           |
| no or invalid cookie | `no-context`                    | The UI shows the fallback                   |

- **Same rules as the existing routes:** the same-origin JSON checks, the 4 KB cap, 404 when the BFF is disabled, no backend message passed on, and no logging of the email or code.
- **Gated only by Q-1,** for the input format check. It depends on no other open question.
- **Increment B (later):** resend and the fallback form. Gated by Q-4 and the neutral copy (§3.1), and by B-9.
- **Increment C (later):** the UI. Gated by the approved Figma design.

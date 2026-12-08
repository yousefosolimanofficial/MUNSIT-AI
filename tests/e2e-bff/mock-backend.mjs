// Deterministic mock of the backend Auth v1 contract (CONTRACT.md §2, `abb0713`, plus the
// owner-confirmed interim OTP contract) for the built-app BFF suite (playwright.bff.config.ts).
// No real backend, no real accounts, no logging of bodies, codes or tokens.
//
// It does not assume backend fixes that are still open: logout revokes only the access token
// (B-3), refresh does not revoke the old refresh token (B-4), and an unknown email gets 404 on
// forgot/reset (B-9).
//
// Fixtures:
// - accounts: `student@example.test` (verified) and `pending@example.test` (not verified), password
//   `Fixture1a`; Register adds unverified accounts (`taken@example.test` is always taken: 409).
// - verification codes: `123456` verifies; `999999` is expired (400 OTP_EXPIRED); any other code is
//   wrong (400 BAD_REQUEST); after five wrong codes: 429 RATE_LIMIT_EXCEEDED.
// - reset codes: `012345` resets the password; `000000` wrong (400); `111111` 429; `222222` 422.
//   Forgot: `unknown@example.test` → 404, `limited@example.test` → 429.
//
// Test-only control endpoints (never part of the contract):
// - `POST /__reset` restores the fixtures and defaults;
// - `POST /__control` `{ down?, expiresIn?, refresh? }`: `down` drops every contract request
//   (outage), `expiresIn` sets the access-token lifetime in seconds, `refresh: "reject"` makes
//   refresh answer 401;
// - `POST /__control` `{ resend }`: "accept" (200 for any email, as Backend v2 documents),
//   "cooldown" (429 OTP_COOLDOWN with Retry-After), "limited" (429 RATE_LIMIT_EXCEEDED), "fail" (500);
// - `GET /__stats` returns call counters.
import { createServer } from "node:http";

const PORT = Number(process.env.MOCK_BACKEND_PORT ?? 9320);
const PASSWORD = "Fixture1a";
const MAX_WRONG_CODES = 5;

let state;
function reset() {
  state = {
    counter: 0,
    revoked: new Set(),
    // token → account email (access and refresh tokens).
    owners: new Map(),
    accounts: new Map([
      [
        "student@example.test",
        { id: 7, name: "Fixture Student", password: PASSWORD, verified: true },
      ],
      [
        "pending@example.test",
        { id: 8, name: "Pending Student", password: PASSWORD, verified: false },
      ],
    ]),
    wrongCodes: new Map(),
    control: { down: false, expiresIn: 1800, refresh: "accept", resend: "accept" },
    stats: {
      login: 0,
      me: 0,
      refresh: 0,
      logout: 0,
      register: 0,
      verify: 0,
      resend: 0,
      forgot: 0,
      reset: 0,
    },
    resendEmails: [],
  };
}
reset();

function token(email) {
  state.counter += 1;
  const access = `mock-access-${state.counter}`;
  const refresh = `mock-refresh-${state.counter}`;
  state.owners.set(access, email);
  state.owners.set(refresh, email);
  return {
    access_token: access,
    refresh_token: refresh,
    token_type: "bearer",
    expires_in: state.control.expiresIn,
    role: "student",
  };
}

function send(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

const fail = (res, status, code) =>
  send(res, status, { success: false, error_code: code, message: "mock" });

function parseJson(raw) {
  try {
    const value = JSON.parse(raw || "{}");
    return typeof value === "object" && value !== null ? value : {};
  } catch {
    return {};
  }
}

const userOf = (email, account) => ({
  id: account.id,
  full_name: account.name,
  email,
  is_verified: account.verified,
  role: "student",
});

function accountByAccess(bearer) {
  const email = bearer.startsWith("mock-access-") ? state.owners.get(bearer) : undefined;
  if (!email || state.revoked.has(bearer)) return null;
  return [email, state.accounts.get(email)];
}

function handle(req, raw, res) {
  const url = req.url ?? "";
  const route = `${req.method} ${url}`;
  if (route === "GET /health") return send(res, 200, { ok: true });
  if (route === "POST /__reset") {
    reset();
    return send(res, 200, { ok: true });
  }
  if (route === "POST /__control") {
    Object.assign(state.control, parseJson(raw));
    return send(res, 200, state.control);
  }
  if (route === "GET /__stats") return send(res, 200, state.stats);
  if (route === "GET /__resend-emails") return send(res, 200, state.resendEmails);

  if (state.control.down) {
    res.destroy();
    return undefined;
  }

  const bearer = (req.headers.authorization ?? "").replace(/^Bearer /, "");
  switch (route) {
    case "POST /api/v1/auth/register": {
      state.stats.register += 1;
      const { full_name: name, email, password } = parseJson(raw);
      if (typeof email !== "string" || typeof password !== "string") {
        return fail(res, 422, "VALIDATION_ERROR");
      }
      const normalized = email.trim().toLowerCase();
      if (normalized === "taken@example.test" || state.accounts.has(normalized)) {
        return fail(res, 409, "CONFLICT");
      }
      state.accounts.set(normalized, {
        id: 100 + state.accounts.size,
        name: String(name ?? ""),
        password,
        verified: false,
      });
      return send(res, 201, { message: "Registered", email: normalized });
    }
    case "POST /api/v1/auth/verify-email": {
      state.stats.verify += 1;
      const { email, otp } = parseJson(raw);
      const account = state.accounts.get(String(email ?? "").toLowerCase());
      if (!account) return fail(res, 404, "NOT_FOUND");
      const wrong = state.wrongCodes.get(email) ?? 0;
      if (wrong >= MAX_WRONG_CODES) return fail(res, 429, "RATE_LIMIT_EXCEEDED");
      if (otp === "123456") {
        account.verified = true;
        return send(res, 200, { message: "Verified" });
      }
      if (otp === "999999") return fail(res, 400, "OTP_EXPIRED");
      state.wrongCodes.set(email, wrong + 1);
      return fail(res, 400, "BAD_REQUEST");
    }
    case "POST /api/v1/auth/resend-verification": {
      // Backend v2 (documented, not live-tested): 200 for any email; 429 with Retry-After.
      state.stats.resend += 1;
      const { email } = parseJson(raw);
      state.resendEmails.push(String(email ?? ""));
      if (state.control.resend === "cooldown") {
        res.setHeader("Retry-After", "60");
        return fail(res, 429, "OTP_COOLDOWN");
      }
      if (state.control.resend === "limited") {
        res.setHeader("Retry-After", "60");
        return fail(res, 429, "RATE_LIMIT_EXCEEDED");
      }
      if (state.control.resend === "fail") return fail(res, 500, "INTERNAL_ERROR");
      return send(res, 200, { message: "If the account exists, a code was sent (mock 654321)" });
    }
    case "POST /api/v1/auth/login": {
      state.stats.login += 1;
      const form = new URLSearchParams(raw);
      const email = (form.get("username") ?? "").toLowerCase();
      const account = state.accounts.get(email);
      if (!account || account.password !== form.get("password")) {
        return fail(res, 401, "UNAUTHORIZED");
      }
      if (!account.verified) return fail(res, 403, "FORBIDDEN");
      return send(res, 200, token(email));
    }
    case "GET /api/v1/auth/me": {
      state.stats.me += 1;
      const found = accountByAccess(bearer);
      return found ? send(res, 200, userOf(found[0], found[1])) : fail(res, 401, "UNAUTHORIZED");
    }
    case "POST /api/v1/auth/refresh": {
      state.stats.refresh += 1;
      const { refresh_token: refresh } = parseJson(raw);
      if (state.control.refresh === "reject") return fail(res, 401, "UNAUTHORIZED");
      const owner = typeof refresh === "string" ? state.owners.get(refresh) : undefined;
      return owner ? send(res, 200, token(owner)) : fail(res, 401, "UNAUTHORIZED");
    }
    case "POST /api/v1/auth/logout":
      state.stats.logout += 1;
      if (!accountByAccess(bearer)) return fail(res, 401, "UNAUTHORIZED");
      state.revoked.add(bearer);
      return send(res, 200, { message: "Logged out" });
    case "POST /api/v1/auth/forgot-password": {
      state.stats.forgot += 1;
      const { email } = parseJson(raw);
      if (email === "limited@example.test") return fail(res, 429, "RATE_LIMIT_EXCEEDED");
      if (!state.accounts.has(String(email ?? "").toLowerCase()))
        return fail(res, 404, "NOT_FOUND");
      return send(res, 200, { message: "Sent" });
    }
    case "POST /api/v1/auth/reset-password": {
      state.stats.reset += 1;
      const { email, otp, new_password: password } = parseJson(raw);
      const account = state.accounts.get(String(email ?? "").toLowerCase());
      if (typeof otp !== "string" || typeof password !== "string") {
        return fail(res, 422, "VALIDATION_ERROR");
      }
      if (!account) return fail(res, 404, "NOT_FOUND");
      if (otp === "111111") return fail(res, 429, "RATE_LIMIT_EXCEEDED");
      if (otp === "222222") return fail(res, 422, "VALIDATION_ERROR");
      if (otp !== "012345") return fail(res, 400, "BAD_REQUEST");
      account.password = password;
      return send(res, 200, { message: "Password reset" });
    }
    default:
      return fail(res, 404, "NOT_FOUND");
  }
}

createServer((req, res) => {
  let raw = "";
  req.on("data", (chunk) => (raw += chunk));
  req.on("end", () => handle(req, raw, res));
}).listen(PORT, "127.0.0.1");

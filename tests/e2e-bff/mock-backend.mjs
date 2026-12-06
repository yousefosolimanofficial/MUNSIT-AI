// Deterministic mock of the backend session endpoints for the built-app BFF suite
// (playwright.bff.config.ts). It follows the Auth v1 contract (CONTRACT.md §2, `abb0713`) for
// login, me, refresh and logout only. No real backend, no real accounts, no logging of bodies or
// tokens. Like the backend today, logout revokes only the access token (B-3) and refresh does not
// revoke the old refresh token (B-4); this mock does not assume otherwise.
import { createServer } from "node:http";

const PORT = Number(process.env.MOCK_BACKEND_PORT ?? 9320);
const PASSWORD = "Fixture1a";

let counter = 0;
const revoked = new Set();

function token() {
  counter += 1;
  return {
    access_token: `mock-access-${counter}`,
    refresh_token: `mock-refresh-${counter}`,
    token_type: "bearer",
    expires_in: 1800,
    role: "student",
  };
}

function send(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

const fail = (res, status, code) =>
  send(res, status, { success: false, error_code: code, message: "mock" });

createServer((req, res) => {
  let raw = "";
  req.on("data", (chunk) => (raw += chunk));
  req.on("end", () => {
    const bearer = (req.headers.authorization ?? "").replace(/^Bearer /, "");
    const access = bearer.startsWith("mock-access-") && !revoked.has(bearer);
    switch (`${req.method} ${req.url}`) {
      // Playwright readiness probe.
      case "GET /health":
        return send(res, 200, { ok: true });
      case "POST /api/v1/auth/login":
        return new URLSearchParams(raw).get("password") === PASSWORD
          ? send(res, 200, token())
          : fail(res, 401, "INVALID_CREDENTIALS");
      case "GET /api/v1/auth/me":
        return access
          ? send(res, 200, {
              id: 7,
              full_name: "Fixture Student",
              email: "student@example.test",
              is_verified: true,
              role: "student",
            })
          : fail(res, 401, "UNAUTHORIZED");
      case "POST /api/v1/auth/refresh": {
        let body = {};
        try {
          body = JSON.parse(raw || "{}");
        } catch {
          // Treated as an invalid refresh token below.
        }
        return typeof body.refresh_token === "string" &&
          body.refresh_token.startsWith("mock-refresh-")
          ? send(res, 200, token())
          : fail(res, 401, "UNAUTHORIZED");
      }
      case "POST /api/v1/auth/logout":
        if (!access) return fail(res, 401, "UNAUTHORIZED");
        revoked.add(bearer);
        return send(res, 200, { message: "Logged out" });
      default:
        return fail(res, 404, "NOT_FOUND");
    }
  });
}).listen(PORT, "127.0.0.1");

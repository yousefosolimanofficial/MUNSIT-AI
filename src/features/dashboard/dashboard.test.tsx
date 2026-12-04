// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { afterEach, describe, expect, it, vi } from "vitest";

import arDashboard from "@/i18n/messages/ar/dashboard.json";
import enDashboard from "@/i18n/messages/en/dashboard.json";

import { DashboardGreeting } from "./components/DashboardGreeting";
import { FirstTimeState } from "./components/FirstTimeState";
import { QuickActions } from "./components/QuickActions";
import { UnavailableNotice } from "./components/UnavailableNotice";
import { WelcomeHero } from "./components/WelcomeHero";
import {
  homeStateFrom,
  resolveHomeState,
  splitGreeting,
  UNAVAILABLE_DASHBOARD_SOURCE,
} from "./model/home-state";

/*
 * Dashboard D1 tests. jsdom applies no Tailwind CSS (geometry is checked in Chromium E2E); axe's
 * colour-contrast rule is off here. The sample name is a test fixture.
 */

const AXE_OPTIONS = { rules: { "color-contrast": { enabled: false } } };

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const HERO_COPY = {
  greeting: arDashboard.hero.greeting,
  greetingNoName: arDashboard.hero.greetingNoName,
  subtitle: arDashboard.hero.subtitle,
};

const QUICK_COPY = {
  uploadTitle: arDashboard.quickActions.upload.title,
  uploadFormats: arDashboard.quickActions.upload.formats,
  motivation: arDashboard.motivation.text,
  signature: arDashboard.motivation.signature,
};

function sessionFetch(body: unknown, status = 200) {
  const fetchMock = vi.fn((input: string) =>
    input === "/api/auth/session"
      ? Promise.resolve(new Response(JSON.stringify(body), { status }))
      : Promise.reject(new Error(`unexpected ${input}`)),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("home state: missing data is never an empty account", () => {
  it("no summary (unknown, failed) → unavailable", () => {
    expect(homeStateFrom(null)).toBe("unavailable");
  });

  it("confirmed empty → first-time; confirmed content → default", () => {
    expect(homeStateFrom({ hasContent: false })).toBe("first-time");
    expect(homeStateFrom({ hasContent: true })).toBe("default");
  });

  it("the route's source (no backend) resolves to unavailable", async () => {
    await expect(resolveHomeState(UNAVAILABLE_DASHBOARD_SOURCE)).resolves.toBe("unavailable");
  });

  it("a failing source resolves to unavailable, not first-time", async () => {
    const failing = { getHomeSummary: () => Promise.reject(new Error("down")) };
    await expect(resolveHomeState(failing)).resolves.toBe("unavailable");
  });
});

describe("splitGreeting", () => {
  it("splits around exactly one {name}", () => {
    expect(splitGreeting("أهلًا بيك، {name} 👋")).toEqual({
      before: "أهلًا بيك، ",
      after: " 👋",
    });
    expect(splitGreeting("no placeholder")).toBeNull();
    expect(splitGreeting("{name} {name}")).toBeNull();
  });
});

describe("copy", () => {
  it("Arabic is verbatim from Figma page 03", () => {
    expect(arDashboard.hero.subtitle).toBe("استمر في رحلتك التعليمية، أنت بتحقق تقدم رائع!");
    expect(arDashboard.hero.subtitleFirstTime).toBe(
      "ابدأ بإضافة أول محاضرة وخلّي مُنصت يساعدك تذاكر أسهل.",
    );
    expect(arDashboard.quickActions.upload.title).toBe("ارفع محاضرة جديدة");
    expect(arDashboard.motivation.text).toBe("كل خطوة صغيرة اليوم تقرّبك من إتقان المادة.");
    expect(arDashboard.firstTime.title).toBe("لسه رحلتك مع مُنصت بتبدأ!");
    expect(arDashboard.firstTime.addFirst).toBe("إضافة أول محاضرة");
    expect(arDashboard.firstTime.record).toBe("تسجيل محاضرة مباشرة");
  });

  it("owner-approved copy (D1-3, D1-4, D1-7)", () => {
    expect(arDashboard.hero.greetingNoName).toBe("أهلًا بيك 👋");
    expect(enDashboard.hero.greetingNoName).toBe("Welcome 👋");
    expect(arDashboard.hero.subtitleUnavailable).toBe("كل أدوات تعلّمك في مكان واحد.");
    expect(enDashboard.hero.subtitleUnavailable).toBe(
      "Everything you need to learn, in one place.",
    );
    expect(arDashboard.unavailableNotice).toBe(
      "بياناتك الدراسية مش متاحة حاليًا. حاول مرة تانية لاحقًا.",
    );
    expect(enDashboard.unavailableNotice).toBe(
      "Your learning data is currently unavailable. Please try again later.",
    );
  });

  it("both greeting templates hold exactly one {name}", () => {
    expect(splitGreeting(arDashboard.hero.greeting)).not.toBeNull();
    expect(splitGreeting(enDashboard.hero.greeting)).not.toBeNull();
  });
});

describe("DashboardGreeting", () => {
  const base = {
    withName: arDashboard.hero.greeting,
    withoutName: arDashboard.hero.greetingNoName,
    className: "",
  };

  it("session disabled: the greeting without a name, and no request", () => {
    const fetchMock = sessionFetch({ authenticated: true, role: "student", name: "Sara" });
    render(<DashboardGreeting {...base} sessionEnabled={false} />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("أهلًا بيك 👋");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("session enabled with a signed-in name: the real name in an isolate", async () => {
    sessionFetch({ authenticated: true, role: "student", name: "Sara Ali" });
    render(<DashboardGreeting {...base} sessionEnabled />);
    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading.textContent).toBe("أهلًا بيك 👋");
    await waitFor(() => expect(heading.textContent).toBe("أهلًا بيك، Sara Ali 👋"));
    expect(heading.querySelector("bdi")?.textContent).toBe("Sara Ali");
  });

  it.each([
    ["signed out", { authenticated: false, role: null, name: null }, 200],
    ["no name", { authenticated: true, role: "student", name: null }, 200],
    ["blank name", { authenticated: true, role: "student", name: "  " }, 200],
    ["error status", { error: "x" }, 503],
  ])("%s: the greeting without a name", async (_label, body, status) => {
    const fetchMock = sessionFetch(body, status);
    render(<DashboardGreeting {...base} sessionEnabled />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("أهلًا بيك 👋");
  });

  it("network failure: the greeting without a name", async () => {
    const fetchMock = vi.fn(() => Promise.reject(new TypeError("offline")));
    vi.stubGlobal("fetch", fetchMock);
    render(<DashboardGreeting {...base} sessionEnabled />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("أهلًا بيك 👋");
  });

  it("preview name (fixture route only): named, without a request", () => {
    const fetchMock = sessionFetch({});
    render(<DashboardGreeting {...base} sessionEnabled previewName="أحمد" />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("أهلًا بيك، أحمد 👋");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("WelcomeHero", () => {
  it("one h1, the subtitle, and a decorative visual", async () => {
    const { container } = render(
      <div lang="ar" dir="rtl">
        <WelcomeHero copy={HERO_COPY} sessionEnabled={false} />
      </div>,
    );
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByText(HERO_COPY.subtitle)).toBeTruthy();
    const visual = container.querySelector("[data-dashboard-hero-visual]");
    expect(visual?.getAttribute("aria-hidden")).toBe("true");
    expect(visual?.querySelector("img")?.getAttribute("alt")).toBe("");
    expect((await axe(container, AXE_OPTIONS)).violations).toEqual([]);
  });
});

describe("QuickActions", () => {
  it("Upload is unavailable: aria-disabled, focusable, does nothing", async () => {
    const user = userEvent.setup();
    const { container } = render(<QuickActions copy={QUICK_COPY} />);
    const upload = screen.getByRole("button", { name: /ارفع محاضرة جديدة/ });
    expect(upload.getAttribute("aria-disabled")).toBe("true");
    expect(upload.getAttribute("type")).toBe("button");
    expect(upload.closest("a")).toBeNull();
    await user.tab();
    expect(document.activeElement).toBe(upload);
    await user.click(upload);
    await user.keyboard("{Enter}");
    expect(container.querySelector("dialog, [role=dialog]")).toBeNull();
  });

  it("Motivation card: approved copy, the signature isolated LTR", async () => {
    const { container } = render(
      <div lang="ar" dir="rtl">
        <QuickActions copy={QUICK_COPY} />
      </div>,
    );
    expect(screen.getByText(QUICK_COPY.motivation)).toBeTruthy();
    expect(screen.getByText("Munsit AI").closest("bdi")?.getAttribute("dir")).toBe("ltr");
    expect((await axe(container, AXE_OPTIONS)).violations).toEqual([]);
  });
});

describe("UnavailableNotice", () => {
  it("a polite status with the approved message, no action", async () => {
    const { container } = render(
      <div lang="ar" dir="rtl">
        <UnavailableNotice message={arDashboard.unavailableNotice} />
      </div>,
    );
    const status = screen.getByRole("status");
    expect(status.textContent).toBe(arDashboard.unavailableNotice);
    expect(screen.queryByRole("button")).toBeNull();
    expect(container.querySelector("[data-dashboard-unavailable-notice]")).not.toBeNull();
    expect((await axe(container, AXE_OPTIONS)).violations).toEqual([]);
  });
});

describe("FirstTimeState", () => {
  const copy = arDashboard.firstTime;

  it("approved copy; both actions unavailable (aria-disabled), no links", async () => {
    const { container } = render(
      <div lang="ar" dir="rtl">
        <FirstTimeState copy={copy} />
      </div>,
    );
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe(copy.title);
    for (const name of [copy.addFirst, copy.record]) {
      const button = screen.getByRole("button", { name });
      expect(button.getAttribute("aria-disabled")).toBe("true");
    }
    expect(container.querySelector("a")).toBeNull();
    expect(screen.getByText(copy.footnote)).toBeTruthy();
    expect((await axe(container, AXE_OPTIONS)).violations).toEqual([]);
  });
});

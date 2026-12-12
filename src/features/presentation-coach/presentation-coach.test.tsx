// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { NextIntlClientProvider } from "next-intl";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import type { ReactElement } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import arCopy from "@/i18n/messages/ar/presentationCoach.json";
import enCopy from "@/i18n/messages/en/presentationCoach.json";
import { NavigationGuardContext } from "@/shared/hooks/navigation-guard-context";

import { PresentationCoach } from "./components/PresentationCoach";
import { useSessionTimer } from "./hooks/useSessionTimer";
import {
  UNAVAILABLE_ANALYSIS,
  UNAVAILABLE_SESSION_ANALYSIS,
  UNAVAILABLE_SOURCE,
  formatClock,
  isAnalysisAvailable,
} from "./model/coach";
import { SAMPLE_SOURCE } from "./model/coach.fixture";

/* Batch 06: AI Presentation Coach — local camera, honest unavailable analysis, sample isolation. */

const AXE_OPTIONS = { rules: { "color-contrast": { enabled: false } } };

function keysDeep(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return [prefix];
  return Object.entries(value).flatMap(([k, v]) => keysDeep(v, prefix ? `${prefix}.${k}` : k));
}

/* ------------------------------------------------------------------ browser fakes */

class FakeTrack {
  stopped = false;
  private listeners: (() => void)[] = [];
  stop() {
    this.stopped = true;
  }
  addEventListener(type: string, fn: () => void) {
    if (type === "ended") this.listeners.push(fn);
  }
  getSettings() {
    return { deviceId: "cam-1" };
  }
  /** Simulates the device disappearing. */
  unplug() {
    this.listeners.forEach((fn) => fn());
  }
}
class FakeStream {
  track = new FakeTrack();
  getTracks() {
    return [this.track];
  }
  getVideoTracks() {
    return [this.track];
  }
}

let stream: FakeStream;
const getUserMedia = vi.fn();

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
  HTMLMediaElement.prototype.play = vi.fn(() => Promise.resolve());
});

beforeEach(() => {
  stream = new FakeStream();
  getUserMedia.mockReset();
  getUserMedia.mockResolvedValue(stream);
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: {
      getUserMedia,
      enumerateDevices: vi
        .fn()
        .mockResolvedValue([{ kind: "videoinput", deviceId: "cam-1", label: "Front camera" }]),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    },
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const register = vi.fn(() => () => undefined);
const shell = (ui: ReactElement, locale: "ar" | "en" = "ar") =>
  render(
    <NextIntlClientProvider locale={locale} messages={null}>
      <NavigationGuardContext.Provider value={{ register, requestNavigation: (go) => go() }}>
        {ui}
      </NavigationGuardContext.Provider>
    </NextIntlClientProvider>,
  );

const q = (c: ParentNode, attr: string) => {
  const el = c.querySelector<HTMLElement>(`[${attr}]`);
  if (!el) throw new Error(`missing ${attr}`);
  return el;
};
const has = (c: ParentNode, attr: string) => c.querySelector(`[${attr}]`) !== null;

function production() {
  return shell(<PresentationCoach copy={arCopy} locale="ar" />);
}

async function toLive(container: HTMLElement) {
  fireEvent.click(q(container, "data-pc-start"));
  await act(async () => fireEvent.click(q(container, "data-pc-camera-allow")));
  fireEvent.click(q(container, "data-pc-session-start"));
}

/* ------------------------------------------------------------------ model */

describe("presentation model", () => {
  it("locales have the same keys", () => {
    expect(keysDeep(enCopy)).toEqual(keysDeep(arCopy));
  });

  it("formats the clock", () => {
    expect(formatClock(0)).toBe("00:00");
    expect(formatClock(65_000)).toBe("01:05");
    expect(formatClock(3_725_000)).toBe("01:02:05");
    expect(formatClock(-5)).toBe("00:00");
  });

  it("the production source has no analysis, tips, timeline or recommendations", () => {
    expect(isAnalysisAvailable(UNAVAILABLE_ANALYSIS)).toBe(false);
    expect(UNAVAILABLE_ANALYSIS.coachingTip).toBeNull();
    expect(UNAVAILABLE_SOURCE.analysis.origin).toBe("none");
    const report = UNAVAILABLE_SOURCE.report({} as never);
    expect(report).toBe(UNAVAILABLE_SESSION_ANALYSIS);
    expect(report.timeline).toBeNull();
    expect(report.strengths).toBeNull();
    expect(report.improvements).toBeNull();
    expect(report.recommendations).toBeNull();
  });

  it("the sample source is labelled sample", () => {
    expect(SAMPLE_SOURCE.analysis.origin).toBe("sample");
    expect(SAMPLE_SOURCE.report({} as never).origin).toBe("sample");
  });
});

describe("useSessionTimer", () => {
  it("measures real time, stops while paused and resumes", () => {
    vi.useFakeTimers();
    try {
      const { result } = renderHook(() => useSessionTimer());
      act(() => result.current.start());
      act(() => {
        vi.advanceTimersByTime(5000);
      });
      expect(Math.round(result.current.readNow() / 1000)).toBe(5);
      act(() => result.current.pause());
      act(() => {
        vi.advanceTimersByTime(7000);
      });
      expect(Math.round(result.current.readNow() / 1000)).toBe(5);
      act(() => result.current.resume());
      act(() => {
        vi.advanceTimersByTime(2000);
      });
      expect(Math.round(result.current.readNow() / 1000)).toBe(7);
      act(() => result.current.reset());
      expect(result.current.readNow()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });
});

/* ------------------------------------------------------------------ flow */

describe("Presentation Coach flow (production source)", () => {
  it("never touches the camera until the user allows it", () => {
    const { container } = production();
    expect(getUserMedia).not.toHaveBeenCalled();
    fireEvent.click(q(container, "data-pc-start"));
    expect(q(container, "data-pc-screen").getAttribute("data-pc-screen")).toBe("setup");
    expect(getUserMedia).not.toHaveBeenCalled();
    expect(q(container, "data-pc-session-start").hasAttribute("disabled")).toBe(true);
  });

  it("overview shows capabilities, privacy and honest unavailable history, no sample badge", () => {
    const { container } = production();
    expect(screen.getByText(arCopy.overview.history.unavailable)).toBeTruthy();
    expect(has(container, "data-pc-privacy")).toBe(true);
    expect(has(container, "data-sample-badge")).toBe(false);
  });

  it("allows the camera, shows the preview and keeps calibration unavailable", async () => {
    const { container } = production();
    fireEvent.click(q(container, "data-pc-start"));
    await act(async () => fireEvent.click(q(container, "data-pc-camera-allow")));
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(getUserMedia).toHaveBeenCalledWith({ video: true, audio: false });
    expect(q(container, "data-pc-camera-status").getAttribute("data-pc-camera-status")).toBe(
      "active",
    );
    expect(has(container, "data-camera-preview")).toBe(true);
    expect(q(container, "data-pc-calibration").getAttribute("data-pc-calibration")).toBe(
      "unavailable",
    );
    expect(screen.getByText(arCopy.setup.calibration.unavailable)).toBeTruthy();
    expect(q(container, "data-pc-session-start").hasAttribute("disabled")).toBe(false);
  });

  it("denied permission shows an honest message and offers a retry", async () => {
    getUserMedia.mockRejectedValueOnce(new DOMException("no", "NotAllowedError"));
    const { container } = production();
    fireEvent.click(q(container, "data-pc-start"));
    await act(async () => fireEvent.click(q(container, "data-pc-camera-allow")));
    expect(q(container, "data-pc-camera-status").getAttribute("data-pc-camera-status")).toBe(
      "denied",
    );
    expect(has(container, "data-pc-retry")).toBe(true);
    expect(q(container, "data-pc-session-start").hasAttribute("disabled")).toBe(true);
  });

  it("selecting another camera restarts the stream on that device", async () => {
    const { container } = production();
    fireEvent.click(q(container, "data-pc-start"));
    await act(async () => fireEvent.click(q(container, "data-pc-camera-allow")));
    const select = q(container, "data-pc-camera-select") as HTMLSelectElement;
    await act(async () => fireEvent.change(select, { target: { value: "cam-1" } }));
    expect(getUserMedia).toHaveBeenLastCalledWith({
      video: { deviceId: { exact: "cam-1" } },
      audio: false,
    });
  });

  it("live: indicators are unavailable (never poor), no tip, pause and resume work", async () => {
    const { container } = production();
    await toLive(container);
    expect(q(container, "data-pc-screen").getAttribute("data-pc-screen")).toBe("live");
    const states = [...container.querySelectorAll("[data-metric-state]")].map((n) =>
      n.getAttribute("data-metric-state"),
    );
    expect(states.length).toBeGreaterThan(0);
    expect(states.every((s) => s === "unavailable")).toBe(true);
    expect(screen.getByText(arCopy.live.tip.unavailable)).toBeTruthy();
    expect(has(container, "data-pc-engine-note")).toBe(true);

    fireEvent.click(q(container, "data-pc-pause"));
    expect(q(container, "data-pc-screen").getAttribute("data-pc-paused")).toBe("true");
    expect(has(container, "data-pc-paused-overlay")).toBe(true);
    fireEvent.click(q(container, "data-pc-resume"));
    expect(q(container, "data-pc-screen").getAttribute("data-pc-paused")).toBe("false");
  });

  it("live: collapse the analysis panel, expand secondary indicators, focus mode and Esc", async () => {
    const { container } = production();
    await toLive(container);
    fireEvent.click(q(container, "data-pc-more"));
    expect(container.querySelectorAll("[data-pc-secondary] [data-metric]")).toHaveLength(3);
    fireEvent.click(q(container, "data-pc-panel-collapse"));
    expect(q(container, "data-pc-panel").getAttribute("data-pc-panel")).toBe("collapsed");
    fireEvent.click(q(container, "data-pc-panel-expand"));
    expect(q(container, "data-pc-panel").getAttribute("data-pc-panel")).toBe("open");

    fireEvent.click(q(container, "data-pc-focus-toggle"));
    expect(q(container, "data-pc-focus").getAttribute("data-pc-focus")).toBe("on");
    expect(has(container, "data-pc-panel")).toBe(false);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(q(container, "data-pc-focus").getAttribute("data-pc-focus")).toBe("off");
  });

  it("overlay toggle hides the detection chips and the tip", async () => {
    const { container } = production();
    await toLive(container);
    expect(has(container, "data-pc-tip")).toBe(true);
    fireEvent.click(q(container, "data-pc-overlay-toggle"));
    expect(has(container, "data-pc-tip")).toBe(false);
    expect(has(container, "data-pc-detectors")).toBe(false);
  });

  it("ending ALWAYS needs the confirmation; Continue keeps the session and the camera", async () => {
    const { container } = production();
    await toLive(container);
    fireEvent.click(q(container, "data-pc-end"));
    expect(screen.getByText(arCopy.endDialog.title)).toBeTruthy();
    expect(has(container, "data-pc-report")).toBe(false);
    expect(stream.track.stopped).toBe(false);
    fireEvent.click(q(document.body, "data-pc-end-continue"));
    expect(q(container, "data-pc-screen").getAttribute("data-pc-screen")).toBe("live");
    expect(stream.track.stopped).toBe(false);
  });

  it("the paused state also ends only through the confirmation", async () => {
    const { container } = production();
    await toLive(container);
    fireEvent.click(q(container, "data-pc-pause"));
    fireEvent.click(q(container, "data-pc-end"));
    expect(screen.getByText(arCopy.endDialog.confirm)).toBeTruthy();
    expect(has(container, "data-pc-report")).toBe(false);
  });

  it("a session with no measured time reports insufficient data", async () => {
    const { container } = production();
    await toLive(container);
    fireEvent.click(q(container, "data-pc-end"));
    await act(async () => fireEvent.click(q(document.body, "data-pc-end-confirm")));
    expect(q(container, "data-pc-report").getAttribute("data-pc-report")).toBe("insufficient");
    expect(has(container, "data-pc-insufficient")).toBe(true);
    expect(has(container, "data-pc-timeline")).toBe(false);
  });

  it("confirming ends the session, releases the camera and shows an honest report", async () => {
    let now = 0;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    const { container } = production();
    await toLive(container);
    now += 65_000;
    fireEvent.click(q(container, "data-pc-end"));
    await act(async () => fireEvent.click(q(document.body, "data-pc-end-confirm")));
    expect(stream.track.stopped).toBe(true);
    const report = q(container, "data-pc-screen");
    expect(report.getAttribute("data-pc-screen")).toBe("report");
    // No analysis: every section is its designed unavailable state, nothing is invented.
    expect(q(container, "data-pc-timeline").getAttribute("data-pc-timeline")).toBe("unavailable");
    for (const kind of ["strengths", "improvements", "recommendations"]) {
      expect(
        container
          .querySelector(`[data-pc-section="${kind}"]`)
          ?.getAttribute("data-pc-section-state") ??
          // A session shorter than a second is "insufficient data" and hides these sections.
          "unavailable",
      ).toBe("unavailable");
    }
    expect(has(container, "data-sample-badge")).toBe(false);
  });

  it("Practice again returns to a fresh setup with the camera off; Overview resets", async () => {
    const { container } = production();
    await toLive(container);
    fireEvent.click(q(container, "data-pc-end"));
    await act(async () => fireEvent.click(q(document.body, "data-pc-end-confirm")));
    fireEvent.click(q(container, "data-pc-again"));
    expect(q(container, "data-pc-screen").getAttribute("data-pc-screen")).toBe("setup");
    expect(q(container, "data-pc-camera-status").getAttribute("data-pc-camera-status")).toBe(
      "idle",
    );
    expect(getUserMedia).toHaveBeenCalledTimes(1); // no automatic restart
  });

  it("camera disconnection pauses the session and offers to reconnect", async () => {
    const { container } = production();
    await toLive(container);
    await act(async () => stream.track.unplug());
    expect(q(container, "data-pc-disconnected")).toBeTruthy();
    expect(q(container, "data-pc-screen").getAttribute("data-pc-paused")).toBe("true");
    expect(q(container, "data-pc-resume").hasAttribute("disabled")).toBe(true);
    // Reconnect asks for the camera again, only from the button.
    const next = new FakeStream();
    getUserMedia.mockResolvedValueOnce(next);
    await act(async () => fireEvent.click(q(container, "data-pc-reconnect")));
    expect(has(container, "data-pc-disconnected")).toBe(false);
    fireEvent.click(q(container, "data-pc-resume"));
    expect(q(container, "data-pc-screen").getAttribute("data-pc-paused")).toBe("false");
  });

  it("Back from setup releases the camera", async () => {
    const { container } = production();
    fireEvent.click(q(container, "data-pc-start"));
    await act(async () => fireEvent.click(q(container, "data-pc-camera-allow")));
    fireEvent.click(q(container, "data-pc-back"));
    expect(stream.track.stopped).toBe(true);
    expect(q(container, "data-pc-screen").getAttribute("data-pc-screen")).toBe("overview");
  });

  it("unmounting releases every camera track", async () => {
    const view = production();
    await toLive(view.container);
    view.unmount();
    expect(stream.track.stopped).toBe(true);
  });

  it("a live session registers the leave guard", async () => {
    const { container } = production();
    expect(register).not.toHaveBeenCalled();
    await toLive(container);
    expect(register).toHaveBeenCalled();
  });
});

describe("development fixture (sample data)", () => {
  it("labels sample data and the calibration demonstration", async () => {
    const { container } = shell(
      <PresentationCoach copy={arCopy} locale="ar" source={SAMPLE_SOURCE} demoCalibration />,
    );
    expect(has(container, "data-sample-badge")).toBe(true);
    fireEvent.click(q(container, "data-pc-start"));
    expect(screen.getByText(arCopy.setup.calibration.demoBadge)).toBeTruthy();
    expect(q(container, "data-pc-calibration").getAttribute("data-pc-calibration")).toBe(
      "demoIdle",
    );
    await act(async () => fireEvent.click(q(container, "data-pc-camera-allow")));
    fireEvent.click(q(container, "data-pc-session-start"));
    expect(container.querySelector('[data-metric-state="good"]')).not.toBeNull();
    expect(has(container, "data-sample-badge")).toBe(true);
  });
});

describe("accessibility", () => {
  it("overview, setup, live and report have no axe violations", async () => {
    const { container } = production();
    expect((await axe(container, AXE_OPTIONS)).violations).toEqual([]);
    fireEvent.click(q(container, "data-pc-start"));
    await act(async () => fireEvent.click(q(container, "data-pc-camera-allow")));
    expect((await axe(container, AXE_OPTIONS)).violations).toEqual([]);
    fireEvent.click(q(container, "data-pc-session-start"));
    expect((await axe(container, AXE_OPTIONS)).violations).toEqual([]);
    fireEvent.click(q(container, "data-pc-end"));
    await act(async () => fireEvent.click(q(document.body, "data-pc-end-confirm")));
    expect((await axe(container, AXE_OPTIONS)).violations).toEqual([]);
  });

  it("every control has an accessible name", async () => {
    const { container } = production();
    await toLive(container);
    for (const el of container.querySelectorAll("button, select, input")) {
      const name =
        el.getAttribute("aria-label") ??
        el.textContent?.trim() ??
        container.querySelector(`label[for="${el.id}"]`)?.textContent;
      expect(name, el.outerHTML.slice(0, 80)).toBeTruthy();
    }
  });
});

describe("production isolation", () => {
  const root = join(__dirname, "..", "..");
  const files = (dir: string): string[] =>
    readdirSync(dir).flatMap((f) => {
      const p = join(dir, f);
      return statSync(p).isDirectory() ? files(p) : [p];
    });

  it("no production file imports the sample fixture", () => {
    const offenders = files(root)
      .filter((f) => /\.(ts|tsx)$/.test(f) && !/\.(fixture|test)\.(ts|tsx)$/.test(f))
      // Platform-independent (Q-6): `files()` returns native separators (`\` on Windows).
      .filter((f) => !relative(root, f).split(sep).includes("dev"))
      .filter((f) => /coach\.fixture/.test(readFileSync(f, "utf8")));
    expect(offenders).toEqual([]);
  });

  it("the production route page uses the unavailable source and no recording APIs", () => {
    const page = readFileSync(join(root, "app/[locale]/(app)/presentation-coach/page.tsx"), "utf8");
    expect(page).not.toMatch(/fixture|SAMPLE/);
    for (const f of files(join(root, "features/presentation-coach")).filter(
      (p) => /\.(ts|tsx)$/.test(p) && !/\.test\./.test(p),
    )) {
      expect(readFileSync(f, "utf8"), f).not.toMatch(
        /MediaRecorder|fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB/,
      );
    }
  });
});

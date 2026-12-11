// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { NextIntlClientProvider } from "next-intl";
import type { ReactElement } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import arCopy from "@/i18n/messages/ar/liveRecording.json";
import enCopy from "@/i18n/messages/en/liveRecording.json";
import { ROUTES } from "@/i18n/routes";
import { NavigationGuardContext } from "@/shared/hooks/navigation-guard-context";

import { RecordingPreview, RECORDING_PREVIEWS } from "./components/RecordingPreview";
import { RecordingUnavailable, RecordingWorkspace } from "./components/RecordingWorkspace";
import {
  errorFromException,
  formatBytes,
  formatStamp,
  formatTimer,
  levelsFromTimeDomain,
  resolveRecording,
  UNAVAILABLE_RECORDING_SOURCE,
} from "./model/recording";
import { RECORDING_CONTEXT_FIXTURE } from "./model/recording.fixture";

/* Phase 12 (Batch 03): Live Recording — local, explicit-permission recording only. */

const AXE_OPTIONS = { rules: { "color-contrast": { enabled: false } } };

function keysDeep(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return [prefix];
  return Object.entries(value).flatMap(([k, v]) => keysDeep(v, prefix ? `${prefix}.${k}` : k));
}

/* ------------------------------------------------------------------ browser fakes */

class FakeTrack {
  stopped = false;
  onended: (() => void) | null = null;
  stop() {
    this.stopped = true;
  }
}

class FakeStream {
  track = new FakeTrack();
  getTracks() {
    return [this.track];
  }
  getAudioTracks() {
    return [this.track];
  }
}

class FakeRecorder {
  static last: FakeRecorder | null = null;
  state: "inactive" | "recording" | "paused" = "inactive";
  mimeType = "audio/webm";
  ondataavailable: ((e: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  constructor() {
    FakeRecorder.last = this;
  }
  start() {
    this.state = "recording";
  }
  pause() {
    this.state = "paused";
  }
  resume() {
    this.state = "recording";
  }
  stop() {
    this.state = "inactive";
    this.ondataavailable?.({ data: new Blob(["abc"], { type: "audio/webm" }) });
    this.onstop?.();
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
});

beforeEach(() => {
  stream = new FakeStream();
  getUserMedia.mockReset();
  getUserMedia.mockResolvedValue(stream);
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: { getUserMedia, enumerateDevices: vi.fn().mockResolvedValue([]) },
  });
  vi.stubGlobal("MediaRecorder", FakeRecorder);
  URL.createObjectURL = vi.fn(() => "blob:local");
  URL.revokeObjectURL = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const register = vi.fn(() => () => undefined);

function renderWithShell(ui: ReactElement) {
  return render(
    <NextIntlClientProvider locale="ar" messages={null}>
      <NavigationGuardContext.Provider value={{ register, requestNavigation: (go) => go() }}>
        {ui}
      </NavigationGuardContext.Provider>
    </NextIntlClientProvider>,
  );
}

function workspace() {
  return renderWithShell(
    <RecordingWorkspace
      copy={arCopy}
      context={RECORDING_CONTEXT_FIXTURE}
      backPath={ROUTES["dev.lecturesFixture"]}
    />,
  );
}

const q = (c: HTMLElement, attr: string) => {
  const el = c.querySelector<HTMLElement>(`[${attr}]`);
  if (!el) throw new Error(`missing ${attr}`);
  return el;
};

/* ------------------------------------------------------------------ tests */

describe("live recording model", () => {
  it("locales have the same keys and Figma copy", () => {
    expect(keysDeep(enCopy)).toEqual(keysDeep(arCopy));
    expect(arCopy.controls.start.length).toBeGreaterThan(0);
  });

  it("formats time, sizes and errors", () => {
    expect(formatTimer(3_725_000)).toBe("01:02:05");
    expect(formatStamp(65_000)).toBe("01:05");
    expect(formatBytes(2048)).toMatch(/KB/);
    expect(errorFromException(new DOMException("x", "NotAllowedError"))).toBe("permission");
    expect(errorFromException(new DOMException("x", "NotFoundError"))).toBe("noMic");
  });

  it("silence produces flat levels", () => {
    const levels = levelsFromTimeDomain(new Uint8Array(1024).fill(128), 48);
    expect(levels).toHaveLength(48);
    expect(levels.every((l) => l < 0.1)).toBe(true);
  });

  it("production source is unavailable", async () => {
    expect((await resolveRecording(UNAVAILABLE_RECORDING_SOURCE)).kind).toBe("unavailable");
  });
});

describe("RecordingWorkspace", () => {
  it("never touches the microphone until the user starts", () => {
    workspace();
    expect(getUserMedia).not.toHaveBeenCalled();
  });

  it("records locally: start → pause → resume → end confirm → review, then releases the mic", async () => {
    const { container } = workspace();
    await act(async () => fireEvent.click(q(container, "data-recording-start")));
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(q(container, "data-recording-status").textContent).toContain(arCopy.status.recording);

    fireEvent.click(q(container, "data-recording-pause"));
    expect(FakeRecorder.last?.state).toBe("paused");
    fireEvent.click(q(container, "data-recording-resume"));
    expect(FakeRecorder.last?.state).toBe("recording");

    fireEvent.click(q(container, "data-recording-end"));
    expect(screen.getByText(arCopy.endConfirm.title)).toBeTruthy();
    await act(async () => fireEvent.click(q(document.body, "data-recording-end-confirm")));

    expect(stream.track.stopped).toBe(true);
    expect(q(container, "data-recording-review")).toBeTruthy();
    expect(q(container, "data-recording-audio").getAttribute("src")).toBe("blob:local");
    expect(q(container, "data-recording-save").getAttribute("aria-disabled")).toBe("true");
  });

  it("shows no transcript or highlight text — only honest states", async () => {
    const { container } = workspace();
    await act(async () => fireEvent.click(q(container, "data-recording-start")));
    const transcript = q(container, "data-recording-transcript");
    expect(transcript.textContent).not.toMatch(/Binary|AVL|Lecture/);
  });

  it("permission denied shows the permission panel", async () => {
    getUserMedia.mockRejectedValue(new DOMException("denied", "NotAllowedError"));
    const { container } = workspace();
    await act(async () => fireEvent.click(q(container, "data-recording-start")));
    expect(q(container, "data-recording-error").textContent).toContain(arCopy.permission.title);
  });

  it("unsupported browsers get the unsupported state", async () => {
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: undefined });
    const { container } = workspace();
    await act(async () => fireEvent.click(q(container, "data-recording-start")));
    expect(q(container, "data-recording-error").textContent).toContain(arCopy.unsupported.title);
  });

  it("unmounting while recording releases the microphone", async () => {
    const { container, unmount } = workspace();
    await act(async () => fireEvent.click(q(container, "data-recording-start")));
    unmount();
    expect(stream.track.stopped).toBe(true);
  });

  it("guards navigation while recording", async () => {
    register.mockClear();
    const { container } = workspace();
    await act(async () => fireEvent.click(q(container, "data-recording-start")));
    expect(register).toHaveBeenCalledWith(expect.objectContaining({ kind: "recording" }));
  });

  it("has no axe violations (idle)", async () => {
    const { container } = workspace();
    expect((await axe(container, AXE_OPTIONS)).violations).toEqual([]);
  });
});

describe("previews and production", () => {
  it.each(RECORDING_PREVIEWS)("preview %s is labelled and accessible", async (kind) => {
    const { container } = render(<RecordingPreview kind={kind} copy={arCopy} />);
    expect(container.textContent).toContain(arCopy.preview);
    expect((await axe(container, AXE_OPTIONS)).violations).toEqual([]);
  });

  it("production page shows the unavailable state", () => {
    const { container } = render(<RecordingUnavailable copy={enCopy} />);
    expect(container.textContent).toContain(enCopy.unavailable);
  });
});

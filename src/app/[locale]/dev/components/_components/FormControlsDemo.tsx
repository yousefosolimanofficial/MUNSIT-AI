"use client";

import { useState } from "react";

import { Badge, type BadgeTone } from "@/shared/ui/Badge";
import { Checkbox } from "@/shared/ui/Checkbox";
import { Radio, RadioGroup } from "@/shared/ui/Radio";
import { Select } from "@/shared/ui/Select";
import { Switch } from "@/shared/ui/Switch";
import { Textarea } from "@/shared/ui/Textarea";
import { Tooltip } from "@/shared/ui/Tooltip";

/*
 * PP-01 shared components (O-1…O-7) for the temporary /dev/components gallery: every documented
 * state of Textarea, Select, Checkbox, Radio, Switch, Tooltip and the generic Badge. Sample labels
 * are developer notes (English, `lang="en"`), not product copy; the page direction still follows
 * the locale, which is what the RTL / LTR checks need.
 */

const TONES: readonly BadgeTone[] = ["sky", "info", "success", "danger", "warning", "neutral"];

export function FormControlsDemo() {
  const [notes, setNotes] = useState("");
  const [level, setLevel] = useState("medium");
  const [on, setOn] = useState(true);

  return (
    <div className="grid gap-xl" lang="en">
      <div className="grid gap-lg rail:grid-cols-2" data-testid="pp01-text-fields">
        <Textarea
          label="Textarea · default"
          description="Optional description"
          placeholder="Placeholder"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          data-testid="pp01-textarea"
        />
        <Textarea
          label="Textarea · error"
          defaultValue="Too short"
          error="Write at least 20 characters."
        />
        <Textarea label="Textarea · disabled" defaultValue="Read-only value" disabled />
        <Select label="Select · default" defaultValue="b" data-testid="pp01-select">
          <option value="a">Option A</option>
          <option value="b">Option B</option>
          <option value="c">Option C</option>
        </Select>
        <Select label="Select · error" defaultValue="" error="Choose a course.">
          <option value="">—</option>
          <option value="a">Option A</option>
        </Select>
        <Select label="Select · disabled" defaultValue="a" disabled>
          <option value="a">Option A</option>
        </Select>
      </div>

      <div className="grid gap-lg rail:grid-cols-3" data-testid="pp01-choices">
        <div className="grid gap-md">
          <Checkbox label="Checkbox · unchecked" data-testid="pp01-checkbox" />
          <Checkbox label="Checkbox · checked" description="With a description" defaultChecked />
          <Checkbox label="Checkbox · error" error="Accept to continue." />
          <Checkbox label="Checkbox · disabled" disabled />
          <Checkbox label="Checkbox · disabled checked" disabled defaultChecked />
        </div>
        <RadioGroup
          legend="Radio group · controlled"
          value={level}
          onValueChange={setLevel}
          description={`Selected: ${level}`}
        >
          <Radio value="easy" label="Easy" data-testid="pp01-radio-easy" />
          <Radio value="medium" label="Medium" description="Default" />
          <Radio value="hard" label="Hard · disabled" disabled />
        </RadioGroup>
        <RadioGroup
          legend="Radio group · row, error"
          orientation="row"
          error="Choose one."
          name="pp01-row"
        >
          <Radio value="a" label="A" />
          <Radio value="b" label="B" />
        </RadioGroup>
      </div>

      <div className="flex flex-wrap items-center gap-lg" data-testid="pp01-switches">
        <span id="pp01-switch-label" className="text-dashboard-body text-text-primary">
          Switch · controlled ({on ? "on" : "off"})
        </span>
        <Switch
          checked={on}
          onCheckedChange={setOn}
          aria-labelledby="pp01-switch-label"
          data-testid="pp01-switch"
        />
        <Switch aria-label="Switch · uncontrolled" />
        <Switch aria-label="Switch · disabled off" disabled />
        <Switch aria-label="Switch · disabled on" disabled defaultChecked />
      </div>

      <div className="flex flex-wrap items-center gap-lg" data-testid="pp01-tooltips">
        <Tooltip content="Tooltip on top">
          {(props) => (
            <button
              type="button"
              {...props}
              className="rounded-md border border-accent-electric-sky/14 px-md py-xs text-dashboard-body text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-electric-sky"
              data-testid="pp01-tooltip-trigger"
            >
              Hover or focus me
            </button>
          )}
        </Tooltip>
        <Tooltip content="Tooltip below" side="bottom">
          {(props) => (
            <button
              type="button"
              {...props}
              className="rounded-md border border-accent-electric-sky/14 px-md py-xs text-dashboard-body text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-electric-sky"
            >
              Bottom tooltip
            </button>
          )}
        </Tooltip>
      </div>

      <div className="flex flex-wrap items-center gap-md" data-testid="pp01-badges">
        {TONES.map((tone) => (
          <Badge key={tone} tone={tone} icon="star">
            {tone}
          </Badge>
        ))}
      </div>
    </div>
  );
}

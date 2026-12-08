"use client";

import type { CardType } from "@sankofa/contracts";
import type {
  CardBody,
  DailyPulseBody,
  DilemmaBody,
  FrameworkBody,
  QuizBody,
  SkillBiteBody,
  StoryTrailerBody,
} from "../_lib/card-form";

interface Props {
  type: CardType;
  body: CardBody;
  disabled: boolean;
  onChange: (body: CardBody) => void;
}

function Text({
  label,
  hint,
  value,
  max,
  long,
  disabled,
  onChange,
}: {
  label: string;
  hint?: string;
  value: string | undefined;
  max: number;
  long?: boolean;
  disabled: boolean;
  onChange: (v: string) => void;
}) {
  const v = value ?? "";
  return (
    <label className="field">
      <span>
        {label}{" "}
        <span className="hint">
          {hint ? `${hint} · ` : ""}
          {v.length}/{max}
        </span>
      </span>
      {long ? (
        <textarea
          className="textarea"
          value={v}
          maxLength={max}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          className="input"
          value={v}
          maxLength={max}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </label>
  );
}

function ListControls({
  count,
  min,
  max,
  noun,
  disabled,
  onAdd,
}: {
  count: number;
  min: number;
  max: number;
  noun: string;
  disabled: boolean;
  onAdd: () => void;
}) {
  return (
    <p className="muted" style={{ marginBottom: 12 }}>
      {min === max ? `Exactly ${max} ${noun}s.` : `${min} to ${max} ${noun}s.`}{" "}
      {!disabled && count < max && (
        <button type="button" className="btn btn-sm" onClick={onAdd}>
          Add {noun}
        </button>
      )}
    </p>
  );
}

export function BodyFields({ type, body, disabled, onChange }: Props) {
  switch (type) {
    case "DAILY_PULSE": {
      const b = body as DailyPulseBody;
      const set = (p: Partial<DailyPulseBody>) => onChange({ ...b, ...p });
      return (
        <>
          <Text
            label="Headline"
            value={b.headline}
            max={140}
            disabled={disabled}
            onChange={(headline) => set({ headline })}
          />
          <Text
            label="The news, in your own words"
            value={b.text}
            max={600}
            long
            disabled={disabled}
            onChange={(text) => set({ text })}
          />
          <Text
            label="What this means for you"
            value={b.whyItMatters}
            max={300}
            long
            disabled={disabled}
            onChange={(whyItMatters) => set({ whyItMatters })}
          />
        </>
      );
    }
    case "SKILL_BITE": {
      const b = body as SkillBiteBody;
      const slides = b.slides;
      const setSlide = (i: number, p: Partial<(typeof slides)[number]>) =>
        onChange({ ...b, slides: slides.map((s, j) => (j === i ? { ...s, ...p } : s)) });
      return (
        <>
          <ListControls
            count={slides.length}
            min={3}
            max={5}
            noun="slide"
            disabled={disabled}
            onAdd={() => onChange({ ...b, slides: [...slides, { heading: "", text: "" }] })}
          />
          {slides.map((s, i) => (
            <div className="sub-item" key={i}>
              <div className="sub-item-head">
                <h3>Slide {i + 1}</h3>
                {!disabled && slides.length > 3 && (
                  <button
                    type="button"
                    className="btn btn-sm btn-quiet btn-danger"
                    onClick={() => onChange({ ...b, slides: slides.filter((_, j) => j !== i) })}
                  >
                    Remove
                  </button>
                )}
              </div>
              <Text
                label="Heading"
                value={s.heading}
                max={80}
                disabled={disabled}
                onChange={(heading) => setSlide(i, { heading })}
              />
              <Text
                label="Text"
                value={s.text}
                max={400}
                long
                disabled={disabled}
                onChange={(text) => setSlide(i, { text })}
              />
            </div>
          ))}
          <Text
            label="Try this today"
            hint="one small action"
            value={b.tryThisToday}
            max={240}
            long
            disabled={disabled}
            onChange={(tryThisToday) => onChange({ ...b, tryThisToday })}
          />
        </>
      );
    }
    case "FRAMEWORK": {
      const b = body as FrameworkBody;
      const steps = b.steps;
      const setStep = (i: number, p: Partial<(typeof steps)[number]>) =>
        onChange({ ...b, steps: steps.map((s, j) => (j === i ? { ...s, ...p } : s)) });
      return (
        <>
          <Text
            label="Framework name"
            value={b.name}
            max={80}
            disabled={disabled}
            onChange={(name) => onChange({ ...b, name })}
          />
          <ListControls
            count={steps.length}
            min={2}
            max={6}
            noun="step"
            disabled={disabled}
            onAdd={() => onChange({ ...b, steps: [...steps, { label: "", text: "" }] })}
          />
          {steps.map((s, i) => (
            <div className="sub-item" key={i}>
              <div className="sub-item-head">
                <h3>Step {i + 1}</h3>
                {!disabled && steps.length > 2 && (
                  <button
                    type="button"
                    className="btn btn-sm btn-quiet btn-danger"
                    onClick={() => onChange({ ...b, steps: steps.filter((_, j) => j !== i) })}
                  >
                    Remove
                  </button>
                )}
              </div>
              <Text
                label="Label"
                value={s.label}
                max={60}
                disabled={disabled}
                onChange={(label) => setStep(i, { label })}
              />
              <Text
                label="Text"
                value={s.text}
                max={240}
                long
                disabled={disabled}
                onChange={(text) => setStep(i, { text })}
              />
            </div>
          ))}
          <Text
            label="Example"
            hint="optional, African business setting"
            value={b.example}
            max={400}
            long
            disabled={disabled}
            onChange={(example) => onChange({ ...b, example })}
          />
        </>
      );
    }
    case "QUIZ": {
      const b = body as QuizBody;
      return (
        <Text
          label="Intro"
          hint="optional"
          value={b.intro}
          max={300}
          long
          disabled={disabled}
          onChange={(intro) => onChange({ ...b, intro })}
        />
      );
    }
    case "DILEMMA": {
      const b = body as DilemmaBody;
      const setChoice = (i: number, p: Partial<DilemmaBody["choices"][number]>) =>
        onChange({ ...b, choices: b.choices.map((c, j) => (j === i ? { ...c, ...p } : c)) });
      return (
        <>
          <Text
            label="Scenario"
            value={b.scenario}
            max={500}
            long
            disabled={disabled}
            onChange={(scenario) => onChange({ ...b, scenario })}
          />
          {b.choices.map((c, i) => (
            <div className="sub-item" key={i}>
              <h3 style={{ marginBottom: 12 }}>Choice {i + 1}</h3>
              <Text
                label="Choice"
                value={c.text}
                max={140}
                disabled={disabled}
                onChange={(text) => setChoice(i, { text })}
              />
              <Text
                label="What happens (shown after they pick)"
                value={c.reveal}
                max={400}
                long
                disabled={disabled}
                onChange={(reveal) => setChoice(i, { reveal })}
              />
            </div>
          ))}
          <Text
            label="Framework takeaway"
            value={b.frameworkTakeaway}
            max={300}
            long
            disabled={disabled}
            onChange={(frameworkTakeaway) => onChange({ ...b, frameworkTakeaway })}
          />
        </>
      );
    }
    case "STORY_TRAILER": {
      const b = body as StoryTrailerBody;
      return (
        <>
          <Text
            label="Hook"
            value={b.hook}
            max={200}
            disabled={disabled}
            onChange={(hook) => onChange({ ...b, hook })}
          />
          <Text
            label="Text"
            value={b.text}
            max={600}
            long
            disabled={disabled}
            onChange={(text) => onChange({ ...b, text })}
          />
          <Text
            label="Media link"
            hint="optional, https://"
            value={b.mediaUrl}
            max={500}
            disabled={disabled}
            onChange={(mediaUrl) => onChange({ ...b, mediaUrl })}
          />
        </>
      );
    }
  }
}

"use client";

import type {
  CardForm,
  DailyPulseBody,
  DilemmaBody,
  FrameworkBody,
  QuizBody,
  SkillBiteBody,
  StoryTrailerBody,
} from "../_lib/card-form";
import { TYPE_LABEL } from "../_lib/labels";

const placeholder = (v: string | undefined, fallback: string) =>
  v?.trim() ? v : <span style={{ color: "#8A93A6" }}>{fallback}</span>;

function Body({ form }: { form: CardForm }) {
  switch (form.type) {
    case "DAILY_PULSE": {
      const b = form.body as DailyPulseBody;
      return (
        <>
          <p>{placeholder(b.text, "The news, in your own words…")}</p>
          <p className="k">What this means for you</p>
          <p>{placeholder(b.whyItMatters, "Why it matters to a small business…")}</p>
        </>
      );
    }
    case "SKILL_BITE": {
      const b = form.body as SkillBiteBody;
      return (
        <>
          {b.slides.map((s, i) => (
            <div key={i}>
              <p className="k">
                {i + 1}. {placeholder(s.heading, "Slide heading")}
              </p>
              <p>{placeholder(s.text, "Slide text…")}</p>
            </div>
          ))}
          <p className="k">Try this today</p>
          <p>{placeholder(b.tryThisToday, "One small action…")}</p>
        </>
      );
    }
    case "FRAMEWORK": {
      const b = form.body as FrameworkBody;
      return (
        <>
          <p className="k">{placeholder(b.name, "Framework name")}</p>
          {b.steps.map((s, i) => (
            <p key={i}>
              <strong>{s.label || `Step ${i + 1}`}:</strong> {placeholder(s.text, "…")}
            </p>
          ))}
          {b.example?.trim() && (
            <>
              <p className="k">Example</p>
              <p>{b.example}</p>
            </>
          )}
        </>
      );
    }
    case "QUIZ": {
      const b = form.body as QuizBody;
      return b.intro?.trim() ? <p>{b.intro}</p> : null;
    }
    case "DILEMMA": {
      const b = form.body as DilemmaBody;
      return (
        <>
          <p>{placeholder(b.scenario, "The situation…")}</p>
          {b.choices.map((c, i) => (
            <div className="phone-opt" key={i}>
              {placeholder(c.text, `Choice ${i + 1}`)}
            </div>
          ))}
        </>
      );
    }
    case "STORY_TRAILER": {
      const b = form.body as StoryTrailerBody;
      return (
        <>
          <p className="k">{placeholder(b.hook, "The hook…")}</p>
          <p>{placeholder(b.text, "The story…")}</p>
        </>
      );
    }
  }
}

/** Approximate of the app's feed card, for the editor. The app is the source of truth. */
export function PhonePreview({ form }: { form: CardForm }) {
  const question = form.questions[0];
  return (
    <div>
      <div className="phone" aria-label="Phone preview">
        <div className="phone-bar">
          <span>Sankofa</span>
          <span>{Math.round(form.estimatedSeconds / 6) / 10} min</span>
        </div>
        <div className="phone-card">
          {form.image && (
            // eslint-disable-next-line @next/next/no-img-element -- preview of an uploaded photo
            <img className="phone-img" src={form.image.url} alt={form.image.alt} />
          )}
          <span className="phone-type">{TYPE_LABEL[form.type]}</span>
          <h3>{placeholder(form.title, "Card title")}</h3>
          <Body form={form} />
          {question && (
            <>
              <p className="k">{placeholder(question.prompt, "Quiz question")}</p>
              {question.options.map((o, i) => (
                <div className="phone-opt" key={i}>
                  {placeholder(o, `Option ${i + 1}`)}
                </div>
              ))}
            </>
          )}
          {(form.sourceName.trim() || form.disclaimer.trim() || form.image) && (
            <div className="phone-foot">
              {form.sourceName.trim() && <div>Source: {form.sourceName}</div>}
              {form.image && <div>{form.image.credit}</div>}
              {form.disclaimer.trim() && <div>{form.disclaimer}</div>}
            </div>
          )}
        </div>
      </div>
      <p className="phone-label">Live preview. Check the final look in the app.</p>
    </div>
  );
}

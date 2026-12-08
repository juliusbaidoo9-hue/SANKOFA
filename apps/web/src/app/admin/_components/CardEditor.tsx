"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { AdminReport, AdminReportList } from "@sankofa/contracts";
import {
  CardTypeSchema,
  ClaimKindSchema,
  ContentLevelSchema,
  IndustrySchema,
  MVP_WORLDS,
  type AdminCard,
  type AuditEntry,
  type CardType,
  type ClaimStatus,
  type ContentLevel,
  type EditorialAction,
  type Industry,
} from "@sankofa/contracts";
import { ApiError, apiFetch } from "../_lib/api";
import {
  emptyBody,
  emptyQuestion,
  formFromCard,
  newCardForm,
  toInput,
  withWorlds,
  type CardForm,
  type ClaimForm,
  type QuestionForm,
} from "../_lib/card-form";
import {
  ACTION_LABEL,
  CLAIM_KIND_LABEL,
  CLAIM_STATUS_LABEL,
  INDUSTRY_LABEL,
  LEVEL_LABEL,
  PRIMARY_ACTIONS,
  STATUS_LABEL,
  TYPE_LABEL,
  WORLD_LABEL,
  formatDateTime,
} from "../_lib/labels";
import { REPORT_REASON_LABEL } from "../_lib/labels";
import { useMe, useSession } from "../_lib/session";
import { AiBadge, StatusBadge } from "./Badges";
import { BodyFields } from "./BodyFields";
import { ImagePicker } from "./ImagePicker";
import { PhonePreview } from "./PhonePreview";

const NEEDS_NOTE: readonly EditorialAction[] = ["REQUEST_CHANGES", "REJECT"];
const DANGER: readonly EditorialAction[] = ["REJECT", "ARCHIVE"];

function Problems({ title, lines, tone }: { title: string; lines: string[]; tone: string }) {
  return (
    <div className={`notice notice-${tone}`} role={tone === "error" ? "alert" : undefined}>
      <strong>{title}</strong>
      {lines.length > 0 && (
        <ul>
          {lines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function CardEditor({
  card: initialCard,
  initialType,
}: {
  card: AdminCard | null;
  initialType?: CardType;
}) {
  const { getToken } = useSession();
  const me = useMe();
  const router = useRouter();
  const [card, setCard] = useState<AdminCard | null>(initialCard);
  const [form, setForm] = useState<CardForm>(() =>
    initialCard ? formFromCard(initialCard) : newCardForm(initialType ?? "SKILL_BITE"),
  );
  const [saved, setSaved] = useState(() => JSON.stringify(toInput(form)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ title: string; lines: string[] } | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [pending, setPending] = useState<EditorialAction | null>(null);
  const [note, setNote] = useState("");
  const [publishAt, setPublishAt] = useState("");
  const [history, setHistory] = useState<AuditEntry[]>([]);
  const [openReports, setOpenReports] = useState<AdminReport[]>([]);

  const editable = me.canEdit && (card ? card.editable : true);
  const dirty = JSON.stringify(toInput(form)) !== saved;

  const loadHistory = useCallback(
    async (id: string) => {
      const data = await apiFetch<{ entries: AuditEntry[] }>(getToken, `/admin/cards/${id}/audit`);
      setHistory(data.entries);
    },
    [getToken],
  );

  useEffect(() => {
    if (card) void loadHistory(card.id).catch(() => undefined);
  }, [card, loadHistory]);

  const cardId = card?.id;
  useEffect(() => {
    if (!cardId) return;
    apiFetch<AdminReportList>(getToken, `/admin/reports?status=OPEN&cardId=${cardId}`)
      .then((l) => setOpenReports(l.items))
      .catch(() => setOpenReports([]));
  }, [cardId, getToken]);

  // Warn before leaving with unsaved edits.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const accept = (next: AdminCard, message: string) => {
    setCard(next);
    const nextForm = formFromCard(next);
    setForm(nextForm);
    setSaved(JSON.stringify(toInput(nextForm)));
    setFlash(message);
    setError(null);
  };

  const fail = (e: unknown, title: string) => {
    const lines = e instanceof ApiError ? e.lines : [];
    setError({
      title: e instanceof ApiError && lines.length ? title : (e as Error).message,
      lines,
    });
    setFlash(null);
  };

  async function save() {
    setBusy(true);
    try {
      if (card) {
        const next = await apiFetch<AdminCard>(getToken, `/admin/cards/${card.id}`, {
          method: "PUT",
          body: toInput(form),
        });
        accept(next, "Saved.");
      } else {
        const next = await apiFetch<AdminCard>(getToken, "/admin/cards", {
          method: "POST",
          body: toInput(form),
        });
        accept(next, "Draft created.");
        router.replace(`/admin/cards/${next.id}`);
      }
    } catch (e) {
      fail(e, "Fix these before saving:");
    } finally {
      setBusy(false);
    }
  }

  async function runAction(action: EditorialAction) {
    if (!card) return;
    if ((NEEDS_NOTE.includes(action) || action === "SCHEDULE") && pending !== action) {
      setPending(action);
      return;
    }
    setBusy(true);
    try {
      const next = await apiFetch<AdminCard>(getToken, `/admin/cards/${card.id}/transitions`, {
        method: "POST",
        body: {
          action,
          ...(note.trim() ? { note: note.trim() } : {}),
          ...(action === "SCHEDULE" && publishAt
            ? { publishAt: new Date(publishAt).toISOString() }
            : {}),
        },
      });
      accept(next, `${ACTION_LABEL[action]}: now ${STATUS_LABEL[next.status].toLowerCase()}.`);
      setPending(null);
      setNote("");
      setPublishAt("");
    } catch (e) {
      fail(e, "Not yet:");
    } finally {
      setBusy(false);
    }
  }

  async function verdict(claimId: string, status: ClaimStatus, verdictNote: string) {
    if (!card) return;
    setBusy(true);
    try {
      const next = await apiFetch<AdminCard>(
        getToken,
        `/admin/cards/${card.id}/claims/${claimId}/verdict`,
        { method: "PUT", body: { status, ...(verdictNote.trim() ? { note: verdictNote } : {}) } },
      );
      accept(next, `Fact marked ${CLAIM_STATUS_LABEL[status].toLowerCase()}.`);
    } catch (e) {
      fail(e, "Couldn't save the verdict:");
    } finally {
      setBusy(false);
    }
  }

  const set = (patch: Partial<CardForm>) => setForm((f) => ({ ...f, ...patch }));
  const setQuestion = (i: number, patch: Partial<QuestionForm>) =>
    set({ questions: form.questions.map((q, j) => (j === i ? { ...q, ...patch } : q)) });
  const setClaim = (i: number, patch: Partial<ClaimForm>) =>
    set({ claims: form.claims.map((c, j) => (j === i ? { ...c, ...patch } : c)) });

  const actions = useMemo(() => (me.canEdit ? (card?.allowedActions ?? []) : []), [card, me]);

  return (
    <>
      <div className="cms-head">
        <div>
          <p className="muted">
            <Link href={card?.origin === "AI" ? "/admin/inbox" : "/admin"}>
              ← {card?.origin === "AI" ? "AI drafts inbox" : "Content"}
            </Link>
          </p>
          <h1 style={{ marginTop: 6 }}>{card ? form.title || "Untitled card" : "New card"}</h1>
          <p className="cms-sub">
            {TYPE_LABEL[form.type]}
            {card && (
              <>
                {" · "}
                <StatusBadge status={card.status} isLive={card.isLive} />{" "}
                {card.origin === "AI" && <AiBadge />}
              </>
            )}
            {card?.ai && (
              <span className="muted">
                {" "}
                · {card.ai.model}, prompt {card.ai.promptVersion}
              </span>
            )}
          </p>
        </div>
        {editable && (
          <button className="btn btn-navy" onClick={() => void save()} disabled={busy || !dirty}>
            {busy ? "Saving…" : card ? (dirty ? "Save changes" : "Saved") : "Create draft"}
          </button>
        )}
      </div>

      {flash && !error && <div className="notice notice-ok">{flash}</div>}
      {error && <Problems title={error.title} lines={error.lines} tone="error" />}
      {card && !card.editable && me.canEdit && (
        <div className="notice notice-info">
          This card is {STATUS_LABEL[card.status].toLowerCase()}, so it is locked. Use{" "}
          <strong>Back to draft</strong> to change it.
        </div>
      )}

      {openReports.length > 0 && (
        <div className="notice notice-warn" role="status">
          <strong>
            {openReports.length} open mistake report{openReports.length === 1 ? "" : "s"} from
            learners:
          </strong>
          <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
            {openReports.map((r) => (
              <li key={r.id}>
                {REPORT_REASON_LABEL[r.reason]}
                {r.message ? `: ${r.message}` : ""}
              </li>
            ))}
          </ul>
          <Link href="/admin/reports">Review in Reports</Link>
        </div>
      )}

      <div className="editor">
        <div>
          <section className="panel">
            <h2>Card</h2>
            {!card && (
              <label className="field">
                <span>Card type</span>
                <select
                  className="select"
                  value={form.type}
                  onChange={(e) => {
                    const type = e.target.value as CardType;
                    set({
                      type,
                      body: emptyBody(type),
                      questions:
                        type === "QUIZ" && form.questions.length === 0
                          ? [emptyQuestion()]
                          : form.questions,
                    });
                  }}
                >
                  {CardTypeSchema.options.map((t) => (
                    <option key={t} value={t}>
                      {TYPE_LABEL[t]}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="field">
              <span>
                Title <span className="hint">{form.title.length}/120</span>
              </span>
              <input
                className="input"
                value={form.title}
                maxLength={120}
                disabled={!editable}
                onChange={(e) => set({ title: e.target.value })}
              />
            </label>
            <ImagePicker
              value={form.image}
              disabled={!editable}
              onChange={(image) => set({ image })}
            />
            <BodyFields
              type={form.type}
              body={form.body}
              disabled={!editable}
              onChange={(body) => set({ body })}
            />
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2>Quiz questions</h2>
              {editable && form.questions.length < 10 && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => set({ questions: [...form.questions, emptyQuestion()] })}
                >
                  Add question
                </button>
              )}
            </div>
            {form.questions.length === 0 && (
              <p className="muted">
                {form.type === "QUIZ"
                  ? "Quiz cards need at least one question."
                  : "Optional. Add a question to check understanding (+10 XP right first time)."}
              </p>
            )}
            {form.questions.map((q, i) => (
              <div className="sub-item" key={q.id ?? `new-${i}`}>
                <div className="sub-item-head">
                  <h3>Question {i + 1}</h3>
                  {editable && (
                    <button
                      type="button"
                      className="btn btn-sm btn-quiet btn-danger"
                      onClick={() => set({ questions: form.questions.filter((_, j) => j !== i) })}
                    >
                      Remove
                    </button>
                  )}
                </div>
                <label className="field">
                  <span>Question</span>
                  <input
                    className="input"
                    value={q.prompt}
                    maxLength={300}
                    disabled={!editable}
                    onChange={(e) => setQuestion(i, { prompt: e.target.value })}
                  />
                </label>
                <fieldset className="field" style={{ border: "none" }}>
                  <span>
                    Options <span className="hint">pick the right answer</span>
                  </span>
                  {q.options.map((o, oi) => (
                    <div className="option-row" key={oi}>
                      <input
                        type="radio"
                        name={`correct-${i}`}
                        aria-label={`Option ${oi + 1} is correct`}
                        checked={q.correctIndex === oi}
                        disabled={!editable}
                        onChange={() => setQuestion(i, { correctIndex: oi })}
                      />
                      <input
                        className="input"
                        value={o}
                        maxLength={120}
                        placeholder={`Option ${oi + 1}`}
                        disabled={!editable}
                        onChange={(e) =>
                          setQuestion(i, {
                            options: q.options.map((x, xi) => (xi === oi ? e.target.value : x)),
                          })
                        }
                      />
                      {editable && q.options.length > 2 && (
                        <button
                          type="button"
                          className="btn btn-sm btn-quiet"
                          aria-label={`Remove option ${oi + 1}`}
                          onClick={() =>
                            setQuestion(i, {
                              options: q.options.filter((_, xi) => xi !== oi),
                              correctIndex:
                                q.correctIndex === oi
                                  ? 0
                                  : q.correctIndex > oi
                                    ? q.correctIndex - 1
                                    : q.correctIndex,
                            })
                          }
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  ))}
                  {editable && q.options.length < 4 && (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => setQuestion(i, { options: [...q.options, ""] })}
                    >
                      Add option
                    </button>
                  )}
                </fieldset>
                <label className="field">
                  <span>
                    Explanation <span className="hint">shown after answering</span>
                  </span>
                  <textarea
                    className="textarea"
                    value={q.explanation}
                    maxLength={400}
                    disabled={!editable}
                    onChange={(e) => setQuestion(i, { explanation: e.target.value })}
                  />
                </label>
              </div>
            ))}
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2>Fact-check</h2>
              {editable && form.claims.length < 20 && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() =>
                    set({
                      claims: [...form.claims, { text: "", kind: "STATISTIC", sourcesText: "" }],
                    })
                  }
                >
                  Add fact
                </button>
              )}
            </div>
            <p className="muted" style={{ marginBottom: 12 }}>
              List every number and every claim about a real person. Numbers need 2 independent
              sources (different websites). Each fact must be verified by a person before approval.
            </p>
            {form.claims.map((c, i) => {
              const savedClaim = card?.claims.find((x) => x.id === c.id);
              return (
                <ClaimItem
                  key={c.id ?? `new-${i}`}
                  index={i}
                  claim={c}
                  saved={savedClaim}
                  editable={editable}
                  canVerify={me.canEdit && Boolean(card?.editable) && !dirty && Boolean(savedClaim)}
                  busy={busy}
                  onChange={(patch) => setClaim(i, patch)}
                  onRemove={() => set({ claims: form.claims.filter((_, j) => j !== i) })}
                  onVerdict={(status, n) => savedClaim && void verdict(savedClaim.id, status, n)}
                />
              );
            })}
            {dirty && form.claims.length > 0 && card && (
              <p className="muted">Save your changes before recording verdicts.</p>
            )}
          </section>

          <section className="panel">
            <h2>Tags, source and settings</h2>
            <div className="field">
              <span>Worlds</span>
              <div className="chips">
                {MVP_WORLDS.map((w) => (
                  <label className="chip" key={w}>
                    <input
                      type="checkbox"
                      checked={form.worlds.includes(w)}
                      disabled={!editable}
                      onChange={(e) =>
                        setForm(
                          withWorlds(
                            form,
                            e.target.checked
                              ? [...form.worlds, w]
                              : form.worlds.filter((x) => x !== w),
                          ),
                        )
                      }
                    />
                    {WORLD_LABEL[w]}
                  </label>
                ))}
              </div>
            </div>
            <div className="field">
              <span>
                Industries <span className="hint">none = every industry</span>
              </span>
              <div className="chips">
                {IndustrySchema.options.map((ind: Industry) => (
                  <label className="chip" key={ind}>
                    <input
                      type="checkbox"
                      checked={form.industries.includes(ind)}
                      disabled={!editable}
                      onChange={(e) =>
                        set({
                          industries: e.target.checked
                            ? [...form.industries, ind]
                            : form.industries.filter((x) => x !== ind),
                        })
                      }
                    />
                    {INDUSTRY_LABEL[ind]}
                  </label>
                ))}
              </div>
            </div>
            <div className="row">
              <label className="field">
                <span>Level</span>
                <select
                  className="select"
                  value={form.level ?? ""}
                  disabled={!editable}
                  onChange={(e) => set({ level: (e.target.value || null) as ContentLevel | null })}
                >
                  <option value="">Any level</option>
                  {ContentLevelSchema.options.map((l) => (
                    <option key={l} value={l}>
                      {LEVEL_LABEL[l]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>
                  Time to read <span className="hint">seconds</span>
                </span>
                <input
                  className="input"
                  type="number"
                  min={10}
                  max={600}
                  value={form.estimatedSeconds}
                  disabled={!editable}
                  onChange={(e) => set({ estimatedSeconds: Number(e.target.value) || 0 })}
                />
              </label>
            </div>
            <label className="field">
              <span>
                Framework tags <span className="hint">comma separated, up to 5</span>
              </span>
              <input
                className="input"
                value={form.frameworkTagsText}
                placeholder="pricing, cash flow"
                disabled={!editable}
                onChange={(e) => set({ frameworkTagsText: e.target.value })}
              />
            </label>
            <div className="row">
              <label className="field">
                <span>
                  Source name{" "}
                  <span className="hint">
                    {form.type === "DAILY_PULSE" ? "required" : "optional"}
                  </span>
                </span>
                <input
                  className="input"
                  value={form.sourceName}
                  maxLength={120}
                  disabled={!editable}
                  onChange={(e) => set({ sourceName: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Source link</span>
                <input
                  className="input"
                  type="url"
                  value={form.sourceUrl}
                  placeholder="https://"
                  disabled={!editable}
                  onChange={(e) => set({ sourceUrl: e.target.value })}
                />
              </label>
            </div>
            <label className="field">
              <span>
                Disclaimer <span className="hint">required for Investment & Banking</span>
              </span>
              <input
                className="input"
                value={form.disclaimer}
                maxLength={200}
                disabled={!editable}
                onChange={(e) => set({ disclaimer: e.target.value })}
              />
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={form.isEvergreen}
                disabled={!editable}
                onChange={(e) => set({ isEvergreen: e.target.checked })}
              />
              Evergreen: keep showing after learners are all caught up
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={form.isFirstWin}
                disabled={!editable}
                onChange={(e) => set({ isFirstWin: e.target.checked })}
              />
              First win: the card new learners see at the end of onboarding (one question)
            </label>
          </section>
        </div>

        <aside className="sticky">
          {card && (
            <div className="workflow">
              <h2>Workflow</h2>
              {card.reviewNote && (
                <div className="notice notice-warn" style={{ marginTop: 12 }}>
                  <strong>Editor note:</strong> {card.reviewNote}
                </div>
              )}
              {card.status === "SCHEDULED" && (
                <p className="muted" style={{ marginTop: 8 }}>
                  {card.isLive ? "Live since" : "Goes live"} {formatDateTime(card.publishedAt)}
                </p>
              )}
              {["DRAFT", "IN_REVIEW", "APPROVED"].includes(card.status) &&
                (card.readiness.ready ? (
                  <div className="notice notice-ok" style={{ marginTop: 12, marginBottom: 0 }}>
                    Ready to approve and publish.
                  </div>
                ) : (
                  <div style={{ marginTop: 12 }}>
                    <Problems
                      title="Before it can be approved:"
                      lines={card.readiness.problems}
                      tone="warn"
                    />
                  </div>
                ))}
              {pending && (
                <div style={{ marginTop: 12 }}>
                  {pending === "SCHEDULE" ? (
                    <label className="field">
                      <span>Go-live time</span>
                      <input
                        className="input"
                        type="datetime-local"
                        value={publishAt}
                        onChange={(e) => setPublishAt(e.target.value)}
                      />
                    </label>
                  ) : (
                    <label className="field">
                      <span>Note for the writer</span>
                      <textarea
                        className="textarea"
                        value={note}
                        maxLength={500}
                        placeholder="What needs to change?"
                        onChange={(e) => setNote(e.target.value)}
                      />
                    </label>
                  )}
                  <div className="workflow-actions" style={{ marginTop: 0 }}>
                    <button
                      className="btn btn-primary btn-sm"
                      disabled={busy}
                      onClick={() => void runAction(pending)}
                    >
                      Confirm: {ACTION_LABEL[pending]}
                    </button>
                    <button className="btn btn-sm" onClick={() => setPending(null)}>
                      Cancel
                    </button>
                  </div>
                </div>
              )}
              {!pending && actions.length > 0 && (
                <div className="workflow-actions">
                  {actions.map((a) => (
                    <button
                      key={a}
                      className={`btn btn-sm ${PRIMARY_ACTIONS.includes(a) ? "btn-primary" : ""} ${DANGER.includes(a) ? "btn-danger" : ""}`}
                      disabled={busy || dirty}
                      title={dirty ? "Save your changes first" : undefined}
                      onClick={() => void runAction(a)}
                    >
                      {ACTION_LABEL[a]}
                    </button>
                  ))}
                </div>
              )}
              {dirty && (
                <p className="muted" style={{ marginTop: 8 }}>
                  Save your changes first.
                </p>
              )}
            </div>
          )}

          <PhonePreview form={form} />

          {card && history.length > 0 && (
            <div className="workflow" style={{ marginTop: 24 }}>
              <h2>History</h2>
              <ul className="history">
                {history.map((h) => (
                  <li key={h.id}>
                    <strong>{describe(h)}</strong>
                    <div className="muted">
                      {h.actor ?? (h.action === "card.ai_draft" ? "AI pipeline" : "Someone")} ·{" "}
                      {formatDateTime(h.createdAt)}
                    </div>
                    {h.note && <div>“{h.note}”</div>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </>
  );
}

function describe(h: AuditEntry): string {
  if (h.action === "card.create") return "Created";
  if (h.action === "card.ai_draft") return "Drafted by AI";
  if (h.action === "card.update") return "Edited";
  if (h.action === "claim.verdict") {
    return `Fact marked ${CLAIM_STATUS_LABEL[h.toStatus as ClaimStatus]?.toLowerCase() ?? h.toStatus}`;
  }
  const action = h.action.replace("card.transition.", "") as EditorialAction;
  return ACTION_LABEL[action] ?? h.action;
}

function ClaimItem({
  index,
  claim,
  saved,
  editable,
  canVerify,
  busy,
  onChange,
  onRemove,
  onVerdict,
}: {
  index: number;
  claim: ClaimForm;
  saved: AdminCard["claims"][number] | undefined;
  editable: boolean;
  canVerify: boolean;
  busy: boolean;
  onChange: (patch: Partial<ClaimForm>) => void;
  onRemove: () => void;
  onVerdict: (status: ClaimStatus, note: string) => void;
}) {
  const [verdictNote, setVerdictNote] = useState("");
  return (
    <div className="sub-item">
      <div className="sub-item-head">
        <h3>
          Fact {index + 1}{" "}
          {saved && (
            <span className={`badge badge-${saved.status}`}>
              {CLAIM_STATUS_LABEL[saved.status]}
            </span>
          )}
        </h3>
        {editable && (
          <button type="button" className="btn btn-sm btn-quiet btn-danger" onClick={onRemove}>
            Remove
          </button>
        )}
      </div>
      <label className="field">
        <span>The fact, as it appears in the card</span>
        <textarea
          className="textarea"
          style={{ minHeight: 60 }}
          value={claim.text}
          maxLength={400}
          disabled={!editable}
          onChange={(e) => onChange({ text: e.target.value })}
        />
      </label>
      <div className="row">
        <label className="field">
          <span>Kind</span>
          <select
            className="select"
            value={claim.kind}
            disabled={!editable}
            onChange={(e) => onChange({ kind: e.target.value as ClaimForm["kind"] })}
          >
            {ClaimKindSchema.options.map((k) => (
              <option key={k} value={k}>
                {CLAIM_KIND_LABEL[k]}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>
            Sources <span className="hint">one link per line</span>
          </span>
          <textarea
            className="textarea"
            style={{ minHeight: 60 }}
            value={claim.sourcesText}
            disabled={!editable}
            onChange={(e) => onChange({ sourcesText: e.target.value })}
          />
        </label>
      </div>
      {saved?.checkedBy && (
        <p className="muted">
          {CLAIM_STATUS_LABEL[saved.status]} by {saved.checkedBy}, {formatDateTime(saved.checkedAt)}
          {saved.note ? `: “${saved.note}”` : ""}
        </p>
      )}
      {canVerify && (
        <div className="claim-verdict">
          <input
            className="input"
            style={{ flex: 1, minWidth: 200 }}
            placeholder="Verdict note (optional)"
            aria-label={`Verdict note for fact ${index + 1}`}
            value={verdictNote}
            onChange={(e) => setVerdictNote(e.target.value)}
          />
          {saved?.status !== "VERIFIED" && (
            <button
              className="btn btn-sm"
              disabled={busy}
              onClick={() => onVerdict("VERIFIED", verdictNote)}
            >
              Verified
            </button>
          )}
          {saved?.status !== "DISPUTED" && (
            <button
              className="btn btn-sm btn-danger"
              disabled={busy}
              onClick={() => onVerdict("DISPUTED", verdictNote)}
            >
              Disputed
            </button>
          )}
        </div>
      )}
    </div>
  );
}

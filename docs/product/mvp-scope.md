# Sankofa — MVP Scope & Phase Boundaries

> **Rule:** Do not silently pull Phase 2, Phase 3, or Revenue-phase features into the Phase 1 MVP. Every feature in the backlog must map cleanly to its approved release phase.

---

## 1. Phase 1: MVP Scope (In Scope)

Per Section 21 of `Sankofa — App Product & Technical Specification.pdf`, Phase 1 (MVP) focuses on launching an Android-first core habit loop backed by the internal CMS and human-approved AI content pipeline:

### 1.1 Mobile Application (Android-first, React Native)
- **Onboarding (9-step flow, editable later in `Me > Preferences`):**
  1. Splash screen (Sankofa mark on navy, ~1.5s).
  2. 3-screen welcome carousel ("Scroll smarter", "Learn from legends", "Build your business") with Skip.
  3. Sign up via Firebase Auth: Phone number OTP (primary, Ghana `+233` default), Google, Apple (for future iOS readiness), or email.
  4. Profile basics: first name, optional photo, country, city.
  5. Pick your world(s): Business (default), Investment & Banking (multi-select; future worlds visible/deferred per roadmap).
  6. About your business: industry (food & hospitality, retail, services, manufacturing, agriculture, tech, other), business stage (idea, starting, running, growing), team size.
  7. Daily goal: 5, 10, or 15 minutes/day.
  8. Reminder time: daily push notification time.
  9. First win: a 30-second story card and 1 quiz question awarding initial XP and starting the streak.
- **Guest preview:** Unauthenticated guests can browse a limited feed (up to 3 cards) before being prompted to sign up.
- **Feed (Home):**
  - Infinite vertical scroll of full-width cards (10 cards per page), pull-to-refresh, "You're all caught up" state followed by evergreen content.
  - Personalised by selected worlds, industry, level, recency, and engagement.
  - Core MVP card types: **Daily Pulse**, **Skill Bite** (3–5 swipeable slides + "Try this today"), **Framework card**, **Quiz card** (2–4 options, instant feedback + explanation), **"What would you do?"** (short dilemma, 3 choices, framework-based reveal), and **Story trailer** (where launch story media exists).
  - Card actions: like, save, share (with WhatsApp/Instagram friendly sharing), and completion rewards.
- **Quizzes:** Standalone quiz cards and card-attached quizzes with first-try bonus XP and immediate explanation.
- **Gamification (MVP Core):**
  - XP ledger for MVP actions (Skill Bite: +10, Quiz correct: +5 / first try +10, "What would you do?": +15, Daily goal met: +20).
  - Daily streak tracking with 1 free "streak freeze" per week.
  - Named levels: *Hustler* (0), *Operator* (500), *Builder* (1,500), *Tycoon* (4,000), *Legend* (10,000 XP).
  - Shareable level-up / milestone cards.
- **Me (Profile):**
  - Avatar, name, level title, XP, streak, badges earned, *My Worlds* selector, saved items, and Settings (notifications, daily goal, reminder time, data saver, dark mode, privacy/analytics consent, account deletion request).
- **Notifications (MVP Core):**
  - Daily reminder at user's chosen time; streak-at-risk reminder at 8 PM if goal not met. Max 2 push notifications/day (excluding user-requested replies), all toggleable.
  - Build notification preferences as named categories (for example `daily_reminder`, `streak_at_risk`) so the planned **Event Alerts** category can be added later without reworking settings or delivery.

### 1.2 Web Application, Backend & Admin CMS (Next.js)
- **REST API (`/api/v1`):** Authentication verification (Firebase Admin SDK), user profile & onboarding persistence, feed delivery & pagination, progress & quiz submission, XP/streak calculation, saved items, and editorial CMS endpoints.
- **Admin Dashboard (CMS — MVP Core):**
  - Role-based access control (`ADMIN`, `EDITOR`, `MODERATOR`).
  - Content list with lifecycle statuses (`Draft`, `In review`, `Approved`, `Scheduled`, `Published`), filters, and search.
  - Card editor with live mobile preview, media upload, tags (world, industry, level, framework), source links, and scheduling calendar.
  - AI drafts inbox: review, edit, fact-check, approve, or reject AI-generated items.
  - Quiz bank management and user/role management.
- **AI Content Pipeline (with mandatory human approval):**
  - Daily gather → filter/rank → draft → fact-check → human editor approval → scheduled publish workflow.
  - Launch content buffer target: ~30 story episodes/scripts, 60 skill lessons, a quiz bank, and 2–3 months of scheduled content.

---

## 2. Out of Scope for MVP (Later Phases)

The following features are explicitly deferred to **Phase 2**, **Phase 3**, or **Later (Revenue)** and must not be built during Phase 1 unless explicitly reprioritised:

- **Phase 2 (Engagement):**
  - Full **Series** tab (Netflix-style seasons, 2–4 min vertical video player, audio-only toggle, offline episode downloads, season follows).
  - Full **Learn** tab (structured MBA tracks, units with 4–8 lessons, 80% unit mastery gates, spaced-repetition scheduling).
  - **Business Simulator** (first scenario: *"Open a restaurant / chop bar"*).
  - **Anonymous Forum** (auto-generated aliases, AI first reply, peer/expert replies, moderation queue, strikes/bans).
  - **AI Business Coach** interactive chat (context-aware "Ask coach" drawer and chat history).
  - **Sankofa Weekly** digital magazine (Monday drop, reader, audio version, archive).
  - **Leaderboards** (weekly rankings among friends, city, national).
  - **iOS release** (architecture supports it from day 1, store launch is Phase 2).
  - **Event Alerts** (push notification to all users when a Ghana business conference, seminar, or workshop is announced; admin-curated event list in the CMS; own notification toggle, outside the 2-per-day learning reminder cap only if the founder approves).
- **Phase 3 (Scale):**
  - **Live Quiz Battles** (scheduled weekly real-time quiz with prizes).
  - **Duel a Friend** (5-question head-to-head challenges).
  - **Virtual Portfolio** (delayed real prices for T-bills, fixed deposits, Ghana Stock Exchange).
  - **Verified Expert program** (KPMG, Deloitte, etc. onboarding & Expert Takes).
  - **New Worlds:** Medicine, Engineering, Law, Agriculture.
  - **Additional Languages:** Pidgin and Twi.
  - **Public Website Chat Agent** ("How can we help you?").
- **Later (Revenue):**
  - Sponsored tracks and Sponsor role/reporting portal.
  - Labelled native Sponsored feed cards (max 1 per 8 cards).
  - Optional Pro tier, completion certificates, corporate packages, and events.

---

## 3. Non-Functional Requirements (Applies from MVP Onward)

- **Performance & Low Data:**
  - Feed loads in under 2 seconds on 3G networks.
  - Images compressed (WebP); video under 1 MB per 15 seconds at lowest rendition (when video ships).
  - Mobile app binary size under 40 MB.
- **Offline Support:**
  - Saved cards (and later downloaded episodes) playable without network connectivity.
- **Security & Auditability:**
  - TLS everywhere, encrypted data at rest, strict server-side RBAC, audit logs for admin actions and sensitive identity lookups.
- **Privacy & Compliance:**
  - Compliance with **Ghana's Data Protection Act**.
  - Explicit consent for analytics tracking.
  - User account deletion fulfilled within 30 days.
  - Anonymous forum identity strictly separated from public profile (Phase 2).
- **Reliability:**
  - Availability target: 99.5%.
  - Daily automated database backups with tested restore procedures.
- **Accessibility:**
  - Minimum 4.5:1 colour contrast, 44x44px minimum tap targets, scalable text, captions on all video.

---

## 4. Acceptance Principles

A feature is only considered MVP-ready when:
1. It enforces server-side authentication, authorisation, and Zod input validation.
2. It degrades gracefully on slow/flaky 3G connections and respects data-saver settings.
3. All user-facing content passes editorial rules (original wording, credited sources, educational disclaimers where required).
4. It adheres to Sankofa's editorial design direction (low visual noise, no AI-slop aesthetics).
5. It has automated test coverage for core domain rules and API contracts.

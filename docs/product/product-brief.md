# Sankofa — Product Brief

> **Source of truth:** Product scope and requirements extracted from the original Sankofa v1.0 specification (the raw proposal PDFs were removed once mapped into `docs/`). UI/UX will be designed bespoke, feature-by-feature, ignoring the old non-technical PDF mockups.

---

## 1. Product Vision & Positioning

**Slogan:** *"Learn it. Build it. Your pocket MBA."* *(founder decision, 2026-12-08; replaces the earlier "An MBA in your pocket. Scroll smarter, build your business.")*

Sankofa is a free, social-media-style business learning platform designed to replace idle social-media scrolling with short, entertaining, credible business learning grounded in African context.

---

## 2. Problem Being Solved

African entrepreneurs and SME operators spend significant time on social media, yet structured, practical business education (MBA frameworks, financial literacy, operations, strategy, and local market intelligence) is often expensive, theoretical, Western-centric, or too long-form to fit into a busy operator's day. Sankofa bridges this gap by combining the daily habit loop of a social feed with curated, framework-backed business education rooted in local African realities.

---

## 3. Target Audience

- **Primary users:** Ghanaian and African SME owners and business operators.
- **Secondary users:** Aspiring entrepreneurs, students, and working professionals.
- **Future expansion ("Worlds"):** Beyond Business and Investment & Banking, Sankofa is designed to expand into Medicine, Engineering, Law, and Agriculture.

---

## 4. Core Product Principles

1. **Entertainment first, real learning underneath:** Every story is backed by a recognised MBA framework.
2. **Zero-posting value:** Users do not need to create posts to get value; content is curated daily by AI agents and approved by human editors.
3. **Short by design:** Every learning unit takes under 2 minutes, except full Series episodes (2–4 minutes).
4. **Android-first, low-data:** Fast on slow 3G networks, compressed media, and offline support for saved/downloaded items.
5. **Simple, editorial, premium design:** Must look like a thoughtfully crafted editorial publication and never look generic or AI-generated.
6. **Unified vertical-swipe (Reels/TikTok) feel:** Both video stories and interactive business/learning cards (quizzes, dilemmas, Skill Bites, Daily Pulse) live inside the same seamless, full-screen vertical-swipe flow—one swipe moves to the next unit. Switching between watching and interacting should never feel like entering a different app, and screens must stay uncluttered and uncrowded.
7. **Free core app:** The core learning experience remains free for users (monetisation comes later via sponsored tracks, clearly labelled native ads, optional Pro tier, certificates, corporate packages, and events).

---

## 5. Main Product Areas (Information Architecture)

Sankofa is organised around five bottom navigation tabs plus global elements:

1. **Feed (Home):** A personalised, infinite vertical scroll of mixed full-width cards (Story trailers, Daily Pulse, Skill Bites, Framework cards, Quiz cards, "What would you do?" dilemmas, Expert Takes, Community highlights, Magazine teasers, and later clearly labelled Sponsored cards).
2. **Series:** Netflix-style vertical video stories (2–4 min episodes grouped into seasons such as *Kings of Commodities*, *Banking Legends*, *Ghana Builders*, and *Tech Titans*), each structured as *Hook → Story → Framework → Application to your business → 3-question quiz*.
3. **Learn (MBA in your pocket):** Structured curriculum tracks (*Strategy*, *Leadership & People*, *Finance & Investment*, *Marketing*, *Operations*, *Entrepreneurship*) broken into units of 4–8 lessons, mastery checks (80% pass mark to unlock the next unit), and spaced-repetition review cards in the feed. Investment and banking lessons display: *"Educational content, not financial advice."*
4. **Play:** Game-like practice and community retention loops — Business Simulator (starting with *"Open a restaurant / chop bar"*), Live Quiz Battle, Duel a Friend, Guess the Business, Virtual Portfolio (clearly marked as a learning game), Anonymous Forum, and weekly Leaderboards.
5. **Me (Profile):** User avatar, name, level title (*Hustler*, *Operator*, *Builder*, *Tycoon*, *Legend*), XP, streak, badges, *My Worlds* selector, saved items, downloads, watch history, certificates, AI Coach chat history, and settings (notifications, daily goal, reminder time, language, data saver, dark mode, privacy, account deletion).

**Global elements:**
- Top bar with the Sankofa wordmark, streak indicator, search icon, and notifications bell.
- **AI Business Coach** entry point ("Ask coach") available on every card, episode, and lesson, as a dedicated chat in `Me`, and as the instant first reply in the Anonymous Forum.
- **Sankofa Weekly (Magazine):** Weekly Monday digital magazine (*Cover story deep dive*, *Business moves this week*, *News and what it means for you*, *Founder interview*, *Framework of the week*, *Numbers to know*).
- **Event Alerts (planned, see roadmap):** Push notifications to all users whenever a business programme happens in Ghana, such as a conference, seminar, or workshop, with an in-app event detail card.
- **Admin Dashboard (CMS):** Internal web console for editors, moderators, and admins to manage content lifecycle, AI drafts inbox, Series, Learn tracks, quizzes, simulator parameters, forum moderation, expert verification, magazine issues, users/roles, and analytics.

> **Important:** Not all product areas ship in Phase 1 (MVP). See [mvp-scope.md](./mvp-scope.md) and [roadmap.md](./roadmap.md) for strict phase boundaries.

---

## 6. User Roles

| Role | Description | Key Permissions |
| :--- | :--- | :--- |
| **Guest** | Not signed in | Browse limited feed (view 3 cards), prompted to sign up |
| **Learner** | Standard registered user | Full feed, series, learn, play, anonymous forum, AI coach (subject to phase availability & daily limits) |
| **Verified Expert** | Approved professional (consultant, lecturer, firm partner) | Post Expert Takes, answer forum questions with verified badge |
| **Editor** | Internal content team | Review, edit, approve, and schedule all content |
| **Moderator** | Internal community team | Review flagged forum posts, hide content, warn or ban users |
| **Admin** | Founder / operations | All permissions, settings, analytics, user & role management |
| **Sponsor** *(later)* | Partner organisation | View sponsored track performance reports |

---

## 7. Design Direction

> **Founder Override:** Do **not** follow the UI mockups or serif typography from the original PDFs. Every screen will be designed thoughtfully, feature-by-feature and UI-by-UI, prioritising readability, low crowding, and a unified vertical-swipe mobile experience.

- **Aesthetic:** Editorial, clean, premium, human, African-contextual without relying on clichés, low visual noise.
- **Suggested colour tokens** *(final hex values remain an open team decision)*:
  - **Navy (Primary):** `#14213D` — headers, navigation, primary text on light
  - **Coral (Accent 1):** `#FF6F61` — primary buttons, highlights, streak, active tab
  - **Mint (Accent 2):** `#3EB489` — progress bars, correct answers, success states
  - **Off-white:** `#F7F7F5` — main light background
  - **Light grey:** `#E9E9E6` — cards on light background, dividers
  - **Charcoal:** `#2B2B2B` — body text
  - **Error red:** `#D64545` — wrong answers and error states only
- **Typography:** Clean, high-readability standard sans-serif typography throughout — **Inter** (with system sans-serif fallback) on web, and native **Roboto** (Android) / **SF Pro** (iOS) on mobile. *(Explicit founder override of the original PDF's Playfair Display / serif suggestion, which proved harder to read on screens. Re-confirmed by the founder on 2026-12-08 over the master document's "one classic font" note.)* Scale: H1 28, H2 22, H3 18, body 15, caption 12, line height 1.4.
- **Layout & Spacing:** 8-point grid; 16px screen margins and card padding; 16px card radius, 12px button radius.
- **Imagery:** Real documentary-style photography of African business people and places. No stock-looking, illustrated, or AI-generated imagery in the final product. Legend images must be licensed or public domain.
- **Iconography:** Simple 24px single-stroke line icons.
- **Logo (planned, founder direction 2026-12-08):** A simple, refined "play-button bird": the Sankofa bird looking back over its shoulder, with its body shaped as a play button and no legs. Paired with the Sankofa wordmark. Navy primary with coral/mint accents only (no gold). Final artwork is still to be produced.
- **Motion:** Subtle 200–300 ms ease-out transitions; restrained celebratory micro-animation (mint burst) on correct answers and level-ups; no flashy effects, gratuitous gradients, or glow effects.
- **Modes & Accessibility:** Light mode default, dark mode supported; minimum 4.5:1 contrast ratio; minimum 44x44 tap targets; captions on by default on all video; scalable text.

> **Design reference note:** The early visual mockups in `Sankofa – App Design and Ad.pdf` illustrate the editorial navy/off-white/coral/mint visual language well, but contain minor illustrative discrepancies against the v1.0 specification (e.g., the `Me` mockup shows "Level 12 / Growth Builder" rather than the spec's 5 named levels *Hustler → Legend*, and the ad poster shows a 4-tab bar rather than the spec's 5-tab bar). Where the mockup and specification differ, the specification (`Sankofa — App Product & Technical Specification.pdf`) is authoritative unless explicitly updated by the team.

---

## 8. Success Metrics

Tracked across world and industry dimensions (with user analytics consent):

- **Acquisition & Retention:** DAU, MAU, 7-day retention, 30-day retention, referral sign-ups.
- **Engagement:** Average minutes per day, cards and episodes completed per session, shares to WhatsApp and Instagram.
- **Learning & Habit:** Quiz completion rate and accuracy, streak length distribution.
- **Community & Simulation (Phase 2+):** Simulator runs started and finished; forum posts, answer rate, and time to first answer.
- **Editorial Quality:** Content accuracy measured as errors reported per 1,000 published items.
- **Event Instrumentation:** Card views, completions, quiz answers, shares, saves, and coach questions tagged with `world` and `industry`.

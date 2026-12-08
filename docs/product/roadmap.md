# Sankofa — Product Roadmap

> **Source:** Section 21 (*Release plan*) and Section 22 (*Open questions*) of `Sankofa — App Product & Technical Specification.pdf`.

---

## Release Phases

| Phase | Goal | Scope |
| :--- | :--- | :--- |
| **Phase 0: Test Demand** | Validate audience appetite and content formats before full product launch | Daily business learning content published on WhatsApp Channel, TikTok, and Instagram; measure engagement, shares, and topic resonance. |
| **Phase 1: MVP** | Launch core Android-first daily learning habit and editorial engine | Onboarding (9-step flow), Feed (core card types), Quizzes, Streaks, XP & Levels, `Me` profile & settings, Admin CMS, AI-assisted content pipeline with mandatory human editor approval; **Android-first**. |
| **Phase 2: Engagement** | Deepen retention, structured learning, and community loops | **Series** (Netflix-style vertical video seasons & episodes), **Learn** (structured MBA tracks & mastery checks), **Business Simulator** (*Open a restaurant / chop bar* scenario), **Anonymous Forum**, **AI Business Coach**, **Sankofa Weekly** magazine, **Leaderboards**, **Event Alerts** (Ghana business conferences and seminars pushed to all users), and **iOS release**. |
| **Phase 3: Scale** | Expand competitive play, verified expertise, domains, and languages | **Live Quiz Battles** (real-time), **Duel a Friend**, **Virtual Portfolio** (T-bills, fixed deposits, GSE delayed prices), **Verified Expert program** (e.g. KPMG, Deloitte, lecturers), **New Worlds** (Medicine, Engineering, Law, Agriculture), **Pidgin and Twi** localisation, and public website chat agent. |
| **Later: Revenue** | Sustainable monetisation while keeping the core app free | Sponsored tracks (with Sponsor reporting portal), clearly labelled native ads (max 1 per 8 feed cards), optional Pro tier, completion certificates, corporate packages, and events. |

---

## Architectural Readiness Across Phases

Although only **Phase 1** is built first, the monorepo and backend foundations are intentionally structured so later phases do not require rewrites:

- **Modular Next.js backend:** Domain modules (`content`, `feed`, `quizzes`, `progress`, `gamification`, `administration`, etc.) are isolated from Next.js route handlers so heavy Phase 2/3 workloads (AI coaching, real-time quiz battles, simulator engines, background media pipelines) can be extracted into a dedicated Node.js service cleanly.
- **React Native (Android-first):** Cross-platform codebase ready for Phase 2 iOS release without rebuilding the mobile app.
- **Multi-world data model:** User preferences and content tagging support `world` from day one (starting with Business and Investment & Banking) so Phase 3 verticals plug in cleanly.

---

## Open Product & Operational Questions (From Original Proposal)

These unresolved questions from Section 22 of the specification must be answered by the founding team before Phase 1 public launch:

1. **Brand & Typography:** Final brand hex values and commercial/open font licence choice.
2. **Data & News Licensing:** Which news outlets and economic data sources (Bank of Ghana, GSS, GRA, GSE, etc.) can be licensed or accessed via official APIs.
3. **Video Production:** Production workflow, creative partners, and budget per Series episode.
4. **Expert Program:** Onboarding workflow and verification criteria for Verified Experts.
5. **Community Moderation:** Moderation staffing and response-time SLAs for the Anonymous Forum.
6. **Legal & Compliance:** Legal review of content policy, educational/financial disclaimers, copyright practices, and Ghana Data Protection Act privacy policy before launch.

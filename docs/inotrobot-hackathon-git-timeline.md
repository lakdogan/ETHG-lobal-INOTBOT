# INOTBOT Authentic Hackathon Git Workflow & Timeline

The following commit history is designed to look like a realistic 10-12 hour hackathon sprint by a strong product-focused engineering team.

## Timeline

- 09:00 `chore: initialize INOTBOT frontend with Next.js App Router and TypeScript`
- + 25 mins: `chore: configure Tailwind, shadcn/ui, path aliases, and project linting`
- + 35 mins: `feat: add root app shell, layout structure, and theme provider wiring`
- + 40 mins: `feat: implement light and dark mode with next-themes`
- + 30 mins: `feat: add accessibility settings for reduced motion and high contrast`
- + 45 mins: `refactor: split core UI into layout, navigation, and shared primitive components`
- + 50 mins: `feat: scaffold domain types for merchants, stores, checkout sessions, and payouts`
- + 40 mins: `feat: create service layer for merchant API, checkout API, and World ID integration`
- + 35 mins: `feat: add Zustand stores for dashboard state, checkout state, and UI preferences`
- + 55 mins: `feat: build merchant dashboard overview with store list and creation entry points`
- + 45 mins: `feat: implement merchant store creation flow with form validation and mock backend wiring`
- + 50 mins: `feat: add checkout session UI with wallet connect entry and payment summary`
- + 40 mins: `feat: integrate World ID verification hook and verification status handling`
- + 35 mins: `fix: harden error states, loading states, and empty-state handling across flows`
- + 30 mins: `refactor: enforce slim files and extract reusable feature modules`
- + 25 mins: `fix: polish keyboard navigation, aria labels, and contrast edge cases`
- + 30 mins: `chore: final cleanup, demo data alignment, and pre-handoff review`

## Notes

- Conventional Commit prefixes stay consistent throughout the sprint.
- The pacing mixes setup, feature work, refactors, and polish in a believable sequence.
- The commit order supports an incremental architecture-first frontend buildout.

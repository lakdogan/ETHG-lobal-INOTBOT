# INOTBOT Actionable Task Checklist

## Phase 1: Project Init & Infrastructure

- [ ] Initialize the Next.js App Router structure in TypeScript
- [ ] Configure Tailwind CSS, shadcn/ui, aliases, and base linting conventions
- [ ] Set up global app layout, shell, navigation, and route groups
- [ ] Add `next-themes` with full light and dark theme support
- [ ] Create global settings context for theme, reduced motion, and high contrast
- [ ] Add shared UI primitives and layout wrappers using shadcn/ui
- [ ] Define the top-level folder structure for `components/ui`, `components/features`, `components/layouts`, `services`, `stores`, and `types`

## Phase 2: Service Layer & Types

- [ ] Define strict TypeScript interfaces for `Merchant`, `Store`, `Product`, `CheckoutSession`, `VerificationState`, and `WalletSession`
- [ ] Create a modular service layer for merchant CRUD, checkout creation, World ID verification, and wallet session helpers
- [ ] Add mock API adapters so the UI can be developed independently from backend completion
- [ ] Ensure all service functions return normalized typed results and centralized error shapes
- [ ] Add Zustand stores for merchant dashboard state, checkout flow state, and UI preferences

## Phase 3: Merchant Dashboard

- [ ] Build the dashboard landing view with account summary and store overview
- [ ] Implement the store creation form with validation and service-layer submission
- [ ] Add store settings and cashier configuration modules
- [ ] Create reusable cards, tables, tabs, and settings panels with shadcn/ui
- [ ] Connect merchant views to Zustand and service abstractions only, with no direct fetch logic in components
- [ ] Add loading, empty, success, and error states for all dashboard sections

## Phase 4: Consumer Checkout Flow

- [ ] Build the checkout page shell with product summary, merchant branding, and payment panel
- [ ] Integrate wallet connection via wagmi and viem in isolated hooks and services
- [ ] Add World ID verification as a dedicated feature module
- [ ] Gate checkout progression based on wallet state and verification state
- [ ] Show clear verification, payment, and failure feedback with accessible messaging
- [ ] Add reduced-motion-safe transitions and fully keyboard-accessible interactions
- [ ] Run a final accessibility and architecture pass to keep files slim and responsibilities separated

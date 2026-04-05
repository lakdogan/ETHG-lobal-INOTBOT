# INOTBOT Architecture Mandate

## Project Direction

INOTBOT is planned as a premium Infrastructure-as-a-Service Web3 cashier system with Sybil-resistance powered by World ID.

The frontend should be built incrementally, file by file, with architecture decisions prioritized before full implementation.

## Core Stack

- Framework: React with Next.js App Router
- Language: TypeScript
- Styling: Tailwind CSS
- UI Components: shadcn/ui built on Radix UI
- State Management: Zustand for global state and React Context for theme/auth
- Web3: wagmi, viem, and World ID SDK

## Architecture Rules

### Separation of Concerns

UI components must not contain direct fetch logic, direct contract calls, or backend orchestration.

All backend and blockchain interactions should live in a dedicated service layer, for example:

- `services/`
- modular API hooks such as `useMerchantAPI`
- class-based services such as `MerchantService`

### Slim File Policy

No file should exceed roughly 150-200 lines when avoidable.

Complex views should be decomposed into:

- `components/ui`
- `components/features`
- `components/layouts`

### Interface-Driven Development

Strict TypeScript interfaces should be defined in a dedicated `types/` directory for entities such as:

- `Merchant`
- `Store`
- `CheckoutSession`
- `Product`
- `VerificationState`
- `WalletSession`

## Accessibility and Theming

### Accessibility

- semantic HTML is required
- keyboard navigation must work for all interactive elements
- screen-reader support must be preserved
- reduced motion support must be available
- high contrast mode must be available

### Theming

- full light and dark mode support should be implemented with `next-themes`
- Tailwind `dark:` classes should be used consistently

## Frontend Delivery Approach

The frontend should be generated in modular batches rather than all at once.

The first implementation response should focus on planning artifacts only:

- acknowledgement of the architecture mandate
- a realistic Git timeline
- a strict implementation checklist

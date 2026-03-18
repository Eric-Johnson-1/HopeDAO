# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.3.0] - 2026-03-04

### Added
- next-intl integration for internationalization
- English message catalog for all UI strings
- Chinese (Simplified) translation (`zh-CN.json`)
- Locale switcher component
- Playwright E2E test configuration and smoke tests
- API health route unit tests

## [0.2.0] - 2026-02-05

### Added
- Skip-to-content link for keyboard navigation
- ARIA landmark roles on header, footer, and main
- `aria-expanded` on mobile menu toggle
- Escape key handler to close mobile menu
- Global `focus-visible` ring styles
- ARIA live regions for loading and error states
- Screen reader only (`.sr-only`) utility class

## [0.1.1] - 2026-01-15

### Added
- Request ID middleware for distributed tracing
- Graceful shutdown handler for clean process exits

### Fixed
- Drizzle config dialect and default credentials
- DATABASE_URL default for local development

## [0.1.0] - 2025-12-31

### Fixed
- DATABASE_URL validation (Zod `.url()` → `.min(1)`)
- Webpack externals guard in Next.js config
- API bootstrap sequence (await before logging ready)
- Removed unused `formatEther` import in indexer

### Added
- Tailwind v4 `@theme` semantic color tokens
- Glass-card hover transitions

[0.3.0]: https://github.com/HopeDAO/HopeDAO/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/HopeDAO/HopeDAO/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/HopeDAO/HopeDAO/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/HopeDAO/HopeDAO/releases/tag/v0.1.0

Go outside of this project and read gamenix365/docs/ai first!

# Gamenix Frontend Modification Instructions

This client project is being migrated from nestar-next to gamenix365-next

## Deployment file restriction

**NEVER modify, delete, rename, regenerate, or restructure `deploy.sh` or `docker-compose.yml` without my explicit permission.**

This restriction applies to all future tasks, including bug fixes, dependency updates, security improvements, deployment preparation, and refactoring.

If an application change requires modifying either deployment file, stop and ask for my permission first.

## Rules

- Preserve current project architecture
- Keep GraphQL/Apollo integration
- Do not rewrite the whole app
- Improve UI incrementally

## Nestar style

Prefer Pages Router components, local React state, and direct Apollo calls. Keep a shared hook or wrapper when it owns genuinely shared behavior.

- Work directly on `modification`. Create another branch only with the user's permission.
- Follow Nestar's naming and match adjacent code. Keep imports, properties, declarations and methods in their existing order.
- Use single quotes in JavaScript and TypeScript, semicolons, trailing commas where supported and a 120-column formatting target.
- Keep comments for domain rules, security and tooling. Avoid comments that restate code and unnecessary abstractions.
- Keep formatting changes separate from behavior changes. Preserve rendered JSX text, literal values, GraphQL selections and stylesheet order. Format only the files relevant to a feature.
- Use tabs displayed at two columns for frontend source, GraphQL documents and SCSS. JSX uses double quotes on literal attributes and normal JavaScript quotes in expressions. Keep SCSS selectors nested in their existing order.
- Use the repo's Yarn Prettier command or its workspace formatter on save. Keep locale JSON in two-space indentation and avoid editing translation strings during formatting.

## Backend Context

Before making any changes, read:

- docs/ai/BACKEND_MIGRATION.md
- docs/ai/DECISIONS.md
- docs/ai/FRONTEND_MIGRATION.md
  and etc inside of gamenix/docs/ai

## Workflow

1. Analyze before editing.
2. Backend is running on port http://localhost:3007/graphql now.
3. Make small incremental changes.
4. Run typecheck after each phase.
5. Do not remove working logic unless replaced safely.
6. Update gamenix365/docs/ai/COMPLETED_TASKS.md after major changes.

## Package Manager

- Use Yarn for all frontend commands.
- Do not use npm or pnpm.
- Install dependencies with:

```bash
yarn install
```
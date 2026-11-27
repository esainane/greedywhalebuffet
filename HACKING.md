# Development

## Install

- `pnpm ci --dev`: Install dependencies for development.
- `pnpm start`: Start development server with hot reload.

## Validation and build

Common commands:

- `pnpm tool:materialize`: Generate the changelog and Greedy artifacts. Start, build, lint and Vitest do this automatically.
- `pnpm test`: Run all tests.
- `pnpm build`: Run build and materialization.
- `pnpm lint`: Run linter.
- `pnpm type-check`: Run TypeScript type checking.

The validation workflow also runs the schema, manifest, and end-to-end data checks used by CI.

Test categories can also be run distinctly:

- `pnpm test:data:schema`: Validate data files against schemas.
- `pnpm test:data:sanity`: Validate data files with extended sanity checks.
- `pnpm test:unit`: General purpose unit testing.
- `pnpm test:e2e`: Check exported scripts are fully schema compliant.

## Notes

- The raw script remains directly downloadable as a standalone JSON artifact. The raw script is as intentionally compatible with the BotC app as the generated script.
- Edit [greedy-overlay.json](static/greedy-overlay.json) not `greedy.json`. Use base IDs. When overriden, supply a `why` category to be used as an exported suffix.
- Run `pnpm tool:materialize` to refresh generated files.
- `null` in an override removes an optional field. Night order can reference a nightsheet ID. Unsuffixed copies night position. `-` and `+` adjust it one if it would not be in that position relative to the reference.
- Greedier homebrew sets can use the same night-order references.

## Tools

- `pnpm tool:materialize-changelog`: Convert the release headings, sections, and changes in `CHANGELOG.md` into structured JSON. Unsupported Markdown blocks fail the command rather than being omitted.
- `pnpm tool:materialize-greedy`: Generate the standalone Greedy script and export-ID mapping.
- `pnpm file-validate <file> [script|roles|jinx]`: Validate a JSON file against a schema. The script schema is used by default.
- `pnpm tool:generate-schema`: Regenerate derived schemas in `schemas/`.
- `pnpm tool:night-order`: Generate legacy `firstNight` and `otherNight` arrays, or print night order.

The changelog materializer accepts `## [vX.Y.Z]` release headings with an optional ISO date or title, `###` section headings, bullet changes, sectionless paragraphs, and `---` separators.

# Schema sources

- [schemas/script-schema.json](script-schema.json): Snapshot of script schema as specified by TPI. Used for files intended to be usable as full scripts. Exact copy of [script-schema.json](https://github.com/ThePandemoniumInstitute/botc-release/blob/main/script-schema.json) in TPI's repository.
- [schemas/roles-schema.json](roles-schema.json): Schema for supplementary data files not intended to be used as standalone scripts, but instead to serve as a list of character definitions. Upstream script-schema.json, but with `_meta`, bare ID references, and legacy character definitions removed.
- [schemas/greedier-schema.json](greedier-schema.json): Schema for Greedier homebrew sets. As roles-schema.json, but night order must be an integer or a night-sheet ID reference, resolved when loaded.
- [schemas/jinx-schema.json](jinx-schema.json): Schema for jinx definitions. The jinx array typing and examples are as inline character jinx definitions in script-schema.json, but listed on `jinx` instead of `jinxes` to match TPI's supplied jinxes.json.
- [schemas/greedy-overlay-schema.json](greedy-overlay-schema.json): Schema for the editable Greedy overlay. Character fields refer to the vendored script schema.
- [schemas/exceptional-characters-schema.json](exceptional-characters-schema.json): Schema for the exceptional-character display-name list.

Regenerate derived schemas with:

- `pnpm tool:generate-schema`

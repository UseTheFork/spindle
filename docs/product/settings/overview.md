# Project Settings

`spindle settings` walks through the known settings interactively. Use
`spindle settings list` to discover configurable keys, types, descriptions,
defaults, and constraints. Use `spindle settings get [key]` to read values and
`spindle settings set <key> <json>` to change one value without a terminal, for example
`spindle settings set commit.allow_body true`. Set `commit.allowed_scopes` before
enabling `commit.scopes_enabled`. Each change runs the update workflow and
overwrites selected catalog paths. Add `--json` before `settings` to receive
structured output.

Set `imports.skills` to project-root-relative paths to additional skill
directories. Paths may point outside the project. During `init` and `update`,
Spindle copies each directory to `.github/skills/` using its directory name.
Each source needs a readable `SKILL.md`. Invalid sources are skipped with a
warning; duplicate names and names reserved by Spindle Blueprints stop the
operation. Copying replaces the entire destination, including local edits.
Removing a path from the setting leaves the copied skill in place.
Sources that overlap an import destination are skipped to avoid deleting a
source during replacement.

```sh
spindle settings set imports.skills '["../shared-skills/review"]'
```

Agents can configure SDD worktrees the same way, using a JSON string for the
directory and a JSON array for setup commands:

```sh
spindle settings set sdd.worktree_directory '"/home/user/source/worktrees"'
spindle settings set sdd.setup_command '["pnpm install","Instruction: Copy .env from the original checkout to the ticket worktree if it is missing there. Do not print its contents."]'
```

Set `sdd.worktree_directory` before `sdd.setup_command`; the worktree directory
is required to enable SDD worktrees.

The `commit` object controls the public Conventional Commits skill:
`allow_body` (default `false`), `title_max_length` (default `72`),
`scopes_enabled` (default `false`), `allowed_scopes` (default `[]`), and
`allow_breaking_changes` (default `false`). Enabled scopes must be nonempty,
distinct lowercase kebab-case names that fit within the title limit. The limit
must be at least 11 characters (12 when breaking changes are enabled), so every
supported type can fit. Existing configurations without `commit` use these
defaults. Interactive setup offers suggested scopes and lets users select
existing scopes or add custom ones. If the selected scopes do not fit the title
limit, it prompts for a longer limit.

`documentation.enabled` defaults to `true`, including for existing projects
without the setting. Set it to `false` with
`spindle settings set documentation.enabled false` to remove the managed
documentation and documentation-style skills and skip documentation setup.
Removal includes local edits in those managed skill directories. Set it back to
`true` to restore the skills; previously configured documentation preferences
are retained. Documentation guidance remains unconfigured until a framework,
structure, editorial style, and Mermaid preference are chosen during project
setup. This setting does not disable SDD's separate domain-documentation
workflow.

[VS Code Integration](../vscode-integration/overview.md) is controlled by the
default-disabled `vscode.enabled` setting. Enabling it replaces managed VS Code
settings, the commit-message instruction array, and the commit-message guidance
file. Disabling it leaves those files unchanged.

# Project initialization

`src/Assets/Templates/Catalog.ts` declares typed source/destination pairs for
project assets and shared SDD document templates. After installing selected
Blueprints, `spindle init` initializes project assets and creates
`.spindle/config.json` with the selected stacks and tooling registry. See
[Blueprint installation and updates](../blueprints/overview.md) for the
Blueprint setup order and [CLI workspace discovery](../cli/workspace.md) for
the working-tree root behavior.

[VS Code Integration](../vscode-integration/overview.md) optionally manages
workspace settings during `spindle init`. Interactive init asks whether to
enable it; non-interactive init preserves the existing setting or defaults to
disabled.

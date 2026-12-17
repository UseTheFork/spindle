---
name: private-plan-implementation
description: "Create an implementation plan from the current conversation."
user-invocable: false
metadata:
  spindle:
    version: 1.0.1
---

# Plan Implementation

Use the relevant requirements and decisions from the current conversation.
Ask the user about material gaps before planning.
Do not save the conversation transcript or secrets in the plan.

## Workflow

Before acting on each node, announce its step using the format for the current workflow:
  - For skill workflows: `**Step <node ID> - <node label> (Skill: <skill name>)**\n\n`
  - For agent workflows: `**Step <node ID> - <node label> (Agent: <agent name>)**\n\n`

Announce resumed steps and loop re-entries. After each decision, state its result and selected branch before entering the next node. Select the mode from the calling context before entering A.

```mermaid
flowchart TD
    A[Inspect the worktree] --> B{Existing draft?}
    B -- Yes --> C[Resume the draft]
    B -- No --> D[Create plan branch]
    C --> E[Add or update steps]
    D --> E
    E --> F[Commit the draft]
    F --> G{Plan approved?}
    G -- Revise --> E
    G -- Approved --> H[Record approval]
    H --> I[Hand off implementation]
```

### A. Inspect the worktree

Check that the current Git working tree, including the index and untracked files, is clean.
If it is dirty, stop and ask the user to resolve it.
Identify the current branch and check whether `pnpm spindle implement next` reports an existing draft.

**Complete when:** the worktree is clean and the plan state is known.

### B. Existing draft?

Select Yes when `pnpm spindle implement next` reports a draft on the current plan branch.
Select No when no implementation plan exists.

**Complete when:** the existing-draft branch is stated.

### C. Resume the draft

Reuse the existing plan and branch.
Do not create another branch or plan.
Inspect its saved steps.
If the current conversation no longer supplies necessary context, ask the user rather than inventing it.

**Complete when:** the saved draft is loaded and its missing context is resolved.

### D. Create plan branch

Choose a descriptive lowercase kebab-case slug.
Create and switch to `implement/<slug>` from the current branch.
If the branch exists or Git refuses the switch, stop and ask the user.
Do not reuse, overwrite, or delete a branch without authorization.
Run `pnpm spindle implement create --slug <slug> --summary <summary>` to create the draft.

**Complete when:** the plan branch exists and contains a draft plan.

### E. Add or update steps

Add ordered, broad milestones with `pnpm spindle implement step add --description <description> --outcome <outcome>`.
Update an unfinished step with `pnpm spindle implement step update --number <number> --description <description> --outcome <outcome>`.
Each step describes its work and expected outcome, not a list of individual commands.

**Complete when:** the draft has ordered steps that cover the approved scope.

### F. Commit the draft

Inspect the draft plan on its branch.
If it has uncommitted changes, commit them.
If it is already committed, do not make an empty commit.
Follow the `public-ref-commit-format` skill and applicable commit instructions.
Present the complete plan and ask for approval.

**Complete when:** the plan is committed or already committed, and the user responds.

### G. Plan approved?

Select Revise if the user requests changes.
Use the add or update commands, commit the revised draft, and return to E.
Do not implement while revisions are pending.
Select Approved only after the user explicitly approves the complete plan.

**Complete when:** the next branch is stated.

### H. Record approval

Run `pnpm spindle implement approve`.
Do not continue if the command rejects the approval state.

**Complete when:** the plan state records approval.

### I. Hand off implementation

Run `pnpm spindle implement next`.
Load the private implementation skill selected by the next action.
To leave an unfinished plan, switch back only if the working tree is clean.
If it is dirty, ask the user how to handle the changes.
Do not discard changes or delete the plan branch.
Returning to that branch permits resumption.

**Complete when:** the implementation handoff is active or the unfinished plan is left safely.

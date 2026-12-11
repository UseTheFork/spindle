---
name: private-plan-implementation
description: "Create an implementation plan from the current conversation."
user-invocable: false
metadata:
  spindle:
    version: 1.0.0
---

# Plan Implementation

Use the relevant requirements and decisions from the current conversation.
Ask the user about material gaps before planning. Do not save the conversation
transcript or secrets in the plan.

If `{{ computed.spindle_package_manager }} spindle implement next` reports an existing draft, reuse that plan and
branch. Do not create another branch or plan. Inspect its saved steps, add or
update them if needed, and continue at step 4. If the current conversation no
longer supplies necessary context, ask the user rather than inventing it.

1. Check that the current Git working tree, including the index and untracked
   files, is clean. If not, stop and ask the user to resolve it. Identify the
   current branch and choose a descriptive lowercase kebab-case slug.
2. Create and switch to `implement/<slug>` from the current branch. If the
   branch exists or Git refuses the switch, stop and ask the user. Do not
   reuse, overwrite, or delete a branch without authorization.
3. Run `{{ computed.spindle_package_manager }} spindle implement create --slug <slug> --summary <summary>`. Add ordered,
   broad milestones with `{{ computed.spindle_package_manager }} spindle implement step add --description <description>
   --outcome <outcome>`. Each step describes its work and expected outcome,
   not a list of individual commands.
4. Inspect the draft plan on its branch. If it has uncommitted changes, commit
   them. If it is already committed, do not make an empty commit. Follow the
   `public-ref-commit-format` skill and applicable commit instructions.
5. Present the plan and ask for approval. If the user requests changes, use
   `{{ computed.spindle_package_manager }} spindle implement step update` or `{{ computed.spindle_package_manager }} spindle implement step add`, present the
   revised plan, and commit its draft before asking again. Do not implement
   until the user approves.
6. After approval, run `{{ computed.spindle_package_manager }} spindle implement approve`, then `{{ computed.spindle_package_manager }} spindle implement next`.

To leave an unfinished plan, switch back only if the working tree is clean.
If it is dirty, ask the user how to handle the changes. Do not discard changes
or delete the plan branch. Returning to that branch permits resumption.

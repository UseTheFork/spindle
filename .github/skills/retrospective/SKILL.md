---
name: retrospective
description: "Assess a coding session and apply individually approved improvements."
disable-model-invocation: true
metadata:
  spindle:
    version: 1.1.3
---

# STOP: Project setup required
Do not proceed with, inspect, assess, or edit documentation until project setup is complete. Tell the user to use the `/spindle-project-setup` skill.

Assess the selected coding session and help the maintainer improve future runs.

## Required skill

Before acting, load and follow **REQUIRED:** `private-retrospective`.

Identify this invocation as a `maintainer` retrospective in the calling context, forwarding the user's session selection and any proposal-report pointer as task context. With no session selection, the private skill uses the current session. It owns evidence selection, assessment, approval, application, and verification.

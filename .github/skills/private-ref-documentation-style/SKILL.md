---
name: private-ref-documentation-style
description: "This is a private skill do not load it unless explicitly required by the user or another skill."
user-invocable: false
metadata:
  spindle:
    version: 1.0.0
---

# Documentation Writing Reference

## Project documentation settings
  - Framework: Docusaurus
  - Structure: Diátaxis
  - Editorial style: Google Developer Documentation Style Guide
  - Mermaid diagrams: enabled
  - Additional guidelines: none.

If the guidance above says settings are not configured, tell the user to use the `/spindle-project-setup` skill before applying project-specific conventions. During project setup, follow the setup reference instead.

## Reference Guide

When writing or reviewing documentation, read the framework, structure, and editorial references and apply the entries matching the project settings. When configuring settings during project setup, read the setup and settings references.

| Reference | When to use |
| --- | --- |
| [documentation-setup.md](references/documentation-setup.md) | Read when configuring documentation settings during project setup. |
| [documentation-settings.md](references/documentation-settings.md) | Read when choosing or changing documentation settings. |
| [framework-conventions.md](references/framework-conventions.md) | Read when applying the configured documentation framework. |
| [documentation-structure.md](references/documentation-structure.md) | Read when organizing content using the configured structure. |
| [editorial-style.md](references/editorial-style.md) | Read when writing or reviewing prose using the configured editorial style. |

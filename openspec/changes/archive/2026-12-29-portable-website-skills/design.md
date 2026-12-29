## Context
Tool wrappers are untracked and builders rely on a specific hosted shell.
## Goals / Non-Goals
Make checkout self-contained for discovery. Keep external services and credentials separate.
## Decisions
Use Node as dispatcher, Python for archives, pinned dependencies and per-OS CI. Preserve optional hosted scripts for existing environments.
## Risks / Trade-offs
Initial downloads need network. Test offline generation separately from integration checks.

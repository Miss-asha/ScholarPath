---
name: git-team-workflow
description: Use for GitHub setup, branch coordination, code review, commits, pull requests and conflict-safe handoffs.
---

# Git Team Workflow

Inspect git status --short, branch, remote and recent history; never overwrite uncommitted work. Respect existing branches and team convention. If Git is absent or remote missing, provide safe setup commands without creating duplicate repositories.
1. Coordinate one task/branch per owner. Codex and Kiro must not edit same files concurrently. Prefer separate worktrees or sequential handoffs; keep shared schema/engine contracts stable.
2. Review relevant diff and tests before staging. Check .gitignore for .env, AWS credentials, node_modules, dist, generated pack and other agreed outputs. Never commit actual secrets; avoid destructive commands, force push and history rewriting.
3. Propose selective paths and descriptive conventional commit message. STOP for human approval before commit, push, merge, changing visibility or CI-triggering release. No git add . when unrelated files exist.
4. After approval perform only authorised action; verify git status and remote/PR result. If conflicts, report files and resolve deliberately; never silently choose ours/theirs for policy rules.
5. Record handoff: branch, changed paths, commands/results, decisions, open issues and next task. Use Git version history for skill revisions.
Acceptance: clean intended diff, reproducible checks, no secrets, no overwritten team work.

# Install ScholarPath Codex skills
This archive adds ten project-scoped Codex skills. It is not website source code. It does not overwrite Claude's three original documents or existing AGENTS.md.

## Install on Windows
1. Ensure README.md, context.md, architecture.md from Claude are at the root of the actual ScholarPath Git repository.
2. Extract this archive directly into that repository root. The `.agents/skills/` folder must be alongside README.md, not inside an extra folder. If a same-named skill exists, review/merge it instead of overwriting.
3. Open/reopen the actual repository in local Codex. If skills are not discovered, restart the session and ask Codex to read their SKILL.md files explicitly.
4. Paste the prompt in START-CODEX.txt. It requests implementation, not just planning.
5. Review the changes, test locally, and approve commits/pushes when ready. Human team members verify actual government scheme records in parallel.

## Suggested task sequence
- `$build-orchestrator`: inspect and implement M0, M1, M2 first.
- `$scheme-data-verification`: research candidates and prepare human review queue (parallel).
- `$eligibility-engine` and `$frontend-vertical-slice`: core working product.
- `$policy-time-machine`: flagship feature, then `$funding-optimizer` if time permits.
- `$quality-and-security`: check each milestone and final release.
- `$aws-serverless-deploy`: prepare deployment early and ask approval before provisioning.
- `$git-team-workflow`: review/commit/push with approval.
- `$jury-demo-release`: final submission.

If skills are not discoverable via `$`, reference `.agents/skills/<name>/SKILL.md` directly. No external plugin, API key or additional model subscription is required for these instruction files. Codex may still require approval for tools/network access. Skills do not grant AWS or GitHub permissions.

## Sources and adaptation
Prompt-workflow inspiration: Ali Süleyman TOPUZ, *30 Prompt Techniques I Actually Use With Claude*, July 11, 2026: https://topuzas.medium.com/30-prompt-techniques-i-actually-use-with-claude-not-a-copy-paste-listicle-624149b7bfef . Applied selected concepts (persistent rules, checkpoints, explicit acceptance, source grounding, incremental verification); workflows here are original project-specific adaptations, not article reproductions.
Project baseline: Claude's README.md, context.md, architecture.md (2026-11-29). The kit retains their proposed architecture and flags recommendations as such.
Codex skill format: https://developers.openai.com/plugins/build/skills and https://developers.openai.com/api/reference/cli (project .agents/skills location).

## Validation / limitations
Skill YAML metadata and archive paths were checked. No ScholarPath code, live AWS resources or agent execution has been tested here. Scholarship fixture examples are synthetic. This kit is v1.0; update through normal code review as implementation reveals gaps.

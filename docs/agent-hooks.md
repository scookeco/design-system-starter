# Claude Code hooks (optional)

Hooks are enforced by the harness; a line in CLAUDE.md is only usually followed. Both hooks below are off by default, because a hook that blocks can trap a session: a stale `node_modules` or a failing test in the folder makes every finish fail until it's fixed. Turn them on per machine, once `npm ci` has passed here.

## 1. Typecheck before the agent finishes

In `.claude/settings.json` (or `.claude/settings.local.json` for one machine), add:

```json
{
  "hooks": {
    "Stop": [
      { "hooks": [{ "type": "command", "command": "npx tsc --noEmit 1>&2 || exit 2" }] }
    ]
  }
}
```

Exit code 2 sends the failure back to the agent, which then has to fix it before it can finish.

## 2. Protect the test files

Tests are read-only while the code they cover changes (CLAUDE.md, Testing rules). To enforce that, a `PreToolUse` hook on `Edit` and `Write` blocks paths under `tests/` and `fixtures/`, and the agent must ask you to change one:

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [
          { "type": "command", "command": "node -e \"const f=JSON.parse(require('fs').readFileSync(0,'utf8')).tool_input?.file_path||''; if(/\\/(tests|fixtures)\\//.test(f)){console.error('Test files are read-only here. Ask the person to change this test.');process.exit(2)}\"" }
        ]
      }
    ]
  }
}
```

Remove the hook when you deliberately change a test; that is the review step.

## Checking a hook

Run `/hooks` in Claude Code to see what is active, and try one edit to a test file to see the block.

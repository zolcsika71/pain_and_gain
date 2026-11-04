# Bounded Codex task handoff

Status: 2026-10-13. Supplied-text and repository-read local handoffs demonstrated,
including a controlled decision-stop result. No persistent
runner, scheduled task, external endpoint or automatic development queue enabled.
Replay collection and storage authority are unrelated and remain gated by the
[migration plan](replay-production-sqlite-migration-plan-2026-10-11.md).

## Smallest supported workflow

Use the installed `codex exec` for one explicitly approved task at a time. The
active local conversation can launch it through its shell tool and collect the
result. Do not build another service or use a replay watcher for task dispatch.
The CLI's supported structured event stream and final-result file are sufficient
for routine result retention. See [official non-interactive documentation](https://learn.chatgpt.com/docs/non-interactive-mode).

The installed CLI was `0.160.1`, supplied by WebStorm's `codex-acp/2.2.2`
installation. Its native executable was:

```text
/Users/zoltanka/Library/Caches/JetBrains/WebStorm2026.2/acp-agents/codex-acp/2.2.2/node_modules/@openai/codex-darwin-arm64/vendor/aarch64-apple-darwin/bin/codex
```

Resolve and check this path/version again after an IDE update. Existing ChatGPT
login worked; no credentials were opened, copied or printed by the supervisor.
Global configuration and permissions were not changed.

## Demonstrated handoff and boundaries

Receipt directory:
`/Users/zoltanka/.local/share/pain-and-gain-handoff-20261013-USN2dA/`.

`command.json` retains the exact invocation; `prompt.txt`, `input.json`,
`schema.json`, `events.jsonl`, `result.json` and `execution.json` retain the task
and outcome. The one-shot `run-demo.cjs` is a demonstration harness, not a
general queue runner; it refuses to overwrite its existing outputs.

The task summarized a supplied, pinned extract of the completed scan/watch
receipt. It did not independently rerun that task or inspect replay evidence.
It completed in 9.934 seconds, exit 0, with a `turn.completed` event and a
validated final result: 283 reported checks, no production activation and no
decision required. No child tool calls occurred. This verifies submission,
execution and result retrieval through **this conversation's local shell tool**.

- Current tool-enabled conversation → separate local CLI: demonstrated; stdout
  events and final output returned and retained.
- WebStorm MCP: reachable; code/file, inspection and run-configuration tools
  exposed. No chat-submit or chat-result endpoint exposed.
- Existing WebStorm AI Chat: not submitted to, resumed, interrupted or modified;
  launching CLI does not post into that chat.
- Plain ChatGPT chat without local tools: no local executor connection established
  by this test; shared login is not a task bridge.
- Decision notifications: the later controlled test below submitted an in-chat
  decision request. Real permission approvals and unattended delivery remain
  unproven.

WebStorm's only enumerated run configuration was `Replay Logs — Scan`, without
dynamic overrides. It was not executed or repurposed. Official
[IDE documentation](https://learn.chatgpt.com/docs/ide) describes opening AI Chat
and selecting Codex, not an API for sending prompts into an existing JetBrains
chat. The installed CLI also advertises `queue --thread … --message …`; its
ability to address this IDE-owned session was not established and it was not used.

## Repository-read and decision-stop proof

Follow-up receipt directory:
`/Users/zoltanka/.local/share/pain-and-gain-handoff-decision-20261013-MHKy7N/`.

One separate CLI child read only
`tools/replay-scan-command-fixture.js`, after a metadata/residency check, and
computed SHA-256
`e5fadb19181a1eea51862b2957930cf2f0d84acb91828d77867968d771eb7cb0`.
It correctly identified `scanSyntheticCache`, `watchSyntheticCache`, three
cycles and a 180,000 ms deadline. It did not execute or import the source.
The two read-only shell commands exited zero; the child completed in 55.701
seconds under the unchanged 180-second/2 MiB demonstration bounds.

The result deliberately set `status: decision_required`, `needs_decision: true`
and `next_task_allowed: false`. The supervisor's separate semantic gate rejected
continuation even though the process exited zero and emitted `turn.completed`.
`decision.json` records one child invocation, zero subsequent invocations and
`nextTaskDispatchAllowed: false`. Only the already-authorized reporting and
documentation work continued; no next development task was executed.

Three surfaces must not be conflated:

- **Parent WebStorm Codex session:** the observed process ancestry was WebStorm
  → codex-acp → Codex → local shell. This parent submitted the child and received
  its result. Its WebStorm MCP inspection of the same source returned no errors
  and five warnings (local catch/finally exception handling), without changes.
- **Child CLI session:** a distinct, ephemeral, read-only process outside the
  checkout. It used two shell calls to access the selected repository file.
  It did not inherit the parent's WebStorm MCP connection; the prior procedure's
  per-invocation MCP/plugin restrictions were retained. Parent MCP availability
  therefore does not prove child MCP availability.
- **ChatGPT browser conversation:** no independently observed browser-origin
  request/result exchange occurred. A user message visible to the local parent
  does not identify its browser transport. Browser-to-Mac submission and return
  into an existing WebStorm chat remain unestablished.

After receiving the result, the parent used its existing
`request_user_input_async` mechanism to present a labelled controlled-test
decision question, with only **Keep stopped** offered. The tool accepted the
request. The notification belongs to the current parent conversation's question
UI; stderr/events and the retained decision packet are also available locally.
Tool acceptance is not proof that the user saw it, that an OS/browser push was
delivered, or that a separate ChatGPT browser chat received it. The CLI's
completion hook remained disabled for the test. No authentication/permission
approval was requested or auto-answered, and no continuation is authorized by
this simulated decision.

Usable now: approve a bounded task in the local parent, launch one CLI child,
verify output, perform required IDE checks in the parent, and either retain a
routine result or stop and relay a decision in that same conversation. A browser
user still needs manual prompt/result handoff unless an actual browser/local
connection is separately demonstrated. A developer answer must be received and
scoped before another task starts; a timeout, default option or successful child
exit is never approval.

## Start, sequence and stop

1. Supply an explicit approved task, permitted paths/actions, acceptance criteria,
   finite runtime/output limits and stop conditions. A roadmap or a task suggested
   by another agent is not approval. Keep the next task pending until the previous
   task has passed verification.
2. Ensure there is only one authorized repository writer. A process list alone
   cannot establish that an IDE session is idle. For write work, obtain a clear
   handoff from the current session; never launch an overlapping writer. The
   demonstration had no repository writer: its working directory was external,
   its sandbox was read-only and its prompt forbade tool use.
3. Run in the foreground, retain events, stderr and a schema-constrained result.
   The command shape is `codex -a on-request exec --sandbox read-only --json
   --output-schema <schema> -o <result> -C <isolated-task-dir> -`, with the approved
   prompt on stdin. The demonstration additionally used `--no-daemon`,
   `--ephemeral` and `--skip-git-repo-check` because it ran outside a repository.
   Do not copy the latter as a way to bypass repository safety for development.
4. Require child exit 0, a completed event, the expected task ID and verified
   acceptance results. Exit 0 alone is not semantic success. Stop on blocked,
   failed, interrupted or unexpected output; retain partial artifacts. Never
   automatically retry or broaden permission/scope.
5. Launch only the next **already-approved** task, after the prior process has
   exited and its result is accepted. No next task was queued or executed here.
   This supervisor-driven sequence is a procedure, not a proven unattended queue.
6. Stop by not starting the next task. For an active demonstration, Ctrl-C asks
   the harness to terminate only its own process group and waits for exit; its
   180-second watchdog and 2 MiB output cap do the same, with SIGKILL after five
   seconds if necessary. This termination path was inspected, not exercised by
   the successful smoke task. For a write task, forced termination requires
   task-specific recovery before any continuation.

The smoke task retained user configuration/rules and saved authentication while
narrowing only that invocation: read-only sandbox, MCP/plugins disabled, and no
completion notification hook. It did not use bypass flags, ignore rules, change
trust settings or grant write access. No API key setup was needed. Saved
authentication may be managed internally by Codex; no claim is made that its
session/auth bookkeeping is globally immutable.

Routine successes belong in retained receipts and a short summary. Stop the
sequence and ask Zolcsika only for a consequential choice, changed scope,
unresolved failure or required approval. Never synthesize an approval response.
Non-interactive `exec` is not an interactive approval-notification bridge; a task
requiring such interaction must stop and be handled in the existing UI. The
[App Server protocol](https://learn.chatgpt.com/docs/app-server) supports streamed
turns, interruption and approval requests, but adopting a client for it would be
a separately scoped integration, not required for this demonstrated workflow.

## Missing connection and prepared setup

No additional connection is needed for another explicitly approved task in this
same local-tool-enabled conversation. If submitting from a different, plain
ChatGPT chat is required, that chat needs an authorized local-execution tool with
submission, status/result and approval-return capabilities. None was provisioned
or tested here. The minimal fallback is to pass the approved prompt manually to
the installed CLI or WebStorm AI Chat and return the retained result. Do not
expose a local server, install a daemon, or copy authentication into a connector
as an assumed setup step. A connection to an existing WebStorm chat additionally
needs a documented session-addressing interface; WebStorm MCP did not expose one.

## Verification and preservation

The smoke task left the seven previous scan/watch candidate hashes, its receipt,
Git index/HEAD/main ref and user Codex configuration unchanged. No Git command,
protected payload read, hydration, replay operation, cleanup or session
interruption was performed. Preservation is a scoped hash check plus
non-interference, not a whole-worktree/trial/IDE census.

No repository source files changed; this document is the only repository edit.
The external one-shot harness was syntax-checked and self-reviewed. WebStorm's
file-inspection API is project-only, so it cannot certify that external harness;
no source was copied into the repository solely to obtain an inspection.
The later test additionally verified the selected source, three Git controls,
Codex config and three prior handoff artifacts unchanged. Only this document
was edited in the repository. The source inspection warnings were retained,
not suppressed; no source change was needed.

User receipt of the decision notification, browser/OS push delivery, multiple
sequential development tasks, interactive permission approvals and write-task
recovery remain untested. Nothing here authorizes production
activation, gameplay changes, migration, cutover or renewed M2h qualification.

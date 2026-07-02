---
description: Implement the next unchecked task in the current phase, with a test gate
---
Read CLAUDE.md, docs/, loop/decisions.md, loop/tasks.md, loop/progress.md.
Then follow loop/prompt.md exactly: pick the first unchecked task in the current phase, implement it, run `npm run verify`, have the reviewer subagent check it, and on green mark it done, commit, and append to loop/progress.md. Stop at the phase boundary with PHASE-COMPLETE: <phase>.
$ARGUMENTS

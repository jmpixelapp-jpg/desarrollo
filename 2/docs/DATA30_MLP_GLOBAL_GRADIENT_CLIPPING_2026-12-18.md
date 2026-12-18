# DATA-30 — MLP global-gradient update, 2026-12-18

## Change record

- Work branch: `codex/data30-long-doc-balanced-retrieval-20261218`
- Scope: `2/` only.
- Engine change: `2/scripts/neural-subword-language-model.mjs`
- Test change: `2/tests/neural-subword-language-model.test.mjs`
- Engine commit: `c84b3db1d7fd949feacd3b7931d05968f3d2d090`
- Test commit: `09a03788c462540682cec9012ee2df70045a765c`
- Current branch HEAD at this documentation update: `b9d17840ddf4af0087f807eb2a71342eff90a6a2`

## Technical hypothesis

The MLP previously updated output weights while it was still using those weights to calculate the hidden-layer gradient. It also clipped hidden-unit gradients individually, which does not bound the norm of the complete parameter update.

The MLP now computes gradients against one pre-update parameter snapshot, accumulates gradients for embeddings and all dense parameter groups, computes one global L2 norm, and applies one shared clipping scale to the complete update. Gradient buffers are reused between optimizer steps. The default MLP global clipping threshold is 5; it is persisted in the model configuration and training telemetry.

This is a stability/correctness hypothesis, not a claim of improved language quality. The change must be retained only if the automated test and held-out evaluation evidence supports it.

## Verification added

A deterministic regression test trains identical tiny multilingual MLP candidates with a deliberately restrictive clipping threshold and with a practically inactive threshold. It checks that:
- clipping actually occurs;
- the recorded gradient norms are finite;
- all model parameter groups remain finite;
- the complete parameter update differs measurably.

The serialized model report and checkpoints retain the configured clipping threshold, per-epoch gradient norms, and clipped-step counts. The workflow definition was left unchanged so the implementation diff stays within `2/`.

## Execution evidence and status

At the time of this record, the new commit's GitHub Actions runs were queued; no new training result, metric, or checkpoint had yet been produced. The workflow-only reporting edit was reverted to preserve the requested `2/` scope.

- DATA-30 PR validation: [run 50395085690](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50395007395) — pending at inspection.
- Area 2–3 integration and Folder 2 test suite: [run 50395085764](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50395007338) — pending at inspection.
- Cross-area contract integration: [run 50395085643](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50395007358) — pending at inspection.
- Push-triggered DATA-30 training for the same head: [run 50395001085](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50395001085) — cancelled when the later reporting commit superseded it.

Earlier training runs from commits before the MLP change are not evidence for this change and must not be attributed to it. No checkpoint from this change is claimed until an artifact from a successful run is verified.

## Data and integrity

No corpus text, private intake data, credentials, or API keys were added to public artifacts. The existing train/validation/test separation remains unchanged. Test data is not passed to the optimizer. No PR merge or checkpoint deletion was performed.

## Next technical gate

1. Confirm the Folder 2 test suite passes on the current head.
2. Confirm the DATA-30 training workflow executes the modified MLP and emits the new optimizer telemetry.
3. Compare MLP validation and independent test bits-per-byte, perplexity, and next-token accuracy against the prior baseline and Transformer candidate.
4. Inspect the 30 language and 97 variant breakdowns for regressions, especially low-resource locales.
5. Keep or revert the global clipping threshold based on those measurements; do not promote a candidate on training loss alone.

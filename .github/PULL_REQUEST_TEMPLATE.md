Closes #

Describe the SMF reactive, DI, component, routing, or store behavior changed and why this is the smallest reviewable slice. Link the governing wiki page or ADR.

Summarize focused and full checks run (`pudu check`, `pudu fmt --check`, `pudu lint`, `pudu test test`, `pudu run tools/Layers.pudu`, `pudu test tools/LayersTest.pudu`, and example runs). State any intentional boundary that remains outside this PR.

Reviewer: verify reactive invariants, hierarchical DI isolation, layer purity, performance, and test strength.

Guardian: confirm mirrored module fidelity, backlinks/MOCs, `wiki/CHANGELOG.md`, and handoff state.

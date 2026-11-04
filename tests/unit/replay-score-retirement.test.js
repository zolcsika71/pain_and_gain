// Match the existing M2f/M2g feature-level test organization. The repository
// runner retains its normal file concurrency. Explicit M2h process races keep
// their own latches; every functional case and all 18 resource groups run here.
import '../fixtures/replay-score-retirement-fixture.cases.js';
import '../fixtures/replay-score-retirement-controls.cases.js';
import '../fixtures/replay-score-retirement-boundaries.cases.js';
import '../fixtures/replay-score-retirement-concurrency.cases.js';
import '../fixtures/replay-score-retirement-recovery.cases.js';
import '../fixtures/replay-score-retirement-resource.cases.js';

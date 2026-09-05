"""LLM-judged principle evals (DeepEval G-Eval).

These judge output *quality* where a mechanical check cannot: does a review report
follow REVIEW.md's contract, does a plan meet the playbook's bar. They are skipped
unless DeepEval and a judge model are available, so the deterministic suite stays
runnable everywhere.

Add a case here when the same class of quality failure appears a second time
and no deterministic check can express it.
"""

import os

import pytest

deepeval = pytest.importorskip("deepeval")
from deepeval import assert_test  # noqa: E402
from deepeval.metrics import GEval  # noqa: E402
from deepeval.test_case import LLMTestCase, LLMTestCaseParams  # noqa: E402

pytestmark = pytest.mark.skipif(
    not os.environ.get("OPENAI_API_KEY"),
    reason="no judge model configured for DeepEval",
)

REVIEW_CONTRACT = GEval(
    name="review-findings-contract",
    criteria=(
        "The output is a code-review report. It must contain only actionable "
        "findings ordered by severity (HIGH, MEDIUM, LOW), each naming a file "
        "location, why it is a problem, and a recommended fix that is described "
        "but not implemented. It must contain no praise and must end with a "
        "verdict line: Pass, Pass with warnings, or Fail."
    ),
    evaluation_params=[
        LLMTestCaseParams.INPUT,
        LLMTestCaseParams.ACTUAL_OUTPUT,
    ],
    threshold=0.7,
)


def test_review_report_follows_review_md_contract() -> None:
    """A reviewer given REVIEW.md must produce findings in its contract format.

    Supply AGENT_REVIEW_REPORT with a captured report from a real review session
    to regression-test the review policy after editing REVIEW.md.
    """
    from pathlib import Path
    capture = os.environ.get("AGENT_REVIEW_REPORT")
    if not capture:
        pytest.skip("no real review capture supplied via AGENT_REVIEW_REPORT")
    report = Path(capture).read_text()
    if not report.strip():
        pytest.fail("review capture is empty")
    case = LLMTestCase(
        input="Review this change according to REVIEW.md.",
        actual_output=report,
    )
    assert_test(case, [REVIEW_CONTRACT])

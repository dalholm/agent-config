"""Deterministic principle evals for the agent configuration.

Each test encodes a standing principle from AGENTS.md or the develop vault's Infra
note. They must hold for every future edit of the registries, so a change that
breaks one is a policy change and needs an explicit decision, not a silent edit.
"""

import json
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent


def load(name: str) -> dict:
    return json.loads((REPO / name).read_text())


def registry() -> dict:
    return load("model-routing.json")


def test_high_complexity_never_routes_to_codex_models() -> None:
    """Infra.md: do not route high-complexity work to Codex models via the
    local/hybrid worker path."""
    reg = registry()
    for harness, config in reg["harnesses"].items():
        if config.get("strategy") != "hybrid":
            continue
        for role_map in config.get("roleOverrides", {}).values():
            deep = role_map.get("deep")
            if deep is not None:
                family = reg["providers"][deep["provider"]]["family"]
                assert family != "openai-codex", (
                    f"{harness} routes deep work to a Codex model"
                )


def test_hybrid_bindings_stay_local_below_deep() -> None:
    """Hybrid harnesses bind local workers; only deep may escalate to the
    approved remote frontier provider."""
    reg = registry()
    for harness, config in reg["harnesses"].items():
        if config.get("strategy") != "hybrid":
            continue
        for role, role_map in config.get("roleOverrides", {}).items():
            for tier, target in role_map.items():
                provider = reg["providers"][target["provider"]]
                if tier != "deep":
                    assert provider["local"], (
                        f"{harness} {role}/{tier} binds non-local provider "
                        f"{target['provider']}"
                    )


def test_every_provider_family_has_a_cross_family_reviewer() -> None:
    """AGENTS.md §4: a provider family never performs the final review of its
    own work, and every family that can author work has a frontier reviewer."""
    reg = registry()
    review_map = reg["dispatch"]["independentReview"]["byAuthorProviderFamily"]
    families = {p["family"] for p in reg["providers"].values()}
    for family in families:
        assert family in review_map, f"no independent reviewer for {family}"
        lane = review_map[family]
        if isinstance(lane, str):
            reviewer_family = reg["harnesses"][lane]["providerFamily"]
        else:
            provider = reg["providers"][lane["provider"]]
            reviewer_family = provider["family"]
            assert not provider["local"], (
                f"{family} is reviewed by a non-frontier provider"
            )
        assert reviewer_family != family, (
            f"{family} reviews its own work via {lane}"
        )


def test_automatic_routes_resolve_to_real_bindings() -> None:
    """Every automatic dispatch route must land on an explicit binding, so Orca
    never silently falls through to an unintended model."""
    reg = registry()
    for route in reg["dispatch"]["automaticRoutes"]:
        harness = reg["harnesses"][route["harness"]]
        target = harness.get("roleOverrides", {}).get(route["role"], {}).get(
            route["tier"]
        ) or harness.get("tiers", {}).get(route["tier"])
        assert target is not None, (
            f"automatic route {route['role']}/{route['tier']} has no binding"
        )


def test_safety_policy_exists_and_is_valid_json() -> None:
    """AGENTS.md §3: safety-policy.json is the sole machine-readable authority;
    it must always parse."""
    policy = load("safety-policy.json")
    assert policy, "safety-policy.json is empty"

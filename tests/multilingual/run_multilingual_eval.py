import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "apps" / "api"))

from fastapi.testclient import TestClient
from app.config import Settings
from app.main import create_app


def main() -> int:
    cases = json.loads((Path(__file__).parent / "cases.json").read_text(encoding="utf-8"))
    cfg = Settings(
        ai_provider="mock",
        database_url="sqlite:///:memory:",
        rate_limit_per_minute=200,
        daily_free_limit=200,
    )
    client = TestClient(create_app(settings_override=cfg))
    reg = client.post(
        "/v1/auth/register",
        json={"email": "eval@example.com", "password": "EvalPassword123!", "display_name": "Eval Suite"},
    )
    headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

    results = []
    passed = 0
    for c in cases:
        resp = client.post(
            "/v1/transform",
            headers=headers,
            json={
                "text": c["input"],
                "action": c["action"],
                "outcome": c["outcome"],
                "context": c["context"],
                "target_language": c["target_language"],
                "preserve_mixed_language": c["preserve_mixed_language"],
                "variant_count": 5,
            },
        )
        ok = resp.status_code == 200
        body = resp.json() if ok else {}
        out_text = body.get("primary", {}).get("text", "")
        low = out_text.lower()
        has_req = any(k.lower() in low for k in c["must_contain_any"])
        no_bad = all(b.lower() not in low for b in c["must_not_contain"])
        case_pass = ok and bool(out_text) and has_req and no_bad
        if case_pass:
            passed += 1
        results.append(
            {
                "id": c["id"],
                "category": c["category"],
                "input": c["input"],
                "output": out_text,
                "detected_language": body.get("detected_language"),
                "latency_ms": body.get("latency_ms", 0),
                "provider": body.get("provider"),
                "pass": case_pass,
                "notes": (
                    "Passed under mock adapter; re-verify semantic nuance with live LLM key."
                    if case_pass
                    else f"Failed check (status={resp.status_code}, has_req={has_req}, no_bad={no_bad})"
                ),
            }
        )

    latencies = [int(r["latency_ms"]) for r in results]
    avg_ms = round(sum(latencies) / max(1, len(latencies)), 1)
    max_ms = max(latencies, default=0)

    report_lines = [
        "# Multilingual Test Set Results (`/tests/multilingual`)",
        "",
        f"- **Runner Provider:** `mock` (`vani-mock-v1`) — deterministic local verification (no live LLM API key configured in `.env`).",
        f"- **Score:** **{passed} / {len(cases)}** structural & invariant checks passed.",
        f"- **Observed Latency (Mock Engine):** avg `{avg_ms}ms`, max `{max_ms}ms`.",
        "",
        "| ID | Category | Input (truncated) | Output (truncated) | Detected | Result | Notes |",
        "| :--- | :--- | :--- | :--- | :--- | :---: | :--- |",
    ]
    for r in results:
        inp = r["input"].replace("\n", " ")[:55] + ("…" if len(r["input"]) > 55 else "")
        out = r["output"].replace("\n", " ")[:65] + ("…" if len(r["output"]) > 65 else "")
        status = "PASS" if r["pass"] else "FAIL"
        report_lines.append(
            f"| `{r['id']}` | {r['category']} | {inp} | {out} | `{r['detected_language']}` | **{status}** | {r['notes']} |"
        )

    (Path(__file__).parent / "results.md").write_text("\n".join(report_lines) + "\n", encoding="utf-8")
    print(f"Multilingual test set: {passed}/{len(cases)} passed -> tests/multilingual/results.md")
    return 0 if passed == len(cases) else 1


if __name__ == "__main__":
    raise SystemExit(main())

"""Analyze a CSV report exported from Splitly."""

from __future__ import annotations

import argparse
import csv
from collections import defaultdict
from decimal import Decimal
from pathlib import Path
from typing import Iterable


def _clean_cell(value: str) -> str:
    """Strip CSV formula-injection prefix if present."""
    text = value.strip()
    if len(text) > 1 and text[0] == "'" and text[1] in "=+-@\t\r":
        return text[1:]
    return text


def summarize_rows(rows: Iterable[dict[str, str]]) -> dict[str, object]:
    """Aggregate total spending, category totals, and group totals from CSV rows."""
    by_category: dict[str, Decimal] = defaultdict(Decimal)
    by_group: dict[str, Decimal] = defaultdict(Decimal)
    total_spent = Decimal("0.00")
    total_paid = Decimal("0.00")
    count = 0

    for row in rows:
        count += 1
        category = _clean_cell(row.get("Category", "Other")) or "Other"
        group = _clean_cell(row.get("Group", "Personal")) or "Personal"

        total_col = next((k for k in row if k.startswith("Total")), "Total (USD)")
        spent_col = next((k for k in row if k.startswith("My spending")), "My spending (USD)")

        row_total = Decimal(_clean_cell(row.get(total_col, "0") or "0"))
        row_spent = Decimal(_clean_cell(row.get(spent_col, "0") or "0"))

        total_paid += row_total
        total_spent += row_spent
        by_category[category] += row_spent
        by_group[group] += row_spent

    return {
        "count": count,
        "total_paid": total_paid,
        "total_spent": total_spent,
        "by_category": dict(sorted(by_category.items(), key=lambda kv: kv[1], reverse=True)),
        "by_group": dict(sorted(by_group.items(), key=lambda kv: kv[1], reverse=True)),
    }


def analyze_file(path: Path) -> dict[str, object]:
    """Load and summarize a Splitly CSV export file."""
    with path.open("r", encoding="utf-8", newline="") as handle:
        reader = csv.DictReader(handle)
        return summarize_rows(reader)


def format_report(summary: dict[str, object]) -> str:
    """Format a summary dictionary into a readable terminal report."""
    lines = [
        f"Transactions : {summary['count']}",
        f"Total billed : {summary['total_paid']:.2f}",
        f"My spending  : {summary['total_spent']:.2f}",
        "",
        "By Category:",
    ]
    for name, amount in summary["by_category"].items():  # type: ignore[union-attr]
        lines.append(f"  - {name:<16} {amount:.2f}")
    lines.append("")
    lines.append("By Group:")
    for name, amount in summary["by_group"].items():  # type: ignore[union-attr]
        lines.append(f"  - {name:<16} {amount:.2f}")
    return "\n".join(lines)


def main() -> None:
    parser = argparse.ArgumentParser(description="Summarize a Splitly CSV export.")
    parser.add_argument("csv_path", type=Path, help="Path to exported splitly-*.csv file")
    args = parser.parse_args()
    summary = analyze_file(args.csv_path)
    print(format_report(summary))


if __name__ == "__main__":
    main()

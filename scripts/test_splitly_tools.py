"""Unit tests for Splitly's standalone Python companion scripts."""

from __future__ import annotations

import unittest
from decimal import Decimal

from analyze_csv import summarize_rows
from simplify_debts import Transfer, simplify_balances


class SplitlyToolsTests(unittest.TestCase):
    def test_summarize_rows_aggregates_categories_and_groups(self) -> None:
        rows = [
            {
                "Date": "2026-12-15",
                "Name": "Dinner",
                "Category": "Food & drinks",
                "Group": "Bali Trip",
                "Payer": "Alex",
                "Total (INR)": "1000.00",
                "My spending (INR)": "250.00",
            },
            {
                "Date": "2026-12-16",
                "Name": "'=Taxi",
                "Category": "Transport",
                "Group": "Bali Trip",
                "Payer": "Emma",
                "Total (INR)": "400.00",
                "My spending (INR)": "200.00",
            },
        ]
        summary = summarize_rows(rows)
        self.assertEqual(summary["count"], 2)
        self.assertEqual(summary["total_paid"], Decimal("1400.00"))
        self.assertEqual(summary["total_spent"], Decimal("450.00"))
        self.assertEqual(summary["by_category"]["Food & drinks"], Decimal("250.00"))
        self.assertEqual(summary["by_group"]["Bali Trip"], Decimal("450.00"))

    def test_simplify_balances_minimizes_transfers(self) -> None:
        transfers = simplify_balances({"Alex": 5000, "Emma": -2000, "Liam": -3000})
        self.assertEqual(
            transfers,
            [
                Transfer(payer="Liam", recipient="Alex", amount_cents=3000),
                Transfer(payer="Emma", recipient="Alex", amount_cents=2000),
            ],
        )

    def test_simplify_balances_rejects_unbalanced_totals(self) -> None:
        with self.assertRaises(ValueError):
            simplify_balances({"Alex": 100, "Emma": -50})


if __name__ == "__main__":
    unittest.main()

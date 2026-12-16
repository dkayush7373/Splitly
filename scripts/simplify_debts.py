"""Compute minimum-transfer settlements from group net balances in integer cents."""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Transfer:
    """Represents a single settlement payment from debtor to creditor in cents."""

    payer: str
    recipient: str
    amount_cents: int


def simplify_balances(net_cents: dict[str, int]) -> list[Transfer]:
    """Return a minimal list of transfers that settles all non-zero net balances.

    Positive values mean the person is owed money; negative values mean they owe money.
    """
    if sum(net_cents.values()) != 0:
        raise ValueError("Net balances must sum to zero.")

    creditors = [[name, amt] for name, amt in net_cents.items() if amt > 0]
    debtors = [[name, -amt] for name, amt in net_cents.items() if amt < 0]

    creditors.sort(key=lambda item: (-item[1], item[0]))
    debtors.sort(key=lambda item: (-item[1], item[0]))

    transfers: list[Transfer] = []
    i = 0
    j = 0

    while i < len(debtors) and j < len(creditors):
        debtor_name, owed = debtors[i]
        creditor_name, due = creditors[j]
        payment = min(owed, due)

        if payment > 0:
            transfers.append(Transfer(payer=debtor_name, recipient=creditor_name, amount_cents=payment))

        debtors[i][1] -= payment
        creditors[j][1] -= payment

        if debtors[i][1] == 0:
            i += 1
        if creditors[j][1] == 0:
            j += 1

    return transfers

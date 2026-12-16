import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  balances,
  cents,
  seed,
  equal,
  impact,
  spending,
  groupSummary,
  money,
  currencySymbol,
  splitShares,
} from '../src/data.ts'
test('split odd cents without losing money', () => {
  for (const n of [1, 2, 10, 123, 98701, 999999999]) {
    const amounts = Object.values(equal(n, ['a', 'b', 'c', 'd', 'e']))
    assert.equal(
      amounts.reduce((a, b) => a + b),
      n,
    )
    assert.ok(Math.max(...amounts) - Math.min(...amounts) <= 1)
  }
  assert.equal(cents('0.29'), 29)
  assert.ok(Number.isNaN(cents('2.001')))
})
test('personal loans match the sum of all transaction impacts', () => {
  const { groups, entries } = seed()
  const groupNet = groups.flatMap((g) => balances(g, entries)).reduce((a, b) => a + b.amount, 0)
  assert.equal(groupNet, 42850)
  assert.equal(
    groupNet,
    entries.reduce((a, b) => a + impact(b), 0),
  )
})
test('payments reduce debts and never count as spending', () => {
  const { groups, entries } = seed()
  const group = groups[0]
  const payment = {
    ...entries[0],
    group: group.id,
    payer: 'Emma',
    payment: true,
    total: 10000,
    shares: { me: 10000 },
  }
  assert.equal(spending(payment), 0)
  assert.equal(impact(payment), -10000)
  const updated = [...entries, payment]
  assert.equal(balances(group, updated)[0].amount, 10430)
  assert.match(groupSummary(group, updated, 'Alex'), /Emma → Alex · \$104.30/)
})
test('formats amounts and symbols across currencies', () => {
  assert.equal(currencySymbol('USD'), '$')
  assert.equal(currencySymbol('INR'), '₹')
  assert.equal(currencySymbol('EUR'), '€')
  assert.match(money(12345, 'INR'), /₹\s?123\.45/)
  assert.match(money(12345, 'EUR'), /€\s?123\.45/)
})
test('splits remaining amount equally after fixed shares', () => {
  const shares = splitShares(10000, ['me', 'Emma', 'Liam', 'Noah'], 'rest', { Emma: '40' })
  assert.deepEqual(shares, { me: 2000, Emma: 4000, Liam: 2000, Noah: 2000 })
  const odd = splitShares(10000, ['me', 'Emma', 'Liam', 'Noah'], 'rest', { Emma: '25.00' })
  assert.deepEqual(odd, { me: 2500, Emma: 2500, Liam: 2500, Noah: 2500 })
  const remainder = splitShares(10000, ['me', 'Emma', 'Liam'], 'rest', { Emma: '10' })
  assert.deepEqual(remainder, { me: 4500, Emma: 1000, Liam: 4500 })
  const uneven = splitShares(1000, ['me', 'Emma', 'Liam', 'Noah'], 'rest', { Emma: '1.00' })
  assert.deepEqual(uneven, { me: 300, Emma: 100, Liam: 300, Noah: 300 })
})

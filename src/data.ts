export type Person = { id: string; name: string; photo?: number }
export type Group = { id: string; name: string; art: number; members: Person[] }
export type Entry = {
  id: string
  group: string
  payer: string
  name: string
  category: string
  date: string
  total: number
  shares: Record<string, number>
  payment?: boolean
}
export type Account = {
  name: string
  groups: Group[]
  entries: Entry[]
  budget: number
  read: string
}
export const categories = [
  'Food & drinks',
  'Transport',
  'Home',
  'Travel',
  'Shopping',
  'Entertainment',
  'Other',
]
export const me = 'me'
export const self: Person = { id: me, name: 'You', photo: 4 }
export const blank: Account = { name: 'Alex', groups: [], entries: [], budget: 0, read: '' }
export const personal: Group = { id: 'personal', name: 'Just me', art: 1, members: [self] }

export function dateKey(offset = 0) {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
export function formatDate(date: string, full = false) {
  if (!full && date === dateKey()) return 'Today'
  if (!full && date === dateKey(-1)) return 'Yesterday'
  return new Date(date + 'T12:00').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: full || date.slice(0, 4) !== dateKey().slice(0, 4) ? 'numeric' : undefined,
  })
}
export function money(cents: number) {
  return (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' })
}
export function cents(input: string) {
  return /^\d{0,7}(\.\d{0,2})?$/.test(input) ? Math.round(Number(input) * 100) : NaN
}
export function equal(total: number, ids: string[]) {
  return Object.fromEntries(
    ids.map((id, i) => [id, Math.floor(total / ids.length) + (i < total % ids.length ? 1 : 0)]),
  )
}
export function impact(e: Entry) {
  return (e.payer === me ? e.total : 0) - (e.shares[me] || 0)
}
export function balances(g: Group, entries: Entry[]) {
  const rows = entries.filter((e) => e.group === g.id)
  return g.members
    .slice(1)
    .map((person) => ({ group: g, person, amount: pairBalance(me, person.id, rows) }))
}
export type Balance = ReturnType<typeof balances>[number]
export const spending = (e: Entry) => (e.payment ? 0 : e.shares[me] || 0)
export function seed(): Account {
  const friends = ['Emma', 'Liam', 'Noah', 'Zoe', 'Mia', 'Olivia', 'Ethan', 'Ruby'].map(
    (name, i) => ({ name, id: name, photo: [0, 3, 1, 7, 5, 8, 2, 6][i] }),
  )
  const groups = ['Bali Trip', 'Apartment', 'Food Squad', 'Weekend Away'].map((name, i) => ({
    name,
    art: i,
    id: 'g' + i,
    members: [
      self,
      ...[
        [0, 1, 3, 4, 5],
        [2, 5, 4],
        [3, 1, 7, 2],
        [6, 7],
      ][i].map((j) => friends[j]),
    ],
  }))
  const entries: Entry[] = []
  function add(
    day: number,
    group: number,
    title: string,
    cat: number,
    payer: number,
    share: number,
    count: number,
  ) {
    const g = groups[group]
    entries.push({
      id: 'e' + entries.length,
      group: g.id,
      payer: g.members[payer].id,
      name: title,
      category: categories[cat],
      date: dateKey(-day),
      shares: equal(
        share * count,
        g.members.slice(0, count).map((m) => m.id),
      ),
      total: share * count,
    })
  }
  add(0, 2, 'Dinner at Nori', 0, 0, 3250, 5)
  add(0, 0, 'Airport taxi', 1, 0, 1840, 4)
  add(1, 1, 'Grocery run', 4, 1, 3600, 4)
  add(2, 0, 'Villa booking', 3, 0, 9450, 4)
  add(3, 2, 'Coffee & brunch', 0, 0, 1420, 3)
  add(3, 1, 'Internet bill', 2, 2, 2400, 4)
  add(4, 1, 'Furniture', 2, 1, 7400, 3)
  add(5, 0, 'Scooter rental', 1, 0, 2400, 3)
  add(6, 0, 'Snorkeling tour', 5, 0, 5020, 2)
  add(7, 1, 'Electricity', 2, 3, 5000, 4)
  add(9, 0, 'Lunch by the beach', 0, 0, 1720, 2)
  add(10, 3, 'Train tickets', 1, 0, 7800, 3)
  add(11, 3, 'Hotel rooms', 3, 1, 7800, 3)
  add(12, 3, 'Concert tickets', 5, 2, 7800, 3)
  add(13, 0, 'Travel insurance', 3, 0, 11900, 1)
  return { ...blank, groups, entries, budget: 180000 }
}

// Pairwise amounts keep a repayment tied to the person who covered the expense.
export function groupSummary(group: Group, entries: Entry[], user: string) {
  const rows = entries.filter((e) => e.group === group.id)
  const expenses = rows.filter((e) => !e.payment)
  const persons = group.members.map((p) => (p.id === me ? { ...p, name: user } : p))
  const total = expenses.reduce((s, e) => s + e.total, 0)
  const shares = persons.map(
    (p) => p.name + ' · ' + money(expenses.reduce((s, e) => s + (e.shares[p.id] || 0), 0)),
  )
  const due: string[] = []
  for (const [i, a] of persons.entries()) {
    for (const b of persons.slice(i + 1)) {
      const amount = pairBalance(a.id, b.id, rows)
      if (!amount) continue
      const [from, to] = amount > 0 ? [b, a] : [a, b]
      due.push(from.name + ' → ' + to.name + ' · ' + money(Math.abs(amount)))
    }
  }
  return [
    group.name + ' · ' + money(total) + ' total',
    '',
    'Individual shares',
    ...shares,
    '',
    'Remaining payments',
    ...(due.length ? due : ['All settled']),
  ].join('\n')
}
function pairBalance(a: string, b: string, rows: Entry[]) {
  return rows.reduce((sum, e) => {
    if (e.payer === a) return sum + (e.shares[b] || 0)
    if (e.payer === b) return sum - (e.shares[a] || 0)
    return sum
  }, 0)
}

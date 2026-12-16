import { useState } from 'react'
import { Check, Plus, Trash2, X } from 'lucide-react'
import {
  type Entry,
  type Group,
  type Person,
  type Balance,
  type SplitMode,
  cents,
  money,
  currencySymbol,
  dateKey,
  self,
  me,
  splitShares,
  categories,
} from './data'
import { Avatar } from './ui'

export function GroupForm({
  save,
  group,
  avatar,
}: {
  save: (g: Group) => void
  group?: Group
  avatar?: string
}) {
  const [name, setName] = useState(group?.name || ''),
    [art, setArt] = useState(group?.art || 0)
  const [members, setMembers] = useState<Person[]>(group?.members || [{ ...self, avatar }])
  const [draft, setDraft] = useState(''),
    [error, warn] = useState('')
  function add() {
    if (!draft.trim()) return members
    if (members.some((m) => m.name.toLowerCase() === draft.trim().toLowerCase())) {
      warn('Use a distinct name for each member.')
      return
    }
    const next = [...members, { name: draft.trim(), id: crypto.randomUUID() }]
    setMembers(next)
    setDraft('')
    warn('')
    return next
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        const next = add()
        if (!next) return
        if (next.length === 1) return warn('Add at least one other person.')
        if (!name.trim()) return warn('Enter a group name.')
        save({ name: name.trim(), art, members: next, id: group?.id || crypto.randomUUID() })
      }}
    >
      <label>
        Group name
        <input
          required
          maxLength={35}
          placeholder="e.g. Summer holiday"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <div>
        Choose a cover
        <div className="covers">
          {['Island', 'House', 'Burger', 'Suitcase', 'Coffee', 'Movies', 'Roadtrip', 'Gifts'].map(
            (label, i) => (
              <button
                type="button"
                aria-pressed={art === i}
                key={i}
                className={'art' + i}
                onClick={() => setArt(i)}
              >
                <img src={'/group' + i + '.webp'} alt={label} />
              </button>
            ),
          )}
        </div>
      </div>
      <label>
        Members
        <div className="inline">
          <input
            placeholder="Enter a name"
            value={draft}
            maxLength={24}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                add()
              }
            }}
          />
          <button type="button" aria-label="Add member" onClick={add} className="btn">
            <Plus size={20} />
          </button>
        </div>
      </label>
      <div className="tokens">
        {members.map((m) => (
          <span key={m.id}>
            <Avatar person={m} />
            {m.name}
            {m.id !== me && !group?.members.includes(m) && (
              <button type="button" onClick={() => setMembers(members.filter((p) => p !== m))}>
                <X size={14} />
              </button>
            )}
          </span>
        ))}
      </div>
      {error && <div role="alert">{error}</div>}
      <button className="btn primary">{group ? 'Save group' : 'Create group'}</button>
    </form>
  )
}

export function ExpenseForm({
  groups,
  initial,
  entry,
  currency = 'USD',
  save,
  remove,
}: {
  groups: Group[]
  initial?: string
  entry?: Entry
  currency?: string
  save: (e: Entry) => void
  remove: () => void
}) {
  const sym = currencySymbol(currency)
  const [title, setTitle] = useState(entry?.name || ''),
    [value, setValue] = useState(entry ? (entry.total / 100).toFixed(2) : '')
  const [group, setGroup] = useState(
    groups.find((g) => g.id === (entry?.group || initial)) || groups[0],
  )
  const [payer, setPayer] = useState(entry?.payer || me)
  const [date, setDate] = useState(entry?.date || dateKey()),
    [cat, setCat] = useState(entry?.category || categories[0])
  const [ids, setIds] = useState(entry ? Object.keys(entry.shares) : group.members.map((p) => p.id))
  const [mode, setMode] = useState<SplitMode>(
    entry && Object.values(entry.shares).some((n) => n !== Object.values(entry.shares)[0])
      ? 'custom'
      : 'equal',
  )
  const [amounts, setAmounts] = useState<Record<string, string>>(
    entry
      ? Object.fromEntries(Object.entries(entry.shares).map(([k, v]) => [k, (v / 100).toFixed(2)]))
      : {},
  )
  const [error, warn] = useState('')
  const total = cents(value) || 0
  const shares = splitShares(total, ids, mode, amounts)
  const left = total - Object.values(shares).reduce((s, n) => s + n, 0)
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!title.trim()) return warn('Enter an expense name.')
        if (!total) return warn('Enter a positive amount with up to two decimals.')
        if (!ids.length) return warn('Choose who shared the expense.')
        if (!Number.isFinite(left) || left !== 0)
          return warn('Shares must add up to the full amount. Check the decimals.')
        save({
          id: entry?.id || crypto.randomUUID(),
          name: title.trim(),
          group: group.id,
          payer,
          total,
          date,
          shares,
          category: cat,
        })
      }}
    >
      <label>
        Description
        <input
          placeholder="What was it for?"
          required
          maxLength={60}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      <div className="form-grid">
        <label>
          Amount ({sym})
          <input
            required
            inputMode="decimal"
            placeholder="0.00"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        </label>
        <label>
          Group
          <select
            value={group.id}
            onChange={(e) => {
              const g = groups.find((g) => g.id === e.target.value)!
              setGroup(g)
              setIds(g.members.map((m) => m.id))
              setPayer(me)
              setAmounts({})
              setMode('equal')
            }}
          >
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Date
          <input
            type="date"
            max={dateKey()}
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <label>
          Category
          <select value={cat} onChange={(e) => setCat(e.target.value)}>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>
      {group.members.length > 1 && (
        <>
          <label>
            Paid by
            <select value={payer} onChange={(e) => setPayer(e.target.value)}>
              {group.members.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <div>
            <div className="row">
              Split between
              <div className="toggle">
                {(
                  [
                    ['equal', 'Equally'],
                    ['rest', 'Split rest'],
                    ['custom', 'Custom'],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    type="button"
                    key={m}
                    aria-pressed={mode === m}
                    onClick={() => {
                      if (m === 'rest' && mode === 'custom') setAmounts({})
                      setMode(m)
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            {group.members.map((p) => {
              const selected = ids.includes(p.id)
              const fixed = (amounts[p.id] || '').trim() !== ''
              return (
                <div className="list-row" key={p.id}>
                  <button
                    type="button"
                    className="check"
                    aria-pressed={selected}
                    onClick={() =>
                      setIds(selected ? ids.filter((id) => id !== p.id) : [...ids, p.id])
                    }
                  >
                    <span>{selected && <Check size={14} />}</span>
                    <Avatar person={p} />
                    {p.name}
                  </button>
                  {selected &&
                    (mode === 'equal' ? (
                      <span>{money(shares[p.id], currency)}</span>
                    ) : (
                      <div className="share-wrap">
                        {mode === 'rest' && !fixed && (
                          <small className="share-auto">{money(shares[p.id], currency)}</small>
                        )}
                        <input
                          className="share"
                          inputMode="decimal"
                          placeholder={mode === 'rest' ? 'Auto' : '0.00'}
                          aria-label={p.name + ' share'}
                          value={amounts[p.id] || ''}
                          onChange={(e) => setAmounts({ ...amounts, [p.id]: e.target.value })}
                        />
                      </div>
                    ))}
                </div>
              )
            })}
            {mode !== 'equal' && (
              <small>
                {!Number.isFinite(left)
                  ? 'Use up to two decimals'
                  : left === 0
                    ? mode === 'rest'
                      ? 'Leave others blank to split the rest equally'
                      : money(0, currency) + ' remaining'
                    : left < 0
                      ? money(Math.abs(left), currency) + ' over total'
                      : money(left, currency) + ' remaining'}
              </small>
            )}
          </div>
        </>
      )}
      {error && <div role="alert">{error}</div>}
      <div className="inline">
        {entry && (
          <button
            type="button"
            aria-label="Delete expense"
            className="btn negative"
            onClick={remove}
          >
            <Trash2 size={18} />
          </button>
        )}
        <button className="btn primary">{entry ? 'Save changes' : 'Add expense'}</button>
      </div>
    </form>
  )
}
export function Payment({
  item: b,
  currency = 'USD',
  save,
}: {
  item: Balance
  currency?: string
  save: (e: Entry) => void
}) {
  const sym = currencySymbol(currency)
  const [amount, change] = useState((Math.abs(b.amount) / 100).toFixed(2))
  const total = cents(amount)
  const incoming = b.amount > 0
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        save({
          id: crypto.randomUUID(),
          name: incoming ? b.person.name + ' paid you' : 'You paid ' + b.person.name,
          group: b.group.id,
          payer: incoming ? b.person.id : me,
          shares: { [incoming ? me : b.person.id]: total },
          total,
          category: 'Payment',
          payment: true,
          date: dateKey(),
        })
      }}
    >
      <div className="inline">
        <Avatar person={b.person} />
        {incoming ? b.person.name + ' owes you' : 'You owe ' + b.person.name}{' '}
        {money(Math.abs(b.amount), currency)} in {b.group.name}
      </div>
      <label>
        Payment amount ({sym})
        <input inputMode="decimal" value={amount} onChange={(e) => change(e.target.value)} />
      </label>
      <p>Record a full or partial payment made outside Splitly. No money will be transferred.</p>
      <button disabled={!total || total > Math.abs(b.amount)} className="btn primary">
        Record payment
      </button>
    </form>
  )
}

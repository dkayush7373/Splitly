import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { type Entry, type Balance, type Group, money, groupSummary } from './data'
import Ring from './Ring'
import { Avatar, BalanceList } from './ui'

export function Explorer({
  items,
  settle,
  currency = 'USD',
}: {
  items: Balance[]
  settle: (b: Balance) => void
  currency?: string
}) {
  const [preview, toggle] = useState(false)
  const [paid, select] = useState<number[]>([])
  const remaining = preview ? items.filter((_, i) => !paid.includes(i)) : items
  const owed = remaining.reduce((n, b) => n + Math.max(b.amount, 0), 0)
  const owe = remaining.reduce((n, b) => n + Math.max(-b.amount, 0), 0)
  return (
    <>
      <div className="explorer">
        <Ring owed={owed} owe={owe} large currency={currency} />
        <b>{money(owed - owe, currency)}</b>
      </div>
      <p className="dragHint">Drag to rotate. Double-click to reset.</p>
      <div className="row legend">
        <span>You're owed {money(owed, currency)}</span>
        <span>You owe {money(owe, currency)}</span>
      </div>
      <div className="toggle previewMode">
        <button aria-pressed={!preview} onClick={() => toggle(false)}>
          Balances
        </button>
        <button aria-pressed={preview} onClick={() => toggle(true)}>
          Preview repayments
        </button>
      </div>
      {preview ? (
        <>
          <p>Check off repayments to see your projected balance. This won’t change your records.</p>
          {items.map((b, i) => (
            <div key={i} className="list-row">
              <button
                className="check"
                aria-pressed={paid.includes(i)}
                onClick={() =>
                  select(paid.includes(i) ? paid.filter((k) => k !== i) : [...paid, i])
                }
              >
                <span>{paid.includes(i) && <Check size={14} />}</span>
                <Avatar person={b.person} />
                <div>
                  {b.amount > 0 ? b.person.name + ' pays you' : 'You pay ' + b.person.name}
                  <small>{b.group.name}</small>
                </div>
                <b>{money(Math.abs(b.amount), currency)}</b>
              </button>
            </div>
          ))}
          {!items.length && <p>You’re all settled up.</p>}
        </>
      ) : (
        <BalanceList items={items} onSelect={settle} currency={currency} />
      )}
    </>
  )
}

export function GroupSummary({
  group,
  entries,
  name,
  currency = 'USD',
}: {
  group: Group
  entries: Entry[]
  name: string
  currency?: string
}) {
  const text = groupSummary(group, entries, name, currency)
  const [copied, setCopied] = useState(false)
  const [failed, setFailed] = useState(false)
  return (
    <>
      <p>Copy this summary to share everyone’s totals and remaining payments.</p>
      <div className="summary">{text}</div>
      <button
        className="btn primary"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text)
            setCopied(true)
          } catch {
            setFailed(true)
          }
        }}
      >
        {copied ? <Check size={18} /> : <Copy size={18} />}
        {copied ? 'Copied' : 'Copy summary'}
      </button>
      {failed && <p>Clipboard unavailable. Select the summary above to copy it.</p>}
    </>
  )
}

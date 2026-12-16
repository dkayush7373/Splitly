import { useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import {
  LayoutGrid,
  Users,
  Activity,
  ChartNoAxesCombined,
  Bell,
  ChevronDown,
  ChevronRight,
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowRightLeft,
  Plus,
  Eye,
  EyeOff,
  Maximize2,
  Search,
  Download,
  Pencil,
  UserRoundPlus,
  Check,
  Settings2,
  Trash2,
  Dices,
  Upload,
} from 'lucide-react'
import '@fontsource-variable/inter/index.css'
import '@fontsource-variable/manrope/index.css'
import './styles.css'
import {
  balances,
  seed,
  self,
  blank,
  personal,
  me,
  money,
  currencySymbol,
  currencies,
  formatDate,
  cents,
  dateKey,
  spending,
  categories,
  type Account,
  type Entry,
  type Group,
  type Balance,
} from './data'
import Ring from './Ring'
import Chart from './Chart'
import { Explorer, GroupSummary } from './Explorer'
import { Avatar, Faces, Category, Ledger, BalanceList, Modal } from './ui'
import { GroupForm, ExpenseForm, Payment } from './Forms'
import { cartoonPresets, randomCartoonAvatar, resizeAvatarFile } from './avatars'

const key = 'splitly-1'
const pages = ['Dashboard', 'Groups', 'Activity', 'Insights']
const icons = [LayoutGrid, Users, Activity, ChartNoAxesCombined]
const sum = (list: number[]) => list.reduce((s, n) => s + n, 0)
const load = (): Account => {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null') || seed()
  } catch {
    return seed()
  }
}
const totalOf = (items: Balance[]) => sum(items.map((b) => b.amount))
function Budget({ data, onEdit }: { data: Account; onEdit: () => void }) {
  const currency = data.currency || 'USD'
  const month = data.entries.filter((e) => e.date.startsWith(dateKey().slice(0, 7)))
  const total = sum(month.map(spending))
  const categoriesSorted = categories
    .map((name) => ({ name, amount: sum(month.filter((e) => e.category === name).map(spending)) }))
    .sort((a, b) => b.amount - a.amount)
  return (
    <section className="panel budget">
      <div className="row">
        <h2>{new Date().toLocaleString('en-US', { month: 'long' })} budget</h2>
        <button className="link" onClick={onEdit}>
          {data.budget ? 'Edit' : 'Set budget'} <Pencil size={15} />
        </button>
      </div>
      <h1>
        {money(total, currency)}{' '}
        <small>spent {data.budget ? 'of ' + money(data.budget, currency) : 'this month'}</small>
      </h1>
      {!!data.budget && (
        <>
          <div className="meter">
            <i style={{ width: Math.min(100, (total / data.budget) * 100) + '%' }} />
          </div>
          <p>
            {money(Math.abs(data.budget - total), currency)}{' '}
            {total > data.budget ? 'over budget' : 'left to spend'}
          </p>
        </>
      )}
      <h2>Spending by category</h2>
      {categoriesSorted.map((c) => (
        <div key={c.name} className="list-row">
          <Category name={c.name} />
          <div>{c.name}</div>
          <small>{total ? Math.round((c.amount / total) * 100) : 0}%</small>
          {money(c.amount, currency)}
        </div>
      ))}
    </section>
  )
}
function download(entries: Entry[], groups: Group[], currency = 'USD') {
  const fields = [
    ['Date', 'Name', 'Category', 'Group', 'Payer', `Total (${currency})`, `My spending (${currency})`],
    ...entries.map((e) => {
      const g = groups.find((g) => g.id === e.group)!
      return [
        e.date,
        e.name,
        e.category,
        g.name,
        g.members.find((p) => p.id === e.payer)!.name,
        (e.total / 100).toFixed(2),
        (spending(e) / 100).toFixed(2),
      ]
    }),
  ]
  const csv = fields
    .map((row) =>
      row
        .map((s) => '"' + (/^[=+@\-\t\r]/.test(s) ? "'" : '') + s.replaceAll('"', '""') + '"')
        .join(','),
    )
    .join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  a.download = 'splitly-' + dateKey() + '.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}

function App() {
  const [data, setData] = useState(load),
    [page, setPage] = useState(0),
    [modal, show] = useState(''),
    [message, notify] = useState('')
  const [selected, select] = useState(''),
    [hidden, hide] = useState(false),
    [record, edit] = useState<Entry>(),
    [payment, pay] = useState<Balance>()
  const [search, query] = useState(''),
    [filter, choose] = useState(''),
    [storageError, setError] = useState(false),
    [avatarDraft, setAvatarDraft] = useState<string | undefined>(undefined),
    [avatarError, setAvatarError] = useState('')
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(data))
    } catch {
      setError(true)
    }
  }, [data])
  useEffect(() => {
    if (!message) return
    const id = setTimeout(() => notify(''), 2600)
    return () => clearTimeout(id)
  }, [message])
  const owner = { ...self, name: data.name, avatar: data.avatar }
  const groups = data.groups.map((g) => ({
      ...g,
      members: g.members.map((m) => (m.id === me ? { ...m, avatar: data.avatar } : m)),
    })),
    all = [...groups, { ...personal, members: [owner] }]
  const entries = [...data.entries].sort((a, b) => b.date.localeCompare(a.date))
  const active = groups.find((g) => g.id === selected)
  const debts = groups.flatMap((g) => balances(g, entries)).filter((b) => b.amount)
  const visible = debts.filter((b) => !active || b.group === active)
  const owed = totalOf(debts.filter((b) => b.amount > 0)),
    owe = owed - totalOf(debts),
    net = owed - owe
  const currency = data.currency || 'USD'
  const sym = currencySymbol(currency)
  const display = (n: number) => (hidden ? '•••••' : money(n, currency))
  const filtered = entries.filter(
    (e) =>
      (!filter || e.group === filter) &&
      (!active || e.group === active.id) &&
      [e.name, e.category, all.find((g) => g.id === e.group)?.name]
        .join(' ')
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  )
  const unread = data.entries[0]?.id && data.entries[0].id !== data.read
  function go(i: number, id = '') {
    select(id)
    setPage(i)
    query('')
    choose('')
    show('')
    window.scrollTo(0, 0)
  }
  function commit(patch: Partial<Account>, msg: string) {
    setData({ ...data, ...patch })
    show('')
    notify(msg)
  }
  function open(e?: Entry) {
    edit(e)
    show(e?.payment ? 'Payment details' : e ? 'Edit expense' : 'Add expense')
  }
  function save(e: Entry) {
    const editing = data.entries.some((x) => x.id === e.id)
    commit(
      {
        entries: editing ? data.entries.map((x) => (x.id === e.id ? e : x)) : [e, ...data.entries],
      },
      editing ? 'Changes saved' : e.payment ? 'Payment recorded' : 'Expense added',
    )
    if (!editing) {
      query('')
      choose('')
    }
    if (active && active.id !== e.group) go(2)
  }
  function settle(b: Balance) {
    pay(b)
    show('Record payment')
  }
  const groupButton = (
    <button className="btn secondary" onClick={() => show('New group')}>
      <UserRoundPlus size={18} />
      New group
    </button>
  )
  const expenseButton = (
    <button className="btn primary" onClick={() => open()}>
      <Plus size={20} />
      Add expense
    </button>
  )
  const openSettings = () => {
    setAvatarDraft(data.avatar)
    setAvatarError('')
    show('Settings')
  }
  const settings = (
    <button className="btn secondary" onClick={openSettings}>
      <Settings2 size={18} />
      Settings
    </button>
  )
  const groupCards = (
    <div className="cards">
      {(page === 0 ? groups.slice(0, 3) : groups).map((g) => {
        const amount = totalOf(debts.filter((b) => b.group === g))
        return (
          <button key={g.id} className={'group art' + g.art} onClick={() => go(1, g.id)}>
            <img src={'/group' + g.art + '.webp'} alt="" />
            <b>{g.name}</b>
            <Faces group={g} />
            <div className="status">
              {amount === 0 ? 'Net balance' : amount > 0 ? 'You’re owed' : 'You owe'}
            </div>
            <strong className={amount > 0 ? 'positive' : amount < 0 ? 'negative' : ''}>
              {money(Math.abs(amount), currency)}
            </strong>
          </button>
        )
      })}
      {!groups.length && (
        <button className="panel empty" onClick={() => show('New group')}>
          + Create your first group
        </button>
      )}
    </div>
  )
  const ledger = (
    <Ledger
      entries={page === 0 ? entries.slice(0, 5) : filtered}
      groups={all}
      open={open}
      currency={currency}
    />
  )
  const chart = <Chart entries={entries} currency={currency} />
  const balancePanel = (
    <section className="hero">
      <Ring owed={owed} owe={owe} hidden={hidden} currency={currency} />
      <button
        className="expand"
        aria-label="Explore 3D balance"
        onClick={() => show('Balance explorer')}
      >
        <Maximize2 size={16} />
      </button>
      <div className="hero-copy">
        <div className="hero-label">
          Total balance
          <button
            aria-label={hidden ? 'Show balance' : 'Hide balance'}
            onClick={() => hide(!hidden)}
          >
            {hidden ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        <div className="total" style={{ '--length': display(net).length } as React.CSSProperties}>
          {display(net)}
        </div>
        <div
          className="split"
          style={
            {
              '--digits': Math.max(display(owed).length, display(owe).length),
            } as React.CSSProperties
          }
        >
          <div>
            <span>
              <ArrowDownLeft />
              You’re owed
            </span>
            <strong>{display(owed)}</strong>
          </div>
          <div>
            <span>
              <ArrowUpRight />
              You owe
            </span>
            <strong>{display(owe)}</strong>
          </div>
        </div>
        <div className="actions">
          <button className="btn" onClick={() => show('Settle up')}>
            <ArrowRightLeft size={17} />
            Settle up
          </button>
          <button className="link" onClick={() => show('Balances')}>
            View details
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </section>
  )
  const hour = new Date().getHours()
  return (
    <>
      <header>
        <div className="wrap top">
          <button className="logo" onClick={() => go(0)}>
            <img src="/mark.svg" alt="" />
            Splitly
          </button>
          <nav>
            {pages.map((label, i) => {
              const Icon = icons[i]
              return (
                <button
                  key={label}
                  aria-current={page === i ? 'page' : undefined}
                  onClick={() => go(i)}
                >
                  <Icon size={18} />
                  {label}
                </button>
              )
            })}
          </nav>
          <div className="profile">
            <button
              className="bell"
              aria-label="Notifications"
              onClick={() => {
                show('Notifications')
                setData({ ...data, read: data.entries[0]?.id || '' })
              }}
            >
              <Bell size={21} />
              {unread && <i />}
            </button>
            <button
              className="owner"
              aria-label="Profile and settings"
              onClick={openSettings}
            >
              <Avatar person={owner} />
              <ChevronDown size={16} />
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        {storageError && (
          <p role="alert">Storage is unavailable. Changes will only last until you reload.</p>
        )}
        {active && (
          <button className="link back" onClick={() => go(1)}>
            <ArrowLeft size={16} />
            All groups
          </button>
        )}
        <div className="row heading">
          {page === 0 ? (
            <h1>
              Good {hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'}, {data.name}
              <svg viewBox="0 0 30 30" width="30">
                <path
                  d="M3 14L6 3M12 18L22 8M17 26L28 24"
                  stroke="#ff5a1b"
                  strokeWidth="3.6"
                  strokeLinecap="round"
                />
              </svg>
            </h1>
          ) : (
            <h1>{active?.name || pages[page]}</h1>
          )}
          <div className="actions">
            {page === 3 ? (
              settings
            ) : page === 2 ? (
              <button className="btn secondary" onClick={() => download(filtered, all, currency)}>
                <Download size={17} />
                Export CSV
              </button>
            ) : active ? (
              <button className="btn secondary" onClick={() => show('Edit group')}>
                <Pencil size={16} />
                Edit group
              </button>
            ) : (
              groupButton
            )}
            {expenseButton}
          </div>
        </div>
        {page === 0 && (
          <>
            <div className="overview">
              {balancePanel}
              {chart}
            </div>
            <div className="row section-head">
              <h2>Your groups</h2>
              <button className="link" onClick={() => go(1)}>
                View all
                <ArrowRight size={17} />
              </button>
            </div>
            {groupCards}
            <div className="row section-head">
              <h2>Recent activity</h2>
              <button className="link" onClick={() => go(2)}>
                View all
                <ArrowRight size={17} />
              </button>
            </div>
            {ledger}
          </>
        )}
        {page === 1 && !active && groupCards}
        {page === 1 && active && (
          <>
            <div className="overview details">
              <div className={'group art' + active.art}>
                <img src={'/group' + active.art + '.webp'} alt="" />
                <b>{active.members.length} members</b>
                <Faces group={active} />
                <div className="status">Net balance</div>
                <strong>{money(totalOf(visible), currency)}</strong>
                <button className="btn summaryBtn" onClick={() => show('Group summary')}>
                  Group summary <ArrowUpRight size={16} />
                </button>
              </div>
              <section className="panel budget">
                <div className="row">
                  <h2>Your balances</h2>
                  <button className="link" onClick={() => show('Settle up')}>
                    Settle up <ArrowRight size={16} />
                  </button>
                </div>
                <BalanceList items={visible} onSelect={settle} currency={currency} />
              </section>
            </div>
            <div className="section-head">
              <h2>Group activity</h2>
            </div>
            {ledger}
          </>
        )}
        {page === 2 && (
          <>
            <div className="inline filters">
              <label>
                <Search size={18} />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => query(e.target.value)}
                  placeholder="Search activity"
                />
              </label>
              <select
                aria-label="Filter by group"
                value={filter}
                onChange={(e) => choose(e.target.value)}
              >
                <option value="">All groups</option>
                {all.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
            {ledger}
          </>
        )}
        {page === 3 && (
          <div className="overview insights">
            <Budget data={data} onEdit={openSettings} />
            {chart}
          </div>
        )}
      </main>
      {modal && (
        <Modal key={modal} title={modal} close={() => show('')}>
          {(modal === 'Add expense' || modal === 'Edit expense') && (
            <ExpenseForm
              groups={all}
              initial={selected}
              entry={record}
              currency={currency}
              save={save}
              remove={() => show('Delete transaction?')}
            />
          )}
          {(modal === 'New group' || modal === 'Edit group') && (
            <GroupForm
              group={active}
              avatar={data.avatar}
              save={(g) => {
                commit(
                  { groups: active ? groups.map((v) => (v.id === g.id ? g : v)) : [g, ...groups] },
                  active ? 'Group updated' : 'Group created',
                )
                if (!active) go(1, g.id)
              }}
            />
          )}
          {modal === 'Balance explorer' && (
            <Explorer items={visible} settle={settle} currency={currency} />
          )}
          {modal === 'Group summary' && active && (
            <GroupSummary group={active} entries={entries} name={data.name} currency={currency} />
          )}
          {['Balances', 'Settle up'].includes(modal) && (
            <>
              <p>Select a person to record a payment.</p>
              <BalanceList items={visible} onSelect={settle} currency={currency} />
            </>
          )}
          {modal === 'Record payment' && payment && (
            <Payment item={payment} currency={currency} save={save} />
          )}
          {modal === 'Payment details' && record && (
            <>
              <p>
                {record.name} {money(record.total, currency)} · {formatDate(record.date, true)}
              </p>
              <button className="btn negative" onClick={() => show('Delete transaction?')}>
                <Trash2 size={16} />
                Delete payment
              </button>
            </>
          )}
          {modal === 'Delete transaction?' && record && (
            <>
              <p>
                Remove {record.name} ({money(record.total, currency)}) and update balances?
              </p>
              <button
                className="btn danger"
                onClick={() =>
                  commit(
                    { entries: data.entries.filter((e) => e.id !== record.id) },
                    'Transaction deleted',
                  )
                }
              >
                Delete transaction
              </button>
            </>
          )}
          {modal === 'Notifications' && (
            <>
              <p>Recent updates across your groups</p>
              {entries.slice(0, 6).map((e) => (
                <button className="list-row" key={e.id} onClick={() => open(e)}>
                  <Category name={e.category} />
                  <div>
                    {e.name}
                    <small>
                      {all.find((g) => g.id === e.group)?.name} · {formatDate(e.date)}
                    </small>
                  </div>
                  {money(e.total, currency)}
                </button>
              ))}
              {!entries.length && <p>You're all caught up.</p>}
            </>
          )}
          {modal === 'Settings' && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const f = new FormData(e.currentTarget)
                commit(
                  {
                    name: String(f.get('name')).trim() || data.name,
                    budget: cents(String(f.get('budget'))),
                    currency: String(f.get('currency') || currency),
                    avatar: avatarDraft,
                  },
                  'Settings saved',
                )
              }}
            >
              <div className="avatar-picker">
                <div className="avatar-preview">
                  <Avatar person={{ ...self, name: data.name, avatar: avatarDraft }} />
                  <div className="avatar-actions">
                    <button
                      type="button"
                      className="btn secondary"
                      onClick={() => {
                        setAvatarDraft(randomCartoonAvatar())
                        setAvatarError('')
                      }}
                    >
                      <Dices size={16} />
                      Random cartoon
                    </button>
                    <label className="btn secondary upload-btn">
                      <Upload size={16} />
                      Upload image
                      <input
                        type="file"
                        accept="image/*"
                        hidden
                        onChange={async (e) => {
                          const file = e.target.files?.[0]
                          e.target.value = ''
                          if (!file) return
                          try {
                            setAvatarDraft(await resizeAvatarFile(file))
                            setAvatarError('')
                          } catch {
                            setAvatarError('Could not load that image. Try another file.')
                          }
                        }}
                      />
                    </label>
                    {avatarDraft && (
                      <button
                        type="button"
                        className="link"
                        onClick={() => {
                          setAvatarDraft(undefined)
                          setAvatarError('')
                        }}
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>
                <div className="avatar-presets" role="group" aria-label="Cartoon avatars">
                  {cartoonPresets.map((uri, i) => (
                    <button
                      key={i}
                      type="button"
                      aria-label={'Cartoon avatar ' + (i + 1)}
                      aria-pressed={avatarDraft === uri}
                      onClick={() => {
                        setAvatarDraft(uri)
                        setAvatarError('')
                      }}
                    >
                      <img src={uri} alt="" />
                    </button>
                  ))}
                </div>
                {avatarError && <div role="alert">{avatarError}</div>}
              </div>
              <label>
                First name
                <input name="name" maxLength={20} defaultValue={data.name} required />
              </label>
              <label>
                Currency
                <select name="currency" defaultValue={currency}>
                  {currencies.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} ({currencySymbol(c.code)}) — {c.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Monthly budget ({sym})
                <input
                  name="budget"
                  type="number"
                  min="0"
                  step=".01"
                  max="9999999"
                  defaultValue={data.budget / 100 || ''}
                  placeholder="No budget set"
                />
              </label>
              <p>Amounts are in {currency}. Your data is stored only in this browser.</p>
              <button className="btn primary">Save settings</button>
              <button type="button" className="btn" onClick={() => show('Restore demo?')}>
                Restore sample data
              </button>
              <button
                type="button"
                className="link negative"
                onClick={() => show('Clear all data?')}
              >
                Clear groups and transactions
              </button>
            </form>
          )}
          {['Restore demo?', 'Clear all data?'].includes(modal) && (
            <>
              <p>
                All groups and transactions in this browser will be{' '}
                {modal === 'Restore demo?' ? 'replaced by the sample data' : 'deleted'}. This cannot
                be undone.
              </p>
              <button
                className="btn danger"
                onClick={() => {
                  commit(
                    modal === 'Restore demo?'
                      ? { ...seed(), currency: data.currency, avatar: data.avatar }
                      : {
                          ...blank,
                          name: data.name,
                          budget: data.budget,
                          currency: data.currency,
                          avatar: data.avatar,
                        },
                    'Data updated',
                  )
                  go(0)
                }}
              >
                {modal === 'Restore demo?' ? 'Restore demo' : 'Clear all data'}
              </button>
            </>
          )}
        </Modal>
      )}
      {message && (
        <div className="toast" role="status">
          <Check size={16} />
          {message}
        </div>
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)

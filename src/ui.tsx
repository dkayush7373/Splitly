import { useEffect, useRef, type ReactNode } from 'react'
import {
  X,
  ShoppingBag,
  House,
  Ellipsis,
  Ticket,
  Plane,
  Car,
  Utensils,
  ArrowRightLeft,
  ChevronRight,
} from 'lucide-react'
import {
  type Person,
  type Entry,
  type Group,
  type Balance,
  me,
  money,
  categories,
  formatDate,
  impact,
} from './data'

const portraits = [
  '/1494790108377-be9c29b29330',
  '/1500648767791-00dcc994a43e',
  '/1504257432389-52343af06ae3',
  '/1506794778202-cad84cf45f1d',
  '/1507003211169-0a1dd7228f2d',
  '/1508214751196-bcfd4ca60f91',
  '/1517841905240-472988babdf9',
  '/1531123897727-8f129e1688ce',
  '/1534528741775-53994a69daeb',
]
export function Avatar({ person: p }: { person: Person }) {
  return p.avatar ? (
    <img className="avatar" src={p.avatar} alt={p.name} />
  ) : p.photo != null ? (
    <img className="avatar" src={'/people' + portraits[p.photo] + '.jpg'} alt={p.name} />
  ) : (
    <span className="avatar" title={p.name}>
      {p.name[0].toUpperCase()}
    </span>
  )
}
export function Faces({ group: g }: { group: Group }) {
  return (
    <div className="faces">
      {g.members.slice(0, 4).map((p) => (
        <Avatar key={p.id} person={p} />
      ))}
      {g.members.length > 4 && <span className="avatar">+{g.members.length - 4}</span>}
    </div>
  )
}
export function Category({ name }: { name: string }) {
  const index = categories.indexOf(name)
  const Icon = [Utensils, Car, House, Plane, ShoppingBag, Ticket, Ellipsis][index] || ArrowRightLeft
  return (
    <span className={'category cat' + index}>
      <Icon size={20} />
    </span>
  )
}
export function Ledger({
  entries,
  groups,
  open,
  currency = 'USD',
}: {
  entries: Entry[]
  groups: Group[]
  open: (e: Entry) => void
  currency?: string
}) {
  return (
    <div className="ledger panel">
      {entries.length === 0 ? (
        <p className="empty">No transactions to show</p>
      ) : (
        entries.map((e) => {
          const g = groups.find((g) => g.id === e.group)!
          const payer = g.members.find((m) => m.id === e.payer)!
          const part = impact(e)
          return (
            <button key={e.id} className="transaction" onClick={() => open(e)}>
              <Category name={e.category} />
              <div className="item-title">
                <b>{e.name}</b>
                <small>{g.name}</small>
              </div>
              <div className="paid">
                <Avatar person={payer} />
                <span>
                  {payer.name} paid {money(e.total, currency)}
                </span>
              </div>
              <span className="date">{formatDate(e.date)}</span>
              <div className="amount">
                {part === 0 ? (
                  <>
                    {money(e.shares[me] || 0, currency)}
                    <small>{e.shares[me] ? 'Your share' : 'No share'}</small>
                  </>
                ) : (
                  <>
                    <b className={part > 0 ? 'positive' : 'negative'}>
                      {part > 0 ? '+' : '−'}
                      {money(Math.abs(part), currency)}
                    </b>
                    <small>
                      {e.payment
                        ? part > 0
                          ? 'You paid'
                          : 'You received'
                        : part > 0
                          ? 'You lent'
                          : 'You borrowed'}
                    </small>
                  </>
                )}
              </div>
              <ChevronRight className="arrow" size={17} />
            </button>
          )
        })
      )}
    </div>
  )
}
export function BalanceList({
  items,
  onSelect,
  currency = 'USD',
}: {
  items: Balance[]
  onSelect: (b: Balance) => void
  currency?: string
}) {
  return (
    <div>
      {items.length === 0 ? (
        <p className="empty">You’re all settled up.</p>
      ) : (
        items.map((b) => (
          <button key={b.group.id + b.person.id} className="list-row" onClick={() => onSelect(b)}>
            <Avatar person={b.person} />
            <div>
              {b.amount > 0 ? b.person.name + ' owes you' : 'You owe ' + b.person.name}
              <small>{b.group.name}</small>
            </div>
            <b className={b.amount > 0 ? 'positive' : 'negative'}>
              {money(Math.abs(b.amount), currency)}
            </b>
            <ChevronRight size={17} />
          </button>
        ))
      )}
    </div>
  )
}
export function Modal({
  title,
  children,
  close,
}: {
  title: string
  children: ReactNode
  close: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = dialog.current!
    node.showModal()
    return () => node.close()
  }, [])
  return (
    <dialog
      aria-label={title}
      ref={dialog}
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close()
      }}
    >
      <div className="modal-body">
        <div className="row modal-head">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X size={21} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

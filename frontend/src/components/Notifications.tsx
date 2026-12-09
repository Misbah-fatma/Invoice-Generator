import { useMemo, useState } from 'react'
import { Bell } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { cn } from '../lib/cn.ts'
import { buildNotices } from '../lib/notices.ts'
import { useStore } from '../lib/store.tsx'

const READ_KEY = 'ig-notices-read'

function loadRead() {
  try {
    const parsed = JSON.parse(localStorage.getItem(READ_KEY) || '[]') as unknown
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === 'string') : []
  } catch {
    return []
  }
}

export function Notifications() {
  const { state } = useStore()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [read, setRead] = useState<string[]>(loadRead)
  const notices = useMemo(() => buildNotices(state), [state])
  const unread = notices.filter((item) => !read.includes(item.id)).length

  function save(next: string[]) {
    setRead(next)
    localStorage.setItem(READ_KEY, JSON.stringify(next))
  }

  function openNotice(id: string, to: string) {
    if (!read.includes(id)) save([...read, id])
    setOpen(false)
    navigate(to)
  }

  return (
    <div className="relative">
      <button
        type="button"
        className="relative inline-flex size-10 items-center justify-center rounded-full border border-emerald-900/10 bg-white text-brand-950 shadow-sm transition hover:bg-brand-50 dark:border-white/10 dark:bg-white/5 dark:text-emerald-100"
        aria-label={unread ? `${unread} unread notifications` : 'Notifications'}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <Bell size={18} />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 grid min-w-5 place-items-center rounded-full bg-brand-500 px-1 text-[10px] font-semibold text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
      {open && (
        <>
          <button type="button" className="fixed inset-0 z-30 cursor-default" aria-label="Close notifications" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-40 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-emerald-950/10 bg-white shadow-2xl dark:border-white/10 dark:bg-[#10281f]">
            <div className="flex items-center justify-between border-b border-emerald-950/10 px-4 py-3 dark:border-white/10">
              <div>
                <div className="text-sm font-semibold text-gray-900 dark:text-white">Notifications</div>
                <div className="text-xs text-gray-500 dark:text-emerald-100/60">
                  {unread ? `${unread} unread` : 'You are up to date'}
                </div>
              </div>
              {unread > 0 && (
                <button
                  type="button"
                  className="text-xs font-medium text-brand-600"
                  onClick={() => save(notices.map((item) => item.id))}
                >
                  Mark all read
                </button>
              )}
            </div>
            <div className="max-h-[380px] overflow-y-auto p-2">
              {notices.length === 0 && <p className="px-3 py-8 text-center text-sm text-gray-500">No notifications yet.</p>}
              {notices.map((item) => {
                const seen = read.includes(item.id)
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={cn(
                      'flex w-full gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-[#f3f7f4] dark:hover:bg-white/5',
                      !seen && 'bg-brand-50/70 dark:bg-white/5',
                    )}
                    onClick={() => openNotice(item.id, item.to)}
                  >
                    <span
                      className={cn(
                        'mt-1 size-2 shrink-0 rounded-full',
                        item.tone === 'amber' && 'bg-amber-500',
                        item.tone === 'green' && 'bg-brand-500',
                        item.tone === 'slate' && 'bg-gray-400',
                        seen && 'opacity-30',
                      )}
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-gray-900 dark:text-white">{item.title}</span>
                      <span className="mt-0.5 block text-xs text-gray-500 dark:text-emerald-100/60">{item.body}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

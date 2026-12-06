import clsx from 'clsx'
import { cellLabel, cellsAt, columnTitle } from '@/server/domain/schedule'
import type { ID, Person, Schedule } from '@/server/domain/types'

/** Grade da escala (linhas × datas), no formato da planilha da igreja. Somente leitura. */
export function ScheduleTable({ schedule, people, highlight }: { schedule: Schedule; people: Map<ID, Person>; highlight?: ID }) {
  return (
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-subhead">
        <thead>
          <tr>
            <th className="sticky left-0 z-10 bg-surface px-3 py-2.5 text-left text-footnote font-semibold text-fg-2">Função</th>
            {schedule.columns.map((c) => (
              <th key={c.id} className="px-3 py-2.5 text-left font-semibold tabular">
                {columnTitle(c)}
                {c.note && <span className="ml-1.5 rounded-full bg-accent-soft px-2 py-0.5 text-caption font-medium text-on-accent-soft">{c.note}</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {schedule.rows.map((r) => (
            <tr key={r.id} className="border-t border-sep">
              <th scope="row" className="sticky left-0 z-10 bg-surface px-3 py-2 text-left font-medium">
                <span className="flex items-center gap-2">
                  <span className="h-5 w-1.5 shrink-0 rounded-full" style={{ background: r.color ?? 'var(--accent)' }} aria-hidden />
                  {r.label}
                </span>
              </th>
              {schedule.columns.map((c) => {
                const cells = cellsAt(schedule, r.id, c.id)
                return (
                  <td key={c.id} className="px-3 py-2 align-top">
                    {cells.length === 0 ? (
                      <span className="text-fg-3">—</span>
                    ) : (
                      cells.map((cell, i) => (
                        <div
                          key={i}
                          className={clsx(
                            cell.personId && cell.personId === highlight && 'font-semibold text-accent',
                            r.kind === 'text' && 'text-fg-2',
                          )}
                        >
                          {cellLabel(cell, people)}
                        </div>
                      ))
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

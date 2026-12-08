import { useEffect, useMemo, useState } from 'react'
import { api } from './api'
import type { CalendarDay, Outfit } from './api'
import { colorSwatch } from './color'

type Props = { token: string; outfits: Outfit[]; onGoOutfits: () => void }
const monthLabel = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' })
const dateLabel = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
const weekdayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function dateKey(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function CalendarTab({ token, outfits, onGoOutfits }: Props) {
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const [selectedDate, setSelectedDate] = useState(() => dateKey(new Date()))
  const [days, setDays] = useState<Record<string, CalendarDay>>({})
  const [selectedOutfitId, setSelectedOutfitId] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const dates = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1)
    const mondayOffset = (first.getDay() + 6) % 7
    const start = new Date(first.getFullYear(), first.getMonth(), 1 - mondayOffset)
    return Array.from({ length: 42 }, (_, index) =>
      new Date(start.getFullYear(), start.getMonth(), start.getDate() + index),
    )
  }, [month])
  const startDate = dateKey(dates[0])
  const endDate = dateKey(dates[dates.length - 1])
  const selectedDay = days[selectedDate]
  const monthPlans = Object.values(days).filter((day) => day.calendar_date.startsWith(
    `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`,
  )).length

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    api.calendar(token, startDate, endDate)
      .then((items) => {
        if (active) {
          const nextDays = Object.fromEntries(items.map((item) => [item.calendar_date, item]))
          setDays(nextDays)
          setSelectedOutfitId(nextDays[selectedDate]?.outfit.id || '')
        }
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : 'Could not load your calendar.')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [token, startDate, endDate])

  function moveMonth(amount: number) {
    const nextMonth = new Date(month.getFullYear(), month.getMonth() + amount, 1)
    setMonth(nextMonth)
    selectDate(dateKey(nextMonth))
  }

  function showToday() {
    const today = new Date()
    setMonth(new Date(today.getFullYear(), today.getMonth(), 1))
    selectDate(dateKey(today))
  }

  function selectDate(key: string) {
    setSelectedDate(key)
    setSelectedOutfitId(days[key]?.outfit.id || '')
    const date = new Date(`${key}T12:00:00`)
    if (date.getMonth() !== month.getMonth() || date.getFullYear() !== month.getFullYear()) {
      setMonth(new Date(date.getFullYear(), date.getMonth(), 1))
    }
    setNotice(''); setError('')
  }

  async function planOutfit() {
    if (!selectedOutfitId) return
    setSaving(true); setError(''); setNotice('')
    try {
      const planned = await api.assignCalendarDay(token, selectedDate, selectedOutfitId)
      setDays((current) => ({ ...current, [selectedDate]: planned }))
      setNotice('Outfit planned for this day.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not plan this outfit.')
    } finally { setSaving(false) }
  }

  async function clearDay() {
    setSaving(true); setError(''); setNotice('')
    try {
      await api.removeCalendarDay(token, selectedDate)
      setDays((current) => {
        const next = { ...current }
        delete next[selectedDate]
        return next
      })
      setSelectedOutfitId('')
      setNotice('Plan cleared for this day.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not clear this plan.')
    } finally { setSaving(false) }
  }

  return <>
    <section className="page-heading calendar-heading">
      <div><span className="eyebrow">A LITTLE AHEAD</span><h1>Your calendar<span className="heading-period">.</span></h1><p>Give a saved look a day to look forward to.</p></div>
      <div className="heading-note"><span>{String(monthPlans).padStart(2, '0')} PLANNED</span><strong>PLAN<br />YOUR LOOKS</strong></div>
    </section>
    <div className="calendar-layout">
      <section className="calendar-board panel">
        <header className="calendar-toolbar">
          <div><span className="eyebrow">YOUR MONTH</span><h2>{monthLabel.format(month)}</h2></div>
          <div className="calendar-controls"><button className="calendar-arrow" onClick={() => moveMonth(-1)} aria-label="Previous month">←</button><button className="calendar-today" onClick={showToday}>Today</button><button className="calendar-arrow" onClick={() => moveMonth(1)} aria-label="Next month">→</button></div>
        </header>
        <div className="calendar-weekdays" aria-hidden="true">{weekdayLabels.map((day) => <span key={day}>{day}</span>)}</div>
        <div className="calendar-grid" aria-busy={loading}>
          {dates.map((date) => {
            const key = dateKey(date)
            const plan = days[key]
            const isToday = key === dateKey(new Date())
            const outsideMonth = date.getMonth() !== month.getMonth()
            return <button key={key} className={`calendar-cell ${outsideMonth ? 'outside-month' : ''} ${key === selectedDate ? 'selected-day' : ''} ${isToday ? 'today' : ''} ${plan ? 'has-plan' : ''}`} onClick={() => selectDate(key)} aria-label={`${dateLabel.format(date)}${plan ? `, ${plan.outfit.name}` : ', no outfit planned'}`} aria-pressed={key === selectedDate}>
              <span className="calendar-date-number">{date.getDate()}</span>
              {plan && <span className="calendar-plan-preview">{plan.outfit.image_url ? <img src={plan.outfit.image_url} alt="" loading="lazy" /> : <span className="calendar-plan-swatches"><i style={{ background: colorSwatch(plan.outfit.shirt.color) }} /><i style={{ background: colorSwatch(plan.outfit.pants.color) }} /></span>}<span>{plan.outfit.name}</span></span>}
            </button>
          })}
        </div>
        {loading && <div className="calendar-loading">Gathering your planned looks…</div>}
      </section>

      <aside className="calendar-planner panel">
        <span className="eyebrow">PLAN A LOOK</span>
        <h2>{dateLabel.format(new Date(`${selectedDate}T12:00:00`))}</h2>
        {selectedDay ? <div className="calendar-current-plan">
          {selectedDay.outfit.image_url ? <img src={selectedDay.outfit.image_url} alt={`${selectedDay.outfit.name} preview`} /> : <div className="calendar-fallback-swatches"><i style={{ background: colorSwatch(selectedDay.outfit.shirt.color) }} /><span>＋</span><i style={{ background: colorSwatch(selectedDay.outfit.pants.color) }} /></div>}
          <strong>{selectedDay.outfit.name}</strong>
          <small>{selectedDay.outfit.shirt.color || 'Top'} · {selectedDay.outfit.pants.color || 'Pants'}</small>
        </div> : <p className="calendar-helper">Choose a saved outfit to set the tone for this day.</p>}
        {outfits.length ? <label className="calendar-select-label">SAVED OUTFIT<select value={selectedOutfitId} onChange={(event) => setSelectedOutfitId(event.target.value)}><option value="">Choose an outfit</option>{outfits.map((outfit) => <option key={outfit.id} value={outfit.id}>{outfit.name}</option>)}</select></label> : <div className="calendar-empty-outfits"><p>Save an outfit first, then you can plan it here.</p><button className="button light full" onClick={onGoOutfits}>View saved outfits <span>↗</span></button></div>}
        {error && <p className="alert error calendar-form-error">{error}</p>}
        {notice && <p className="alert success calendar-form-error">{notice}</p>}
        {outfits.length > 0 && <div className="calendar-plan-actions"><button className="button dark full" onClick={() => void planOutfit()} disabled={!selectedOutfitId || saving}>{saving ? 'Planning…' : selectedDay ? 'Update this day' : 'Plan this day'} <span>↗</span></button>{selectedDay && <button className="calendar-clear" onClick={() => void clearDay()} disabled={saving}>Clear this day</button>}</div>}
      </aside>
    </div>
  </>
}

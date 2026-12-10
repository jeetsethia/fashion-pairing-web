import { useCallback, useEffect, useState } from 'react'
import { api } from './api'
import type { Outfit } from './api'
import { colorSwatch } from './color'

type Props = { token: string; onGoOutfits: () => void }

function localDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function OOTDTab({ token, onGoOutfits }: Props) {
  const [date] = useState(() => localDateKey(new Date()))
  const [outfit, setOutfit] = useState<Outfit | null>(null)
  const [excludedId, setExcludedId] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadRecommendation = useCallback(async (exclude = '') => {
    setLoading(true); setError(''); setNotice('')
    try {
      const result = await api.recommendOOTD(token, date, exclude || undefined)
      setOutfit(result.outfit)
      setExcludedId(exclude)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not find today’s outfit.')
    } finally { setLoading(false) }
  }, [date, token])

  useEffect(() => { void loadRecommendation() }, [loadRecommendation])

  async function markWorn() {
    if (!outfit) return
    setSaving(true); setError(''); setNotice('')
    try {
      await api.markOOTDWorn(token, outfit.id, date)
      await loadRecommendation(outfit.id)
      setNotice('Lovely choice. We’ll give this look a rest in your next rotation.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not record this outfit.')
    } finally { setSaving(false) }
  }

  function skip() { if (outfit) void loadRecommendation(outfit.id) }

  return <>
    <section className="page-heading ootd-heading">
      <div><span className="eyebrow">A LOOK FOR TODAY</span><h1>Outfit of the day<span className="heading-period">.</span></h1><p>A little inspiration from the pieces you’ve saved.</p></div>
      <div className="heading-note"><span>{new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date(`${date}T12:00:00`)).toUpperCase()}</span><strong>Wear what<br />feels like you</strong></div>
    </section>
    {error && <p className="alert error">{error}</p>}
    {notice && <p className="alert success">{notice}</p>}
    {loading ? <div className="empty-state ootd-loading"><span className="loader" /> Finding a look for you…</div> : outfit ? <article className="ootd-card panel">
      <div className="ootd-visual">{outfit.image_url ? <img src={outfit.image_url} alt={`${outfit.name} outfit preview`} /> : <div className="ootd-swatches"><i className="ootd-shirt" style={{ background: colorSwatch(outfit.shirt.color) }} /><span>＋</span><i className="ootd-pants" style={{ background: colorSwatch(outfit.pants.color) }} /></div>}<span className="ootd-stamp">TODAY’S PICK</span></div>
      <div className="ootd-copy"><span className="eyebrow">FROM YOUR PERSONAL ARCHIVE</span><h2>{outfit.name}</h2><p className="ootd-pieces">{outfit.shirt.color || 'Top'} top <span>·</span> {outfit.pants.color || 'Pants'} pants</p><p className="ootd-description">A familiar favorite, brought back into rotation just for today.</p><div className="ootd-actions"><button className="button primary" onClick={() => void markWorn()} disabled={saving}>{saving ? 'Saving…' : 'I wore this'} <span>✓</span></button><button className="button light" onClick={skip} disabled={saving}>Show me another <span>↻</span></button></div></div>
    </article> : <section className="empty-state large ootd-empty"><span className="empty-mark">✳</span><strong>{excludedId ? 'That’s the full rotation for today.' : 'Your next favorite is waiting.'}</strong><p>{excludedId ? 'You’ve seen every saved look available for today. Save more outfits to grow your rotation.' : 'Save a few outfits and we’ll suggest one that is not already planned for today.'}</p><button className="button dark" onClick={onGoOutfits}>View saved outfits <span>↗</span></button></section>}
    {!loading && outfit && <button className="ootd-refresh" onClick={() => void loadRecommendation()}>Start over with today’s suggestions</button>}
  </>
}

import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { api } from './api'
import type { Garment, GarmentType, Outfit, PairReview } from './api'
import { Brand, PRODUCT_NAME } from './Brand'
import { colorSwatch } from './color'
import { WelcomePage } from './WelcomePage'
import { CalendarTab } from './CalendarTab'
import { OOTDTab } from './OOTDTab'
import { SupportChat } from './SupportChat'

const TOKEN_KEY = 'forme.access_token'
const REVIEW_TIMEOUT_SECONDS = 300
const REVIEW_STAGES = [
  { label: 'Match', title: 'Matching your pieces', message: 'Finding how these garments work together.', icon: '↔', style: 'match' },
  { label: 'Judge', title: 'Judging the combination', message: 'Reviewing color, pattern, and formality.', icon: '◉', style: 'judge' },
  { label: 'Style', title: 'Styling the outfit', message: 'Preparing the look for your mannequin.', icon: '✳', style: 'style' },
  { label: 'Create', title: 'Generating your look', message: 'Creating a visual preview of the complete outfit.', icon: '✧', style: 'create' },
]
const nice = (value: string | null) => value ? value[0].toUpperCase() + value.slice(1) : 'Unspecified'

function App() {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY) || '')
  const [page, setPage] = useState<'wardrobe' | 'outfits' | 'calendar' | 'ootd'>('wardrobe')
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login')
  const [authNotice, setAuthNotice] = useState('')
  const [authError, setAuthError] = useState('')
  const [showAuth, setShowAuth] = useState(() => new URLSearchParams(window.location.search).get('auth') === 'login')
  const [busy, setBusy] = useState(false)
  const [garments, setGarments] = useState<Garment[]>([])
  const [outfits, setOutfits] = useState<Outfit[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [type, setType] = useState<GarmentType>('shirt')
  const [color, setColor] = useState('')
  const [pattern, setPattern] = useState('')
  const [formality, setFormality] = useState('')
  const [reviewMannequin, setReviewMannequin] = useState<'female' | 'male'>('female')
  const [shirtId, setShirtId] = useState('')
  const [pantsId, setPantsId] = useState('')
  const [review, setReview] = useState<PairReview | null>(null)
  const [reviewing, setReviewing] = useState(false)
  const [reviewElapsedSeconds, setReviewElapsedSeconds] = useState(0)
  const [outfitNameInput, setOutfitNameInput] = useState('')
  const [saveNotice, setSaveNotice] = useState('')
  const [outfitToDelete, setOutfitToDelete] = useState<Outfit | null>(null)
  const [deletingOutfit, setDeletingOutfit] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const refresh = useCallback(async () => {
    if (!token) return
    setLoading(true); setError('')
    try {
      const [items, saved] = await Promise.all([api.garments(token), api.outfits(token)])
      setGarments(items); setOutfits(saved)
    } catch (e) { setError(message(e)) } finally { setLoading(false) }
  }, [token])
  useEffect(() => { void refresh() }, [refresh])
  useEffect(() => {
    if (!reviewing) return
    const timer = window.setInterval(() => {
      setReviewElapsedSeconds((elapsed) => Math.min(elapsed + 1, REVIEW_TIMEOUT_SECONDS))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [reviewing])
  useEffect(() => {
    if (!outfitToDelete) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !deletingOutfit) setOutfitToDelete(null)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [outfitToDelete, deletingOutfit])

  const shirts = useMemo(() => garments.filter((g) => g.garment_type === 'shirt'), [garments])
  const pants = useMemo(() => garments.filter((g) => g.garment_type === 'pants'), [garments])
  const selectedShirt = shirts.find((g) => g.id === shirtId)
  const selectedPants = pants.find((g) => g.id === pantsId)
  const isConfirmedRoute = window.location.pathname === '/auth/confirmed'

  function logout() { sessionStorage.removeItem(TOKEN_KEY); setToken(''); setGarments([]); setOutfits([]); setReview(null) }
  async function submitAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setAuthError(''); setAuthNotice('')
    const data = new FormData(event.currentTarget)
    try {
      const result = await api.auth(authMode, String(data.get('email')), String(data.get('password')))
      if (result.session?.access_token) {
        sessionStorage.setItem(TOKEN_KEY, result.session.access_token); sessionStorage.setItem('forme.email', result.user.email || ''); setToken(result.session.access_token)
      } else {
        setAuthNotice('Check your inbox to confirm your email, then come back here to sign in.')
      }
    } catch (e) { setAuthError(message(e)) } finally { setBusy(false) }
  }
  async function addGarment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError('')
    try {
      await api.addGarment(token, { garment_type: type, color: color.trim() || null, pattern: pattern || null, formality: formality || null })
      setColor(''); setPattern(''); setFormality(''); await refresh()
    } catch (e) { setError(message(e)) } finally { setBusy(false) }
  }
  async function removeGarment(id: string) {
    setError('')
    try { await api.deleteGarment(token, id); await refresh() } catch (e) { setError(message(e)) }
  }
  async function reviewPair() {
    if (!selectedShirt || !selectedPants) return
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), REVIEW_TIMEOUT_SECONDS * 1000)
    setBusy(true); setReviewing(true); setReviewElapsedSeconds(0); setError(''); setReview(null); setSaveNotice('')
    try {
      const result = await api.review(token, selectedShirt.id, selectedPants.id, reviewMannequin, controller.signal)
      setReview(result); setOutfitNameInput(result.suggested_outfit_name)
    } catch (e) {
      setError(controller.signal.aborted ? 'This review timed out after five minutes. Please try again.' : message(e))
    } finally {
      window.clearTimeout(timeout); setReviewing(false); setBusy(false)
    }
  }
  async function saveOutfit() {
    if (!selectedShirt || !selectedPants || !outfitNameInput.trim()) return
    setBusy(true); setError(''); setSaveNotice('')
    try {
      const saved = await api.saveOutfit(token, selectedShirt.id, selectedPants.id, outfitNameInput.trim(), review?.image_data ?? null, review?.image_mime_type ?? null)
      setOutfits((current) => [saved, ...current]); setSaveNotice(saved.image_message || 'Outfit saved to your wardrobe.'); setPage('outfits')
    } catch (e) { setError(message(e)) } finally { setBusy(false) }
  }
  async function confirmRemoveOutfit() {
    if (!outfitToDelete) return
    setDeleteError(''); setDeletingOutfit(true)
    try {
      await api.deleteOutfit(token, outfitToDelete.id)
      setOutfits((current) => current.filter((item) => item.id !== outfitToDelete.id))
      setOutfitToDelete(null)
    } catch (e) { setDeleteError(message(e)) } finally { setDeletingOutfit(false) }
  }

  if (isConfirmedRoute && !token) return <main className="auth-shell"><Brand /><section className="auth-card"><span className="eyebrow">EMAIL CONFIRMED</span><h1>Your wardrobe<br />is waiting.</h1><p>Return to the app and sign in with the email address you just confirmed.</p><a className="button primary full" href="/?auth=login">Continue to sign in <span>↗</span></a></section><Footer /></main>
  if (!token && !showAuth) return <WelcomePage onSignIn={() => { setAuthMode('login'); setShowAuth(true) }} onCreateAccount={() => { setAuthMode('signup'); setShowAuth(true) }} />
  if (!token) return <main className="auth-shell"><Brand /><section className="auth-card"><button className="back-to-welcome" onClick={() => { setShowAuth(false); setAuthError(''); setAuthNotice('') }}>← Back to welcome</button><span className="eyebrow">{authMode === 'login' ? 'A MORE CONSIDERED CLOSET' : 'YOUR PERSONAL WARDROBE'}</span><h1>{authMode === 'login' ? 'Welcome back.' : 'Make room for style.'}</h1><p>{authMode === 'login' ? 'Your wardrobe, thoughtfully put together.' : 'Create an account to start building your wardrobe.'}</p>
    <form onSubmit={submitAuth} className="stack"><label>Email address<input name="email" type="email" placeholder="you@example.com" autoComplete="email" required /></label><label>Password<input name="password" type="password" placeholder="At least 8 characters" autoComplete={authMode === 'login' ? 'current-password' : 'new-password'} minLength={8} required /></label>
      {authError && <p className="alert error">{authError}</p>}{authNotice && <p className="alert success">{authNotice}</p>}<button className="button primary full" disabled={busy}>{busy ? 'Please wait…' : authMode === 'login' ? 'Sign in' : 'Create account'} <span>↗</span></button>
    </form><div className="auth-switch">{authMode === 'login' ? `New to ${PRODUCT_NAME}?` : 'Already have an account?'} <button onClick={() => { setAuthMode(authMode === 'login' ? 'signup' : 'login'); setAuthError(''); setAuthNotice('') }}>{authMode === 'login' ? 'Create account' : 'Sign in'}</button></div></section><Footer /></main>

  return <div className="app-shell"><aside className="sidebar"><Brand /><div className="side-label">YOUR SPACE</div><button className={`nav-link ${page === 'wardrobe' ? 'active' : ''}`} onClick={() => setPage('wardrobe')}><span className="nav-icon">▦</span> Wardrobe <span className="nav-count">{garments.length}</span></button><button className={`nav-link ${page === 'outfits' ? 'active' : ''}`} onClick={() => setPage('outfits')}><span className="nav-icon">✳</span> Saved outfits <span className="nav-count">{outfits.length}</span></button><button className={`nav-link ${page === 'calendar' ? 'active' : ''}`} onClick={() => setPage('calendar')}><span className="nav-icon">◷</span> Calendar</button><button className={`nav-link ${page === 'ootd' ? 'active' : ''}`} onClick={() => setPage('ootd')}><span className="nav-icon">✧</span> Today’s outfit</button><div className="sidebar-bottom"><span className="avatar">{(sessionStorage.getItem('forme.email') || 'J').slice(0,1).toUpperCase()}</span><span className="account-copy"><strong>Your account</strong><small>Personal wardrobe</small></span><button className="icon-button" title="Sign out" onClick={logout}>↗</button></div></aside>
    <main className="main-content"><header className="topbar"><span>PERSONAL STYLE / {page === 'wardrobe' ? 'WARDROBE' : page === 'outfits' ? 'SAVED OUTFITS' : page === 'calendar' ? 'CALENDAR' : 'TODAY’S OUTFIT'}</span><div className="topbar-right"><span className="status-dot" /> Your private space</div></header>
      <div className="content-wrap">{page === 'ootd' ? <OOTDTab token={token} onGoOutfits={() => setPage('outfits')} /> : page === 'calendar' ? <CalendarTab token={token} outfits={outfits} onGoOutfits={() => setPage('outfits')} /> : page === 'wardrobe' ? <><section className="page-heading"><div><span className="eyebrow">THE EDIT</span><h1>Your wardrobe<span className="heading-period">.</span></h1><p>Keep your pieces close. Find combinations that feel like you.</p></div><div className="heading-note"><span>01 — 02</span><strong>Collect<br />& combine</strong></div></section>
        {error && <p className="alert error">{error}</p>}
        <div className="wardrobe-layout"><section className="panel collection-panel"><div className="panel-heading"><div><span className="eyebrow">YOUR PIECES</span><h2>Garments <span className="muted-count">{garments.length}</span></h2></div><span className="subtle">{shirts.length} tops · {pants.length} bottoms</span></div>
          {loading ? <div className="empty-state"><span className="loader" /> Loading your wardrobe…</div> : garments.length === 0 ? <div className="empty-state"><span className="empty-mark">＋</span><strong>A blank canvas.</strong><p>Add your first garment to start building outfits.</p></div> : <div className="garment-grid">{garments.map((g) => <GarmentCard key={g.id} garment={g} onDelete={() => void removeGarment(g.id)} />)}</div>}
        </section>
        <section className="panel add-panel"><span className="eyebrow">GROW YOUR EDIT</span><h2>Add a piece</h2><p className="panel-intro">A few details help us make more considered pairings.</p><form onSubmit={addGarment} className="stack"><label>Garment type<select value={type} onChange={(e) => setType(e.target.value as GarmentType)}><option value="shirt">Top / shirt</option><option value="pants">Bottom / pants</option></select></label><label>Primary color<input value={color} onChange={(e) => setColor(e.target.value)} placeholder="e.g. navy, cream" /></label><label>Pattern<select value={pattern} onChange={(e) => setPattern(e.target.value)}><option value="">Choose a pattern</option><option value="solid">Solid</option><option value="striped">Striped</option><option value="checked">Checked</option><option value="floral">Floral</option><option value="other">Other</option></select></label><label>Formality<select value={formality} onChange={(e) => setFormality(e.target.value)}><option value="">Choose formality</option><option value="casual">Casual</option><option value="smart_casual">Smart casual</option><option value="formal">Formal</option></select></label><button className="button dark full" disabled={busy}>{busy ? 'Adding garment…' : 'Add to wardrobe'} <span>＋</span></button></form></section></div>
        <section className="pair-section"><div className="section-heading"><div><span className="eyebrow">THE OUTFIT STUDIO</span><h2>Put two pieces together.</h2><p>Choose from your own wardrobe and get a considered pairing review.</p></div><span className="studio-number">02</span></div>
          <div className="pair-builder"><div className="select-piece"><span className="eyebrow">01 / TOP</span><select value={shirtId} onChange={(e) => { setShirtId(e.target.value); setReview(null) }}><option value="">Choose a top</option>{shirts.map((g) => <option key={g.id} value={g.id}>{nice(g.color)} {g.pattern || ''} shirt</option>)}</select>{selectedShirt && <GarmentMini garment={selectedShirt} />}</div><div className="pair-symbol">＋</div><div className="select-piece"><span className="eyebrow">02 / BOTTOM</span><select value={pantsId} onChange={(e) => { setPantsId(e.target.value); setReview(null) }}><option value="">Choose pants</option>{pants.map((g) => <option key={g.id} value={g.id}>{nice(g.color)} {g.pattern || ''} pants</option>)}</select>{selectedPants && <GarmentMini garment={selectedPants} />}</div><label className="mannequin-select"><span className="eyebrow">03 / MANNEQUIN</span><select value={reviewMannequin} onChange={(e) => { setReviewMannequin(e.target.value as 'female' | 'male'); setReview(null) }}><option value="female">Standard female</option><option value="male">Standard male</option></select></label><button className="button primary review-button" disabled={!selectedShirt || !selectedPants || busy} onClick={() => void reviewPair()}>{busy ? 'Reviewing…' : 'Review pairing'} <span>↗</span></button></div>
          {review && selectedShirt && selectedPants && <div className="review-card"><div className={`score-ring ${review.verdict}`}><strong>{review.score}</strong><small>STYLE SCORE</small></div><div className="review-copy"><span className="eyebrow">PAIRING REVIEW · {review.verdict.toUpperCase()}</span><h3>{nice(selectedShirt.color)} with {nice(selectedPants.color)}</h3><p>{review.explanation}</p>{review.image_data && <img className="outfit-preview-image" src={`data:${review.image_mime_type || 'image/jpeg'};base64,${review.image_data}`} alt={`${reviewMannequin} mannequin wearing the reviewed outfit`} />}{review.image_message && <p className="alert image-notice">{review.image_message}</p>}</div><div className="review-save"><label>Outfit name<input value={outfitNameInput} onChange={(e) => setOutfitNameInput(e.target.value)} maxLength={80} /></label><button className="button dark" onClick={() => void saveOutfit()} disabled={busy || !outfitNameInput.trim()}>Save outfit <span>↗</span></button></div></div>}
          {saveNotice && <p className="alert success">{saveNotice}</p>}</section>
      </> : <><section className="page-heading"><div><span className="eyebrow">YOUR PERSONAL ARCHIVE</span><h1>Saved outfits<span className="heading-period">.</span></h1><p>Looks you have chosen to keep, ready when you need them.</p></div><div className="heading-note"><span>03 — 03</span><strong>Your style,<br />remembered</strong></div></section>{error && <p className="alert error">{error}</p>}{loading ? <div className="empty-state"><span className="loader" /> Loading saved outfits…</div> : outfits.length === 0 ? <div className="empty-state large"><span className="empty-mark">✳</span><strong>No saved outfits yet.</strong><p>Review a pairing in your wardrobe, then save the combinations you love.</p><button className="button dark" onClick={() => setPage('wardrobe')}>Go to wardrobe <span>↗</span></button></div> : <div className="outfit-grid">{outfits.map((o) => <article className="outfit-card" key={o.id}>{o.image_url ? <img className="outfit-thumbnail" src={o.image_url} alt={`${o.name} outfit preview`} loading="lazy" /> : <div className="outfit-swatches"><div className="outfit-garment shirt" style={{ background: colorSwatch(o.shirt.color) }} /><span>＋</span><div className="outfit-garment pants" style={{ background: colorSwatch(o.pants.color) }} /></div>}<div className="outfit-card-copy"><span className="eyebrow">SAVED LOOK</span><h3>{o.name}</h3><p>{nice(o.shirt.color)} top · {nice(o.pants.color)} pants</p><div className="outfit-card-tools"><small>{new Date(o.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</small><button className="outfit-delete-button" onClick={() => { setOutfitToDelete(o); setDeleteError('') }} disabled={deletingOutfit} aria-label="Delete outfit">Delete</button></div></div></article>)}</div>}</>}</div>
      <footer className="app-footer"><span>{PRODUCT_NAME.toUpperCase()} — A WARDROBE IN PROGRESS</span><span>MADE FOR YOUR EVERYDAY</span></footer>
    </main><SupportChat token={token} />{reviewing && <ReviewProgressPopup elapsedSeconds={reviewElapsedSeconds} />}{outfitToDelete && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !deletingOutfit) setOutfitToDelete(null) }}><section className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="delete-outfit-title"><button className="modal-close" onClick={() => setOutfitToDelete(null)} disabled={deletingOutfit} aria-label="Close dialog">×</button><span className="eyebrow">YOUR PERSONAL ARCHIVE</span><span className="dialog-index">01 / LETTING GO</span><h2 id="delete-outfit-title">Take this look<br />out of rotation?</h2><p><strong>{outfitToDelete.name}</strong> will be removed from your saved outfits. The garments stay in your wardrobe.</p>{deleteError && <p className="alert error">{deleteError}</p>}<div className="dialog-actions"><button className="button light" autoFocus onClick={() => setOutfitToDelete(null)} disabled={deletingOutfit}>Keep this look</button><button className="button dialog-delete" onClick={() => void confirmRemoveOutfit()} disabled={deletingOutfit}>{deletingOutfit ? 'Removing…' : 'Remove outfit'} <span>×</span></button></div></section></div>}</div>
}

function GarmentCard({ garment, onDelete }: { garment: Garment; onDelete: () => void }) {
  return <article className="garment-card"><div className="garment-visual" style={{ background: `linear-gradient(145deg, ${colorSwatch(garment.color)}, ${colorSwatch(garment.color)} 62%, #eee9e0)` }}><span className="garment-symbol">{garment.garment_type === 'shirt' ? '⌑' : '⋔'}</span><span className="type-pill">{garment.garment_type === 'shirt' ? 'TOP' : 'BOTTOM'}</span><button className="delete-button" title="Remove garment" onClick={onDelete}>×</button></div><div className="garment-info"><strong>{nice(garment.color)} {garment.garment_type === 'shirt' ? 'shirt' : 'pants'}</strong><span>{[garment.pattern, garment.formality?.replace('_', ' ')].filter(Boolean).join(' · ') || 'No extra details'}</span></div></article>
}
function ReviewProgressPopup({ elapsedSeconds }: { elapsedSeconds: number }) {
  const stage = REVIEW_STAGES[Math.floor(elapsedSeconds / 6) % REVIEW_STAGES.length]
  const remaining = Math.max(0, REVIEW_TIMEOUT_SECONDS - elapsedSeconds)
  const clock = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`
  return <div className="review-wait-backdrop"><section className="review-wait-toolbar" aria-label="Pairing review in progress">
    <div className="review-wait-heading"><span className="eyebrow">OUTFIT STUDIO / IN PROGRESS</span><span className="review-wait-spark">✦</span></div>
    <h2>Putting your look together.</h2>
    <p className="review-wait-intro">A little styling takes a moment. We’re working through your outfit now.</p>
    <div className="review-stage-logos">{REVIEW_STAGES.map((item, index) => <div className={`review-stage-logo ${item.style} ${REVIEW_STAGES.indexOf(stage) === index ? 'active' : ''}`} key={item.label}><span>{item.icon}</span><small>{item.label}</small></div>)}</div>
    <div className={`review-stage-message ${stage.style}`} key={stage.title} role="status" aria-live="polite" aria-atomic="true"><span className="review-stage-message-icon" aria-hidden="true">{stage.icon}</span><div><strong>{stage.title}</strong><p>{stage.message}</p></div><span className="review-stream-dots" aria-hidden="true"><i /><i /><i /></span></div>
    <div className="review-wait-progress"><span style={{ width: `${(elapsedSeconds / REVIEW_TIMEOUT_SECONDS) * 100}%` }} /></div>
    <div className="review-wait-footer" aria-hidden="true"><span>THIS CAN TAKE UP TO 5 MINUTES</span><strong>{clock}</strong></div>
  </section></div>
}
function GarmentMini({ garment }: { garment: Garment }) { return <div className="garment-mini"><span style={{ background: colorSwatch(garment.color) }} /><div><strong>{nice(garment.color)} {garment.garment_type}</strong><small>{[garment.pattern, garment.formality?.replace('_', ' ')].filter(Boolean).join(' · ') || 'Wardrobe piece'}</small></div></div> }
function Footer() { return <footer className="auth-footer">A LITTLE MORE YOU, EVERY DAY <span>© {PRODUCT_NAME.toUpperCase()}</span></footer> }
function message(error: unknown) { return error instanceof Error ? error.message : 'Something went wrong. Please try again.' }

export default App

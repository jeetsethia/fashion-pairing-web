import { useEffect, useRef, useState } from 'react'
import { api } from './api'
import type { SupportChatMessage } from './api'

const greeting: SupportChatMessage = {
  role: 'assistant',
  content: 'Hi! I can help you get more from your wardrobe, outfit reviews, calendar, and daily look. What are you curious about?',
}
const suggestions = ['How does outfit review work?', 'What should I add first?']

export function SupportChat({ token }: { token: string }) {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<SupportChatMessage[]>([greeting])
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, sending, open])

  async function sendMessage(content = draft) {
    const text = content.trim()
    if (!text || sending) return
    const previous = messages
    const next = [...previous, { role: 'user' as const, content: text }]
    setMessages(next)
    setDraft('')
    setError('')
    setSending(true)
    try {
      const response = await api.supportChat(token, next.slice(-12))
      setMessages([...next, { role: 'assistant', content: response.answer }])
    } catch (reason) {
      setMessages(previous)
      setDraft(text)
      setError(reason instanceof Error ? reason.message : 'The style assistant could not reply. Please try again.')
    } finally {
      setSending(false)
    }
  }

  return <div className="support-chat-root">
    {open && <section className="support-chat-panel" aria-label="Style and product support" aria-live="polite">
      <header className="support-chat-header"><div><span className="support-chat-orb">✳</span><span><strong>Style support</strong><small>Here for your everyday</small></span></div><button type="button" onClick={() => setOpen(false)} aria-label="Close support chat">×</button></header>
      <div className="support-chat-messages" role="log" aria-label="Chat messages">
        {messages.map((message, index) => <div className={`support-chat-message ${message.role}`} key={`${index}-${message.role}`}><span>{message.content}</span></div>)}
        {messages.length === 1 && <div className="support-chat-suggestions">{suggestions.map((suggestion) => <button type="button" key={suggestion} onClick={() => void sendMessage(suggestion)} disabled={sending}>{suggestion}</button>)}</div>}
        {sending && <div className="support-chat-message assistant"><span className="support-chat-typing" aria-label="Assistant is typing"><i /><i /><i /></span></div>}
        {error && <p className="support-chat-error" role="alert">{error}</p>}
        <div ref={endRef} />
      </div>
      <form className="support-chat-form" onSubmit={(event) => { event.preventDefault(); void sendMessage() }}>
        <textarea value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Ask about style or the app…" aria-label="Your message" rows={2} maxLength={1200} disabled={sending} />
        <button type="submit" aria-label="Send message" disabled={!draft.trim() || sending}>↑</button>
      </form>
      <p className="support-chat-caption">Style ideas from AI. Check what feels right for you.</p>
    </section>}
    <button className={`support-chat-toggle ${open ? 'is-open' : ''}`} type="button" onClick={() => setOpen((current) => !current)} aria-expanded={open} aria-label={open ? 'Close style support' : 'Open style support'}>
      <span aria-hidden="true">{open ? '×' : '✳'}</span>{!open && <span>Style support</span>}
    </button>
  </div>
}

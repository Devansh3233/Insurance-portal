import { useEffect, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import { MAX_QUESTION_CHARS, askPolicyAssistant } from '../lib/policyChat'
import type { ChatMessage } from '../lib/policyChat'
import './PolicyAssistant.css'

type PolicyAssistantProps = {
  // false: the assistant explains there's nothing to answer from yet.
  hasPolicies: boolean
  onAddPolicy: () => void
}

const EXAMPLE_QUESTIONS = [
  'When does my next policy renew?',
  "What's my liability limit?",
  "Who's my broker?",
]

// The floating "Ask about my policies" button on the Dashboard, and the chat
// panel it opens. Answers come from the policy-chat Edge Function, which only
// reads the logged-in user's own policies.
function PolicyAssistant({ hasPolicies, onAddPolicy }: PolicyAssistantProps) {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [thinking, setThinking] = useState(false)
  const [error, setError] = useState('')

  const openButtonRef = useRef<HTMLButtonElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const logRef = useRef<HTMLDivElement>(null)

  // Put the cursor in the question box when the panel opens.
  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  // Keep the newest message in view.
  useEffect(() => {
    const log = logRef.current
    if (log) log.scrollTop = log.scrollHeight
  }, [messages, thinking, error])

  function close() {
    setOpen(false)
    openButtonRef.current?.focus() // back to the button, for keyboard users
  }

  async function send(question: string) {
    const text = question.trim()
    if (text === '' || thinking || text.length > MAX_QUESTION_CHARS) return

    const previous = messages
    const withQuestion: ChatMessage[] = [...previous, { role: 'user', text }]
    setMessages(withQuestion)
    setInput('')
    setError('')
    setThinking(true)
    try {
      const answer = await askPolicyAssistant(withQuestion)
      setMessages([...withQuestion, { role: 'assistant', text: answer }])
    } catch (caught) {
      // Take the unanswered question back out and put it in the box again,
      // so the user can just press Send to try again.
      setMessages(previous)
      setInput(text)
      setError(caught instanceof Error ? caught.message : 'Something went wrong. Please try again.')
    } finally {
      setThinking(false)
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    send(input)
  }

  // Enter sends; Shift+Enter starts a new line.
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      send(input)
    }
  }

  const charactersLeft = MAX_QUESTION_CHARS - input.length

  return (
    <>
      {open && (
        <section
          className="assistant-panel"
          role="dialog"
          aria-labelledby="assistant-title"
          onKeyDown={(event) => {
            if (event.key === 'Escape') close()
          }}
        >
          <header className="assistant-header">
            <h2 id="assistant-title" className="assistant-title">
              Ask about my policies
            </h2>
            <button
              type="button"
              className="assistant-close"
              aria-label="Close the assistant"
              onClick={close}
            >
              ×
            </button>
          </header>
          <p className="assistant-note">
            Answers come from your saved policies. Not insurance advice.
          </p>

          {/* role="log": screen readers read out new messages as they arrive. */}
          <div className="assistant-log" ref={logRef} role="log" aria-live="polite">
            {hasPolicies ? (
              <p className="assistant-message assistant-message-ai">
                Hi! Ask me anything about your saved policies: renewal dates, limits, vehicles,
                drivers, your broker and more.
              </p>
            ) : (
              <div className="assistant-message assistant-message-ai">
                <p>
                  You don&apos;t have any saved policies yet, so I don&apos;t have anything to
                  answer from. Add one first. Tip: you can upload your dec page and the form fills
                  itself in.
                </p>
                <button type="button" className="assistant-add-button" onClick={onAddPolicy}>
                  + Add Policy
                </button>
              </div>
            )}

            {messages.map((message, index) => (
              <p
                // Messages are only ever added at the end, so the index is a stable key.
                key={index}
                className={
                  'assistant-message ' +
                  (message.role === 'user' ? 'assistant-message-user' : 'assistant-message-ai')
                }
              >
                <span className="assistant-visually-hidden">
                  {message.role === 'user' ? 'You: ' : 'Assistant: '}
                </span>
                {message.text}
              </p>
            ))}

            {thinking && (
              <p className="assistant-message assistant-message-ai assistant-thinking">
                Thinking…
              </p>
            )}
          </div>

          {error !== '' && (
            <p className="assistant-error" role="alert">
              {error}
            </p>
          )}

          {hasPolicies && messages.length === 0 && !thinking && (
            <div className="assistant-chips" aria-label="Example questions">
              {EXAMPLE_QUESTIONS.map((question) => (
                <button
                  key={question}
                  type="button"
                  className="assistant-chip"
                  onClick={() => send(question)}
                >
                  {question}
                </button>
              ))}
            </div>
          )}

          <form className="assistant-form" onSubmit={handleSubmit}>
            <label htmlFor="assistant-input" className="assistant-visually-hidden">
              Your question
            </label>
            <textarea
              id="assistant-input"
              ref={inputRef}
              className="assistant-input"
              rows={2}
              maxLength={MAX_QUESTION_CHARS}
              placeholder="Ask a question…"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={handleKeyDown}
            />
            <div className="assistant-form-row">
              <span className="assistant-counter" aria-live="polite">
                {charactersLeft <= 100 ? `${charactersLeft} characters left` : ''}
              </span>
              <button
                type="submit"
                className="assistant-send"
                disabled={thinking || input.trim() === ''}
              >
                Send
              </button>
            </div>
          </form>
        </section>
      )}

      <button
        type="button"
        ref={openButtonRef}
        className="assistant-open-button"
        aria-expanded={open}
        onClick={() => (open ? close() : setOpen(true))}
      >
        {open ? 'Close assistant' : 'Ask about my policies'}
      </button>
    </>
  )
}

export default PolicyAssistant

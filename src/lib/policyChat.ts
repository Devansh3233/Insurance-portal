// The policy assistant, browser side: sends the conversation to our Supabase
// Edge Function "policy-chat" (supabase/functions/policy-chat), which answers
// from the logged-in user's own saved policies.
import { FunctionsHttpError } from '@supabase/supabase-js'
import { supabase } from './supabase'

export type ChatMessage = { role: 'user' | 'assistant'; text: string }

// Same limits as the function: longer questions are refused, and only the
// last 10 messages are sent, for follow-up questions.
export const MAX_QUESTION_CHARS = 500
const MAX_MESSAGES = 10

// The function always answers within Supabase's 150-second limit; this is
// just a safety net so the browser never waits forever.
const ANSWER_TIMEOUT_MS = 155_000

const GENERIC_ERROR = 'The assistant is not working right now. Please try again later.'

// Today's date on the user's own calendar, as 'YYYY-MM-DD', so "renews in
// 5 days" is counted from their day, not the server's.
function localToday(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

// Returns the assistant's answer to the last message, or throws an Error with
// a friendly message.
export async function askPolicyAssistant(messages: ChatMessage[]): Promise<string> {
  const started = Date.now()
  // invoke() sends the logged-in user's token automatically, so the function
  // knows whose policies to read.
  const { data, error } = await supabase.functions.invoke('policy-chat', {
    body: { messages: messages.slice(-MAX_MESSAGES), today: localToday() },
    timeout: ANSWER_TIMEOUT_MS,
  })

  if (error) {
    console.error('policy-chat failed', error)
    if (error instanceof FunctionsHttpError) {
      const response = error.context as Response
      if (response.status === 401) throw new Error('You are logged out. Please log in again.')
      let message = ''
      try {
        const body = await response.json()
        if (typeof body?.message === 'string') message = body.message
      } catch {
        // not JSON: use the generic message
      }
      throw new Error(message || GENERIC_ERROR)
    }
    if (Date.now() - started >= ANSWER_TIMEOUT_MS) {
      throw new Error('The assistant took too long to answer. Please try again in a minute.')
    }
    // Couldn't reach the function (offline, or it isn't deployed yet).
    throw new Error(GENERIC_ERROR)
  }

  if (typeof data?.answer !== 'string' || data.answer.trim() === '') throw new Error(GENERIC_ERROR)
  return data.answer
}

// The wording and look of the renewal reminder email.
// Every email has an HTML version (what most people see) and a plain-text
// version (for email apps that don't show HTML, and for spam filters).

export type ReminderDetails = {
  firstName: string
  daysLeft: number
  policyType: string
  company: string
  policyNumber: string
  expirationDate: string // 'YYYY-MM-DD'
  broker: { agencyName: string; agentName: string; phone: string; email: string } | null
}

// '2027-03-15' -> 'March 15, 2027'
function longDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

// Makes text safe to put inside HTML (a company called "A&B <Ltd>" must show
// as text, never as HTML code).
function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

export function buildReminderEmail(details: ReminderDetails) {
  const { firstName, daysLeft, policyType, company, policyNumber, broker } = details
  const renewalDate = longDate(details.expirationDate)
  const days = `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'}`
  const greeting = firstName.trim() === '' ? 'Hi there,' : `Hi ${firstName.trim()},`

  const subject = `Reminder: your ${policyType} policy renews in ${days}`

  // The rows of the details table: [label, value]
  const rows: [string, string][] = [
    ['Policy type', policyType],
    ['Insurance company', company],
    ['Policy number', policyNumber],
    ['Renewal date', renewalDate],
    ['Days left', days],
  ]

  // Broker lines, only for the details that are saved.
  const brokerLines: string[] = []
  if (broker) {
    const name = [broker.agentName, broker.agencyName].filter((part) => part.trim() !== '').join(', ')
    if (name) brokerLines.push(name)
    if (broker.phone.trim()) brokerLines.push(`Phone: ${broker.phone.trim()}`)
    if (broker.email.trim()) brokerLines.push(`Email: ${broker.email.trim()}`)
  }

  const intro = `Your ${policyType} policy with ${company} renews on ${renewalDate}, ${days} from now.`
  const advice = brokerLines.length > 0
    ? 'Now is a good time to review your coverage. If anything has changed, contact your broker:'
    : 'Now is a good time to review your coverage. If anything has changed, contact your insurance company.'
  const footer = 'You can turn off these reminders in Profile / Settings.'

  // ---- Plain text ----
  let text = `${greeting}\n\n${intro}\n\n`
  for (const [label, value] of rows) text += `${label}: ${value}\n`
  text += `\n${advice}\n`
  if (brokerLines.length > 0) text += brokerLines.map((line) => `  ${line}`).join('\n') + '\n'
  text += `\n${footer}\n`

  // ---- HTML ----
  // Simple inline styles: email apps ignore <style> blocks and modern CSS.
  const cell = 'padding:6px 12px 6px 0;font-size:14px;vertical-align:top;'
  const tableRows = rows
    .map(
      ([label, value]) =>
        `<tr><td style="${cell}color:#64748b;">${escapeHtml(label)}</td>` +
        `<td style="${cell}color:#0f172a;font-weight:600;">${escapeHtml(value)}</td></tr>`,
    )
    .join('')
  const brokerHtml = brokerLines.length > 0
    ? `<p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#0f172a;">` +
      brokerLines.map(escapeHtml).join('<br>') +
      '</p>'
    : ''

  const html = `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:24px;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;">
    <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:12px;padding:28px;border:1px solid #e2e8f0;">
      <p style="margin:0 0 6px;font-size:13px;font-weight:600;color:#1e3a8a;text-transform:uppercase;letter-spacing:0.5px;">Renewal reminder</p>
      <h1 style="margin:0 0 16px;font-size:20px;color:#0f172a;">Your policy renews in ${escapeHtml(days)}</h1>
      <p style="margin:0 0 16px;font-size:15px;line-height:1.5;color:#0f172a;">${escapeHtml(greeting)}</p>
      <p style="margin:0 0 16px;font-size:15px;line-height:1.5;color:#0f172a;">${escapeHtml(intro)}</p>
      <table style="border-collapse:collapse;margin:0 0 20px;">${tableRows}</table>
      <p style="margin:0 0 8px;font-size:15px;line-height:1.5;color:#0f172a;">${escapeHtml(advice)}</p>
      ${brokerHtml}
      <hr style="border:none;border-top:1px solid #e2e8f0;margin:20px 0 12px;">
      <p style="margin:0;font-size:12px;color:#64748b;">${escapeHtml(footer)}</p>
    </div>
  </body>
</html>`

  return { subject, html, text }
}

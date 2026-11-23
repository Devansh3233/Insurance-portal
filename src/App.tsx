import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import LoginPage from './pages/LoginPage'
import SignupPage from './pages/SignupPage'
import DashboardPage from './pages/DashboardPage'
import MyPoliciesPage from './pages/MyPoliciesPage'
import PolicyDetailsPage from './pages/PolicyDetailsPage'
import AddPolicyPage from './pages/AddPolicyPage'
import type { NavItem } from './components/Sidebar'
import type { DocumentCategory, PolicyDocument } from './components/PolicyDocuments'
import ContactsDialog from './components/ContactsDialog'
import { mockPolicies } from './data/mockPolicies'
import type { Policy } from './data/mockPolicies'
import { mockContacts } from './data/mockContacts'
import type { Contact, ContactKind } from './data/mockContacts'

// The pages App can show. No router yet, so we track it in state.
type Page = 'login' | 'signup' | 'dashboard' | 'policies' | 'policy-details' | 'add-policy'

// Pages anyone can see. Every other page needs the user to be logged in.
function isPublicPage(page: Page): boolean {
  return page === 'login' || page === 'signup'
}

// The name for the Dashboard greeting: the first name saved at signup,
// or the start of the email address if there isn't one.
function getDisplayName(session: Session): string {
  const firstName = session.user.user_metadata.first_name
  if (typeof firstName === 'string' && firstName.trim() !== '') return firstName
  return session.user.email?.split('@')[0] ?? 'there'
}

function App() {
  const [currentPage, setCurrentPage] = useState<Page>('login')

  // The logged-in user's "session" from Supabase (who they are + their login
  // token), or null when nobody is logged in.
  const [session, setSession] = useState<Session | null>(null)
  // False until we've asked Supabase whether someone is already logged in.
  // Until then we show "Loading…" instead of flashing the Login page.
  const [authChecked, setAuthChecked] = useState(false)

  useEffect(() => {
    // 1. On page load (including a refresh): is someone already logged in?
    //    Supabase remembers the session in the browser, so this finds it.
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setAuthChecked(true)
    })

    // 2. From then on, Supabase tells us every time the user logs in or out
    //    (also from another tab, or when a login expires).
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
    })

    // Stop listening if App is ever removed from the screen.
    return () => data.subscription.unsubscribe()
  }, [])

  // The page actually shown. Logged-out users only ever see Login or Signup;
  // logged-in users never see them (they go to the Dashboard instead).
  let visiblePage: Page = currentPage
  if (!session && !isPublicPage(currentPage)) visiblePage = 'login'
  if (session && isPublicPage(currentPage)) visiblePage = 'dashboard'

  // The user's policies, kept in state so edits show up on every page.
  // It starts from the mock data; edits last until the browser is refreshed.
  // Later this will be loaded from (and saved to) the backend.
  const [policies, setPolicies] = useState<Policy[]>(mockPolicies)

  // The policy clicked on My Policies. It lives here (not in MyPoliciesPage)
  // because the Policy Details page also needs it.
  const [selectedPolicyId, setSelectedPolicyId] = useState<number | null>(null)

  // Where the user was when they opened Add Policy, so Cancel can go back there.
  const [pageBeforeAdd, setPageBeforeAdd] = useState<Page>('dashboard')

  // Uploaded documents for ALL policies, each tagged with its policyId.
  // Kept separate from the policy data, and only in memory: the files are
  // gone after a page refresh. A backend with real file storage comes later.
  const [documents, setDocuments] = useState<PolicyDocument[]>([])

  // The broker and carrier directory (separate from policies), in memory only.
  const [contacts, setContacts] = useState<Contact[]>(mockContacts)
  // Which Contacts pop-up is open: 'broker', 'carrier', or null for none.
  const [openContacts, setOpenContacts] = useState<ContactKind | null>(null)

  // Adds a contact with an id one higher than any existing one.
  function handleAddContact(newContact: Omit<Contact, 'id'>) {
    let highestId = 0
    for (const contact of contacts) {
      if (contact.id > highestId) highestId = contact.id
    }
    setContacts([...contacts, { ...newContact, id: highestId + 1 }])
  }

  // Removes one contact. Policies keep their own copy of company/broker
  // details, so no policy changes.
  function handleDeleteContact(contactId: number) {
    setContacts(contacts.filter((contact) => contact.id !== contactId))
  }

  function handleSelectPolicy(policyId: number) {
    setSelectedPolicyId(policyId)
    setCurrentPage('policy-details')
    // Start the details page at the top, even if My Policies was scrolled down.
    window.scrollTo(0, 0)
  }

  // Replaces one policy with its edited version. map() builds a NEW array
  // (React needs a new array to notice the change) and only the policy with
  // the matching id is swapped; every other policy is kept as it was.
  function handleUpdatePolicy(updated: Policy) {
    setPolicies((current) =>
      current.map((policy) => (policy.id === updated.id ? updated : policy)),
    )
  }

  // Adds a new policy with an id one higher than any existing one,
  // then opens its details page.
  function handleCreatePolicy(newPolicy: Policy) {
    let highestId = 0
    for (const policy of policies) {
      if (policy.id > highestId) highestId = policy.id
    }
    const created = { ...newPolicy, id: highestId + 1 }

    setPolicies([...policies, created])
    setSelectedPolicyId(created.id)
    setCurrentPage('policy-details')
    window.scrollTo(0, 0)
  }

  // Removes a policy for good (there's no archive or undo in V1).
  // filter() builds a NEW array without that policy, like the other updates.
  function handleDeletePolicy(policyId: number) {
    setPolicies(policies.filter((policy) => policy.id !== policyId))

    // Its documents go too. Otherwise a policy added later could get the same
    // id (highest id + 1) and wrongly show the deleted policy's files.
    for (const doc of documents) {
      if (doc.policyId === policyId) URL.revokeObjectURL(doc.url)
    }
    setDocuments(documents.filter((doc) => doc.policyId !== policyId))

    setSelectedPolicyId(null)
    setCurrentPage('policies')
    window.scrollTo(0, 0)
  }

  // Keeps a document in memory. URL.createObjectURL gives the file a temporary
  // link (only valid in this browser tab) so it can be opened or downloaded.
  function handleAddDocument(policyId: number, file: File, category: DocumentCategory) {
    let highestId = 0
    for (const doc of documents) {
      if (doc.id > highestId) highestId = doc.id
    }

    const newDocument: PolicyDocument = {
      id: highestId + 1,
      policyId,
      fileName: file.name,
      fileType: file.type,
      fileSize: file.size,
      uploadedAt: new Date().toISOString(),
      category,
      url: URL.createObjectURL(file),
    }
    setDocuments([...documents, newDocument])
  }

  function handleDeleteDocument(documentId: number) {
    const doc = documents.find((item) => item.id === documentId)
    // Release the temporary link so the browser can free the file's memory.
    if (doc) URL.revokeObjectURL(doc.url)
    setDocuments(documents.filter((item) => item.id !== documentId))
  }

  // Called when a sidebar link (or the Dashboard's Add Policy button) is clicked.
  // Profile / Settings is not built yet, so it does nothing.
  function handleNavigate(item: NavItem) {
    // Brokers / Carriers open a pop-up over the current page; no page change.
    if (item === 'brokers') setOpenContacts('broker')
    if (item === 'carriers') setOpenContacts('carrier')

    if (item === 'dashboard' || item === 'policies') {
      setCurrentPage(item)
    }
    if (item === 'add-policy' && visiblePage !== 'add-policy') {
      setPageBeforeAdd(visiblePage)
      setCurrentPage('add-policy')
      window.scrollTo(0, 0)
    }
  }

  // Real logout: Supabase forgets the session in this browser and on the server.
  async function handleLogOutClick() {
    const { error } = await supabase.auth.signOut()
    // If the server couldn't be reached, still log out of this browser.
    if (error) await supabase.auth.signOut({ scope: 'local' })
    setCurrentPage('login')
  }

  // Picks the page to show. No router yet, so this is a simple chain of ifs.
  function renderPage() {
    // Still checking whether someone is logged in (takes a moment on load).
    if (!authChecked) {
      return (
        <main className="login-page">
          <p className="login-subtitle">Loading…</p>
        </main>
      )
    }

    if (visiblePage === 'signup') {
      return <SignupPage onLoginClick={() => setCurrentPage('login')} />
    }

    if (session && visiblePage === 'dashboard') {
      return (
        <DashboardPage
          userName={getDisplayName(session)}
          policies={policies}
          onNavigate={handleNavigate}
          onLogOutClick={handleLogOutClick}
        />
      )
    }

    if (visiblePage === 'policies') {
      return (
        <MyPoliciesPage
          policies={policies}
          onNavigate={handleNavigate}
          onLogOutClick={handleLogOutClick}
          onSelectPolicy={handleSelectPolicy}
        />
      )
    }

    if (visiblePage === 'policy-details') {
      return (
        <PolicyDetailsPage
          policies={policies}
          policyId={selectedPolicyId}
          // Only this policy's documents are passed down.
          documents={documents.filter((doc) => doc.policyId === selectedPolicyId)}
          onUpdatePolicy={handleUpdatePolicy}
          onDeletePolicy={handleDeletePolicy}
          onAddDocument={handleAddDocument}
          onDeleteDocument={handleDeleteDocument}
          onBack={() => setCurrentPage('policies')}
          onNavigate={handleNavigate}
          onLogOutClick={handleLogOutClick}
        />
      )
    }

    if (visiblePage === 'add-policy') {
      return (
        <AddPolicyPage
          onCreatePolicy={handleCreatePolicy}
          // Cancel: nothing was added, just go back where the user came from.
          onCancel={() => setCurrentPage(pageBeforeAdd)}
          onNavigate={handleNavigate}
          onLogOutClick={handleLogOutClick}
        />
      )
    }

    return (
      <LoginPage
        onSignUpClick={() => setCurrentPage('signup')}
        onLogin={() => setCurrentPage('dashboard')}
      />
    )
  }

  return (
    <>
      {renderPage()}

      {/* The Brokers / Carriers pop-up sits on top of whichever page is showing.
          It only exists while open, so its "Add new" form starts fresh each time. */}
      {openContacts !== null && (
        <ContactsDialog
          key={openContacts}
          kind={openContacts}
          contacts={contacts}
          onAdd={handleAddContact}
          onDelete={handleDeleteContact}
          onClose={() => setOpenContacts(null)}
        />
      )}
    </>
  )
}

export default App

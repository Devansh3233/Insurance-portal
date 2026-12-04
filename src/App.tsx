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
import ContactsDialog from './components/ContactsDialog'
import type { DocumentCategory, PolicyDocument } from './types'
import { deleteDocument, fetchDocuments, uploadDocument } from './lib/documentsApi'
import type { Policy } from './types'
import { createPolicy, deletePolicy, fetchPolicies, updatePolicy } from './lib/policiesApi'
import type { Contact, ContactKind } from './types'
import { createContact, deleteContact, fetchContacts } from './lib/contactsApi'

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

  // The logged-in user's id, or null when logged out.
  const userId = session?.user.id ?? null

  // The user's policies, loaded from Supabase. Kept in state so every page
  // shows the same list. Every add/edit/renew/delete is saved to Supabase
  // FIRST, and only then copied into this list.
  const [policies, setPolicies] = useState<Policy[]>([])
  // Whose policies are in the list once loading has finished (null = nobody's
  // yet). While it doesn't match the logged-in user, we show "Loading…".
  // This also means user B can never see user A's list, even for a moment.
  const [loadedForUserId, setLoadedForUserId] = useState<string | null>(null)
  // The message to show if loading failed ('' = no error).
  const [loadError, setLoadError] = useState('')
  // Increased by the "Try again" button to make the effect below run again.
  const [loadAttempt, setLoadAttempt] = useState(0)

  // Load the policies whenever a (different) user logs in.
  useEffect(() => {
    if (userId === null) return

    // If the user changes before the answer arrives (e.g. logs out), ignore
    // the old answer so it can't overwrite the new user's list.
    let ignore = false
    fetchPolicies().then(
      (loaded) => {
        if (ignore) return
        setPolicies(loaded)
        setLoadError('')
        setLoadedForUserId(userId)
      },
      (error: Error) => {
        if (ignore) return
        setPolicies([])
        setLoadError(error.message)
        setLoadedForUserId(userId)
      },
    )
    return () => {
      ignore = true
    }
  }, [userId, loadAttempt])

  const policiesLoading = userId !== null && loadedForUserId !== userId

  function handleRetryLoad() {
    setLoadedForUserId(null) // shows "Loading…" again
    setLoadError('')
    setLoadAttempt((count) => count + 1)
  }

  // The policy clicked on My Policies. It lives here (not in MyPoliciesPage)
  // because the Policy Details page also needs it.
  const [selectedPolicyId, setSelectedPolicyId] = useState<number | null>(null)

  // Where the user was when they opened Add Policy, so Cancel can go back there.
  const [pageBeforeAdd, setPageBeforeAdd] = useState<Page>('dashboard')

  // The user's uploaded documents for ALL policies, each tagged with its
  // policyId, loaded from Supabase. Same pattern as contacts below: they load
  // on their own, and if they fail, only the Documents section shows an error.
  const [documents, setDocuments] = useState<PolicyDocument[]>([])
  const [documentsLoadedForUserId, setDocumentsLoadedForUserId] = useState<string | null>(null)
  const [documentsLoadError, setDocumentsLoadError] = useState('')
  const [documentsLoadAttempt, setDocumentsLoadAttempt] = useState(0)

  // Load the documents whenever a (different) user logs in.
  useEffect(() => {
    if (userId === null) return

    // Ignore an answer meant for a previous user.
    let ignore = false
    fetchDocuments().then(
      (loaded) => {
        if (ignore) return
        setDocuments(loaded)
        setDocumentsLoadError('')
        setDocumentsLoadedForUserId(userId)
      },
      (error: Error) => {
        if (ignore) return
        setDocuments([])
        setDocumentsLoadError(error.message)
        setDocumentsLoadedForUserId(userId)
      },
    )
    return () => {
      ignore = true
    }
  }, [userId, documentsLoadAttempt])

  const documentsLoading = userId !== null && documentsLoadedForUserId !== userId

  function handleRetryDocuments() {
    setDocumentsLoadedForUserId(null) // shows "Loading documents…" again
    setDocumentsLoadError('')
    setDocumentsLoadAttempt((count) => count + 1)
  }

  // The user's Brokers / Carriers directory, loaded from Supabase. A new user
  // starts with none. It works just like the policies list above, but loads
  // on its own: if contacts fail to load, the policy pages still work, and
  // the error shows inside the Brokers / Carriers pop-up instead.
  const [contacts, setContacts] = useState<Contact[]>([])
  // Whose contacts are in the list once loading has finished (null = nobody's yet).
  const [contactsLoadedForUserId, setContactsLoadedForUserId] = useState<string | null>(null)
  // The message to show if loading contacts failed ('' = no error).
  const [contactsLoadError, setContactsLoadError] = useState('')
  // Increased by the pop-up's "Try again" button to load again.
  const [contactsLoadAttempt, setContactsLoadAttempt] = useState(0)
  // Which Contacts pop-up is open: 'broker', 'carrier', or null for none.
  const [openContacts, setOpenContacts] = useState<ContactKind | null>(null)

  // Load the contacts whenever a (different) user logs in.
  useEffect(() => {
    if (userId === null) return

    // Same safety as for policies: ignore an answer meant for a previous user.
    let ignore = false
    fetchContacts().then(
      (loaded) => {
        if (ignore) return
        setContacts(loaded)
        setContactsLoadError('')
        setContactsLoadedForUserId(userId)
      },
      (error: Error) => {
        if (ignore) return
        setContacts([])
        setContactsLoadError(error.message)
        setContactsLoadedForUserId(userId)
      },
    )
    return () => {
      ignore = true
    }
  }, [userId, contactsLoadAttempt])

  const contactsLoading = userId !== null && contactsLoadedForUserId !== userId

  function handleRetryContacts() {
    setContactsLoadedForUserId(null) // shows "Loading…" in the pop-up again
    setContactsLoadError('')
    setContactsLoadAttempt((count) => count + 1)
  }

  // Saves a new contact (the database gives it its id), then adds it to the
  // list. If saving fails, the error goes back to the pop-up's form.
  async function handleAddContact(newContact: Omit<Contact, 'id'>): Promise<void> {
    const created = await createContact(newContact)
    setContacts((current) => [...current, created])
  }

  // Deletes one contact in Supabase, then removes it from the list. Policies
  // keep their own copy of company/broker details, so no policy changes.
  async function handleDeleteContact(contactId: number): Promise<void> {
    await deleteContact(contactId)
    setContacts((current) => current.filter((contact) => contact.id !== contactId))
  }

  function handleSelectPolicy(policyId: number) {
    setSelectedPolicyId(policyId)
    setCurrentPage('policy-details')
    // Start the details page at the top, even if My Policies was scrolled down.
    window.scrollTo(0, 0)
  }

  // The three functions below are "async": they wait for Supabase to answer.
  // If saving fails, the api function throws an error, the lines after
  // "await" don't run (so the list on screen is NOT changed), and the error
  // goes back to the form or page that called us, which shows its message.

  // Saves an edited (or renewed) policy, then swaps it into the list. map()
  // builds a NEW array (React needs a new array to notice the change) and only
  // the policy with the matching id is replaced.
  async function handleUpdatePolicy(updated: Policy): Promise<void> {
    const saved = await updatePolicy(updated)
    setPolicies((current) => current.map((policy) => (policy.id === saved.id ? saved : policy)))
  }

  // Saves a new policy (the database gives it its id), adds it to the list,
  // then opens its details page.
  async function handleCreatePolicy(newPolicy: Policy): Promise<void> {
    const created = await createPolicy(newPolicy)
    setPolicies((current) => [...current, created])
    setSelectedPolicyId(created.id)
    setCurrentPage('policy-details')
    window.scrollTo(0, 0)
  }

  // Removes a policy for good (there's no archive or undo in V1).
  // filter() builds a NEW array without that policy, like the other updates.
  // deletePolicy also removes the policy's documents and their files in Supabase.
  async function handleDeletePolicy(policyId: number): Promise<void> {
    await deletePolicy(policyId)
    setPolicies((current) => current.filter((policy) => policy.id !== policyId))
    setDocuments((current) => current.filter((doc) => doc.policyId !== policyId))

    setSelectedPolicyId(null)
    setCurrentPage('policies')
    window.scrollTo(0, 0)
  }

  // Uploads the file and saves its details, then adds it to the list.
  // If it fails, the error goes back to the Documents section, which shows it.
  async function handleAddDocument(
    policyId: number,
    file: File,
    category: DocumentCategory,
  ): Promise<void> {
    const created = await uploadDocument(policyId, file, category)
    setDocuments((current) => [...current, created])
  }

  async function handleDeleteDocument(doc: PolicyDocument): Promise<void> {
    await deleteDocument(doc)
    setDocuments((current) => current.filter((item) => item.id !== doc.id))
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
    // Forget this user's policies, documents and contacts, so nothing of
    // theirs stays in memory.
    setPolicies([])
    setLoadedForUserId(null)
    setLoadError('')
    setSelectedPolicyId(null)
    setDocuments([])
    setDocumentsLoadedForUserId(null)
    setDocumentsLoadError('')
    setContacts([])
    setContactsLoadedForUserId(null)
    setContactsLoadError('')
    setOpenContacts(null)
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

    // Logged in, but the policies haven't arrived from Supabase yet.
    if (session && policiesLoading) {
      return (
        <main className="login-page">
          <p className="login-subtitle" role="status">
            Loading your policies…
          </p>
        </main>
      )
    }

    // Logged in, but loading failed: say so clearly instead of showing an
    // empty list (which would look like "you have no policies").
    if (session && loadError) {
      return (
        <main className="login-page">
          <div className="login-card login-form">
            <p className="form-error" role="alert">
              {loadError}
            </p>
            <button type="button" className="login-button" onClick={handleRetryLoad}>
              Try again
            </button>
            <button type="button" className="login-link" onClick={handleLogOutClick}>
              Log out
            </button>
          </div>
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
          documentsLoading={documentsLoading}
          documentsLoadError={documentsLoadError}
          onRetryDocuments={handleRetryDocuments}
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
          It only exists while open, so its "Add new" form starts fresh each time.
          Only for logged-in users (e.g. not if the login expires while it's open). */}
      {session && openContacts !== null && (
        <ContactsDialog
          key={openContacts}
          kind={openContacts}
          contacts={contacts}
          loading={contactsLoading}
          loadError={contactsLoadError}
          onRetryLoad={handleRetryContacts}
          onAdd={handleAddContact}
          onDelete={handleDeleteContact}
          onClose={() => setOpenContacts(null)}
        />
      )}
    </>
  )
}

export default App

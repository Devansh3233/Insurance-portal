import { useState } from 'react'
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

// Temporary mock name for the dashboard greeting.
// Later this will come from the user's real account/profile data.
const MOCK_USER_NAME = 'Devansh'

function App() {
  const [currentPage, setCurrentPage] = useState<Page>('login')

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
    if (item === 'add-policy' && currentPage !== 'add-policy') {
      setPageBeforeAdd(currentPage)
      setCurrentPage('add-policy')
      window.scrollTo(0, 0)
    }
  }

  // Temporary frontend navigation back to Login, NOT a real logout.
  function handleLogOutClick() {
    setCurrentPage('login')
  }

  // Picks the page to show. No router yet, so this is a simple chain of ifs.
  function renderPage() {
    if (currentPage === 'signup') {
      return <SignupPage onLoginClick={() => setCurrentPage('login')} />
    }

    if (currentPage === 'dashboard') {
      return (
        <DashboardPage
          userName={MOCK_USER_NAME}
          policies={policies}
          onNavigate={handleNavigate}
          onLogOutClick={handleLogOutClick}
        />
      )
    }

    if (currentPage === 'policies') {
      return (
        <MyPoliciesPage
          policies={policies}
          onNavigate={handleNavigate}
          onLogOutClick={handleLogOutClick}
          onSelectPolicy={handleSelectPolicy}
        />
      )
    }

    if (currentPage === 'policy-details') {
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

    if (currentPage === 'add-policy') {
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

// The customer's contact directory: insurance companies (carriers) and brokers.
// It's kept separate from the policies; changing a contact does not change any
// policy. Like the rest of V1, it lives in memory and resets on refresh.

export type ContactKind = 'broker' | 'carrier'

// One type for both kinds, so a single pop-up can show either list.
export type Contact = {
  id: number
  kind: ContactKind
  name: string // the carrier's company name, or the broker's agency name
  agentName?: string // brokers only
  phone: string
  email: string
  address: string
  website?: string // carriers only
}

// Starting list: the carriers and brokers already used in the mock policies,
// with the same phone numbers, emails and websites. All fictional: 555-01xx
// phone numbers, ".example" domains, and made-up street addresses.
export const mockContacts: Contact[] = [
  {
    id: 1,
    kind: 'carrier',
    name: 'Northbridge Mutual',
    phone: '(312) 555-0100',
    email: 'support@northbridgemutual.example',
    address: '1200 Harbor Point Drive, Chicago, IL 60601',
    website: 'https://www.northbridgemutual.example',
  },
  {
    id: 2,
    kind: 'carrier',
    name: 'Harborview Home Insurance',
    phone: '(217) 555-0120',
    email: 'service@harborviewhome.example',
    address: '88 Bayview Road, Springfield, IL 62701',
    website: 'https://www.harborviewhome.example',
  },
  {
    id: 3,
    kind: 'carrier',
    name: 'Summit Life Assurance',
    phone: '(800) 555-0130',
    email: 'members@summitlife.example',
    address: '500 Summit Plaza, Denver, CO 80202',
    website: 'https://www.summitlife.example',
  },
  {
    id: 4,
    kind: 'carrier',
    name: 'Keystone Commercial Insurance',
    phone: '(646) 555-0140',
    email: 'business@keystonecommercial.example',
    address: '75 Keystone Avenue, New York, NY 10004',
    website: 'https://www.keystonecommercial.example',
  },
  {
    id: 5,
    kind: 'carrier',
    name: 'Evergreen Health Plans',
    phone: '(888) 555-0160',
    email: 'help@evergreenhealth.example',
    address: '2100 Evergreen Way, Portland, OR 97201',
    website: 'https://www.evergreenhealth.example',
  },
  {
    id: 6,
    kind: 'carrier',
    name: 'Atlas Fleet Insurance',
    phone: '(214) 555-0170',
    email: 'fleet@atlasfleet.example',
    address: '9 Atlas Parkway, Dallas, TX 75201',
    website: 'https://www.atlasfleet.example',
  },
  {
    id: 7,
    kind: 'carrier',
    name: 'Pinecrest Auto Insurance',
    phone: '(415) 555-0180',
    email: 'care@pinecrestauto.example',
    address: '310 Pinecrest Street, San Francisco, CA 94105',
    website: 'https://www.pinecrestauto.example',
  },
  {
    id: 8,
    kind: 'broker',
    name: 'Lakeside Insurance Group',
    agentName: 'Maria Lopez',
    phone: '(312) 555-0118',
    email: 'maria.lopez@lakesideinsurance.example',
    address: '42 Lakeside Drive, Chicago, IL 60607',
  },
  {
    id: 9,
    kind: 'broker',
    name: 'Crestline Commercial Brokers',
    agentName: 'Daniel Kim',
    phone: '(646) 555-0155',
    email: 'daniel.kim@crestlinebrokers.example',
    address: '18 Crestline Plaza, New York, NY 10005',
  },
]

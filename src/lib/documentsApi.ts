// Everything the app does with policy documents in Supabase. Each document
// lives in TWO places, and these functions keep them together:
//   1. The FILE itself, in the private Storage bucket "policy-documents",
//      at '<user id>/<policy id>/<random name>.<extension>'.
//   2. Its DETAILS (name, size, category, where the file is), as a row in
//      the documents table.
//
// Security: the bucket is private (there are no public links). The rules in
// supabase/storage.sql only let a user touch files inside the folder named
// after their own user id, and Row Level Security does the same for rows.
// To open a file, we ask for a "signed" link that stops working after 60 seconds.
//
// A dec page uploaded on the Add Policy page for auto-fill is stored at
// '<user id>/autofill/<random name>.<extension>' instead, because its policy
// doesn't exist yet. It only gets a documents row when the policy is saved.
//
// Every function either returns the result or THROWS an Error whose message
// is safe to show on screen.
import { supabase } from './supabase'
import { failure } from './apiErrors'
import { MAX_FILE_SIZE, findAllowedType } from '../types'
import type { DecPageUpload, DocumentCategory, PolicyDocument } from '../types'

const BUCKET = 'policy-documents'

// How long an Open / Download link works, in seconds.
const LINK_LIFETIME_SECONDS = 60

// One row of the documents table, as the database sends it.
type DocumentRow = {
  id: number
  policy_id: number
  file_name: string
  file_type: string
  file_size: number
  category: DocumentCategory
  storage_path: string | null
  uploaded_at: string
}

// The columns we ask for (we don't need user_id in the app).
const COLUMNS = 'id, policy_id, file_name, file_type, file_size, category, storage_path, uploaded_at'

function rowToDocument(row: DocumentRow): PolicyDocument {
  return {
    id: row.id,
    policyId: row.policy_id,
    fileName: row.file_name,
    fileType: row.file_type,
    fileSize: Number(row.file_size), // big numbers can come back as text
    category: row.category,
    storagePath: row.storage_path ?? '',
    uploadedAt: row.uploaded_at,
  }
}

// LOAD: all of the logged-in user's documents (for every policy).
export async function fetchDocuments(): Promise<PolicyDocument[]> {
  const { data, error } = await supabase.from('documents').select(COLUMNS).order('id')
  if (error) throw failure("Couldn't load your documents", error)
  return (data as DocumentRow[]).map(rowToDocument)
}

// The database keeps file names up to 255 characters (supabase/hardening.sql).
// A longer name is shortened from the middle, so its start and its
// extension (.pdf) stay readable.
const MAX_FILE_NAME = 255
function shortFileName(name: string): string {
  if (name.length <= MAX_FILE_NAME) return name
  return name.slice(0, 200) + '…' + name.slice(-(MAX_FILE_NAME - 201))
}

// UPLOAD: stores the file, then saves its details. Returns the new document.
export async function uploadDocument(
  policyId: number,
  file: File,
  category: DocumentCategory,
): Promise<PolicyDocument> {
  // Check again here (the form checks too), so a wrong file is never sent.
  const allowed = findAllowedType(file.name)
  if (!allowed) throw new Error('Only PDF, PNG, JPG and DOCX files can be uploaded.')
  if (file.size > MAX_FILE_SIZE) throw new Error('Files must be 10 MB or smaller.')

  // The logged-in user's id: the first folder of the path must be this id,
  // or the security rules refuse the upload.
  const { data: sessionData } = await supabase.auth.getSession()
  const userId = sessionData.session?.user.id
  if (!userId) throw new Error('You are logged out. Please log in again.')

  // A random name (crypto.randomUUID is built into the browser), so two files
  // called 'card.pdf' never overwrite each other, and odd characters in the
  // original name can't cause problems. The original name is kept in the row.
  const storagePath = `${userId}/${policyId}/${crypto.randomUUID()}.${allowed.extension}`

  // 1. Store the file. contentType comes from our allowed list (not from the
  //    browser, which sometimes leaves it blank for DOCX files).
  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(storagePath, file, { contentType: allowed.mimeType, upsert: false })
  if (uploadError) throw failure("Couldn't upload the file", uploadError)

  // 2. Save its details.
  const { data, error } = await supabase
    .from('documents')
    .insert({
      policy_id: policyId,
      file_name: shortFileName(file.name),
      file_type: allowed.mimeType,
      file_size: file.size,
      category,
      storage_path: storagePath,
    })
    .select(COLUMNS)
    .single()
  if (error) {
    // Don't leave a file behind that no row points to.
    await supabase.storage.from(BUCKET).remove([storagePath])
    throw failure("Couldn't save the document", error)
  }
  return rowToDocument(data as DocumentRow)
}

// The file types auto-fill can read (DOCX can't be read by the AI).
export const DEC_PAGE_EXTENSIONS = ['pdf', 'png', 'jpg', 'jpeg']

// UPLOAD FOR AUTO-FILL: stores a dec page before its policy exists.
// Only the file is stored; no documents row yet (see attachDecPage).
export async function uploadDecPage(file: File): Promise<DecPageUpload> {
  const allowed = findAllowedType(file.name)
  if (!allowed || !DEC_PAGE_EXTENSIONS.includes(allowed.extension)) {
    throw new Error('Auto-fill can read PDF, PNG and JPG files only.')
  }
  if (file.size > MAX_FILE_SIZE) throw new Error('Files must be 10 MB or smaller.')

  const { data: sessionData } = await supabase.auth.getSession()
  const userId = sessionData.session?.user.id
  if (!userId) throw new Error('You are logged out. Please log in again.')

  const storagePath = `${userId}/autofill/${crypto.randomUUID()}.${allowed.extension}`
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(storagePath, file, { contentType: allowed.mimeType, upsert: false })
  if (error) throw failure("Couldn't upload the file", error)

  return {
    storagePath,
    fileName: shortFileName(file.name),
    fileType: allowed.mimeType,
    fileSize: file.size,
    summary: '',
    extractionDone: false,
  }
}

// ATTACH: after the new policy is saved, links the uploaded dec page to it
// as a 'Policy Declaration' document, with what the AI read.
export async function attachDecPage(policyId: number, upload: DecPageUpload): Promise<PolicyDocument> {
  const { data, error } = await supabase
    .from('documents')
    .insert({
      policy_id: policyId,
      file_name: upload.fileName,
      file_type: upload.fileType,
      file_size: upload.fileSize,
      category: 'Policy Declaration',
      storage_path: upload.storagePath,
      extracted_summary: upload.summary === '' ? null : upload.summary,
      extraction_status: upload.extractionDone ? 'done' : 'failed',
    })
    .select(COLUMNS)
    .single()
  if (error) throw failure("Couldn't attach your dec page to the policy", error)
  return rowToDocument(data as DocumentRow)
}

// DELETE: removes the row, then the file.
// The row goes first: if removing the file then fails, the document is still
// gone from the app (only an invisible leftover file remains). The other order
// could leave a document in the list whose file no longer exists.
export async function deleteDocument(doc: PolicyDocument): Promise<void> {
  const { error } = await supabase.from('documents').delete().eq('id', doc.id)
  if (error) throw failure("Couldn't delete the document", error)
  await removeStoredFiles([doc.storagePath])
}

// Removes files from the bucket. Used after their rows are already deleted
// (by deleteDocument, or by deleting a whole policy), so a failure here is
// only logged in the console (F12), not shown as an error.
export async function removeStoredFiles(storagePaths: string[]): Promise<void> {
  const paths = storagePaths.filter((path) => path !== '')
  if (paths.length === 0) return
  const { error } = await supabase.storage.from(BUCKET).remove(paths)
  if (error) console.error("Couldn't remove stored files", error)
}

// The storage paths of one policy's files. Needed BEFORE a policy is deleted,
// because deleting the policy also deletes its document rows.
export async function fetchPolicyFilePaths(policyId: number): Promise<string[]> {
  const { data, error } = await supabase
    .from('documents')
    .select('storage_path')
    .eq('policy_id', policyId)
  if (error) throw failure("Couldn't delete the policy's documents", error)
  return (data as { storage_path: string | null }[]).map((row) => row.storage_path ?? '')
}

// OPEN / DOWNLOAD: a link to the file that works for 60 seconds.
// With asDownload, the browser saves the file under its original name
// instead of showing it.
export async function getDocumentLink(doc: PolicyDocument, asDownload: boolean): Promise<string> {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(doc.storagePath, LINK_LIFETIME_SECONDS, {
      download: asDownload ? doc.fileName : false,
    })
  if (error) throw failure("Couldn't open the document", error)
  return data.signedUrl
}

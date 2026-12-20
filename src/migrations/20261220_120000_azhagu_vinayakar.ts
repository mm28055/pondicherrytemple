import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

/* The Vinayaka shrine at Vedapuriswara Koyil is Azhagu Vinayakar (user, 20 Dec
   2026), not "Adigu", as three field notes had it (21 May, 14 September, 24 November:
   their Tamil is in content/noteBodiesTa). Only that word is changed, in each
   note's text as it is now, so it can run again. */

const FROM = 'Adigu Vinayak'
const TO = 'Azhagu Vinayak'

/** The rich text with every text node's words changed; the same object if nothing changed. */
const replaced = (node: any): any => {
  if (!node || typeof node !== 'object') return node
  if (node.type === 'text' && typeof node.text === 'string' && node.text.includes(FROM)) return { ...node, text: node.text.split(FROM).join(TO) }
  let changed = false
  const out: any = Array.isArray(node) ? [] : {}
  for (const [k, v] of Object.entries(node)) {
    const w = replaced(v)
    if (w !== v) changed = true
    out[k] = w
  }
  return changed ? out : node
}

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  await azhaguVinayakar({ payload, req })
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // the name put right is kept
}

export async function azhaguVinayakar({ payload, req }: Pick<MigrateUpArgs, 'payload' | 'req'>): Promise<void> {
  const quiet = { req, overrideAccess: true, depth: 0, context: { skipRevalidate: true } } as const
  const notes = (await payload.find({ collection: 'field-notes', limit: 0, pagination: false, ...quiet } as any)).docs as any[]
  let n = 0
  for (const note of notes) {
    const body = replaced(note.body)
    if (body === note.body) continue
    await payload.update({ collection: 'field-notes', id: note.id, data: { body, slug: note.slug, _status: note._status }, draft: false, ...quiet } as any)
    payload.logger.info(`Azhagu Vinayakar: ${note.slug}`)
    n++
  }
  payload.logger.info(`Azhagu Vinayakar: ${n} field notes`)
}

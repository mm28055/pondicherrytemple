import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

/* "Nandhikeswara's Day" (27 Nov 2026): the swamigal is Nadu Shanmuga Velayutha
   Swamigal at his samadhi too, as in the rest of the note (the user, 4 Dec
   2026). Only the word "Nada" before his name changes, working from the note
   as it is. */
const SLUG = '2026-11-27-nandhikeswaras-day'

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  await naduSwamigal({ payload, req })
}

export async function down(_: MigrateDownArgs): Promise<void> {}

export async function naduSwamigal({ payload, req }: Pick<MigrateUpArgs, 'payload' | 'req'>): Promise<void> {
  const quiet = { req, overrideAccess: true, depth: 0, context: { skipRevalidate: true } } as const
  const note = (await payload.find({ collection: 'field-notes', where: { slug: { equals: SLUG } }, limit: 1, draft: true, ...quiet } as any)).docs[0] as any
  if (!note?.body) return
  let changed = false
  const fix = (n: any): any => {
    if (n.type === 'text' && /\bNada Shanmuga/.test(n.text)) {
      changed = true
      return { ...n, text: n.text.replace(/\bNada Shanmuga/g, 'Nadu Shanmuga') }
    }
    return n.children ? { ...n, children: n.children.map(fix) } : n
  }
  const root = fix(note.body.root)
  if (!changed) return
  await payload.update({
    collection: 'field-notes',
    id: note.id,
    data: { body: { ...note.body, root } },
    draft: false,
    ...quiet,
  } as any)
  payload.logger.info('Nandhikeswara’s Day: Nadu Shanmuga Velayutha Swamigal at the samadhi')
}

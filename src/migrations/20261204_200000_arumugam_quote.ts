import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

/* Indira Arumugam's words in "The Panchamurtis Watch the Fiery One Blaze"
   (24 Nov 2026) keep her own spelling, Karthigai, as printed (the user, 4 Dec
   2026); the rest of the site says Karthikai. Only that quoted paragraph is
   touched, working from the note as it is. */
const SLUG = '2026-11-24-the-panchamurtis-watch-the-fiery-one-blaze'
const QUOTE = /embodies the veneration of the elements/

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  await arumugamQuote({ payload, req })
}

export async function down(_: MigrateDownArgs): Promise<void> {}

export async function arumugamQuote({ payload, req }: Pick<MigrateUpArgs, 'payload' | 'req'>): Promise<void> {
  const quiet = { req, overrideAccess: true, depth: 0, context: { skipRevalidate: true } } as const
  const note = (await payload.find({ collection: 'field-notes', where: { slug: { equals: SLUG } }, limit: 1, draft: true, ...quiet } as any)).docs[0] as any
  if (!note?.body) return
  let changed = false
  const paragraphs = note.body.root.children.map((p: any) => {
    const texts = (p.children ?? []).filter((c: any) => c.type === 'text')
    if (!texts.some((c: any) => QUOTE.test(c.text))) return p
    return {
      ...p,
      children: p.children.map((c: any) => {
        if (c.type !== 'text' || !/Karthikai/.test(c.text)) return c
        changed = true
        return { ...c, text: c.text.replace(/Karthikai/g, 'Karthigai') }
      }),
    }
  })
  if (!changed) return
  await payload.update({
    collection: 'field-notes',
    id: note.id,
    data: { body: { ...note.body, root: { ...note.body.root, children: paragraphs } } },
    draft: false,
    ...quiet,
  } as any)
  payload.logger.info('Arumugam quotation: Karthigai, as printed')
}

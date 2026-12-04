import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

/* The swamigal of Nandhikeswara Koyil is "Nadu Shanmuga Velayutha Swamigal",
   that name and that spelling everywhere (the user, 5 Dec 2026). Every way it
   was written (Nadu, Naadu, Nadou; Shanmuga, Shanmugha; Velayudha, Velayuda,
   Velayutha) becomes Nadu Shanmuga Velayutha, and "Swami" after it Swamigal.
   "Mudaliar", his family's name where the notes tell of his life before
   (son of Nadu Sidambara Mudaliar, the bell he gave, the Council), stays.
   Working from each record as it is, only these words change. */
const PLACES: { collection: string; slug: string }[] = [
  { collection: 'field-notes', slug: '2026-11-27-nandhikeswaras-day' },
  { collection: 'field-notes', slug: '2026-10-10-a-special-amavasya-samadhi-abhishekam' },
  { collection: 'field-notes', slug: '2026-06-14-nandhikeswara-koyil-samadhi-abhishekam' },
  { collection: 'field-notes', slug: '2026-05-16-nandhikeswara-koyil-the-coincidence-of-amavasya-and-krittikai' },
  { collection: 'field-notes', slug: '2026-05-13-nandhikeswara-koyil-visit' },
  { collection: 'films', slug: '2026-05-17-the-video-snippets-compiled-here-are-of-the-following-scenes' },
  { collection: 'temples', slug: 'nandhikeswara' },
]

export const rightName = (s: string) =>
  s
    .replace(/\bNa(?:a?du|dou)\s+Shanmugh?a\s+Velay[uo][dt]h?a\b/g, 'Nadu Shanmuga Velayutha')
    .replace(/\bNadu Shanmuga Velayutha Swami\b/g, 'Nadu Shanmuga Velayutha Swamigal')

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  await swamigalName({ payload, req })
}

export async function down(_: MigrateDownArgs): Promise<void> {}

export async function swamigalName({ payload, req }: Pick<MigrateUpArgs, 'payload' | 'req'>): Promise<void> {
  const quiet = { req, overrideAccess: true, depth: 0, context: { skipRevalidate: true } } as const
  for (const { collection, slug } of PLACES) {
    const doc = (await payload.find({ collection: collection as any, where: { slug: { equals: slug } }, limit: 1, draft: true, ...quiet } as any)).docs[0] as any
    if (!doc) continue
    const fix = (v: any): any =>
      typeof v === 'string' ? rightName(v) : Array.isArray(v) ? v.map(fix) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fix(x)])) : v
    const data: Record<string, unknown> = {}
    for (const [field, value] of Object.entries(doc)) {
      if (['id', 'slug', 'createdAt', 'updatedAt', '_status'].includes(field)) continue
      const fixed = fix(value)
      if (JSON.stringify(fixed) !== JSON.stringify(value)) data[field] = fixed
    }
    if (!Object.keys(data).length) continue
    await payload.update({ collection: collection as any, id: doc.id, data, draft: false, ...quiet } as any)
    payload.logger.info(`Nadu Shanmuga Velayutha Swamigal: ${collection} ${slug} (${Object.keys(data).join(', ')})`)
  }
}

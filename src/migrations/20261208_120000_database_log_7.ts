import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import log from './data/database-log-2026-12-08.json'
import { richText } from './20261031_120500_database_log_2'
import { withBreaks } from './20261118_120000_database_log_4'

/* The Database Log's entries of 6 and 7 December 2026 (data/database-log-2026-12-08.json):
   the Jyotimaya Ayyappa Sangam's Sahasranama Archanai and Shankhabhishekam at
   Mutthumariamman, and the third Karthikai Somavaram at Vedapuriswara (its eve
   too), Kannika Parameswari and Nandhikeswara.
   - the festivals and rituals Archanai (on the user's list of 1 Dec, with no
     entry of its own until now) and Pancha Linga Puja;
   - its five field notes, in the site's spellings;
   - the calendar: each note's occasion at each of its temples;
   - the photo sets of those days, made here (their photographs, with the
     captions their file names give, are uploaded after), each beside its note.
   Only what is not there already, so it can run again. */

type Log = typeof log
const noonIST = (day: string) => `${day}T06:30:00.000Z`

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await databaseLog7Data({ db, payload, req })
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // what was added is kept: it may have been edited since
}

const NEW_OBSERVANCES = [
  { slug: 'archanai', name: 'Archanai', tamil: 'அர்ச்சனை', kind: 'ritual' },
  { slug: 'pancha-linga-puja', name: 'Pancha Linga Puja', tamil: 'பஞ்ச லிங்க பூசை', kind: 'ritual' },
]

const KANNIKA = 'Vācavi Kannika Paramecuvarī_Pondicherry'

// the photo sets of those days: folder (as the photo import names it), title, the note each goes beside
const SETS: { folder: string; title: string; date: string; note: string; temple: string }[] = [
  { folder: 'Mutthumariamman_Pondicherry/2026-12-06_Ayyappa Sangam Shankabhishekam', title: 'Ayyappa Sangam Shankhabhishekam', date: '2026-12-06', note: '2026-12-06-1008-sahasranama-archanai-for-om-sri-jyotimaya-ayyappa-swami', temple: 'mutthumariamman' },
  { folder: 'Vedapuriswara_Pondicherry/2026-12-06 Vedapuriswara Karthika Somavaram 3 Evening before', title: 'Karthikai Somavaram 3, the Evening Before', date: '2026-12-06', note: '2026-12-06-preparing-for-the-third-shankhabhishekam', temple: 'vedapuriswara' },
  { folder: 'Vedapuriswara_Pondicherry/2026-12-07 Vedapuriswara Karthika Somavaram 3', title: 'Karthikai Somavaram 3', date: '2026-12-07', note: '2026-12-07-nellikaya-lamps-for-the-third-karthikai-somavaram', temple: 'vedapuriswara' },
  { folder: `${KANNIKA}/2026-12-07 Karthika Somavaram 3 Pancha Linga Puja`, title: 'Karthikai Somavaram 3, Pancha Linga Puja', date: '2026-12-07', note: '2026-12-07-calling-siva-in-the-pancha-bhootas', temple: 'kanniga-parameswari' },
  { folder: 'Nandhikeswara_Pondicherry/2026-12-07 Karthika Somavaram 3 Shankhabhishekam', title: 'Karthikai Somavaram 3, Shankhabhishekam', date: '2026-12-07', note: '2026-12-07-a-valampuri-shankhabhishekam', temple: 'nandhikeswara' },
]

export async function databaseLog7Data({ payload, req }: Pick<MigrateUpArgs, 'db' | 'payload' | 'req'>): Promise<void> {
  const quiet = { req, overrideAccess: true, depth: 0, context: { skipRevalidate: true } } as const
  const data = log as Log
  const idOf = (r: any): number | undefined => (r == null ? undefined : typeof r === 'object' ? r.id : r)
  const one = async (collection: string, slug: string) =>
    (await payload.find({ collection, where: { slug: { equals: slug } }, limit: 1, draft: true, ...quiet } as any)).docs[0] as any
  const setByFolder = async (folder: string) => {
    for (const f of new Set([folder.normalize('NFC'), folder.normalize('NFD'), folder])) {
      const s = (await payload.find({ collection: 'photo-sets', where: { folder: { equals: f } }, limit: 1, joins: false, ...quiet } as any)).docs[0] as any
      if (s) return s
    }
    return undefined
  }
  const town = await one('regions', 'pondicherry')
  if (!town) return

  // 1. the new festivals and rituals
  for (const o of NEW_OBSERVANCES)
    if (!(await one('observances', o.slug)))
      await payload.create({ collection: 'observances', data: { ...o, gloss: 'To be written', _status: 'published' }, draft: false, ...quiet } as any)

  const observanceId = new Map<string, number>()
  for (const o of (await payload.find({ collection: 'observances', limit: 0, pagination: false, draft: true, ...quiet } as any)).docs as any[])
    observanceId.set(o.slug, o.id)
  const templeId = new Map<string, number>()
  const templeRegion = new Map<string, number>()
  for (const t of (await payload.find({ collection: 'temples', limit: 0, pagination: false, draft: true, ...quiet } as any)).docs as any[]) {
    templeId.set(t.slug, t.id)
    templeRegion.set(t.slug, idOf(t.region)!)
  }
  const ids = (slugs: string[], map: Map<string, number>, what: string) =>
    slugs.map((s) => {
      const id = map.get(s)
      if (id === undefined) throw new Error(`No ${what} "${s}"`)
      return id
    })

  // 2. the field notes
  const noteId = new Map<string, number>()
  for (const n of data.notes) {
    const had = await one('field-notes', n.slug)
    if (had) {
      noteId.set(n.slug, had.id)
      continue
    }
    const doc = await payload.create({
      collection: 'field-notes',
      data: {
        title: n.title,
        date: noonIST(n.date),
        occasion: n.occasion,
        temples: ids(n.temples, templeId, 'temple'),
        observances: ids(n.observances, observanceId, 'festival or ritual'),
        body: withBreaks(richText(n.body as any)) as never,
        slug: n.slug,
        region: town.id,
        _status: 'published',
      },
      draft: false,
      ...quiet,
    } as any)
    noteId.set(n.slug, doc.id)
  }

  // 3. the calendar: the note's occasion at each of its temples
  for (const n of data.notes) {
    const fieldNote = noteId.get(n.slug)!
    const tags = ids(n.observances, observanceId, 'festival or ritual')
    for (const temple of ids(n.temples, templeId, 'temple')) {
      const that = (
        await payload.find({
          collection: 'occasions',
          where: { and: [{ date: { equals: noonIST(n.date) } }, { temple: { equals: temple } }] },
          limit: 0,
          pagination: false,
          ...quiet,
        } as any)
      ).docs as any[]
      const day = that.find((o) => o.label === n.occasion)
      if (!day) {
        await payload.create({
          collection: 'occasions',
          data: { date: noonIST(n.date), temple, label: n.occasion, observances: tags, fieldNote },
          ...quiet,
        } as any)
        continue
      }
      const had = ((day.observances ?? []) as any[]).map(idOf) as number[]
      const observances = [...new Set([...had, ...tags])]
      if (idOf(day.fieldNote) !== fieldNote || observances.length !== had.length)
        await payload.update({ collection: 'occasions', id: day.id, data: { observances, fieldNote }, ...quiet } as any)
    }
  }

  // 4. the photo sets, beside their notes
  for (const s of SETS) {
    const fieldNote = noteId.get(s.note)
    const set = await setByFolder(s.folder)
    if (!set)
      await payload.create({
        collection: 'photo-sets',
        data: {
          title: s.title,
          date: noonIST(s.date),
          folder: s.folder.normalize('NFC'),
          temples: [templeId.get(s.temple)!],
          region: templeRegion.get(s.temple) ?? town.id,
          ...(fieldNote ? { fieldNote } : {}),
        },
        ...quiet,
      } as any)
    else if (fieldNote && idOf(set.fieldNote) !== fieldNote)
      await payload.update({ collection: 'photo-sets', id: set.id, data: { fieldNote }, ...quiet } as any)
  }

  payload.logger.info(`Database Log, 6 and 7 December: ${data.notes.length} field notes, ${SETS.length} photo sets`)
}

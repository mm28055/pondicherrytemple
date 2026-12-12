import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import log from './data/database-log-2026-12-12.json'
import { richText } from './20261031_120500_database_log_2'
import { withBreaks } from './20261118_120000_database_log_4'

/* The Database Log's entries of 10 December 2026 (data/database-log-2026-12-12.json):
   the balasthapanam homam and bhoomi puja at Kamakshi Amman, on the way to its
   Kumbhabhishekam, and the first day of the Adhyayana Utsavam at Varadaraja
   Perumal.
   - the festivals and rituals Kumbhabhishekam (on the user's list as
     "Balalayam/Kumbhabhishekam"), Thiruppani and Balasthapanam (parts of it,
     with Balalayam), Adhyayana Utsavam and Pagalpatthu (a part of it);
   - its two field notes, in the site's spellings;
   - the calendar: each note's occasion at its temple;
   - the photo sets of that day, made here (their photographs, with the
     captions their file names give, are uploaded after), each beside its note;
   - three slips in notes of 7 December, word for word in each record as it is.
   Only what is not there already, so it can run again. */

type Log = typeof log
const noonIST = (day: string) => `${day}T06:30:00.000Z`

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await databaseLog8Data({ db, payload, req })
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // what was added is kept: it may have been edited since
}

const NEW_OBSERVANCES = [
  { slug: 'kumbhabhishekam', name: 'Kumbhabhishekam', tamil: 'கும்பாபிஷேகம்', kind: 'ritual' },
  { slug: 'thiruppani', name: 'Thiruppani', tamil: 'திருப்பணி', kind: 'ritual' },
  { slug: 'balasthapanam', name: 'Balasthapanam', tamil: 'பாலஸ்தாபனம்', kind: 'ritual' },
  { slug: 'adhyayana-utsavam', name: 'Adhyayana Utsavam', tamil: 'அத்யயன உற்சவம்', kind: 'festival' },
  { slug: 'pagalpatthu', name: 'Pagalpatthu', tamil: 'பகல்பத்து', kind: 'festival' },
]

// the photo sets of that day: folder (as the photo import names it), title, the note each goes beside
const SETS: { folder: string; title: string; date: string; note: string; temple: string }[] = [
  {
    folder: 'Kamatchi Amman_Pondicherry/2026-12-10_Balastapana Homam and Bhoomi puja',
    title: 'Balasthapana Homam and Bhoomi Puja',
    date: '2026-12-10',
    note: '2026-12-10-a-next-major-step-towards-the-thiruppani',
    temple: 'kamakshi-amman',
  },
  {
    folder: 'Varadarāja Perumal_Pondicherry/2026-12-10_Adyayana Utsavam Pagal Patthu Arambham Day 1',
    title: 'Adhyayana Utsavam Day 1, Pagalpatthu Aarambham',
    date: '2026-12-10',
    note: '2026-12-10-pagalpatthu-aarambham',
    temple: 'varadaraja-perumal',
  },
]

// slips in notes already on the site (user, 12 Dec 2026): note, the words as they are, as they should be
const SLIPS: [string, string, string][] = [
  ['2026-12-07-a-valampuri-shankhabhishekam', 'another sort of movment', 'another sort of movement'],
  ['2026-12-07-a-valampuri-shankhabhishekam', 'Lightening whelk', 'Lightning whelk'],
  ['2026-12-07-nellikaya-lamps-for-the-third-karthikai-somavaram', 'a miniscule quantity', 'a minuscule quantity'],
]

/** The rich text with every text node's words changed; the same object if nothing changed. */
const replaced = (node: any, from: string, to: string): any => {
  if (!node || typeof node !== 'object') return node
  if (node.type === 'text' && typeof node.text === 'string' && node.text.includes(from)) return { ...node, text: node.text.split(from).join(to) }
  let changed = false
  const out: any = Array.isArray(node) ? [] : {}
  for (const [k, v] of Object.entries(node)) {
    const w = replaced(v, from, to)
    if (w !== v) changed = true
    out[k] = w
  }
  return changed ? out : node
}

export async function databaseLog8Data({ payload, req }: Pick<MigrateUpArgs, 'db' | 'payload' | 'req'>): Promise<void> {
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

  // 5. the slips, in each note as it is now
  let slips = 0
  for (const [slug, from, to] of SLIPS) {
    // the published note (a note with no draft has no "latest" copy to find)
    const note = (await payload.find({ collection: 'field-notes', where: { slug: { equals: slug } }, limit: 1, ...quiet } as any)).docs[0] as any
    if (!note?.body) continue
    const body = replaced(note.body, from, to)
    if (body === note.body) continue
    await payload.update({ collection: 'field-notes', id: note.id, data: { body, _status: 'published' }, draft: false, ...quiet } as any)
    slips++
  }

  payload.logger.info(`Database Log, 10 December: ${data.notes.length} field notes, ${SETS.length} photo sets, ${slips} slips put right`)
}

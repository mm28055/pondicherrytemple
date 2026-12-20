import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import log from './data/database-log-2026-12-20.json'
import { richText } from './20261031_120500_database_log_2'
import { withBreaks } from './20261118_120000_database_log_4'

/* The Database Log's entries of 14 to 20 December 2026 (data/database-log-2026-12-20.json):
   the fourth Karthikai Somavaram, the Adhyayana Utsavam (at Chetty Koyil,
   Varadaraja Perumal and Thiruvahindrapuram), the first day of Margazhi,
   Vaikuntha Ekadashi and a Thiruvasagam Muttrothal.
   - the festivals and rituals Nalvar Utsavam (a page of its own, for the
     Manikkavasagar and Thirugnanasambandar Utsavams: lib/festivalList
     PARTS_OF), Margazhi Masam Observances, Raapatthu and Vaikuntha Ekadashi
     (parts of the Adhyayana Utsavam);
   - its eight field notes, in the site's spellings; the note of 2 June on the
     Thirugnanasambandar Utsavam, and that day, tagged with it;
   - the calendar: each note's occasion at its temples;
   - the photo sets of those days, and those of Draupadi Amman's Agni Vasanta
     Thiruvizha not here before (28 July to 3 August), made here (their
     photographs are uploaded after), each beside its note: a set with no note
     named goes beside its temple's of that day;
   - two of Draupadi Amman's sets, named by the temple's address till now,
     given their names (by the notes of their days).
   Only what is not there already, so it can run again. */

type Log = typeof log
const noonIST = (day: string) => `${day}T06:30:00.000Z`

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await databaseLog9Data({ db, payload, req })
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // what was added is kept: it may have been edited since
}

const NEW_OBSERVANCES = [
  { slug: 'nalvar-utsavam', name: 'Nalvar Utsavam', tamil: 'நால்வர் உற்சவம்', kind: 'festival' },
  { slug: 'manikkavasagar-utsavam', name: 'Manikkavasagar Utsavam', tamil: 'மாணிக்கவாசகர் உற்சவம்', kind: 'festival' },
  { slug: 'thirugnanasambandar-utsavam', name: 'Thirugnanasambandar Utsavam', tamil: 'திருஞானசம்பந்தர் உற்சவம்', kind: 'festival' },
  { slug: 'margazhi-masam', name: 'Margazhi Masam Observances', tamil: 'மார்கழி மாத அனுஷ்டானங்கள்', kind: 'ritual' },
  { slug: 'raapatthu', name: 'Raapatthu', tamil: 'ராப்பத்து', kind: 'festival' },
  { slug: 'vaikuntha-ekadashi', name: 'Vaikuntha Ekadashi', tamil: 'வைகுண்ட ஏகாதசி', kind: 'festival' },
]

// the photo sets: folder (as the photo import names it), title, day, the note each goes beside (none
// named: its temple's of that day), and its temple (none: Pondicherry's Hindu Ethos)
const SETS: [folder: string, title: string, date: string, note: string, temple: string][] = [
  ['Vedapuriswara_Pondicherry/SELECT 2026-12-14 Vedapuriswara Somavaram 4 Dewan Ubhayam 108 Shankhabhishekam', 'Karthikai Somavaram 4, 108 Shankhabhishekam', '2026-12-14', '2026-12-14-one-last-shankhabhishekam', 'vedapuriswara'],
  ['Kāḻattīsvarar Chetty Koyil_Pondicherry/2026-12-14 Chetty Koyil Somavaram 4 Shankhabhishekam', 'Karthikai Somavaram 4, Shankhabhishekam', '2026-12-14', '2026-12-14-one-last-shankhabhishekam', 'chetty-koil'],
  ['Kāḻattīsvarar Chetty Koyil_Pondicherry/2026-12-15_Adhyayana Pagalpatthu  Day 6', 'Adhyayana Utsavam Day 6, Pagalpatthu', '2026-12-15', '2026-12-15-chetty-koyil-sri-adhyayana-utsavam-day-6', 'chetty-koil'],
  ['Varadarāja Perumal_Pondicherry/2026-12-15_Adhyayana Pagalpatthu  Day 6', 'Adhyayana Utsavam Day 6, Pagalpatthu', '2026-12-15', '2026-12-15-varadaraja-perumal-koyil-sri-adhyayana-utsavam-day-6', 'varadaraja-perumal'],
  ['Vedapuriswara_Pondicherry/2026-12-15_visit', 'Visit', '2026-12-15', '', 'vedapuriswara'],
  ['Vedapuriswara_Pondicherry/2026-12-16_Margazhi 1_Manickavasagar Utsavam Day 2', 'Margazhi 1, Manikkavasagar Utsavam Day 2', '2026-12-16', '2026-12-16-the-brahmamuhurtam-of-the-gods-margazhi-begins', 'vedapuriswara'],
  ['Varadarāja Perumal_Pondicherry/2026-12-16_Margazhi 1', 'Margazhi 1', '2026-12-16', '2026-12-16-the-brahmamuhurtam-of-the-gods-margazhi-begins', 'varadaraja-perumal'],
  ['Kamatchi Amman_Pondicherry/2026-12-16 Kamakshi Amman Margazhi Day 1 Kolam', 'Margazhi 1, Kolam', '2026-12-16', '2026-12-16-the-brahmamuhurtam-of-the-gods-margazhi-begins', 'kamakshi-amman'],
  ['other/Thiruvahindrapuram/2026-12-18_Adhyayana Pagalpatthu Day 9', 'Adhyayana Utsavam Day 9, Pagalpatthu', '2026-12-18', '2026-12-18-thiruvahindrapuram-does-not-disappoint', 'devanathaswamy-thirukoil'],
  ['Varadarāja Perumal_Pondicherry/2026-12-19_Adhyayana Pagalpatthu Day 10_Nachiyar', 'Adhyayana Utsavam Day 10, Nachiyar Thirukolam', '2026-12-19', '2026-12-19-nachiyar-thirukolam-at-the-conclusion-of-pagalpatthu', 'varadaraja-perumal'],
  ['Varadarāja Perumal_Pondicherry/2026-12-20_Vaikuntha Ekadashi', 'Vaikuntha Ekadashi', '2026-12-20', '2026-12-20-the-greatest-crowds-at-heavens-doors', 'varadaraja-perumal'],
  ['Kāḻattīsvarar Chetty Koyil_Pondicherry/2026-12-20_Vaikuntha Ekadashi', 'Vaikuntha Ekadashi', '2026-12-20', '2026-12-20-the-greatest-crowds-at-heavens-doors', 'chetty-koil'],
  ['Vācavi Kannika Paramecuvarī_Pondicherry/2026-12-20_Vaikuntha Ekadashi', 'Vaikuntha Ekadashi', '2026-12-20', '2026-12-20-the-greatest-crowds-at-heavens-doors', 'kanniga-parameswari'],
  ['other/2026-12-20_Goubert Market_Dwadashi Paranai Vegetables', 'Goubert Market, Dwadashi Paranai Vegetables', '2026-12-20', '2026-12-20-the-greatest-crowds-at-heavens-doors', ''],
  ['other/2026-12-20_Streets Margazhi Kolam', 'Margazhi Kolam on the Streets', '2026-12-20', '', ''],
  ['Nandhikeswara_Pondicherry/2026-12-20_Margazhi Manickavasagar Muttrothal', 'Thiruvasagam Muttrothal', '2026-12-20', '2026-12-20-thiruvasagam-muttrothal', 'nandhikeswara'],
  ['Droupathi Amman_Pondicherry/2026-07-28_Annapurni_Damanam on Amman', 'Annapurni Alankaram, Damanam on Amman', '2026-07-28', '', 'draupadi-amman'],
  ['Droupathi Amman_Pondicherry/2026-07-29 Day 11 Parashakti Alankaram', 'Parashakti Alankaram', '2026-07-29', '', 'draupadi-amman'],
  ['Droupathi Amman_Pondicherry/2026-07-30 Day 12 Thurs Rajarajeswari Alangaram', 'Rajarajeswari Alankaram', '2026-07-30', '', 'draupadi-amman'],
  ['Droupathi Amman_Pondicherry/2026-07-31 Day 13 Adi 3rd Velli Chandana Kaappu Droupadi Pirappam', 'Amman Pirappu Utsavam, Chandana Kaappu', '2026-07-31', '', 'draupadi-amman'],
  ['Droupathi Amman_Pondicherry/2026-08-01 Day 14 Sat Rajakumari alangaram', 'Rajakumari Alankaram, Arakku Maligai Eritthal', '2026-08-01', '', 'draupadi-amman'],
  ['Droupathi Amman_Pondicherry/2026-08-02 Day 15 Sun annam to Bakasura Muthialpet Mariamman Ground Andal Alangaram', 'Bakasuranukku Annam, Muthialpet Mariamman Ground', '2026-08-02', '', 'draupadi-amman'],
  ['Droupathi Amman_Pondicherry/2026-08-03 Day 16 Karaga Thiruvizha Malaiyidum alangaram', 'Karaga Thiruvizha, Maalaiyidum Alankaram', '2026-08-03', '', 'draupadi-amman'],
]

// sets named by the temple's address till now
const NAMED: Record<string, string> = {
  'Droupathi Amman_Pondicherry/2026-07-26': 'Dhanalakshmi Alankaram',
  'Droupathi Amman_Pondicherry/2026-08-06': 'Veera Panchali Alankaram',
}

// the festival that the note of 2 June 2026, and its day, are about
const SAMBANDAR = '2026-06-02-vedapuriswara-koyil-brahmotsavam-vidaiyatri-day-2'

export async function databaseLog9Data({ payload, req }: Pick<MigrateUpArgs, 'db' | 'payload' | 'req'>): Promise<void> {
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
  for (const [folder, title, date, beside, temple] of SETS) {
    const fieldNote = beside ? noteId.get(beside) : undefined
    const set = await setByFolder(folder)
    if (!set)
      await payload.create({
        collection: 'photo-sets',
        data: {
          title,
          date: noonIST(date),
          folder: folder.normalize('NFC'),
          temples: temple ? [templeId.get(temple)!] : [],
          ethos: !temple,
          region: templeRegion.get(temple) ?? town.id,
          ...(fieldNote ? { fieldNote } : {}),
        },
        ...quiet,
      } as any)
    else if (fieldNote && idOf(set.fieldNote) !== fieldNote)
      await payload.update({ collection: 'photo-sets', id: set.id, data: { fieldNote }, ...quiet } as any)
  }
  for (const [folder, title] of Object.entries(NAMED)) {
    const set = await setByFolder(folder)
    if (set?.title === 'draupadi-amman') await payload.update({ collection: 'photo-sets', id: set.id, data: { title }, ...quiet } as any)
  }

  // 5. the Thirugnanasambandar Utsavam of 2 June: its note and its day
  const sambandar = observanceId.get('thirugnanasambandar-utsavam')!
  const its = (await payload.find({ collection: 'field-notes', where: { slug: { equals: SAMBANDAR } }, limit: 1, ...quiet } as any)).docs[0] as any
  const day = ((await payload.find({ collection: 'occasions', where: { label: { contains: 'Thirugnanasambandar Utsavam' } }, limit: 1, ...quiet } as any)).docs[0] ?? null) as any
  const withIt = (doc: any) => [...new Set([...((doc.observances ?? []) as any[]).map(idOf), sambandar])]
  if (day && withIt(day).length !== (day.observances ?? []).length) await payload.update({ collection: 'occasions', id: day.id, data: { observances: withIt(day) }, ...quiet } as any)
  if (its && withIt(its).length !== (its.observances ?? []).length)
    await payload.update({ collection: 'field-notes', id: its.id, data: { observances: withIt(its), slug: its.slug, _status: 'published' }, draft: false, ...quiet } as any)

  payload.logger.info(`Database Log, 14 to 20 December: ${data.notes.length} field notes, ${SETS.length} photo sets`)
}

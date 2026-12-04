import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import log from './data/database-log-2026-12-04.json'
import { richText } from './20261031_120500_database_log_2'
import { withBreaks } from './20261118_120000_database_log_4'

/* The Database Log's entries of 23 November to 1 December 2026 (the update of
   4 December; data/database-log-2026-12-04.json): Karthikai Deepam, the
   Karthikai Somavarams, Nandhikeswara's Guru Puja, the end of Kanda Sashti at
   Ghousiga, Thiruvannamalai's Maha Deepam and Bhairava Jayanti.
   - Arunachaleswarar Koyil, Thiruvannamalai, a temple of its own;
   - the festivals and rituals Karthikai Deepam, Sokkapanai Utsavam and
     Bhairava Jayanti (one of the Jayantis); "Padayal" another name of
     Kumbha Padayal, where a padayal is tagged;
   - its seventeen field notes, in the site's spellings;
   - the calendar: each note's occasion at each of its temples;
   - the photo sets of those days, made here (their photographs are
     uploaded after), each beside its note.
   Only what is not there already, so it can run again. */

type Log = typeof log
const noonIST = (day: string) => `${day}T06:30:00.000Z`

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await databaseLog6Data({ db, payload, req })
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // what was added is kept: it may have been edited since
}

const NEW_OBSERVANCES = [
  { slug: 'karthikai-deepam', name: 'Karthikai Deepam', tamil: 'கார்த்திகை தீபம்', kind: 'festival' },
  { slug: 'sokkapanai-utsavam', name: 'Sokkapanai Utsavam', tamil: 'சொக்கப்பனை உற்சவம்', kind: 'ritual' },
  { slug: 'bhairava-jayanti', name: 'Bhairava Jayanti', tamil: 'பைரவ ஜயந்தி', kind: 'festival' },
]

const THIRUVANNAMALAI = 'arunachaleswarar-thiruvannamalai'
const CHETTY = 'Kāḻattīsvarar Chetty Koyil_Pondicherry'

// the photo sets of those days: folder (as the photo import names it), title, the note each goes beside
const SETS: { folder: string; title: string; date: string; note: string; temple: string }[] = [
  { folder: 'Vedapuriswara_Pondicherry/2026-11-23_AM_Monday Shankhabhishekam Karthikai Somavaram 1', title: 'AM Monday Shankhabhishekam, Karthikai Somavaram 1', date: '2026-11-23', note: '2026-11-23-second-kaalam-puja-and-shankhabhishekam', temple: 'vedapuriswara' },
  { folder: 'Nandhikeswara_Pondicherry/2026-11-23 Karthikai Somavaram 1_Bharani Deepam', title: 'Karthikai Somavaram 1, Bharani Deepam', date: '2026-11-23', note: '2026-11-23-lighting-bharani-under-bharani', temple: 'nandhikeswara' },
  { folder: 'Vedapuriswara_Pondicherry/2026-11-24_Karthikai Deepam AM', title: 'Karthikai Deepam, AM', date: '2026-11-24', note: '2026-11-24-bharani-deepam-in-the-early-morning', temple: 'vedapuriswara' },
  { folder: `${CHETTY}/2026-11-24_Karthikai Deepam AM`, title: 'Karthikai Deepam, AM', date: '2026-11-24', note: '2026-11-24-bharani-deepam-in-the-early-morning', temple: 'chetty-koil' },
  { folder: 'Siva Subramaniaswamy_Lawspet_Pondicherry/2026-11-24_Karthikai Deepam AM', title: 'Karthikai Deepam, AM', date: '2026-11-24', note: '2026-11-24-bharani-deepam-in-the-early-morning', temple: 'siva-subramania-lawspet' },
  { folder: 'Vedapuriswara_Pondicherry/2026-11-24_Karthikai Deepam PM Sokkapanai Utsavam', title: 'Karthikai Deepam, PM Sokkapanai Utsavam', date: '2026-11-24', note: '2026-11-24-the-panchamurtis-watch-the-fiery-one-blaze', temple: 'vedapuriswara' },
  { folder: 'Varadarāja Perumal_Pondicherry/2026-11-24_Karthikai Deepam_Thirumangai Alvar Utsavam Conluding Yethir Sevai', title: 'Karthikai Deepam, Thirumangai Alvar Utsavam Concluding Yethir Sevai', date: '2026-11-24', note: '2026-11-24-deepam-and-an-alvar-utsavam', temple: 'varadaraja-perumal' },
  { folder: 'Ghousiga Balasubramania Swamy_Pondicherry/2026-11-24_Skanda Sashti Day 15_Karthikai Deepam PM', title: 'Kanda Sashti Day 15, Karthikai Deepam PM', date: '2026-11-24', note: '2026-11-24-evoking-annamalaiyar-near-the-pondicherry-railway-station', temple: 'ghousika-balasubramaniar' },
  { folder: 'Nandhikeswara_Pondicherry/2026-11-27_Guru Puja_Karthikai Thiruvathirai', title: 'Guru Puja, Karthikai Thiruvathirai', date: '2026-11-27', note: '2026-11-27-nandhikeswaras-day', temple: 'nandhikeswara' },
  { folder: `${CHETTY}/2026-11-27_Masa Karthikai Thiruvathirai_Saiva Siddhanta Thiruttondru Manram`, title: 'Karthikai Thiruvathirai, Saiva Siddhanta Thiruttondru Manram', date: '2026-11-27', note: '2026-11-27-a-thiruvathirai-friday', temple: 'chetty-koil' },
  { folder: 'Ghousiga Balasubramania Swamy_Pondicherry/2026-11-27_Skanda Sashti Day 18_Unjal', title: 'Kanda Sashti Day 18, Unjal', date: '2026-11-27', note: '2026-11-27-skanda-comes-to-swing', temple: 'ghousika-balasubramaniar' },
  { folder: '2026-11-28 Arunachaleswar Midnight Run Karthika Maha Deepam', title: 'Midnight Run, Karthikai Maha Deepam', date: '2026-11-28', note: '2026-11-28-searching-in-the-cloudy-dark-for-the-thiruvannamalai-deepam', temple: THIRUVANNAMALAI },
  { folder: 'Vedapuriswara_Pondicherry/2026-11-29_PM_Sunday Homam Karthikai Somavaram 2', title: 'PM Sunday Homam, Karthikai Somavaram 2', date: '2026-11-29', note: '2026-11-29-a-brahmin-group-sponsors-the-second-somavaram', temple: 'vedapuriswara' },
  { folder: 'Siva Subramaniaswamy_Lawspet_Pondicherry/2026-11-30_Bhairava Utsava Murti Pratishtha', title: 'Bhairava Utsava Murti Pratishtha', date: '2026-11-30', note: '2026-11-30-bringing-bhairava-into-being', temple: 'siva-subramania-lawspet' },
  { folder: 'Kamatchi Amman_Pondicherry/2026-11-30_Ayyappa Shrine for Sabarimala', title: 'Ayyappa Shrine for Sabarimala', date: '2026-11-30', note: '2026-11-30-sharanam-ayyappa', temple: 'kamakshi-amman' },
  { folder: 'Aṅkāḷamman _Muthialpet_Pondicherry/2026-11-30_Karthikai Somavaram 2', title: 'Karthikai Somavaram 2', date: '2026-11-30', note: '2026-11-30-sharanam-ayyappa', temple: 'angala-parameswari' },
  // with the three of Sunday night's Bhairava abhishekam (29 Nov), as the note says
  { folder: `${CHETTY}/2026-11-30_Karthikai Somavaram 2 ; ${CHETTY}/2026-11-29_visit`, title: 'Karthikai Somavaram 2', date: '2026-11-30', note: '2026-11-30-karthikai-somavaram-chandrasekara-veethi-purappadu', temple: 'chetty-koil' },
  { folder: 'Siva Subramaniaswamy_Lawspet_Pondicherry/2026-12-01_Bhairava Jayanti_Shanmukharchanai_Laksharchanai_Chandana Kaappu_Padayal', title: 'Bhairava Jayanti, Shanmukharchanai, Laksharchanai, Chandana Kaappu, Padayal', date: '2026-12-01', note: '2026-12-01-a-hundred-thousand-flowers-for-the-shiny-new-bhairava', temple: 'siva-subramania-lawspet' },
  { folder: 'Vedapuriswara_Pondicherry/2026-12-01_Bhairava Jayanti', title: 'Bhairava Jayanti', date: '2026-12-01', note: '2026-12-01-not-just-any-tuesday-not-just-any-theipirai-ashtami', temple: 'vedapuriswara' },
  { folder: `${CHETTY}/2026-12-01_Bhairava Jayanti`, title: 'Bhairava Jayanti', date: '2026-12-01', note: '2026-12-01-not-just-any-tuesday-not-just-any-theipirai-ashtami', temple: 'chetty-koil' },
]

export async function databaseLog6Data({ payload, req }: Pick<MigrateUpArgs, 'db' | 'payload' | 'req'>): Promise<void> {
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
  const around = await one('regions', 'in-and-around-pondicherry')
  if (!town || !around) return

  // 1. Arunachaleswarar Koyil, Thiruvannamalai
  if (!(await one('temples', THIRUVANNAMALAI)))
    await payload.create({
      collection: 'temples',
      data: {
        knownAs: 'Arunachaleswarar Koyil',
        name: 'Arunachaleswarar Koyil',
        shortName: 'Thiruvannamalai',
        deityGroup: 'shiva',
        street: 'Thiruvannamalai',
        faces: 'east',
        coordinates: { lat: 12.2319, lng: 79.0677 },
        slug: THIRUVANNAMALAI,
        region: around.id,
        listed: true,
        _status: 'published',
      },
      draft: false,
      ...quiet,
    } as any)

  // 2. the new festivals and rituals; Padayal, another name of Kumbha Padayal
  for (const o of NEW_OBSERVANCES)
    if (!(await one('observances', o.slug)))
      await payload.create({ collection: 'observances', data: { ...o, gloss: 'To be written', _status: 'published' }, draft: false, ...quiet } as any)
  const kumbha = await one('observances', 'kumbha-padayal')
  if (kumbha && !/(^|,\s*)Padayal(\s*,|$)/.test(kumbha.alsoKnownAs ?? ''))
    await payload.update({
      collection: 'observances',
      id: kumbha.id,
      data: { alsoKnownAs: [kumbha.alsoKnownAs, 'Padayal'].filter(Boolean).join(', ') },
      draft: false,
      ...quiet,
    } as any)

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
  const regionOf = (temples: string[]) =>
    temples.length && temples.every((t) => templeRegion.get(t) === around.id) ? around.id : town.id

  // 3. the field notes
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
        region: regionOf(n.temples),
        _status: 'published',
      },
      draft: false,
      ...quiet,
    } as any)
    noteId.set(n.slug, doc.id)
  }

  // 4. the calendar: the note's occasion at each of its temples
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

  // 5. the photo sets, beside their notes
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

  payload.logger.info(`Database Log, 23 November to 1 December: ${data.notes.length} field notes, ${SETS.length} photo sets`)
}

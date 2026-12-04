import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-postgres'
import add from './data/photo-tags-2026-12-04.json'

/* A hundred photographs' festival tags that the site's own tagging gave them
   on this computer but not on the live site (4 Dec 2026): Aadi Masam
   Observances on 40 of the Sedal Vizha of 24 July, Purattasi Masam
   Observances on 47 of Kannika Parameswari's of 26 September, Rama Navami
   Utsavam and Thirukalyanam on 13 of Kannika Parameswari's. By file name and
   festival slug; only a tag a photo does not have yet is added. */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  for (const [filename, slugs] of Object.entries(add as Record<string, string[]>))
    for (const slug of slugs)
      await db.execute(sql`
        INSERT INTO "media_rels" ("order", "parent_id", "path", "temples_id", "observances_id")
        SELECT COALESCE((SELECT MAX(r."order") FROM "media_rels" r WHERE r."parent_id" = m."id" AND r."path" = 'observances'), 0) + 1,
               m."id", 'observances', NULL, o."id"
        FROM "media" m, "observances" o
        WHERE m."filename" = ${filename} AND o."slug" = ${slug}
          AND NOT EXISTS (SELECT 1 FROM "media_rels" r WHERE r."parent_id" = m."id" AND r."path" = 'observances' AND r."observances_id" = o."id")`)
}

export async function down(_: MigrateDownArgs): Promise<void> {}

import { siteSearchIndex } from "@/lib/siteSearchIndex";

export const dynamic = "force-static";

/** What the search in the header goes by (lib/siteSearchIndex), asked for
    only once someone goes to search. In Tamil: /ta/search-index. */
export async function GET() {
  return Response.json(await siteSearchIndex(false));
}

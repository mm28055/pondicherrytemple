/* The festivals and rituals that have a place of their own on the Festivals &
   Rituals page (public and admin), from the user's list of 1 Dec 2026
   ("festivals-and-rituals-list (Dec 1 _ New).docx"): its names in bold, in
   its three parts. Every other festival or ritual on the site is a part of one
   of these, to be shown inside its page later; it keeps its own entry, tags
   and photographs, but is not listed on the page.

   A name here is matched to the site's entry by its name (or its slug),
   letters only, so "Abhishekam/Thirumanjanam" finds "Abhishekam / Thirumanjanam". */
export const FESTIVAL_PARTS: { title: string; names: string[] }[] = [
  {
    title: "Annual (Aggregatory)",
    names: ["Mahotsavam", "Aandu Vizha", "Navaratri Festival"],
  },
  {
    title: "Annual (Standalone)",
    names: [
      "Aadi Masam Observances",
      "Purattasi Masam Observances",
      "Karthikai Masam Observances",
      "Margazhi Masam Observances",
      "Thai Masam Observances",
    ],
  },
  {
    title: "Major Festivals and Rituals",
    names: [
      "Abhishekam/Thirumanjanam",
      "Alankaram",
      "Shodasha Upacharam",
      "Archanai",
      "Palliyarai Utsavam",
      "Dhvajarohanam",
      "Thirukalyanam",
      "Theerthavari",
      "Dhvajavarohanam",
      "Annadanam",
      "Homam",
      "Kumbhabhishekam",
      "Churnotsavam",
      "Gopuja",
      "Pattabhishekam",
      "Purappadu",
      "Sedal Vizha",
      "Vilakku Puja",
      "Nataraja Mahabhishekam",
      "Karaga Vizha",
      "Kumbha Padayal",
      "Chaturthi",
      "Amavasya",
      "Pournami",
      "Pradosham",
      "Krittikai",
      "Panca Paruva Utsavam",
      "Mahalakshmi Puja",
      "Satyanarayana Puja",
      "Kubera Yantra Archanai",
      "Rahu Kaala Durga Puja",
      "Bhakti Worship",
      "Agni Nakshatram",
      "Panduranga Bhaktotsavam",
      "Annabhishekam",
      "Varsha Pirappu",
      "Davanotsavam",
      "Alvar Utsavams",
      "Acharya Utsavam",
      "Nalvar Utsavam",
      "Jayanti/Thirunakshatram/Nakshatra Naal",
      "Mangani Thiruvizha",
      "Avani Moola Utsavam",
      "Panguni Utthiram",
      "Pavitrotsavam",
      "Vasanta Utsavam",
      "Maha Sankatahara Chaturthi",
      "Maha Vinayaka Chaturthi",
      "Chithirai Pournami",
      "Dhana Akarshana Puja",
      "Gajendra Moksham",
      "Guru Peyarchi",
      "Deepavali",
      "Rama Navami Utsavam",
      "Periyandavar Puja",
      "Rahu Ketu Peyarchi",
      "Preparatory Pujas",
      "Vidaiyatri",
      "Shanti Pujas",
    ],
  },
];

/** The parts listed under a name in the user's list whose tags lead to that
    name's page (user, 8 Dec 2026: Archanai). By the site's address (slug) of
    each; those with no entry yet (Pushparchanai, Archanai thattu) by the
    address they would have. Kumbhabhishekam gathers the steps that lead up to
    it, Balalayam's page given up for it; the Adhyayana Utsavam its two halves
    and the Vaikuntha Ekadashi between them (user, 12 Dec 2026); the Nalvar
    Utsavam those of the four Nayanmars (user, 20 Dec 2026). */
export const PARTS_OF: Record<string, string[]> = {
  archanai: ["pushparchanai", "kunkuma-archanai", "kunkumarchanai", "archanai-thattu", "laksharchanai"],
  kumbhabhishekam: ["balalayam", "thiruppani", "balasthapanam"],
  "adhyayana-utsavam": ["pagalpatthu", "raapatthu", "vaikuntha-ekadashi"],
  "nalvar-utsavam": ["manikkavasagar-utsavam", "thirugnanasambandar-utsavam"],
};
const PART_OF = new Map(Object.entries(PARTS_OF).flatMap(([whole, parts]) => parts.map((p) => [p, whole] as const)));

/** The page a festival's or ritual's tag leads to: its own, or, for a part
    listed under another (PARTS_OF), that one's. */
export const pageOf = (id: string) => PART_OF.get(id) ?? id;

/** A festival or ritual with the parts whose tags lead to its page. */
export const withParts = (id: string) => [id, ...(PARTS_OF[id] ?? [])];

/** A name as letters only, for matching: "Abhishekam / Thirumanjanam" = "abhishekamthirumanjanam". */
export const nameKey = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");

/** The site's entries whose names differ from the list's: the site's name, then the list's. */
const SAME_AS: Record<string, string> = {
  Abhishekam: "Abhishekam/Thirumanjanam",
  "Pancha Paruva Utsavam": "Panca Paruva Utsavam",
  Bhaktotsavam: "Panduranga Bhaktotsavam",
  "Nakshatra Naal": "Jayanti/Thirunakshatram/Nakshatra Naal",
  "Moola Utsavam": "Avani Moola Utsavam",
  "Periyandavar Utsavam": "Periyandavar Puja",
};

const LISTED = new Map(FESTIVAL_PARTS.flatMap((p, pi) => p.names.map((n, i) => [nameKey(n), [pi, i] as const])));
for (const [site, listed] of Object.entries(SAME_AS)) LISTED.set(nameKey(site), LISTED.get(nameKey(listed))!);

/** Where a festival or ritual stands in the list (its part, its place), or
    undefined if it is not one of those listed. */
export function listedAt(o: { name: string; id?: string }): readonly [number, number] | undefined {
  return LISTED.get(nameKey(o.name)) ?? (o.id ? LISTED.get(nameKey(o.id)) : undefined);
}

/* The Mahotsavam: each temple's great annual festival, under the name that
   temple gives it (the user's list of 4 Dec 2026), and the site's entry its
   days and photographs are tagged with. Its page is to be built on these.
   Temples with no name yet are still to be learnt: Nandhikeswara,
   Mutthumariamman, Manonmani Mariamman, Kannika Parameswari, Kamakshi Amman,
   Veerabhadraswamy Chowdambika. The Mahotsavam's own entry carries no tags:
   it gathers its parts. */
export const MAHOTSAVAM_AT: { temple: string; name: string; entry: string }[] = [
  { temple: "vedapuriswara", name: "Brahmotsavam", entry: "Brahmotsavam" },
  { temple: "varadaraja-perumal", name: "Brahmotsavam", entry: "Brahmotsavam" },
  { temple: "sundara-vinayakar", name: "Brahmotsavam", entry: "Brahmotsavam" },
  { temple: "manimutthumariamman", name: "Adi Masa Brahmotsavam", entry: "Brahmotsavam" },
  { temple: "manakkula-vinayakar", name: "Brahmotsavam", entry: "Brahmotsavam" },
  { temple: "siva-subramania-lawspet", name: "Kanda Sashti Soorasamhara Peruvizha", entry: "Kanda Sashti" },
  { temple: "ghousika-balasubramaniar", name: "Kanda Sashti Soorasamhara Thirukalyana Vizha", entry: "Kanda Sashti" },
  { temple: "draupadi-amman", name: "Agni Vasanta Thiruvizha", entry: "Agni Vasanta Thiruvizha" },
  { temple: "chetty-koil", name: "Brahmotsavam", entry: "Brahmotsavam" },
  { temple: "angala-parameswari", name: "Mayanakollai Peruvizha", entry: "Mayana Kollai" },
];

/** The Mahotsavam as the searches give it (the header's, the Field Notes page's and each
    note's, the photographs'): when "Brahmotsavam" or "Mahotsavam" is searched, every
    temple's great festival under its own name, those named Brahmotsavam first; each
    narrows to its temple and its entry (by the entry's address, its name in letters). */
export const MAHOTSAVAM_SEARCHED = ["Mahotsavam மகோற்சவம்", "Brahmotsavam பிரம்மோற்சவம்"];
export const MAHOTSAVAM_HEAD = { en: "Mahotsavam: each temple's great festival", ta: "மகோற்சவம்: ஒவ்வொரு கோயிலின் பெருவிழா" };
export const MAHOTSAVAM_ORDERED = [
  ...MAHOTSAVAM_AT.filter((m) => /brahmotsavam/i.test(m.name)),
  ...MAHOTSAVAM_AT.filter((m) => !/brahmotsavam/i.test(m.name)),
].map((m) => ({ ...m, entryId: m.entry.toLowerCase().replace(/[^a-z]+/g, "-") }));

/* The hidden names on the Tamil pages: of buttons that are only a picture
   (×, ‹ ›, the menu's lines) and of drawings, read out by screen readers. */

export const HIDDEN_TA = {
  main: "முதன்மைப் பட்டியல்",
  language: "மொழி",
  menu: "பட்டியல்",
  home: "ஸ்தலம் — முகப்பு",
  close: "மூடுக",
  photo: "புகைப்படம்",
  photoBefore: "முந்தைய புகைப்படம்",
  photoAfter: "அடுத்த புகைப்படம்",
  dayPhotos: (n: string) => `இந்நாளின் எல்லாப் புகைப்படங்களும் (${n})`,
  note: (title: string) => `களக்குறிப்பு: ${title}`,
  film: "காணொளி",
  filmBefore: "முந்தைய காணொளி",
  filmAfter: "அடுத்த காணொளி",
  layoutBefore: "முந்தைய வரைபடம்",
  layoutAfter: "அடுத்த வரைபடம்",
  rituals: "கோயிலின் வழிபாட்டு நாட்காட்டி",
  notOnly: (name?: string) => `${name} மட்டுமன்றி எல்லாவற்றையும் காட்டுக`,
};

/** The months' drawings (components/MonthMotif). */
export const MOTIFS_TA: Record<string, string> = {
  chithirai: "தவனம்",
  vaikasi: "முருகனின் வேல்",
  aani: "நடராஜரின் தீ வளையம்",
  aadi: "அம்மனின் கண்களும் திரிசூலமும்",
  aavani: "கொழுக்கட்டை",
  purattasi: "பெருமாளின் நாமம்",
  aippasi: "முதல் மழை",
  karthigai: "கார்த்திகை விளக்குகள்",
  margazhi: "கோலம்",
  thai: "பொங்கல் பானையும் கரும்பும்",
  masi: "கடலின் மேல் முழுநிலவு",
  panguni: "மாவிலைத் தோரணம்",
};

/** The photographs' credits, by the English. */
export const CREDITS_TA: Record<string, string> = {
  "Photograph courtesy Kannan": "புகைப்பட உதவி: கண்ணன்",
  "Photograph courtesy Dewan Kandappa": "புகைப்பட உதவி: திவான் கந்தப்பா",
  "Courtesy Sriram Sharma": "உதவி: ஸ்ரீராம் சர்மா",
  "Photograph: Debbie Wastie": "புகைப்படம்: டெபி வேஸ்டி",
};

/** The photographs' captions, by the English (a caption added in English needs its Tamil here). */
export const CAPTIONS_TA: Record<string, string> = {
  "Arjuna": "அர்ஜுனன்",
  "Melacheri gifts for Amman": "அம்மனுக்கு மேலச்சேரிச் சீர்வரிசை",
  "Ubhayakara family": "உபயகாரர் குடும்பம்",
  "Veera jati": "வீர ஜாதி",
  "Morning abhishekam": "காலை அபிஷேகம்",
  "Sitthiratthai": "சித்தரத்தை",
  "Veda Bharati’s Margazhi veethi bhajanai": "வேத பாரதியின் மார்கழி வீதி பஜனை",
  "Neat rows of offerings for Agni": "அக்னிக்கான படையல்களின் ஒழுங்கான வரிசைகள்",
  "Homam about to start": "தொடங்கவிருக்கும் ஹோமம்",
  "Dressing up the mudra vadi": "முத்திரை வடியை அலங்கரித்தல்",
  "Younger devotees joining the group": "குழுவில் சேரும் இளைய பக்தர்கள்",
  "A young girl is called to light the Kamakshi vilakku": "காமாட்சி விளக்கை ஏற்ற ஒரு சிறுமி அழைக்கப்படுகிறாள்",
  "Offering to the priest": "அர்ச்சகருக்குக் காணிக்கை",
  "The Jyotimaya Ayyappan Sangam": "ஜோதிமய ஐயப்பன் சங்கம்",
  "Shankhaprahati or Pillayar kutthu to invoke Vinayaka": "விநாயகரை அழைக்கச் சங்கப்ரஹதி அல்லது பிள்ளையார் குட்டு",
  "A movement for atma shuddhi before sankalpam": "சங்கல்பத்திற்கு முன் ஆத்ம சுத்திக்கான ஓர் அசைவு",
  "Vigneswara puja": "விக்னேஸ்வர பூசை",
  "The coconut that will go PHAT or be broken prior to the puja commencement": "பூசை தொடங்கும் முன் “படார்” எனப் போகவிருக்கும், அதாவது உடைக்கப்படவிருக்கும், தேங்காய்",
  "Sankalpam": "சங்கல்பம்",
  "Another mudra vadi": "மற்றொரு முத்திரை வடி",
  "The gurukkal prepares himself": "குருக்கள் தம்மைத் தயார்படுத்திக்கொள்கிறார்",
  "Akshata on the waiting shankhas": "காத்திருக்கும் சங்குகளின் மேல் அட்சதை",
  "Akhila Bharata Jyoti Seva Sangam": "அகில பாரத ஜோதி சேவா சங்கம்",
  "Small homa kundam outside the shankha enclosure": "சங்குகளின் அடைப்புக்கு வெளியே ஒரு சிறிய ஹோம குண்டம்",
  "Vedapuriswara EO Rajesh Kanna as ubhayakarar": "உபயகாரராக வேதபுரீஸ்வரர் கோயில் செயல் அலுவலர் ராஜேஷ் கண்ணா",
  "Different arrangement of shankha trays each week": "ஒவ்வொரு வாரமும் சங்குத் தட்டுகளின் வெவ்வேறு அமைப்பு",
  "Four trays right in front": "நேர் முன்னே நான்கு தட்டுகள்",
  "Venkatesa Gurukkal in full form": "முழு வீச்சில் வெங்கடேச குருக்கள்",
  "Nellikaya lamps for Karthikai Somavaram": "கார்த்திகை சோமவாரத்திற்கு நெல்லிக்காய் விளக்குகள்",
  "Small offerings near the bilva maram lingam": "வில்வ மரத்து லிங்கத்தின் அருகே சிறு படையல்கள்",
  "Drawing the tripundram": "திரிபுண்டரம் இடுதல்",
  "Using a pink arali to apply rakshai on the kalasas": "இளஞ்சிவப்பு அரளியால் கலசங்களுக்கு ரட்சை இடுதல்",
  "Kamakshi Amman dhvajastambha, south face": "காமாட்சி அம்மன் கொடிமரம், தெற்கு முகம்",
  "Kamakshi Amman dhvajastambha, west face, simham": "காமாட்சி அம்மன் கொடிமரம், மேற்கு முகம், சிம்மம்",
  "Kamakshi Amman dhvajastambha, north face": "காமாட்சி அம்மன் கொடிமரம், வடக்கு முகம்",
  "Kamakshi Amman dhvajastambha, east face": "காமாட்சி அம்மன் கொடிமரம், கிழக்கு முகம்",
  "Pillayar placed inside as well with banana and coconut": "வாழைப்பழம், தேங்காயுடன் உள்ளே பிள்ளையாரும் வைக்கப்படுகிறார்",
  "Where the kalasa stood in the Murugan sannadhi": "முருகன் சன்னிதியில் கலசம் இருந்த இடம்",
};

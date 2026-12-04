export const blades = [
  {
    id: "orange", code: "GPO", color: "#F26B1D", edge: "#C9520F", min: -50, max: 49,
    sv: { colorName: "Orange", name: "Orange – allround", description: "Mjukt och flexibelt, med god kemikalietålighet.", uses: ["Trämöbler och golv", "LCD-skärmar", "Glaskeramikhällar", "Stenbänkskivor"] },
    en: { colorName: "Orange", name: "Orange – general purpose", description: "Soft and flexible, with good chemical resistance.", uses: ["Wooden furniture and floors", "LCD screens", "Glass-ceramic hobs", "Stone worktops"] },
  },
  {
    id: "blue", code: "MBL / PCB", color: "#2F6FD6", edge: "#1F4FA0", min: -40, max: 118,
    sv: { colorName: "Blå", name: "Mellanblå – polykarbonat", description: "Ett segt, böjligt blad som följer kurvor och ojämnheter.", uses: ["Keramik och sten", "Laminat och vinyl", "Båtunderhåll över och under vattenlinjen"] },
    en: { colorName: "Blue", name: "Medium blue – polycarbonate", description: "A durable, flexible blade for curves and uneven surfaces.", uses: ["Ceramic and stone", "Laminate and vinyl", "Boat maintenance above and below the waterline"] },
  },
  {
    id: "yellow", code: "HYL / ACY", color: "#F5C518", edge: "#C99A00", min: -40, max: 65,
    sv: { colorName: "Gul", name: "Hård gul – akryl", description: "Det styvaste bladet. Det ligger plant på hårda ytor men kan gå av vid tryck rakt nedåt.", uses: ["Glas", "Kakel", "Hårda, plana ytor"] },
    en: { colorName: "Yellow", name: "Hard yellow – acrylic", description: "The most rigid blade. It lies flat on hard surfaces and can break under downward pressure.", uses: ["Glass", "Tile", "Hard, flat surfaces"] },
  },
  {
    id: "black", code: "BIN", color: "#3A332D", edge: "#1F1B17", min: -40, max: 80,
    sv: { colorName: "Svart", name: "Svart – industri", description: "Ett slitstarkt blad som påminner om det blå men har högre kemikalietålighet.", uses: ["Industriell rengöring", "Tåliga, grova ytor"] },
    en: { colorName: "Black", name: "Black – industrial", description: "A durable blade with similar characteristics to the blue blade and higher chemical resistance.", uses: ["Industrial cleaning", "Durable, rough surfaces"] },
  },
] as const;

export type BladeColor = (typeof blades)[number]["id"];

export const edgeProperties = [
  { sv: "Kanthårdhet", en: "Edge hardness", values: ["soft", "medium", "hard", "medium"] },
  { sv: "Flexibilitet", en: "Flexibility", values: ["soft", "soft", "rigid", "medium"] },
  { sv: "Slipverkan", en: "Abrasiveness", values: ["low", "medium", "high", "medium"] },
] as const;

export const propertyLabels = {
  sv: { soft: "Mjuk", medium: "Medel", hard: "Hård", rigid: "Styv", low: "Låg", high: "Hög" },
  en: { soft: "Soft", medium: "Medium", hard: "Hard", rigid: "Rigid", low: "Low", high: "High" },
};

// Surface and solvent markings from the manufacturer’s Characteristics table.
// A missing mark records only that the combination is not listed there.
export const surfaces: readonly { sv: string; en: string; matches: readonly BladeColor[] }[] = [
  { sv: "Känsliga eller mjuka ytor", en: "Delicate or soft surfaces", matches: ["orange", "blue"] },
  { sv: "Ojämna eller vågiga ytor", en: "Uneven or wavy surfaces", matches: ["orange", "blue"] },
  { sv: "Hårda, plana ytor", en: "Hard, flat surfaces", matches: ["yellow"] },
  { sv: "Ojämna eller grova ytor", en: "Uneven or rough surfaces", matches: ["blue", "black"] },
];

export const solvents: typeof surfaces = [
  { sv: "Ättiksyra 10 %", en: "Acetic acid 10%", matches: ["orange", "yellow"] },
  { sv: "Aceton", en: "Acetone", matches: ["orange", "black"] },
  { sv: "Isopropylalkohol", en: "Isopropyl alcohol", matches: ["orange", "blue"] },
  { sv: "Ammoniak", en: "Ammonia", matches: ["yellow", "black"] },
  { sv: "Bensen", en: "Benzene", matches: ["orange", "black"] },
  { sv: "Blekmedel 15 %", en: "Bleach 15%", matches: ["blue", "yellow"] },
  { sv: "Citronsyra", en: "Citric acid", matches: ["orange", "blue", "yellow", "black"] },
  { sv: "Diskmedel", en: "Dish soap", matches: ["orange", "blue", "yellow", "black"] },
  { sv: "Formaldehyd 40 %", en: "Formaldehyde 40%", matches: ["orange", "yellow"] },
  { sv: "Myrsyra 3 %", en: "Formic acid 3%", matches: ["yellow", "black"] },
  { sv: "Fluorvätesyra 4 %", en: "Hydrofluoric acid 4%", matches: ["blue"] },
  { sv: "Lut", en: "Sodium hydroxide (lye)", matches: ["orange", "black"] },
  { sv: "MEK (metyletylketon)", en: "MEK (methyl ethyl ketone)", matches: ["orange", "black"] },
  { sv: "Salpetersyra 0,1 %", en: "Nitric acid 0.1%", matches: ["blue", "yellow"] },
  { sv: "Svavelsyra 5 %", en: "Sulfuric acid 5%", matches: ["blue"] },
  { sv: "Terpentin", en: "Turpentine", matches: ["orange", "black"] },
  { sv: "Vinäger", en: "Vinegar", matches: ["orange", "blue", "yellow", "black"] },
  { sv: "Xylen", en: "Xylene", matches: ["orange", "black"] },
];

export const shapes = [
  {
    id: "standard",
    sv: { title: "Standardrektangel", description: "Det ursprungliga dubbelsidiga plastbladet. De raka kanterna passar i hörn och längs raka kanter." },
    en: { title: "Standard rectangle", description: "The original double-edged plastic blade. Its straight edges fit into corners and along straight edges." },
  },
  {
    id: "curvey",
    sv: { title: "Curvey", description: "Ett blad med rundade hörn. Passar hållarna i Tradesman-serien." },
    en: { title: "Curvey", description: "A blade with rounded corners. Fits the Tradesman series of holders." },
  },
  {
    id: "wide",
    sv: { title: "Bred, 10 cm", description: "Det breda bladet täcker två och en halv gånger så stor yta per tag som standardbladet." },
    en: { title: "Wide, 10 cm", description: "The wide blade covers two and a half times as much area per stroke as the standard blade." },
  },
] as const;

import type { ValidLocale } from "@/i18n/config";

const blades = [
  {
    id: "gpo", videoId: "zz_xaZyg88Q", color: "#F26B1D", hardness: 1, flexibility: 4,
    sv: {
      name: "GPO-bladet", short: "GPO", colorName: "Orange", label: "Mjukt och följsamt",
      description: "Mjukt och flexibelt. Bladet följer ytan och böjer sig när det möter motstånd, vilket gör det till ett bra förstaval för känsliga ytor.",
      uses: ["Glas", "Lack", "Känsliga ytor"],
    },
    en: {
      name: "GPO blade", short: "GPO", colorName: "Orange", label: "Soft and flexible",
      description: "A soft, flexible blade that follows the surface and bends under pressure. A good starting point for delicate surfaces.",
      uses: ["Glass", "Paintwork", "Delicate surfaces"],
    },
  },
  {
    id: "acrylic", videoId: "z20wMuRPEA8", color: "#E6B122", hardness: 5, flexibility: 1,
    sv: {
      name: "Akrylplast", short: "Akryl", colorName: "Gul", label: "Hårt och styvt",
      description: "Ett hårt och styvt blad som håller formen när du arbetar på hårda, plana ytor. Undvik att böja bladet hårt.",
      uses: ["Plana ytor", "Glas och kakel", "Metall"],
    },
    en: {
      name: "Acrylic", short: "Acrylic", colorName: "Yellow", label: "Hard and rigid",
      description: "A rigid blade that holds its shape on hard, flat surfaces. Avoid bending it sharply.",
      uses: ["Flat surfaces", "Glass and tile", "Metal"],
    },
  },
  {
    id: "polycarbonate", videoId: "eGWNsOLsVaQ", color: "#3163AD", hardness: 3, flexibility: 5,
    sv: {
      name: "Polykarbonat", short: "Polykarbonat", colorName: "Blå", label: "Böjligt och tåligt",
      description: "Ett tåligt blad som kombinerar styrka och böjlighet. Det följer kurvor och ojämna ytor.",
      uses: ["Badkar", "Glasfiber", "Ojämna ytor"],
    },
    en: {
      name: "Polycarbonate", short: "Polycarbonate", colorName: "Blue", label: "Flexible and durable",
      description: "A durable blade that balances strength with flexibility. It follows curves and uneven surfaces.",
      uses: ["Bathtubs", "Fibreglass", "Uneven surfaces"],
    },
  },
  {
    id: "industrial", videoId: "5kXDp3MJ3d0", color: "#292520", hardness: 4, flexibility: 3,
    sv: {
      name: "Industriblad", short: "Industri", colorName: "Svart", label: "Hårt, håller länge",
      description: "Ett hårt blad med viss flexibilitet och en egg som håller länge vid krävande arbete på tåliga ytor.",
      uses: ["Tåliga ytor", "Industri", "Envisa fläckar"],
    },
    en: {
      name: "Industrial blade", short: "Industrial", colorName: "Black", label: "Hard, long-lasting edge",
      description: "A hard blade that retains some flexibility and keeps its edge in demanding work on durable surfaces.",
      uses: ["Durable surfaces", "Industrial use", "Stubborn residue"],
    },
  },
] as const;

export const demoSurfaces = [
  { sv: "Glas & fönster", en: "Glass & windows", blades: ["gpo", "acrylic"] },
  { sv: "Lack & bil", en: "Paintwork & cars", blades: ["gpo"] },
  { sv: "Metall, golv & bord", en: "Metal, floors & tables", blades: ["acrylic"] },
  { sv: "Badkar & glasfiber", en: "Bathtubs & fibreglass", blades: ["polycarbonate"] },
  { sv: "Ojämna ytor", en: "Uneven surfaces", blades: ["polycarbonate"] },
  { sv: "Industri & envisa fläckar", en: "Industry & stubborn residue", blades: ["industrial"] },
] as const;

export const demoLevels = {
  sv: ["Låg", "Ganska låg", "Medel", "Hög", "Mycket hög"],
  en: ["Low", "Moderately low", "Medium", "High", "Very high"],
} as const;

// Ordinal comparison based on the existing Hardness.png and Flexibility.png charts.
export function demoBlades(lang: ValidLocale) {
  return blades.map(({ sv, en, ...properties }) => ({
    ...properties, ...(lang === "sv" ? sv : en),
  }));
}

export type DemoBlade = ReturnType<typeof demoBlades>[number];

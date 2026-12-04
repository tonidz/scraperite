import type { ValidLocale } from "@/i18n/config";

export const productChapters = [
  { id: "story", sv: "Berättelsen", en: "The story" },
  { id: "sa-funkar", sv: "Så funkar det", en: "How it works" },
  { id: "ytor", sv: "Ytor", en: "Surfaces" },
  { id: "byta", sv: "Hållare & återvinning", en: "Holders & recycling" },
] as const;

export type ProductChapterId = (typeof productChapters)[number]["id"];

export type ProductChapter = {
  chapter: ProductChapterId;
  heading: string | null;
  body: string | null;
  image_url: string | null;
  image_alt: string | null;
};

export function defaultProductChapters(lang: ValidLocale, usageDescription?: string | null) {
  return lang === "sv" ? {
    story: {
      heading: "Ett blad för jobbet.",
      body: "Etiketter, färg och andra rester kan sitta hårt. Ett plastblad hjälper dig att komma åt längs kanter och på släta ytor.",
    },
    "sa-funkar": {
      heading: "Så funkar det",
      body: usageDescription || "Välj rätt blad för materialet och prova på en undanskymd yta först.",
    },
    ytor: {
      heading: "Hemma, i bilen och i verkstaden.",
      body: "Se vilka blad som passar för olika ytor och jobb.",
    },
    byta: {
      heading: "Hållare & återvinning",
      body: "Se bladguiden för att välja rätt hållare. Sortera förpackning och använda blad enligt anvisningarna där du bor.",
    },
  } : {
    story: {
      heading: "A blade for the job.",
      body: "Labels, paint and other residue can be hard to remove. A plastic blade lets you reach along edges and across smooth surfaces.",
    },
    "sa-funkar": {
      heading: "How it works",
      body: usageDescription || "Choose the right blade for the material and try it on an inconspicuous spot first.",
    },
    ytor: {
      heading: "At home, in the car and in the workshop.",
      body: "Find suitable blades for different surfaces and jobs.",
    },
    byta: {
      heading: "Holders & recycling",
      body: "See the blade guide to choose the right holder. Follow local instructions for disposing of packaging and used blades.",
    },
  };
}

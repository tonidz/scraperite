import type { ValidLocale } from "@/i18n/config";

export const useCaseTopics = ["hem", "bil", "bat", "industri"] as const;
export type UseCaseTopic = (typeof useCaseTopics)[number];

const topicLabels: Record<UseCaseTopic, Record<ValidLocale, string>> = {
  hem: { sv: "Hem & hushåll", en: "Home & household" },
  bil: { sv: "Bil & fordon", en: "Cars & vehicles" },
  bat: { sv: "Båt & marin", en: "Boats & marine" },
  industri: { sv: "Industri & proffs", en: "Industry & professionals" },
};

export function useCaseLabel(topic: UseCaseTopic, lang: ValidLocale) {
  return topicLabels[topic][lang];
}

export function parseUseCaseTopic(value: unknown): UseCaseTopic | undefined {
  return useCaseTopics.find((topic) => topic === value);
}

type CaseCopy = [title: string, description: string, tip: string];

const cases: Array<[id: string, topic: UseCaseTopic, sv: CaseCopy, en: CaseCopy]> = [
  ["kyl-frys", "hem",
    ["Kyl & frys", "Intorkad mat och spill på hyllor och väggar kan lossas med ett blad som passar ytan.", "Låt fukt verka en stund innan du skrapar."],
    ["Fridge & freezer", "Loosen dried food and spills on shelves and walls with a blade suited to the surface.", "Let moisture soften the residue first."]],
  ["kakel-dusch", "hem",
    ["Kakel & dusch", "Ta bort tvålrester och beläggningar från kakel och glas.", "Skrapa i korta tag med bladet i låg vinkel."],
    ["Tiles & shower", "Remove soap residue and deposits from tiles and glass.", "Use short passes with the blade held at a low angle."]],
  ["spishall", "hem",
    ["Spishäll & ugnslucka", "Lossa fastbrända rester på lämpligt ugnsglas och glaskeramik.", "Låt hällen svalna helt och följ hällens skötselråd."],
    ["Cooktop & oven door", "Loosen baked-on residue on suitable oven glass and ceramic cooktops.", "Let the cooktop cool fully and follow its care instructions."]],
  ["fonster", "hem",
    ["Fönster efter renovering", "Ta bort färgstänk, etiketter och kittrester från fönsterglas.", "Blöt glaset lätt innan du börjar."],
    ["Windows after renovation", "Remove paint splashes, labels and putty residue from window glass.", "Lightly wet the glass before you start."]],
  ["vindruta", "bil",
    ["Vindruta", "Lossa insekter och vägsmuts som vindrutetorkarna lämnar kvar.", "Spola rutan så att löst grus försvinner först."],
    ["Windscreen", "Loosen insects and road grime left behind by the wipers.", "Rinse off loose grit before using the blade."]],
  ["lack-kada", "bil",
    ["Lack & kåda", "Lossa kåda och fastsittande smuts med ett blad som passar lacken.", "Börja på en undanskymd yta och använd lågt tryck."],
    ["Paint & tree sap", "Loosen tree sap and stubborn grime with a blade suited to the paintwork.", "Start on an inconspicuous spot and use light pressure."]],
  ["dekaler", "bil",
    ["Dekaler & klistermärken", "Lossa gamla skyltar, märken och limrester från glas och lämpliga lackerade ytor.", "Börja i ett hörn och lyft dekalen med eggen."],
    ["Decals & stickers", "Remove old signs, stickers and adhesive residue from glass and suitable painted surfaces.", "Start at one corner and lift the decal with the blade."]],
  ["gelcoat", "bat",
    ["Gelcoat & skrov", "Ta bort tejprester, dekaler och beläggningar från gelcoat.", "Skölj bort sand och prova bladet på ett litet område först."],
    ["Gelcoat & hull", "Remove tape residue, decals and deposits from gelcoat.", "Rinse away sand and try the blade on a small patch first."]],
  ["batrutor", "bat",
    ["Rutor & luckor", "Rengör båtens rutor och luckor från saltbeläggningar och smuts.", "Skölj ytan med sötvatten före arbetet."],
    ["Boat windows & hatches", "Clean salt deposits and grime from boat windows and hatches.", "Rinse the surface with fresh water first."]],
  ["elektronik", "industri",
    ["Elektronik", "Lossa limrester från ytor där ett plastverktyg är lämpligt.", "Följ arbetsplatsens ESD-rutiner vid elektronikarbete."],
    ["Electronics", "Loosen adhesive residue on surfaces where a plastic tool is suitable.", "Follow your workplace’s ESD procedures when handling electronics."]],
  ["komposit", "industri",
    ["Komposit & lackering", "Lossa maskeringstejp och rester på kompositer och lackerade detaljer.", "Byt blad när eggen blir rundad."],
    ["Composites & paintwork", "Loosen masking tape and residue on composites and painted components.", "Replace the blade when the edge becomes rounded."]],
  ["skylt-folie", "industri",
    ["Skylt & folie", "Ta bort vinyl, fönsterfilm och dekaler från glas och metall.", "Lyft folien från ett hörn och jobba längs kanten."],
    ["Signs & film", "Remove vinyl, window film and decals from glass and metal.", "Lift the film from one corner and work along the edge."]],
  ["verktygskrav", "industri",
    ["Arbete med verktygskrav", "Välj blad efter ytan och de verktyg som får användas på arbetsplatsen.", "Kontrollera platsens krav innan du väljer verktyg."],
    ["Work with tool requirements", "Choose a blade based on the surface and the tools permitted on site.", "Check the site requirements before selecting a tool."]],
];

const caseTopicById = new Map(cases.map(([id, topic]) => [id, topic]));

export function topicForUseCaseId(id: string): UseCaseTopic | undefined {
  return caseTopicById.get(id);
}

export function getUseCases(lang: ValidLocale, topic?: UseCaseTopic) {
  return cases.filter((entry) => !topic || entry[1] === topic).map(([id, category, sv, en]) => {
    const [title, description, tip] = lang === "en" ? en : sv;
    return { id, category, title, description, tip };
  });
}

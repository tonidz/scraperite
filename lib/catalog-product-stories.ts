import { productChapters, type ProductChapter } from "@/lib/product-chapters";

type StorySection = { heading: string; body: string; imageAlt: string };

const stories: Record<string, readonly [StorySection, StorySection, StorySection, StorySection]> = {
  prod_shop_big_gripper_orange: [
    {
      heading: "Långt handtag. Bättre grepp.",
      body: "En envis etikett borde inte vara ett projekt. Med Big Gripper får du ett långt handtag som gör det lättare att hålla ett stadigt grepp när du lossar klistermärken och limrester. Förpackningen innehåller en hållare och två orange allroundblad i plast.",
      imageAlt: "Illustration av en orange Big Gripper med blad bredvid en uppvikt etikett",
    },
    {
      heading: "Lyft etiketten från kanten",
      body: "Torka bort sand och lösa partiklar från ytan. Håll bladet i låg vinkel, för eggen in under etikettens kant och arbeta med korta, lätta drag. Torka av bladet mellan dragen så att du inte för tillbaka det du just fått loss.",
      imageAlt: "Illustration av en hand som använder en orange plastskrapa för att lyfta en etikett från glas",
    },
    {
      heading: "För glas, kakel och andra släta ytor",
      body: "Prova Big Gripper när prislappen sitter kvar på en glasburk, när en dekal ska bort från en ruta eller när du behöver lossa rester på slätt, glaserat kakel. Kontrollera skötselråden för ytan och testa först på ett undanskymt ställe, särskilt på lackerade eller belagda ytor.",
      imageAlt: "Illustration av Big Gripper bredvid provbitar av glas och glaserat kakel",
    },
    {
      heading: "Byt blad och behåll handtaget",
      body: "När eggen är sliten eller skadad byter du plastbladet och fortsätter använda handtaget. Välj ett ersättningsblad som passar Big Gripper. Sortera förpackningen och lämna använda blad enligt anvisningarna där du bor.",
      imageAlt: "Illustration av en orange Big Gripper med monterat blad och ett löst plastblad",
    },
  ],
  prod_shop_lil_gripper_orange: [
    {
      heading: "Liten nog för kökslådan",
      body: "Prislappar, limrester och små beläggningar är precis den typ av jobb Lil’ Gripper är byggd för. Den kompakta hållaren ger ett nära grepp, och med 25 dubbelsidiga orange allroundblad i förpackningen har du nya eggar när du behöver dem.",
      imageAlt: "Illustration av den gula Lil’ Gripper-hållaren med orange plastblad.",
    },
    {
      heading: "Kom in under kanten",
      body: "Ta först bort sand och andra lösa partiklar. Håll det orange bladet i låg vinkel, lyft kanten på etiketten och arbeta med korta, lätta drag. Torka av bladet mellan dragen.",
      imageAlt: "Illustration av Lil’ Gripper som lyfter en etikett från glas.",
    },
    {
      heading: "Små jobb på släta ytor",
      body: "Prova på etiketter på glasburkar eller små rester på slätt, glaserat kakel. Det orange bladet är mjukt och följsamt. Följ ytans skötselråd och prova på ett undanskymt ställe först.",
      imageAlt: "Illustration av Lil’ Gripper bredvid en glasburk med en uppvikt etikett.",
    },
    {
      heading: "Två eggar på varje blad",
      body: "När den ena eggen är sliten kan du vända bladet och använda den andra. Byt blad när båda eggarna är slitna och behåll hållaren. Följ de lokala sorteringsanvisningarna för förpackningen och använda blad.",
      imageAlt: "Illustration av den kompakta hållaren och orange ersättningsblad.",
    },
  ],
  prod_shop_lil_gripper_mix: [
    {
      heading: "Tre bladtyper i samma förpackning",
      body: "Lil’ Gripper Mix samlar 25 dubbelsidiga plastblad i orange, blått och gult med en kompakt hållare. Du kan börja med ett följsamt blad och byta när ytan eller jobbet kräver en annan egenskap.",
      imageAlt: "Illustration av Lil’ Gripper och orange, blå och gula blad.",
    },
    {
      heading: "Välj blad före första draget",
      body: "Börja med orange när du vill ha ett mjukt allroundblad. Blått kombinerar tålighet och böjlighet. Gult är styvast och passar på lämpliga hårda, plana ytor. Håll bladet i låg vinkel och jobba med korta drag och lätt tryck.",
      imageAlt: "Illustration av Lil’ Gripper i arbete på glas med blått och gult blad i bakgrunden.",
    },
    {
      heading: "Från slätt glas till lätt böjda ytor",
      body: "En etikett på en burk, rester på glaserat kakel och smuts på en lätt böjd yta ställer olika krav. Låt materialet styra bladvalet. Prova på en liten dold yta först och följ ytans skötselråd.",
      imageAlt: "Illustration av Lil’ Gripper, tre bladfärger och olika materialprover.",
    },
    {
      heading: "Byt färg, behåll hållaren",
      body: "Samma hållare används för bladtyperna i Mix-paketet. Vänd det dubbelsidiga bladet när första eggen är sliten eller byt till en bladtyp som passar nästa jobb. Följ de lokala sorteringsanvisningarna.",
      imageAlt: "Illustration av den gula hållaren med de tre bladfärgerna bredvid.",
    },
  ],
  prod_shop_wide_gripper_orange: [
    {
      heading: "Mer yta i varje drag",
      body: "Wide Gripper har ett cirka 10 cm brett orange plastblad. Den breda eggen passar när du arbetar över en större, jämn yta, exempelvis när en dekal eller film ska bort. Paketet innehåller en hållare och sex dubbelsidiga orange blad.",
      imageAlt: "Illustration av Wide Grippers breda orange egg vid en glasyta.",
    },
    {
      heading: "Låt hela eggen jobba",
      body: "Avlägsna grus och lösa partiklar först. Håll bladet i låg vinkel och arbeta i korta drag med jämnt, lätt tryck över eggen. Lyft från en fri kant och torka av bladet när det samlar upp rester.",
      imageAlt: "Illustration av en hand som använder Wide Gripper för att lyfta film från glas.",
    },
    {
      heading: "För större, jämna ytor",
      body: "Prova den breda eggen på lämpliga plana glasytor eller slätt, glaserat kakel där en bred kontaktyta underlättar. Följ ytans skötselråd och testa på ett undanskymt ställe först.",
      imageAlt: "Illustration av Wide Gripper bredvid en glasskiva och ett slätt kakelprov.",
    },
    {
      heading: "Behåll den breda hållaren",
      body: "Vänd bladet när ena eggen är sliten. Byt till ett kompatibelt brett blad när båda eggarna är slitna, och behåll handtaget. Följ de lokala sorteringsanvisningarna för förpackningen och använda blad.",
      imageAlt: "Illustration av Wide Gripper med ett brett orange reservblad.",
    },
  ],
};

const imageNames = ["berattelsen", "sa-funkar-det", "ytor", "hallare-atervinning"];

export function catalogProductStory(productId: string): ProductChapter[] {
  if (!Object.hasOwn(stories, productId)) return [];
  const slug = productId.slice("prod_shop_".length).replaceAll("_", "-");
  return stories[productId].map(({ heading, body, imageAlt }, index) => ({
    chapter: productChapters[index].id,
    heading,
    body,
    image_url: `/catalog/stories/${slug}-${imageNames[index]}.jpg`,
    image_alt: imageAlt,
  }));
}

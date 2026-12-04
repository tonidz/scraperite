export const company = {
  name: "Verras AB",
  organizationNumber: "559084-9039",
  vatNumber: "SE559084903901",
  street: "Oxtorgsgatan 16",
  city: "553 17 Jönköping",
  email: "toni@verras.se",
  phone: "+46 70 307 98 99",
  phoneLink: "tel:+46703079899",
} as const;

export const companyAddress = `${company.street}, ${company.city}`;

export const socialLinks = {
  instagram: "https://www.instagram.com/scraperite_sverige/",
  youtube: "https://www.youtube.com/channel/UCojkkCaS0Sg0_6MeXafGIUA",
} as const;

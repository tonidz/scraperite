import type { EmailTemplate } from "@/types/email";
import type { ValidLocale } from "@/i18n/config";
import { RESELLER_MINIMUM_SHIPPING_AMOUNT } from "@/lib/stripe/config";
import { company, companyAddress } from "@/lib/company";
import { purchaseTerms, withdrawalFormText, type PolicySection } from "@/lib/store-terms";

type Line = { name: string; quantity: number; total: number };
type Details = [string, string][];
type OrderInfo = { reference: string; items: Line[]; total: number; currency: string };
type Base = { lang?: ValidLocale };
type Mail = Base & (
  | { event: "sign-in"; link: string; staff?: boolean; resellerApplication?: boolean }
  | { event: "customer-order"; order: OrderInfo; customer?: string; shipping: number; address?: string[]; ordersUrl: string }
  | { event: "order-shipped"; reference: string; trackingNumber?: string; trackingUrl?: string; carrier?: string; ordersUrl: string }
  | { event: "application-received"; company: string }
  | { event: "reseller-approved"; company: string; level: string; portalUrl: string }
  | { event: "reseller-order"; order: OrderInfo; company: string; purchaseOrder?: string; level?: string; portalUrl: string }
  | { event: "admin-order"; order: OrderInfo; customer: string; email: string; channel: "B2C" | "B2B"; purchaseOrder?: string; address?: string[]; adminUrl: string }
  | { event: "admin-application"; company: string; email: string; registrationNumber?: string; contact?: string; adminUrl: string }
  | { event: "withdrawal-received"; reference: string; timestamp: string; name: string; order: string; items: string }
  | { event: "admin-withdrawal"; reference: string; adminUrl: string }
);
type Content = {
  subject: string;
  heading: string;
  paragraphs: string[];
  details?: Details;
  items?: Line[];
  currency?: string;
  cta?: { label: string; url: string };
  admin?: boolean;
  terms?: { title: string; sections: PolicySection[]; withdrawalForm: string };
};

function escape(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character] ?? character);
}

function safeLink(value: string) {
  const url = new URL(value);
  const local = process.env.NODE_ENV === "development" &&
    url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if ((url.protocol !== "https:" && !local) || url.username || url.password) {
    throw new Error("Email links require HTTPS");
  }
  return url.href;
}

function money(amount: number, currency: string, sv: boolean) {
  const formatter = new Intl.NumberFormat(sv ? "sv-SE" : "en-GB", { style: "currency", currency });
  const units = 10 ** (formatter.resolvedOptions().maximumFractionDigits ?? 2);
  return formatter.format(amount / units);
}

function content(mail: Mail): Content {
  const sv = mail.lang !== "en";
  const l = (swedish: string, english: string) => sv ? swedish : english;
  const orderNumber = l("Ordernummer", "Order number");
  const orderLink = l("Mina order", "My orders");

  switch (mail.event) {
    case "sign-in":
      if (mail.resellerApplication) {
        return {
          subject: l("Bekräfta din ÅF-ansökan till ScrapeRite", "Confirm your ScrapeRite reseller application"),
          heading: l("Bekräfta din e-postadress", "Confirm your email address"),
          paragraphs: [
            l("Öppna länken och bekräfta din e-postadress för att skicka ansökan. Länken gäller i fem minuter.",
              "Open the link and confirm your email address to submit your application. The link expires in five minutes."),
            l("Om du inte har bett om länken kan du ignorera mejlet.", "If you didn’t request a link, you can ignore this email."),
          ],
          cta: { label: l("Bekräfta ansökan", "Confirm application"), url: mail.link },
        };
      }
      return {
        subject: mail.staff
          ? l("Din inloggningslänk till ScrapeRites backoffice", "Your ScrapeRite back office sign-in link")
          : l("Din inloggningslänk till ScrapeRite", "Your ScrapeRite sign-in link"),
        heading: l("Logga in med din e-post", "Sign in with your email"),
        paragraphs: [
          l("Öppna länken och bekräfta inloggningen. Länken gäller i fem minuter och kan bara användas en gång.",
            "Open the link and confirm sign-in. The link expires in five minutes and can only be used once."),
          l("Om du inte har bett om länken kan du ignorera mejlet.", "If you didn’t request a link, you can ignore this email."),
        ],
        cta: { label: l("Logga in", "Sign in"), url: mail.link },
      };
    case "customer-order": {
      const { order } = mail;
      return {
        subject: l(`Tack för din order #${order.reference}`, `Thanks for your order #${order.reference}`),
        heading: l("Tack för din order!", "Thanks for your order!"),
        paragraphs: [
          mail.customer ? l(`Hej ${mail.customer}! Vi har tagit emot din beställning.`, `Hi ${mail.customer}! We’ve received your order.`) :
            l("Vi har tagit emot din beställning.", "We’ve received your order."),
          l("Vi mejlar dig när ordern är på väg. Du hittar kvittot från Stripe i Mina order.",
            "We’ll email you when your order ships. Your Stripe receipt is available under My orders."),
        ],
        details: [
          [orderNumber, `#${order.reference}`],
          [l("Frakt", "Shipping"), money(mail.shipping, order.currency, sv)],
          [l("Totalt inkl. moms", "Total incl. VAT"), money(order.total, order.currency, sv)],
          ...(mail.address?.length ? [[l("Leveransadress", "Delivery address"), mail.address.join(" · ")] as [string, string]] : []),
        ],
        items: order.items,
        currency: order.currency,
        cta: { label: orderLink, url: mail.ordersUrl },
        terms: {
          title: l("Köpvillkor för din beställning", "Terms of sale for your order"),
          sections: purchaseTerms(sv ? "sv" : "en"), withdrawalForm: withdrawalFormText(sv ? "sv" : "en"),
        },
      };
    }
    case "order-shipped":
      return {
        subject: l(`Din order #${mail.reference} är på väg`, `Your order #${mail.reference} is on its way`),
        heading: l("Din order är på väg!", "Your order is on its way!"),
        paragraphs: [l("Din beställning har skickats från ScrapeRite.", "Your ScrapeRite order has shipped.")],
        details: [
          [orderNumber, `#${mail.reference}`],
          ...(mail.carrier ? [[l("Fraktbolag", "Carrier"), mail.carrier] as [string, string]] : []),
          ...(mail.trackingNumber ? [[l("Spårningsnummer", "Tracking number"), mail.trackingNumber] as [string, string]] : []),
        ],
        cta: mail.trackingUrl ? { label: l("Spåra paketet", "Track your parcel"), url: mail.trackingUrl } :
          { label: orderLink, url: mail.ordersUrl },
      };
    case "application-received":
      return {
        subject: l("Vi har tagit emot din ansökan", "We’ve received your application"),
        heading: l("Tack för din ansökan!", "Thanks for applying!"),
        paragraphs: [
          l(`Vi har tagit emot återförsäljaransökan för ${mail.company}.`, `We’ve received the reseller application for ${mail.company}.`),
          l("Vi återkommer via e-post när vi har granskat den.", "We’ll email you after reviewing it."),
        ],
      };
    case "reseller-approved":
      return {
        subject: l("Välkommen som återförsäljare av ScrapeRite", "Welcome to ScrapeRite’s reseller programme"),
        heading: l("Välkommen som återförsäljare!", "Welcome aboard!"),
        paragraphs: [
          l(`${mail.company} har blivit godkänd som återförsäljare.`, `${mail.company} has been approved as a reseller.`),
          l("Logga in med e-postadressen från ansökan för att se katalogen och era priser.",
            "Sign in with the email address from your application to see the catalog and your prices."),
        ],
        details: mail.level === "standard" ? undefined : [[l("Prisnivå", "Pricing tier"), mail.level]],
        cta: { label: l("Öppna återförsäljarportalen", "Open the reseller portal"), url: mail.portalUrl },
      };
    case "reseller-order": {
      const { order } = mail;
      const po = mail.purchaseOrder ? l(` · Er ref ${mail.purchaseOrder}`, ` · Your ref ${mail.purchaseOrder}`) : "";
      return {
        subject: l(`Orderbekräftelse #${order.reference}`, `Order confirmation #${order.reference}`) + po,
        heading: l(`Orderbekräftelse #${order.reference}`, `Order confirmation #${order.reference}`),
        paragraphs: [l(`Vi har tagit emot beställningen från ${mail.company}. Betalning sker mot faktura.`,
          `We’ve received the order from ${mail.company}. Payment is by invoice.`),
          l(`Frakt från ${money(RESELLER_MINIMUM_SHIPPING_AMOUNT, order.currency, sv)}. Beloppet beror på försändelsens storlek och läggs på fakturan.`,
            `Shipping from ${money(RESELLER_MINIMUM_SHIPPING_AMOUNT, order.currency, sv)}. The charge depends on shipment size and is added to the invoice.`)],
        details: [
          [l("Er referens", "Your PO reference"), mail.purchaseOrder || "–"],
          ...(mail.level && mail.level !== "standard" ? [[l("Prisnivå", "Pricing tier"), mail.level] as [string, string]] : []),
          [l("Varuvärde exkl. moms", "Goods subtotal excl. VAT"), money(order.total, order.currency, sv)],
        ],
        items: order.items,
        currency: order.currency,
        cta: { label: l("Öppna återförsäljarportalen", "Open the reseller portal"), url: mail.portalUrl },
      };
    }
    case "admin-order": {
      const b2b = mail.channel === "B2B";
      const { order } = mail;
      return {
        admin: true,
        subject: l(`Ny ${mail.channel}-order #${order.reference}`, `New ${mail.channel} order #${order.reference}`),
        heading: l("Ny order", "New order"),
        paragraphs: [],
        details: [
          [orderNumber, `#${order.reference}`], [l("Kund", "Customer"), mail.customer || mail.email],
          [l("E-post", "Email"), mail.email], [l("Kanal", "Channel"), mail.channel],
          [l("Betalstatus", "Payment status"), b2b ? l("Inväntar fakturering", "Awaiting invoicing") : l("Betalning bekräftad i Stripe", "Payment confirmed in Stripe")],
          [b2b ? l("Summa exkl. moms", "Subtotal excl. VAT") : l("Totalt inkl. moms", "Total incl. VAT"), money(order.total, order.currency, sv)],
          ...(mail.purchaseOrder ? [[l("Referens", "PO reference"), mail.purchaseOrder] as [string, string]] : []),
          ...(mail.address?.length ? [[l("Leveransadress", "Delivery address"), mail.address.join(" · ")] as [string, string]] : []),
        ],
        items: order.items,
        currency: order.currency,
        cta: { label: l("Öppna back office", "Open back office"), url: mail.adminUrl },
      };
    }
    case "withdrawal-received":
      return {
        subject: l(`Mottagningsbevis för ångerärende #${mail.reference}`, `Withdrawal receipt #${mail.reference}`),
        heading: l("Vi har tagit emot ditt ångermeddelande", "We have received your withdrawal notice"),
        paragraphs: [l("Det här är ditt bevis på att vi tagit emot meddelandet. Spara det för din dokumentation.",
          "Keep this proof that we received your notice for your records.")],
        details: [
          [l("Mottaget", "Received"), mail.timestamp],
          [l("Ärendenummer", "Reference"), `#${mail.reference}`],
          [l("Namn", "Name"), mail.name],
          [l("Beställning", "Order"), mail.order],
          [l("Varor som ångras", "Items being withdrawn"), mail.items],
        ],
      };
    case "admin-withdrawal":
      return {
        admin: true,
        subject: l(`Nytt ångerärende #${mail.reference}`, `New withdrawal #${mail.reference}`),
        heading: l("Nytt ångerärende", "New withdrawal notice"),
        paragraphs: [l("Öppna ärendet i backoffice för att hantera returen.", "Review the notice in back office to handle the return.")],
        cta: { label: l("Öppna ångerärende", "Open withdrawal notice"), url: mail.adminUrl },
      };
    case "admin-application":
      return {
        admin: true,
        subject: l("Ny återförsäljaransökan till ScrapeRite", "New ScrapeRite reseller application"),
        heading: l("Ny återförsäljaransökan", "New reseller application"),
        paragraphs: [l("Granska företagsuppgifterna och avgör om ansökan kan godkännas.",
          "Review the company information and decide whether to approve the application.")],
        details: [
          [l("Företag", "Company"), mail.company], [l("E-post", "Email"), mail.email],
          ...(mail.contact ? [[l("Kontaktperson", "Contact"), mail.contact] as [string, string]] : []),
          ...(mail.registrationNumber ? [[l("Organisationsnummer", "Company registration number"), mail.registrationNumber] as [string, string]] : []),
        ],
        cta: { label: l("Granska ansökan", "Review application"), url: mail.adminUrl },
      };
  }
}

export function buildScraperiteEmail(mail: Mail): EmailTemplate {
  const body = content(mail);
  const sv = mail.lang !== "en";
  const footer = ["ScrapeRite", company.name, companyAddress,
    (sv ? "Org.nr " : "Company No. ") + company.organizationNumber, company.email,
  ].join(" · ");
  const url = body.cta ? safeLink(body.cta.url) : null;
  const row = (label: string, value: string) =>
    `<tr><th scope="row" align="left" style="border-bottom:1px solid #ECE4DB;padding:10px 0;color:#5E554D;font-weight:400">${escape(label)}</th><td align="right" style="border-bottom:1px solid #ECE4DB;padding:10px 0 10px 12px;font-weight:600">${escape(value)}</td></tr>`;
  const detailRows = body.details?.map(([label, value]) => row(label, value)) ?? [];
  const itemRows = body.items?.map((item) => row(`${item.quantity} × ${item.name}`, money(item.total, body.currency ?? "SEK", sv))) ?? [];
  const table = [...itemRows, ...detailRows].join("");
  const termsHtml = body.terms ? `<div style="border-top:1px solid #ECE4DB;margin-top:24px;padding-top:12px">
    <h2>${escape(body.terms.title)}</h2>${body.terms.sections.map(({ heading, paragraphs }) =>
      `<h3>${escape(heading)}</h3>${paragraphs.map((paragraph) => `<p>${escape(paragraph)}</p>`).join("")}`).join("")}
    <pre style="white-space:pre-wrap;font:inherit">${escape(body.terms.withdrawalForm)}</pre></div>` : "";
  const logo = new URL(body.admin ? "/scraperite-email-logo-dark.png" : "/scraperite-email-logo.png",
    process.env.NEXT_PUBLIC_SITE_URL || "https://scraperite.se").href;
  const headingColor = body.admin ? "#FFFFFF" : "#1F1B17";
  const html = `<!doctype html><html lang="${sv ? "sv" : "en"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(body.subject)}</title></head>
<body style="margin:0;padding:24px 12px;background:#FBF8F4;color:#1F1B17;font-family:Inter,Arial,sans-serif">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#FFFFFF;border:1px solid #ECE4DB;border-radius:20px">
<tr><td style="padding:26px 26px 18px;background:${body.admin ? "#1F1B17" : "#FFFFFF"};color:${headingColor};border-radius:20px 20px 0 0">
<img src="${escape(logo)}" alt="Skraparätt" width="182" height="44" style="display:block;max-width:100%;height:auto;color:${headingColor};font-size:24px;font-weight:bold">
<h1 style="font-family:'Bricolage Grotesque',Arial,sans-serif;margin:26px 0 0;font-size:29px;line-height:1.15">${escape(body.heading)}</h1>
</td></tr><tr><td style="padding:12px 26px 26px">
${body.paragraphs.map((paragraph) => `<p style="font-size:16px;line-height:1.6;margin:0 0 16px">${escape(paragraph)}</p>`).join("")}
${table ? `<table width="100%" cellspacing="0" cellpadding="0" style="font-size:15px;line-height:1.4;margin-bottom:20px">${table}</table>` : ""}
${url && body.cta ? `<a href="${escape(url)}" style="display:inline-block;background:#F26B1D;color:#1F1B17;padding:13px 20px;border-radius:999px;font-weight:700;text-decoration:none">${escape(body.cta.label)}</a>` : ""}
${termsHtml}
</td></tr><tr><td style="padding:16px 26px;border-top:1px solid #ECE4DB;color:#5E554D;font-size:12px">${escape(footer)}</td></tr>
</table></td></tr></table></body></html>`;

  const text = [
    body.heading, "", ...body.paragraphs.flatMap((paragraph) => [paragraph, ""]),
    ...(body.items ?? []).map((item) => `${item.quantity} × ${item.name}  ${money(item.total, body.currency ?? "SEK", sv)}`),
    ...(body.details ?? []).map(([label, value]) => `${label}  ${value}`),
    ...(url && body.cta ? ["", body.cta.label, url] : []),
    ...(body.terms ? ["", body.terms.title,
      ...body.terms.sections.flatMap(({ heading, paragraphs }) => ["", heading, ...paragraphs]),
      "", body.terms.withdrawalForm] : []), "", footer,
  ].join("\n");

  return { subject: body.subject.replace(/[\r\n]+/g, " "), html, text };
}

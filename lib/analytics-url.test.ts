import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  allowlistedAttributionParams,
  captureLandingAttribution,
  pageLocationForAnalytics,
  pageReferrerForAnalytics,
  resetLandingAttribution,
  sanitizePageLocation,
  sanitizePageReferrer,
} from "./analytics-url.ts";

const origin = "https://skraparatt.se";

afterEach(() => {
  resetLandingAttribution();
});

describe("sanitizePageLocation", () => {
  it("keeps allowlisted attribution query parameters", () => {
    const sanitized = sanitizePageLocation(
      `${origin}/?gclid=TEST123&gbraid=GB1&wbraid=WB1&dclid=DC1&fbclid=FB1&ttclid=TT1&msclkid=MS1&utm_source=instagram&utm_medium=social&utm_campaign=spring&utm_term=scraper&utm_content=hero&utm_id=cmp1`,
      origin,
    );
    const url = new URL(sanitized);
    assert.equal(url.origin, origin);
    assert.equal(url.pathname, "/");
    assert.equal(url.searchParams.get("gclid"), "TEST123");
    assert.equal(url.searchParams.get("gbraid"), "GB1");
    assert.equal(url.searchParams.get("wbraid"), "WB1");
    assert.equal(url.searchParams.get("dclid"), "DC1");
    assert.equal(url.searchParams.get("fbclid"), "FB1");
    assert.equal(url.searchParams.get("ttclid"), "TT1");
    assert.equal(url.searchParams.get("msclkid"), "MS1");
    assert.equal(url.searchParams.get("utm_source"), "instagram");
    assert.equal(url.searchParams.get("utm_medium"), "social");
    assert.equal(url.searchParams.get("utm_campaign"), "spring");
    assert.equal(url.searchParams.get("utm_term"), "scraper");
    assert.equal(url.searchParams.get("utm_content"), "hero");
    assert.equal(url.searchParams.get("utm_id"), "cmp1");
  });

  it("strips session_id and other non-allowlisted parameters", () => {
    const sanitized = sanitizePageLocation(
      `${origin}/checkout/success?session_id=cs_test_x&gclid=TEST123&email=kund@example.test&token=abc123&access_token=secret`,
      origin,
    );
    const url = new URL(sanitized);
    assert.equal(url.pathname, "/checkout/success");
    assert.equal(url.searchParams.get("gclid"), "TEST123");
    assert.equal(url.searchParams.get("session_id"), null);
    assert.equal(url.searchParams.get("email"), null);
    assert.equal(url.searchParams.get("token"), null);
    assert.equal(url.searchParams.get("access_token"), null);
    assert.equal(url.search.includes("cs_test_x"), false);
  });

  it("drops email-like values even on allowlisted parameter names", () => {
    const sanitized = sanitizePageLocation(`${origin}/?utm_term=kund@example.test&utm_source=google`, origin);
    const url = new URL(sanitized);
    assert.equal(url.searchParams.get("utm_term"), null);
    assert.equal(url.searchParams.get("utm_source"), "google");
  });
});

describe("sanitizePageReferrer", () => {
  it("reduces the referrer to origin and path with no query string", () => {
    assert.equal(
      sanitizePageReferrer("https://www.google.com/search?q=skrapor&gclid=TEST123#top", origin),
      "https://www.google.com/search",
    );
    assert.equal(
      sanitizePageReferrer("https://l.instagram.com/?u=https://skraparatt.se/&fbclid=FB1", origin),
      "https://l.instagram.com/",
    );
  });

  it("returns an empty referrer for missing or non-http values", () => {
    assert.equal(sanitizePageReferrer("", origin), "");
    assert.equal(sanitizePageReferrer("android-app://com.google.android.googlequicksearchbox", origin), "");
  });
});

describe("landing attribution after consent", () => {
  it("reattaches captured landing parameters when consent happens after navigation", () => {
    captureLandingAttribution(`${origin}/?gclid=TEST123&utm_source=instagram&utm_medium=social&session_id=cs_test_x`);
    const sanitized = pageLocationForAnalytics(`${origin}/produkter`, true, origin);
    const url = new URL(sanitized);
    assert.equal(url.pathname, "/produkter");
    assert.equal(url.searchParams.get("gclid"), "TEST123");
    assert.equal(url.searchParams.get("utm_source"), "instagram");
    assert.equal(url.searchParams.get("utm_medium"), "social");
    assert.equal(url.searchParams.get("session_id"), null);
  });

  it("does not keep landing parameters on later page views", () => {
    captureLandingAttribution(`${origin}/?gclid=TEST123&utm_source=instagram`);
    const sanitized = pageLocationForAnalytics(`${origin}/produkter`, false, origin);
    assert.equal(sanitized, `${origin}/produkter`);
  });
});

describe("pageReferrerForAnalytics", () => {
  it("uses the reduced document referrer on the first hit", () => {
    assert.equal(
      pageReferrerForAnalytics("", "https://www.google.com/aclk?gclid=TEST123", origin),
      "https://www.google.com/aclk",
    );
  });

  it("uses the previous same-site page without a query string after navigation", () => {
    assert.equal(
      pageReferrerForAnalytics(`${origin}/?gclid=TEST123`, "https://www.google.com/", origin),
      `${origin}/`,
    );
  });
});

describe("allowlistedAttributionParams", () => {
  it("ignores unknown parameters while collecting the landing allowlist", () => {
    const params = allowlistedAttributionParams(`${origin}/?utm_source=tiktok&foo=bar`, origin);
    assert.equal(params.get("utm_source"), "tiktok");
    assert.equal(params.get("foo"), null);
  });
});

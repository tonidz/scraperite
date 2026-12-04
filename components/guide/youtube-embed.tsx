"use client";

import { ExternalLink, Play } from "lucide-react";
import { useState } from "react";
import { useParams } from "next/navigation";
import { FooterCookieButton } from "@/components/footer/footer-cookie-button";
import { saveCookiePreferences, useCookiePreferences } from "@/lib/cookie-preferences";

function videoSource(input: string) {
  if (/^[A-Za-z0-9_-]{11}$/.test(input)) {
    return { embed: `https://www.youtube-nocookie.com/embed/${input}`, external: `https://www.youtube.com/watch?v=${input}` };
  }
  try {
    const url = new URL(input);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    const parts = url.pathname.split("/").filter(Boolean);
    const host = url.hostname.replace(/^www\./, "");
    if (["youtube.com", "youtube-nocookie.com", "youtu.be"].includes(host)) {
      const id = url.searchParams.get("v") ?? parts[parts.length - 1];
      if (id && /^[A-Za-z0-9_-]{11}$/.test(id)) return videoSource(id);
    }
    if (["vimeo.com", "player.vimeo.com"].includes(host)) {
      const id = parts.find((part) => /^\d+$/.test(part));
      if (id) return { embed: `https://player.vimeo.com/video/${id}?dnt=1`, external: url.href };
    }
    return { embed: null, external: url.href };
  } catch {
    return null;
  }
}

export function YoutubeEmbed({ videoId, title, presentation }: { videoId: string; title?: string; presentation?: "demo" }) {
  const { lang } = useParams();
  const sv = lang !== "en";
  const preferences = useCookiePreferences();
  const [play, setPlay] = useState(false);
  const source = videoSource(videoId);
  if (!source) return null;
  if (source.embed && preferences?.video) {
    const embed = new URL(source.embed);
    if (play) embed.searchParams.set("autoplay", "1");
    return <iframe src={embed.href} title={title || (sv ? "Demovideo" : "Demonstration video")}
      className={presentation === "demo" ? "absolute inset-0 block h-full w-full" : "h-full w-full"} loading={play ? "eager" : "lazy"} referrerPolicy="strict-origin-when-cross-origin"
      allow={play ? "autoplay; encrypted-media; picture-in-picture; fullscreen" : "encrypted-media; picture-in-picture; fullscreen"} allowFullScreen />;
  }

  if (presentation === "demo") {
    return <div className="flex h-full min-h-[250px] flex-col items-center justify-center gap-3 bg-[#2A2520] p-5 text-center text-sm text-white sm:p-8">
      <span className="grid size-12 place-items-center rounded-full bg-white/10" aria-hidden="true"><Play size={22} /></span>
      <strong className="[font-family:var(--font-bricolage)] text-2xl">{title}</strong>
      {source.embed && <p className="max-w-sm text-[#E8E0D8]">{sv
        ? "Videon ligger på YouTube. Tillåt externa videor för att spela den här."
        : "This video is on YouTube. Allow external videos to play it here."}</p>}
      <div className="flex flex-wrap justify-center gap-2">
        {source.embed && <button type="button" className="brand-button min-h-[46px] rounded-full px-5 font-bold" onClick={() => {
          saveCookiePreferences(preferences?.statistics ?? false, true);
          setPlay(true);
        }}>
          {sv ? "Tillåt och spela" : "Allow and play"}
        </button>}
        <a className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-white px-4 font-semibold"
          href={source.external} target="_blank" rel="noopener noreferrer">
          {sv ? "Öppna på YouTube" : "Open on YouTube"} <ExternalLink size={15} aria-hidden="true" />
        </a>
      </div>
      {source.embed && <span className="text-[#E8E0D8] underline underline-offset-2">
        <FooterCookieButton label={sv ? "Cookieinställningar" : "Cookie settings"} />
      </span>}
    </div>;
  }

  return <div className="flex h-full flex-col items-center justify-center gap-2 bg-[#1F1B17] p-4 text-center text-sm text-white">
    {source.embed && <>
      <p>{sv ? "Tillåt externa videor för att spela filmen här." : "Allow external video to play this clip here."}</p>
      <FooterCookieButton label={sv ? "Cookie-inställningar" : "Cookie settings"} />
    </>}
    <a className="underline" href={source.external} target="_blank" rel="noopener noreferrer">
      {sv ? "Öppna videon på en annan webbplats" : "Open the video on the provider’s site"}
    </a>
  </div>;
}

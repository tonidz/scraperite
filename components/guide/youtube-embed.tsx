"use client";

import { useParams } from "next/navigation";
import { FooterCookieButton } from "@/components/footer/footer-cookie-button";
import { useCookiePreferences } from "@/lib/cookie-preferences";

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

export function YoutubeEmbed({ videoId, title }: { videoId: string; title?: string }) {
  const { lang } = useParams();
  const sv = lang !== "en";
  const preferences = useCookiePreferences();
  const source = videoSource(videoId);
  if (!source) return null;
  if (source.embed && preferences?.video) {
    return <iframe src={source.embed} title={title || (sv ? "Demovideo" : "Demonstration video")}
      className="h-full w-full" loading="lazy" referrerPolicy="strict-origin-when-cross-origin"
      allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen />;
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

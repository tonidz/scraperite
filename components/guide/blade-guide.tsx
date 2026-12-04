"use client";

import { useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import type { ValidLocale } from "@/i18n/config";
import { demoLevels, type DemoBlade } from "./demo-blades";
import { YoutubeEmbed } from "./youtube-embed";

export function BladeGuide({ blades, lang }: { blades: DemoBlade[]; lang: ValidLocale }) {
  const [selected, setSelected] = useState(0);
  const items = useRef<Array<HTMLButtonElement | null>>([]);
  const id = useId();
  const blade = blades[selected];
  const sv = lang === "sv";
  const levels = demoLevels[lang];

  function moveTab(event: KeyboardEvent<HTMLButtonElement>) {
    const next = event.key === "ArrowRight" ? (selected + 1) % blades.length
      : event.key === "ArrowLeft" ? (selected + blades.length - 1) % blades.length
      : event.key === "Home" ? 0
      : event.key === "End" ? blades.length - 1
      : undefined;
    if (next === undefined) return;
    event.preventDefault();
    setSelected(next);
    items.current[next]?.focus();
  }

  return (
    <>
      <div role="tablist" aria-label={sv ? "Välj blad" : "Choose a blade"} className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {blades.map((option, index) => (
          <button key={option.id} ref={element => { items.current[index] = element; }} type="button" role="tab"
            id={`${id}-${option.id}`} aria-controls={`${id}-panel`} aria-selected={selected === index}
            tabIndex={selected === index ? 0 : -1} onClick={() => setSelected(index)} onKeyDown={moveTab}
            className="flex min-h-[68px] items-center gap-3 rounded-[18px] border-2 border-transparent bg-[#2A2520] py-2.5 pl-2.5 pr-4 text-left aria-selected:border-[#F26B1D] aria-selected:bg-[#3A332D]">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#1F1B17]" aria-hidden="true">
              <svg width="26" height="22" viewBox="0 0 26 22">
                <path d="M2 5h22v8l-3 4H5l-3-4z" fill={option.color} stroke={option.color === "#292520" ? "#80746A" : option.color} />
                <path d="M5 16h16" stroke="white" opacity=".45" />
              </svg>
            </span>
            <span className="grid gap-0.5">
              <strong className="[font-family:var(--font-bricolage)] text-lg leading-tight">{option.name}</strong>
              <span className="text-sm text-[#DED5CD]">{option.label}</span>
            </span>
          </button>
        ))}
      </div>
      <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-${blade.id}`} tabIndex={0}
        className="grid gap-6 lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]" style={{ "--blade": blade.color } as CSSProperties}>
        <div className="relative grid min-h-[255px] overflow-hidden rounded-[24px] border-b-[5px] border-[var(--blade)] bg-[#2A2520] has-[iframe]:aspect-video has-[iframe]:min-h-0 sm:aspect-video">
          <YoutubeEmbed key={blade.id} videoId={blade.videoId} title={`${blade.name} – demo`} presentation="demo" />
        </div>
        <aside className="flex min-w-0 flex-col gap-4 rounded-[24px] bg-white p-[26px] text-[#1F1B17]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="[font-family:var(--font-bricolage)] text-[26px] font-extrabold leading-tight">{blade.name}</h2>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F6F3EF] px-3 py-1 text-sm font-semibold">
              <span className="size-2.5 rounded-full bg-[var(--blade)]" aria-hidden="true" />{blade.colorName}
            </span>
          </div>
          <p className="text-[#5E554D]">{blade.description}</p>
          <dl className="grid gap-2 border-y border-[#ECE4DB] py-3 text-sm">
            <div className="flex justify-between gap-2"><dt>{sv ? "Hårdhet" : "Hardness"}</dt><dd className="font-bold">{levels[blade.hardness - 1]}</dd></div>
            <div className="flex justify-between gap-2"><dt>{sv ? "Flexibilitet" : "Flexibility"}</dt><dd className="font-bold">{levels[blade.flexibility - 1]}</dd></div>
          </dl>
          <div>
            <h3 className="mb-2 text-sm font-bold">{sv ? "Passar för" : "Suitable for"}</h3>
            <ul className="flex flex-wrap gap-2">
              {blade.uses.map(use => <li key={use} className="rounded-full bg-[#F6F3EF] px-3 py-1 text-sm">{use}</li>)}
            </ul>
          </div>
        </aside>
      </div>
    </>
  );
}

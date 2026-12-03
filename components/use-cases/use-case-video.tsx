"use client";

import { YoutubeEmbed } from "@/components/guide/youtube-embed";
import styles from "./use-cases.module.css";

export function UseCaseVideo({ videoId, swedish }: { videoId: string; swedish: boolean }) {
  const title = swedish ? "Se ScrapeRite i aktion" : "See ScrapeRite in action";

  return (
    <div className={styles.guideVideo}>
      <div className={styles.videoFrame}>
        <YoutubeEmbed videoId={videoId} title={title} />
      </div>
      <div>
        <h2>{title}</h2>
        <p>{swedish ? "Se hur skrapan används på olika ytor." : "Watch the scraper being used on different surfaces."}</p>
      </div>
    </div>
  );
}

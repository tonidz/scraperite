"use client";

import Image from "next/image";
import { createContext, useContext, type ReactNode } from "react";

const BrandContext = createContext<{ light: string | null; dark: string | null }>({ light: null, dark: null });

export function BrandProvider({ light, dark, children }: { light: string | null; dark: string | null; children: ReactNode }) {
  return <BrandContext.Provider value={{ light, dark }}>{children}</BrandContext.Provider>;
}

export function BrandLogo({ dark = false, width = 165, className }: {
  dark?: boolean;
  width?: number;
  className?: string;
}) {
  const logos = useContext(BrandContext);
  const customLogo = dark ? logos.dark ?? logos.light : logos.light;
  const height = Math.round(width * 150 / 620);

  return (
    <Image
      src={customLogo ?? (dark ? "/scraperite-logo-dark.svg" : "/scraperite-logo.svg")}
      alt="Skraparätt"
      width={width}
      height={height}
      className={className}
      style={customLogo ? { maxHeight: height, objectFit: "contain", backgroundColor: dark && !logos.dark ? "white" : undefined } : undefined}
      unoptimized
    />
  );
}

"use client";

import { HeroContent } from "./hero-content";
import { type StripeProduct } from "@/lib/stripe/products";

interface HeroSectionProps {
  dict: {
    title: string;
    description: string;
    button: string;
    stats: {
      monthlyTraffic: string;
      happyCustomers: string;
    };
  };
  product?: StripeProduct | null;
}

export function HeroSection({ dict, product }: HeroSectionProps) {
  return (
    <section className="relative min-h-[calc(100vh-4rem)] w-full overflow-hidden">
      {/* Background image */}
      <div className="absolute inset-0 z-0">
        <img
          src="https://dubqixvkcewpezhvsrln.supabase.co/storage/v1/object/public/project_images/scraper-frame-00-nobg.png"
          alt="Big Gripper"
          className="w-full h-full object-contain object-center md:object-right"
        />
      </div>

      {/* Content overlay */}
      <div className="relative z-10 h-full">
        <HeroContent dict={dict} product={product} />
      </div>
    </section>
  );
}

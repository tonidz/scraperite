import Link from "next/link";

export function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-6 py-16 text-center text-[#1F1B17]">
      <title>Sidan hittades inte | Skraparätt</title>
      <p className="text-sm font-semibold text-[#B8470E]">404</p>
      <h1 className="mt-2 text-3xl font-bold">Sidan hittades inte</h1>
      <p className="mt-3 text-[#5E554D]">
        Vi kunde inte hitta sidan. Adressen kan ha ändrats, eller så finns sidan inte längre.
      </p>
      <Link href="/" className="mt-6 rounded-full bg-[var(--button-orange)] px-5 py-2.5 font-bold text-[#1F1B17]">
        Till startsidan
      </Link>
    </div>
  );
}

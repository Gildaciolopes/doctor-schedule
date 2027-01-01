import type { Metadata } from "next";

import { Landing } from "@/components/landing";
import { StructuredData } from "@/components/landing/structured-data";
import { SITE } from "@/lib/site";

// Same page for everyone: built once, served from the edge.
export const dynamic = "force-static";

export const metadata: Metadata = {
  title: { absolute: SITE.title },
  description: SITE.description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: SITE.name,
    title: SITE.title,
    description: SITE.description,
    locale: "pt_BR",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE.title,
    description: SITE.description,
  },
};

export default function HomePage() {
  return (
    <>
      <StructuredData />
      <Landing />
    </>
  );
}

import "./landing.css";

import { Schibsted_Grotesk } from "next/font/google";

import { Closing, Footer } from "./closing";
import { EngineMount } from "./engine-mount";
import { Faq } from "./faq";
import { Hero } from "./hero";
import { Journey } from "./journey";
import { Mosaic } from "./mosaic";
import { Navbar } from "./navbar";
import { Pricing } from "./pricing";

const face = Schibsted_Grotesk({
  subsets: ["latin"],
  variable: "--font-landing",
});

export function Landing() {
  return (
    <div className={`lp ${face.variable}`}>
      <noscript>
        {/* Without JavaScript the model is a picture and the journey is a plain list. */}
        <style>{`.lp .poster{display:block!important}.lp .journey{height:auto!important}.lp .journey .more{grid-template-rows:1fr!important;opacity:1!important}.lp .cards{display:none}`}</style>
      </noscript>
      <Navbar />
      <main>
        <Hero />
        <Mosaic />
        <Journey />
        <Pricing />
        <Faq />
        <Closing />
      </main>
      <Footer />
      <EngineMount />
    </div>
  );
}

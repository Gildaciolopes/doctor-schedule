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
        {/* Without JavaScript the model is a picture, the journey a plain list, and the menu button goes away. */}
        <style>{`.lp .poster{display:block!important}.lp .journey,.lp .stage-pin{height:auto!important}.lp .stage-pin{position:static}.lp .tale{position:static!important;transform:none!important;padding:6rem 1.25rem}.lp .tale ol{position:static!important;height:auto!important}.lp .tale li{position:static!important;opacity:1!important}.lp .journey .more{grid-template-rows:1fr!important;opacity:1!important}.lp .cards,.lp .shade,.lp .menu-btn{display:none!important}.lp .bar-acts .plain{display:inline-flex!important}`}</style>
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

import { Instrument_Sans, Instrument_Serif, Inter, JetBrains_Mono } from "next/font/google";

// Shared by the marketing site and the Sinop app. See brand/README.md §4.
const isans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-isans",
  display: "swap",
});
const iserif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: "italic",
  variable: "--font-iserif",
  display: "swap",
});
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});
const jbmono = JetBrains_Mono({
  subsets: ["latin"],
  weight: "500",
  variable: "--font-jbmono",
  display: "swap",
});

export const fontVariables = `${isans.variable} ${iserif.variable} ${inter.variable} ${jbmono.variable}`;

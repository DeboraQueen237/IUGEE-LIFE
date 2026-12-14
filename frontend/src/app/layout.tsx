import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { KeyceLifeProvider } from "@/context/KeyceLifeContext";
import { ShellGate } from "@/components/ShellGate";
import { I18nProvider } from "@/i18n/I18nContext";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "KEYCE LIFE — Plateforme PWA de Vie Associative | KEYCE Informatique & IA",
  description:
    "Plateforme numérique officielle de KEYCE CAMPUS LIFE : clubs étudiants, adhésions, événements, présences QR sans PII, finances auditées, partenaires, KEYCE PRESS et Talent Passport.",
  manifest: "./manifest.json",
  icons: {
    icon: "./icons/icon-192.svg",
    apple: "./icons/icon-192.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#172554",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning className={`${inter.variable} ${jakarta.variable} ${jetbrains.variable}`}>
      <body>
        <I18nProvider>
          <KeyceLifeProvider>
            <ShellGate>{children}</ShellGate>
          </KeyceLifeProvider>
        </I18nProvider>
      </body>
    </html>
  );
}

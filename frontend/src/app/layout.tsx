import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { IugeeLifeProvider } from "@/context/KeyceLifeContext";
import { ShellGate } from "@/components/ShellGate";
import { I18nProvider } from "@/i18n/I18nContext";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "IUGEE LIFE — Plateforme PWA de Vie Associative Inter-Écoles | Yaoundé",
  description:
    "Plateforme numérique officielle inter-écoles IUGEE (Yaoundé, incluant KEYCE Informatique & IA) : clubs, loisirs & académique, enquêtes, calendrier, présences QR sans PII, finances auditées, IUGEE PRESS & WHISPERS.",
  manifest: "./manifest.json",
  icons: {
    icon: "./icon.svg",
    apple: "./icons/icon-192.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#0F2744",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="fr"
      suppressHydrationWarning
      className={`${inter.variable} ${jakarta.variable} ${jetbrains.variable}`}
    >
      <body>
        <I18nProvider>
          <IugeeLifeProvider>
            <ShellGate>{children}</ShellGate>
          </IugeeLifeProvider>
        </I18nProvider>
      </body>
    </html>
  );
}

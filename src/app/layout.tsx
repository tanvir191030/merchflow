import type { Metadata } from 'next';
import { JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import { IntroProvider } from '@/components/providers/intro-provider';
import { ThemeProvider } from '@/components/providers/theme-provider';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'MerchFlow AI — Autonomous RMG Merchandising Cockpit',
    template: '%s · MerchFlow AI',
  },
  description:
    'Multimodal tech pack extraction, missing-info radar, deterministic FOB costing, and multi-department dispatch for export apparel merchandising.',
  icons: {
    icon: '/favicon.svg',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-background text-foreground font-sans antialiased">
        <ThemeProvider>
          <TooltipProvider delayDuration={150}>
            <IntroProvider>
              {children}
              <Toaster position="bottom-right" richColors={false} />
            </IntroProvider>
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

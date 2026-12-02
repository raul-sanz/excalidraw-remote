import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";

export const metadata: Metadata = {
  title: "draw-central",
  description: "Excalidraw self-hosted con persistencia central",
};

// Aplica el tema guardado (o el del sistema) antes del primer pintado
// para evitar el flashazo del tema contrario.
const themeInit = `(function(){try{var m=localStorage.getItem("draw-theme")||"system";var t=m;if(m==="system"){t=window.matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";}document.documentElement.dataset.theme=t;}catch(e){document.documentElement.dataset.theme="dark";}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body style={{ margin: 0 }}>
        <Script
          id="theme-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: themeInit }}
        />
        {children}
      </body>
    </html>
  );
}

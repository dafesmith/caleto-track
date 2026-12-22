import { body, display, geistMono } from "@/styles/fonts";
import "@/styles/globals.css";
import { cn, constructMetadata } from "@dub/utils";
import RootProviders from "./providers";

export const metadata = constructMetadata();

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={cn(display.variable, body.variable, geistMono.variable)}
    >
      <body className="font-default">
        <RootProviders>{children}</RootProviders>
      </body>
    </html>
  );
}

import "./globals.css";
import type { Metadata } from "next";
import { ButtonTuningPage } from "../button-tuner";
import { Header } from "../header";
import { SurfaceProvider } from "../surface-provider";
import { origin } from "../meta";

export const metadata: Metadata = {
  metadataBase: new URL(origin),
  icons: { icon: "/oyn.svg" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  const page = (
    <>
      <Header />
      {children}
    </>
  );
  return (
    <html lang="en">
      <body>
        <SurfaceProvider>
          {process.env.NODE_ENV === "development" ? (
            <ButtonTuningPage>{page}</ButtonTuningPage>
          ) : (
            page
          )}
        </SurfaceProvider>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import "./globals.css";
import OfflineSetup from "@/components/OfflineSetup";

export const metadata: Metadata = {
  title: "FeedGenio",
  description: "Creador de raciones para animales",
  manifest: "/manifest.webmanifest"
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body>{children}<OfflineSetup /></body>
    </html>
  );
}

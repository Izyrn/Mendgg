import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mend.gg — Motion graphics studio for Minecraft & gaming creators",
  description: "Browser-based motion graphics editor with animation templates, a keyframe timeline and 4K / transparent exports.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;800;900&display=swap" />
      </head>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}

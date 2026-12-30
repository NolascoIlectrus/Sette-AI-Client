import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sette — Learn German, English, Spanish & French",
  description:
    "Sette is a personalized language-learning platform: chat with an AI coach to build your roadmap, get a course created for you, then learn with video lessons and a live voice tutor.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

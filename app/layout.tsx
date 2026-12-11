import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Em construção | TabNews",
  description:
    "Estamos nesse exato momento reconstruíndo o TabNews, um lugar na internet para quem trabalha com tecnologia e precisa consumir conteúdos com valor conreto.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}

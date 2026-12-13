import { Suspense } from "react";
import { ConfettiBurst } from "./confetti-burst";

export const dynamic = "force-dynamic";

const TABNEWS_URL = "https://www.tabnews.com.br";
const TABNEWS_CONTENTS_API = `${TABNEWS_URL}/api/v1/contents?per_page=1`;
const numberFormatter = new Intl.NumberFormat("pt-BR");

async function getTotalPublishedContents(): Promise<number | null> {
  try {
    const response = await fetch(TABNEWS_CONTENTS_API, {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      return null;
    }

    const totalRows = response.headers.get("x-pagination-total-rows");
    if (!totalRows) {
      return null;
    }

    const parsed = Number.parseInt(totalRows, 10);
    return Number.isNaN(parsed) ? null : parsed;
  } catch {
    return null;
  }
}

async function PublishedContentsCount() {
  const totalContents = await getTotalPublishedContents();

  return (
    <p className="stats-value">
      {totalContents !== null
        ? numberFormatter.format(totalContents)
        : "Indisponível no momento"}
    </p>
  );
}

export default function HomePage() {
  return (
    <>
      <ConfettiBurst />
      <main className="construction-container">
        <span className="status-badge">Em construção</span>
        <h1 className="headline">
          Estamos nesse exato momento reconstruíndo o TabNews, um lugar na
          internet para quem trabalha com tecnologia e precisa consumir
          conteúdos com valor conreto.
        </h1>

        <section className="stats-card" aria-label="Estatísticas do TabNews">
          <p className="stats-label">
            Total de conteúdos publicados no TabNews
          </p>
          <Suspense
            fallback={
              <p className="stats-value" aria-busy="true">
                ...
              </p>
            }
          >
            <PublishedContentsCount />
          </Suspense>
        </section>

        <a
          className="official-link"
          href={TABNEWS_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          Visitar o site oficial do TabNews
        </a>
      </main>
    </>
  );
}

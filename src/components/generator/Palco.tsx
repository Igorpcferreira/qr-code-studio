import type { ReactNode } from 'react';
import { Logo } from '@/components/brand/Logo';

/**
 * O palco: a metade azul da tela, onde o código aparece.
 *
 * No computador ele fica preso ao lado dos controles, da altura da janela, para
 * que toda mudança de forma, cor ou moldura seja vista na hora em que é feita.
 * Antes a prévia subia com a página, e quem mexia na moldura não via a moldura.
 *
 * É a única superfície do produto pintada com o acento. O papel branco do código
 * é desenhado por cima dela, então o azul nunca toca a zona de silêncio.
 */

const COLUNAS = 22;
const LINHAS = 30;

/**
 * Módulos soltos nas bordas, rareando até sumir no meio.
 *
 * É a lógica da zona de silêncio em escala de cenário: o desenho se afasta do
 * que precisa ser lido. Sorteio determinístico, porque a página é pré-renderizada
 * e o servidor e o navegador precisam desenhar exatamente os mesmos quadrados.
 */
const MODULOS = (() => {
  let d = '';
  for (let y = 0; y < LINHAS; y += 1) {
    for (let x = 0; x < COLUNAS; x += 1) {
      const sorteio = ((x * 73856093) ^ (y * 19349663) ^ ((x * y + 7) * 83492791)) >>> 0;
      const dx = Math.abs(x + 0.5 - COLUNAS / 2) / (COLUNAS / 2);
      const dy = Math.abs(y + 0.5 - LINHAS / 2) / (LINHAS / 2);
      const borda = Math.max(dx, dy);
      if (borda > 0.62 && (sorteio % 1000) / 1000 < (borda - 0.55) * 1.15) d += `M${x} ${y}h1v1h-1z`;
    }
  }
  return d;
})();

export function Palco({ children }: { children: ReactNode }) {
  return (
    <div className="palco bg-ultramarine relative text-white lg:col-start-2 lg:row-span-2 lg:row-start-1">
      <div className="relative flex flex-col overflow-hidden lg:sticky lg:top-16 lg:h-[calc(100dvh-4rem)]">
        <svg
          viewBox={`0 0 ${COLUNAS} ${LINHAS}`}
          preserveAspectRatio="xMidYMid slice"
          shapeRendering="crispEdges"
          className="text-ultramarine-deep pointer-events-none absolute inset-0 size-full opacity-45"
          aria-hidden="true"
        >
          <path d={MODULOS} fill="currentColor" />
        </svg>

        {/* Janela baixa: o conteúdo rola aqui dentro em vez de ser cortado. */}
        <div className="relative flex min-h-0 flex-1 flex-col overflow-y-auto px-5 py-10 sm:px-8">
          <div className="m-auto flex w-full max-w-[440px] flex-col gap-5">{children}</div>
        </div>
      </div>
    </div>
  );
}

/**
 * Antes do primeiro código: o símbolo da marca em tamanho de cartaz.
 *
 * Ele já é três marcadores com o quarto canto vazio, ou seja, um QR esperando
 * conteúdo. Não precisa de ilustração.
 */
export function PalcoVazio() {
  return (
    <div className="flex flex-col items-center gap-9 py-6 text-center">
      <Logo size={300} variant="app" className="h-auto w-[min(300px,60vw)]" />
      <div className="flex flex-col items-center gap-2">
        <p className="type-h2">Nenhum código ainda</p>
        <p className="type-small max-w-[320px] text-white/85">
          Digite um endereço ou um texto. O código aparece aqui e é gerado inteiramente no seu navegador.
        </p>
      </div>
    </div>
  );
}

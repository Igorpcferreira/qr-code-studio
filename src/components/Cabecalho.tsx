import Link from 'next/link';
import { Logo } from '@/components/brand/Logo';
import { SeloPermanencia } from '@/components/brand/SeloPermanencia';
import { SeletorTema } from '@/components/SeletorTema';

/**
 * Cabeçalho compartilhado por todas as rotas.
 *
 * Extraído pelo mesmo motivo do rodapé: a página-tese tem layout próprio e
 * copiava a marca à mão, então qualquer acréscimo no cabeçalho — o seletor de
 * tema, por exemplo — nasceria em uma rota só.
 */
export function Cabecalho() {
  return (
    <header className="border-hairline bg-surface-card z-20 flex flex-wrap items-center gap-x-2 border-b sm:gap-x-5 px-4 sm:px-8 lg:sticky lg:top-0 lg:h-16">
      <Link href="/" className="flex h-16 items-center gap-2.5 sm:gap-3">
        <Logo size={28} title="QR Code Studio" />
        <span className="font-display text-sm font-black tracking-tight whitespace-nowrap uppercase sm:text-[15px]">
          QR Code Studio
        </span>
      </Link>

      {/* No celular o selo desce para uma faixa própria: continua no topo, sem empurrar o seletor. */}
      <SeloPermanencia className="max-lg:border-hairline max-lg:order-last max-lg:-mx-4 max-lg:w-[calc(100%+2rem)] max-lg:border-t max-lg:px-4 max-lg:py-2 sm:max-lg:-mx-8 sm:max-lg:w-[calc(100%+4rem)] sm:max-lg:px-8 lg:ml-auto" />
      <SeletorTema className="max-lg:ml-auto lg:ml-3" />
    </header>
  );
}

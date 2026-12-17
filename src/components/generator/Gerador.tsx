'use client';

import type { ReactNode } from 'react';
import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { IdMoldura } from '@/core/frames/tipos';
import type { ErrorCorrection } from '@/core/qr/types';
import { NIVEIS_CORRECAO, RECUPERACAO_POR_NIVEL } from '@/core/qr/types';
import type { MargemDano } from '@/core/verify/damage';
import type { ClienteVerificacao } from '@/core/verify/client';
import { VerificacaoCancelada, criarClienteVerificacao } from '@/core/verify/client';
import type { Veredicto } from '@/core/verify/verify';
import { Aviso } from '@/components/ui/Aviso';
import { Botao } from '@/components/ui/Botao';
import { ControleSegmentado } from '@/components/ui/ControleSegmentado';
import type { Bitmap } from '@/core/render/raster';
import { bitmapDeDataUrl } from '@/lib/imagem';
import * as fmt from '@/lib/format';
import { converter } from '@/lib/units';
import { derivar } from '@/state/derivar';
import { ESTADO_INICIAL, reducer } from '@/state/reducer';
import { FichaTecnica } from './FichaTecnica';
import { PainelConteudo } from './PainelConteudo';
import { PainelCor } from './PainelCor';
import { PainelForma } from './PainelForma';
import { PainelHistorico } from './PainelHistorico';
import { AcoesExportacao, PainelOpcoesPdf, useOpcoesPdf } from './PainelExportacao';
import { PainelLogo } from './PainelLogo';
import { PainelLote } from './PainelLote';
import { PainelMoldura } from './PainelMoldura';
import { PainelTamanho } from './PainelTamanho';
import { Palco, PalcoVazio } from './Palco';
import { Previa } from './Previa';
import { RelatorioVerificacao } from './RelatorioVerificacao';

const NIVEIS = NIVEIS_CORRECAO.map((n) => ({
  valor: n,
  rotulo: n,
  descricao: `Correção ${n}, recupera ${Math.round(RECUPERACAO_POR_NIVEL[n] * 100)}%`,
}));

/** Um grupo de ajustes, separado do anterior por um fio na largura da coluna. */
function Grupo({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="border-hairline flex flex-col gap-7 border-t pt-9">
      <h2 className="type-h2">{titulo}</h2>
      {children}
    </section>
  );
}

const COLUNA = 'mx-auto flex w-full max-w-[860px] flex-col px-5 sm:px-8 lg:col-start-1 lg:px-12';

export interface GeradorProps {
  /** Título e subtítulo da rota, desenhados no topo da coluna de controles. */
  abertura: ReactNode;
}

export function Gerador({ abertura }: GeradorProps) {
  const [estado, despachar] = useReducer(reducer, ESTADO_INICIAL);

  const [veredicto, setVeredicto] = useState<Veredicto | null>(null);
  const [margens, setMargens] = useState<readonly MargemDano[] | null>(null);
  const [verificando, setVerificando] = useState(false);
  const pdf = useOpcoesPdf();

  const derivado = useMemo(() => derivar(estado), [estado]);

  /*
   * O cliente do worker é criado uma vez e vive enquanto o componente viver.
   * Recriar a cada render subiria um worker novo por tecla digitada.
   */
  const cliente = useRef<ClienteVerificacao | null>(null);
  useEffect(() => {
    cliente.current = criarClienteVerificacao();
    return () => {
      cliente.current?.encerrar();
      cliente.current = null;
    };
  }, []);

  const { cena } = derivado;
  const logoDataUrl = estado.logo?.dataUrl ?? null;

  useEffect(() => {
    if (cena === null || cliente.current === null) {
      setVeredicto(null);
      setMargens(null);
      return;
    }

    const alvo = cena;
    const cliente_ = cliente.current;
    let vigente = true;
    setVerificando(true);

    async function verificar(): Promise<void> {
      const imagens = new Map<string, Bitmap>();
      if (logoDataUrl !== null) {
        try {
          imagens.set(logoDataUrl, await bitmapDeDataUrl(logoDataUrl));
        } catch {
          // Logo ilegível: a verificação segue sem ele e o resultado dirá.
        }
      }

      const r = await cliente_.verificar(alvo, { imagens, medirDano: true });
      if (!vigente) return;
      setVeredicto(r.veredicto);
      setMargens(r.margens);
      setVerificando(false);
    }

    verificar().catch((causa: unknown) => {
      // Cancelamento é o caminho normal quando o usuário continua digitando.
      if (causa instanceof VerificacaoCancelada || !vigente) return;
      setVerificando(false);
      setVeredicto(null);
    });

    return () => {
      vigente = false;
    };
  }, [cena, logoDataUrl]);

  /*
   * Grava o endereço já completado no estado, com folga para quem ainda está
   * digitando. Sem isso o QR codificaria `exemplo.com` enquanto a interface
   * afirma ter completado para `https://exemplo.com`.
   *
   * A comparação é com o payload montado, não com a mensagem exibida: o que
   * precisa entrar no campo é exatamente o que foi codificado.
   */
  const urlDigitada = estado.formularios.url.valor.trim();
  const urlCompletada =
    estado.tipoConteudo === 'url' &&
    derivado.conteudo.payload.length > 0 &&
    derivado.conteudo.payload !== urlDigitada
      ? derivado.conteudo.payload
      : null;

  useEffect(() => {
    if (urlCompletada === null) return undefined;
    const t = setTimeout(
      () => despachar({ tipo: 'formulario', conteudo: 'url', patch: { valor: urlCompletada } }),
      800,
    );
    return () => clearTimeout(t);
  }, [urlCompletada]);

  const artefato = derivado.artefato;
  const erro = derivado.resultado.ok ? null : derivado.resultado.erro;

  return (
    <>
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(400px,44%)] lg:grid-rows-[auto_1fr]">
        <div className={`${COLUNA} gap-10 pt-10 pb-10 lg:pt-14`}>
          {abertura}

          <PainelConteudo
            tipo={estado.tipoConteudo}
            formularios={estado.formularios}
            despachar={despachar}
            problema={derivado.conteudo.problema}
            observacao={derivado.conteudo.observacao}
            bytes={artefato === null ? null : artefato.byteLength}
          />

          {erro?.tipo === 'excede-capacidade' ? (
            <Aviso tom="erro" titulo="Conteúdo grande demais">
              {fmt.numero(erro.bytes)} bytes não cabem no nível {erro.nivel}, que comporta{' '}
              {fmt.numero(erro.capacidade)}.
              {erro.sugestao === null
                ? ' Nem o nível mais permissivo comporta este conteúdo.'
                : ` Cabe no nível ${erro.sugestao}.`}
            </Aviso>
          ) : null}
        </div>

        {/*
         * O palco vem logo depois do conteúdo também no documento. No celular isso
         * põe o código à vista assim que alguém digita; antes ele só aparecia
         * depois de todos os ajustes. No computador ele fica fixo ao lado.
         */}
        <Palco>
          {cena === null || artefato === null ? (
            <PalcoVazio />
          ) : (
            <>
              <Previa cena={cena} descricao={artefato.payload} />
              <RelatorioVerificacao
                veredicto={veredicto}
                margens={margens}
                verificando={verificando}
                brCode={derivado.brCode}
              />
              <AcoesExportacao
                cena={cena}
                ladoPx={converter(estado.lado, estado.unidade, 'px', estado.dpi)}
                modulosComQuietZone={artefato.sizeComQuietZone}
                payload={artefato.payload}
                veredicto={veredicto}
                opcoes={pdf.opcoes}
              />
            </>
          )}
        </Palco>

        <div className={`${COLUNA} gap-10 pt-10 pb-16 lg:pt-0`}>
          <Grupo titulo="Tolerância e tamanho">
            <ControleSegmentado
              legenda="Correção de erro"
              opcoes={NIVEIS}
              valor={estado.nivel}
              onChange={(v) => despachar({ tipo: 'nivel', valor: v as ErrorCorrection })}
              apoio={
                <span className="type-small text-fg-muted">
                  mais correção, mais módulos e mais tolerância a dano
                </span>
              }
            />

            <PainelTamanho
              lado={estado.lado}
              unidade={estado.unidade}
              dpi={estado.dpi}
              impressao={derivado.impressao}
              ladoMm={derivado.ladoMm}
              onLado={(valor) => despachar({ tipo: 'lado', valor })}
              onUnidade={(valor) => despachar({ tipo: 'unidade', valor })}
              onDpi={(valor) => despachar({ tipo: 'dpi', valor })}
            />
          </Grupo>

          <Grupo titulo="Forma e cor">
            <PainelForma forma={estado.forma} onForma={(valor) => despachar({ tipo: 'forma', valor })} />

            <PainelCor
              corEscura={estado.corEscura}
              corClara={estado.corClara}
              corOlhos={estado.corOlhos}
              contraste={derivado.contraste}
              contrasteOlhos={derivado.contrasteOlhos}
              onCorEscura={(valor) => despachar({ tipo: 'cor-escura', valor })}
              onCorClara={(valor) => despachar({ tipo: 'cor-clara', valor })}
              onCorOlhos={(valor) => despachar({ tipo: 'cor-olhos', valor })}
              onPaleta={(escura, clara) => despachar({ tipo: 'paleta', escura, clara })}
              onInverter={() => despachar({ tipo: 'inverter-cores' })}
            />
          </Grupo>

          <Grupo titulo="Logo">
            <PainelLogo
              logo={estado.logo}
              nivel={estado.nivel}
              veredicto={derivado.logo}
              onLogo={(valor) => despachar({ tipo: 'logo', valor })}
              onTamanho={(valor) => despachar({ tipo: 'logo-tamanho', valor })}
            />
          </Grupo>

          <Grupo titulo="Moldura e chamada">
            <PainelMoldura
              moldura={estado.moldura}
              chamada={estado.chamada}
              corMoldura={estado.corMoldura}
              incluirFicha={estado.incluirFicha}
              gradeColunas={estado.gradeColunas}
              gradeLinhas={estado.gradeLinhas}
              onMoldura={(valor: IdMoldura) => despachar({ tipo: 'moldura', valor })}
              onChamada={(valor) => despachar({ tipo: 'chamada', valor })}
              onCorMoldura={(valor) => despachar({ tipo: 'cor-moldura', valor })}
              onIncluirFicha={(valor) => despachar({ tipo: 'incluir-ficha', valor })}
              onGrade={(colunas, linhas) => despachar({ tipo: 'grade', colunas, linhas })}
            />
          </Grupo>

          {artefato === null ? null : (
            <Grupo titulo="Folha e especificação">
              <PainelOpcoesPdf opcoes={pdf.opcoes} onMudar={pdf.mudar} />
              <FichaTecnica artefato={artefato} margens={margens} />
            </Grupo>
          )}

          <Botao tipo="destrutivo" className="w-fit" onClick={() => despachar({ tipo: 'limpar' })}>
            Limpar conteúdo
          </Botao>
        </div>
      </div>

      {/*
       * O lote vem depois, e de propósito: a peça é configurada uma vez acima e
       * aplicada a muitas linhas aqui. Um segundo formulário de configuração
       * seria a mesma interface duas vezes, com a chance de divergirem.
       */}
      <div className="border-hairline bg-hairline grid gap-px border-t lg:grid-cols-2">
        <PainelLote base={estado} />
        <PainelHistorico
          estado={estado}
          verificado={veredicto?.ok === true}
          payload={artefato?.payload ?? null}
          aoRestaurar={(restaurado) => despachar({ tipo: 'restaurar', estado: restaurado })}
        />
      </div>
    </>
  );
}

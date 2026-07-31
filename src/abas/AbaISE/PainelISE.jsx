import React, { useEffect, useMemo, useRef, useState } from 'react';
import Banner from '@/components/ui/Banner';
import { useObra } from '@/state/ObraProvider';
import CamposEntradaISE from './components/CamposEntradaISE';
import DiagramasISE from './components/DiagramasISE';
import FonteDadosObraISE from './components/FonteDadosObraISE';
import MolasGlobaisISE from './components/MolasGlobaisISE';
import ModeloEstacaSVG from './components/ModeloEstacaSVG';
import ResumoISE from './components/ResumoISE';
import TabelaMolasISE from './components/TabelaMolasISE';
import TabelaNosISE from './components/TabelaNosISE';
import { analisarEstacaISE, ISE_ENDPOINT } from './iseApi';
import { baixarMemoriaCalculoMolas } from './iseMemoriaMolas';
import { calcularMolasPelasSondagens } from './iseMolasSolo';
import {
  ajustarMolasAoComprimento,
  calcularMolasGlobaisISE,
  criarFormularioExemplo,
  formatarNumero,
  montarPayloadISE,
} from './iseUtils';

function aplicarDadosEstaca(formulario, estaca) {
  if (!estaca) return formulario;

  const diametro =
    estaca.diametro_m ?? estaca.dimensao_m ?? formulario.secao.diametro_m;
  const secaoCircular =
    estaca.formato === 'circular' || Number.isFinite(Number(diametro));

  return {
    ...formulario,
    identificacao: estaca.nome || formulario.identificacao,
    cota_inicio_estaca_m: String(estaca.cotaArrasamento_m ?? -1),
    tipo_secao: secaoCircular ? 'circular' : formulario.tipo_secao,
    secao: {
      ...formulario.secao,
      diametro_m: secaoCircular
        ? String(diametro)
        : formulario.secao.diametro_m,
      largura_interacao_m: secaoCircular
        ? String(diametro)
        : formulario.secao.largura_interacao_m,
    },
    cargas_topo: {
      ...formulario.cargas_topo,
      axial_compressao_tf: String(
        estaca.cargaPrevista_tf ??
          formulario.cargas_topo.axial_compressao_tf
      ),
    },
  };
}

export default function PainelISE() {
  const { estado } = useObra();
  const sondagens = estado?.obra?.sondagens || {};
  const estacas = estado?.obra?.estacas || [];
  const nomeEstacaInicial =
    estado?.ui?.estacaSelecionada || estacas[0]?.nome || '';
  const [nomeEstacaFonte, setNomeEstacaFonte] = useState(nomeEstacaInicial);
  const estacaSelecionada = useMemo(
    () =>
      estacas.find((estaca) => estaca.nome === nomeEstacaFonte) ||
      estacas[0] ||
      null,
    [estacas, nomeEstacaFonte]
  );
  const [formulario, setFormulario] = useState(() =>
    aplicarDadosEstaca(criarFormularioExemplo(), estacaSelecionada)
  );
  const [resultado, setResultado] = useState(null);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);
  const controladorRef = useRef(null);
  const resultadosRef = useRef(null);
  const estacaAplicadaRef = useRef(null);

  useEffect(() => {
    if (estacas.length === 0) return;
    const nomeAindaExiste = estacas.some(
      (estaca) => estaca.nome === nomeEstacaFonte
    );
    if (!nomeAindaExiste) {
      setNomeEstacaFonte(
        estado?.ui?.estacaSelecionada || estacas[0]?.nome || ''
      );
    }
  }, [estacas, estado?.ui?.estacaSelecionada, nomeEstacaFonte]);

  useEffect(() => {
    if (
      !estacaSelecionada ||
      estacaAplicadaRef.current === estacaSelecionada.nome
    ) {
      return;
    }

    setFormulario((anterior) =>
      aplicarDadosEstaca(anterior, estacaSelecionada)
    );
    estacaAplicadaRef.current = estacaSelecionada.nome;
  }, [estacaSelecionada]);

  useEffect(
    () => () => {
      controladorRef.current?.abort();
    },
    []
  );

  const calculoMolas = useMemo(
    () =>
      calcularMolasPelasSondagens({
        formulario,
        sondagens,
        estacaSelecionada,
      }),
    [formulario, sondagens, estacaSelecionada]
  );
  const usandoMolasAutomaticas = Boolean(formulario.molas_automaticas);
  const molasAtivas = usandoMolasAutomaticas
    ? calculoMolas.erro
      ? []
      : calculoMolas.molas_adotadas
    : formulario.molas;

  const atualizarCampo = (campo, valor) => {
    setFormulario((anterior) => {
      if (campo !== 'comprimento_m') {
        return { ...anterior, [campo]: valor };
      }

      return {
        ...anterior,
        comprimento_m: valor,
        molas: ajustarMolasAoComprimento(
          valor,
          anterior.molas,
          anterior.rigidez_padrao_tf_m
        ),
      };
    });
  };

  const atualizarCampoAninhado = (grupo, campo, valor) => {
    setFormulario((anterior) => ({
      ...anterior,
      [grupo]: {
        ...anterior[grupo],
        [campo]: valor,
      },
    }));
  };

  const alterarMola = (indice, valor) => {
    setFormulario((anterior) => ({
      ...anterior,
      molas: anterior.molas.map((mola, posicao) =>
        posicao === indice ? { ...mola, rigidez_tf_m: valor } : mola
      ),
    }));
  };

  const aplicarRigidezPadrao = () => {
    setFormulario((anterior) => ({
      ...anterior,
      molas: anterior.molas.map((mola) => ({
        ...mola,
        rigidez_tf_m: anterior.rigidez_padrao_tf_m,
      })),
    }));
  };

  const carregarExemplo = () => {
    controladorRef.current?.abort();
    setFormulario(
      aplicarDadosEstaca(criarFormularioExemplo(), estacaSelecionada)
    );
    setResultado(null);
    setErro('');
  };

  const converterMolasParaManual = () => {
    setFormulario((anterior) => ({
      ...anterior,
      molas_automaticas: false,
      molas: calculoMolas.erro
        ? ajustarMolasAoComprimento(
            anterior.comprimento_m,
            anterior.molas,
            anterior.rigidez_padrao_tf_m
          )
        : calculoMolas.molas_adotadas,
    }));
  };

  const baixarMemoriaMolas = () => {
    setErro('');
    try {
      baixarMemoriaCalculoMolas({
        formulario,
        calculo: calculoMolas,
        molas: molasAtivas,
        automaticas: usandoMolasAutomaticas,
        identificacaoObra: estado?.obra?.identificacao,
        estacaSelecionada,
        sondagens,
      });
    } catch (erroMemoria) {
      setErro(
        erroMemoria?.message ||
          'Não foi possível gerar a memória de cálculo das molas.'
      );
    }
  };

  const executarAnalise = async (evento) => {
    evento.preventDefault();
    setErro('');

    let payload;
    try {
      if (usandoMolasAutomaticas && calculoMolas.erro) {
        throw new Error(calculoMolas.erro);
      }
      payload = montarPayloadISE({
        ...formulario,
        molas: molasAtivas,
      });
    } catch (erroValidacao) {
      setErro(erroValidacao.message);
      return;
    }

    controladorRef.current?.abort();
    const controlador = new AbortController();
    controladorRef.current = controlador;
    setCarregando(true);

    try {
      const payloadHorizontalUnitario = {
        ...payload,
        cargas_topo: {
          horizontal_x_tf: 1,
          momento_z_tf_m: 0,
          axial_compressao_tf: 0,
        },
      };
      const payloadMomentoUnitario = {
        ...payload,
        cargas_topo: {
          horizontal_x_tf: 0,
          momento_z_tf_m: 1,
          axial_compressao_tf: 0,
        },
      };

      const [resposta, casoHorizontal, casoMomento] = await Promise.all([
        analisarEstacaISE(payload, { signal: controlador.signal }),
        analisarEstacaISE(payloadHorizontalUnitario, {
          signal: controlador.signal,
        }),
        analisarEstacaISE(payloadMomentoUnitario, {
          signal: controlador.signal,
        }),
      ]);
      const molasGlobais = calcularMolasGlobaisISE(
        casoHorizontal,
        casoMomento
      );
      setResultado({
        ...resposta,
        molas_globais: molasGlobais,
      });

      window.setTimeout(() => {
        resultadosRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }, 80);
    } catch (erroRequisicao) {
      if (erroRequisicao?.name !== 'AbortError') {
        setErro(erroRequisicao.message);
      }
    } finally {
      if (controladorRef.current === controlador) {
        setCarregando(false);
      }
    }
  };

  return (
    <div className="w-full min-w-0 p-4">
      <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-bold text-slate-800">
              Interação solo–estrutura
            </h1>
            <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-blue-800">
              Estaca sobre molas
            </span>
          </div>
          <p className="mt-0.5 max-w-3xl text-xs text-slate-500">
            Modelo linear no plano XY com molas horizontais ao longo da estaca
            e na ponta, topo livre e restrição rígida somente na direção vertical.
          </p>
          <div className="mt-1 font-mono text-[10px] text-slate-400">
            POST {ISE_ENDPOINT}
          </div>
        </div>

        <button
          type="button"
          onClick={carregarExemplo}
          className="self-start rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Restaurar exemplo
        </button>
      </div>

      <div className="mb-3 rounded border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-900">
        <strong>Convenções:</strong> H positivo em +X, M positivo em +Z e carga
        axial positiva representando compressão em −Y. As entradas usam m, tf,
        tf·m, tf/m e tf/m².
      </div>

      <FonteDadosObraISE
        sondagens={sondagens}
        estacas={estacas}
        nomeEstaca={estacaSelecionada?.nome || ''}
        onEstacaChange={setNomeEstacaFonte}
      />

      {erro && (
        <div className="mb-3">
          <Banner tipo="erro">{erro}</Banner>
        </div>
      )}

      <form onSubmit={executarAnalise}>
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(560px,680px)]">
          <CamposEntradaISE
            formulario={formulario}
            atualizarCampo={atualizarCampo}
            atualizarCampoAninhado={atualizarCampoAninhado}
          />

          <div className="space-y-3">
            <TabelaMolasISE
              comprimento={formulario.comprimento_m}
              molas={molasAtivas}
              rigidezPadrao={formulario.rigidez_padrao_tf_m}
              automaticas={usandoMolasAutomaticas}
              metodo={formulario.metodo_molas}
              criterio={formulario.criterio_molas}
              calculo={calculoMolas}
              onRigidezPadraoChange={(valor) =>
                atualizarCampo('rigidez_padrao_tf_m', valor)
              }
              onAplicarTodas={aplicarRigidezPadrao}
              onAlterarMola={alterarMola}
              onAtivarAutomaticas={() =>
                atualizarCampo('molas_automaticas', true)
              }
              onConverterManual={converterMolasParaManual}
              onBaixarMemoria={baixarMemoriaMolas}
              onMetodoChange={(valor) => {
                atualizarCampo('metodo_molas', valor);
                atualizarCampo('molas_automaticas', true);
              }}
              onCriterioChange={(valor) => {
                atualizarCampo('criterio_molas', valor);
                atualizarCampo('molas_automaticas', true);
              }}
            />

            <div className="rounded border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-900">
              <strong>Hipótese atual:</strong> existem somente molas
              horizontais. Na ponta, DX permanece livre e é reagido pela mola;
              apenas DY é impedido. A carga axial é transferida ao apoio vertical.
            </div>

            <button
              type="submit"
              disabled={carregando}
              className="flex w-full items-center justify-center gap-2 rounded bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-700 disabled:cursor-wait disabled:opacity-60"
            >
              {carregando && (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              )}
              {carregando ? 'Análise…' : 'Executar análise ISE'}
            </button>
          </div>
        </div>
      </form>

      {resultado && (
        <div ref={resultadosRef} className="mt-6 scroll-mt-4 space-y-4">
          <ResumoISE resultado={resultado} />
          <MolasGlobaisISE molas={resultado.molas_globais} />

          <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_600px]">
            <ModeloEstacaSVG
              resultado={resultado}
              identificacao={formulario.identificacao}
              cotaInicioEstaca={formulario.cota_inicio_estaca_m}
            />
            <aside className="rounded border border-slate-300 bg-white p-2 shadow-sm xl:sticky xl:top-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-slate-700">
                  Propriedades utilizadas
                </h3>
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[16px] font-bold text-slate-500">
                  {Object.keys(resultado.propriedades || {}).length} itens
                </span>
              </div>
              <div className="mt-1.5 grid grid-cols-1 text-[14px]">
                {Object.entries(resultado.propriedades || {}).map(
                  ([chave, valor]) => (
                    <div
                      key={chave}
                      className="flex items-center justify-between gap-2 border-b border-slate-100 py-1"
                    >
                      <span className="truncate text-slate-500" title={chave}>
                        {chave.replaceAll('_', ' ')}
                      </span>
                      <span className="shrink-0 font-mono font-semibold text-slate-700">
                        {formatarNumero(valor, 6)}
                      </span>
                    </div>
                  )
                )}
              </div>

              {resultado.avisos?.length > 0 && (
                <details className="mt-2 rounded border border-amber-200 bg-amber-50">
                  <summary className="cursor-pointer px-2 py-1.5 text-[12px] font-bold text-amber-900">
                    ⚠ Hipóteses e avisos ({resultado.avisos.length})
                  </summary>
                  <div className="space-y-1 border-t border-amber-200 px-2 py-1.5 text-[12px] leading-relaxed text-amber-900">
                    {resultado.avisos.map((aviso, indice) => (
                      <div key={indice}>{indice + 1}. {aviso}</div>
                    ))}
                  </div>
                </details>
              )}
            </aside>
          </div>

          <DiagramasISE diagramas={resultado.diagramas} />
          <TabelaNosISE nos={resultado.nos} />
        </div>
      )}
    </div>
  );
}

import React from 'react';
import {
  CRITERIOS_MOLAS,
  METODOS_MOLAS,
  RESUMOS_METODOLOGIAS_MOLAS,
} from '../iseMolasSolo';
import { formatarNumero, inputCls } from '../iseUtils';

function Cabecalho({
  quantidade,
  automaticas,
  metodo,
  criterio,
  calculo,
  rigidezPadrao,
  onCriterioChange,
  onMetodoChange,
  onRigidezPadraoChange,
  onAplicarTodas,
  onAtivarAutomaticas,
  onConverterManual,
  onBaixarMemoria,
}) {
  const memoriaDisponivel = automaticas ? !calculo?.erro : true;

  return (
    <div className="border-b border-slate-200 bg-slate-50 px-3 py-2">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-slate-700">
              Molas horizontais ({quantidade})
            </h3>
            <span
              className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide ${
                automaticas
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {automaticas ? 'Calculadas pelos SPTs' : 'Edição manual'}
            </span>
          </div>
          <p className="mt-0.5 text-[10px] text-slate-500">
            Molas em DX nos nós internos e na ponta; apoio rígido apenas em DY.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onBaixarMemoria}
            disabled={!memoriaDisponivel}
            className="self-start rounded border border-blue-300 bg-blue-50 px-2.5 py-1.5 text-[10px] font-bold text-blue-800 hover:bg-blue-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
            title={
              memoriaDisponivel
                ? 'Baixar memória completa das molas horizontais'
                : 'Corrija os dados das sondagens antes de gerar a memória'
            }
          >
            ↓ Memória de cálculo (.txt)
          </button>

          {automaticas ? (
            <button
              type="button"
              onClick={onConverterManual}
              className="self-start rounded border border-slate-300 bg-white px-2.5 py-1.5 text-[10px] font-medium text-slate-700 hover:bg-slate-100"
            >
              {calculo?.erro
                ? 'Usar molas manuais'
                : 'Copiar e editar manualmente'}
            </button>
          ) : (
            <button
              type="button"
              onClick={onAtivarAutomaticas}
              className="self-start rounded bg-emerald-700 px-2.5 py-1.5 text-[10px] font-medium text-white hover:bg-emerald-800"
            >
              Recalcular pelos SPTs
            </button>
          )}
        </div>
      </div>

      {automaticas ? (
        <div className="mt-2 grid grid-cols-1 gap-2 lg:grid-cols-2">
          <div>
            <label className="mb-0.5 block text-[10px] text-slate-500">
              Método de obtenção das molas
            </label>
            <select
              value={metodo}
              onChange={(evento) => onMetodoChange(evento.target.value)}
              className={`${inputCls} w-full text-xs`}
            >
              {METODOS_MOLAS.map((opcao) => (
                <option key={opcao.id} value={opcao.id}>
                  {opcao.rotulo}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-0.5 block text-[10px] text-slate-500">
              Perfil adotado na análise
            </label>
            <select
              value={criterio}
              onChange={(evento) => onCriterioChange(evento.target.value)}
              className={`${inputCls} w-full text-xs`}
            >
              {CRITERIOS_MOLAS.map((opcao) => (
                <option key={opcao.id} value={opcao.id}>
                  {opcao.rotulo}
                  {opcao.id === 'mais_proxima' &&
                  calculo?.sondagem_mais_proxima
                    ? ` — ${calculo.sondagem_mais_proxima.nome}`
                    : ''}
                </option>
              ))}
              {calculo?.nomes_sondagens?.map((nome) => (
                <option key={nome} value={`spt:${nome}`}>
                  Somente {nome}
                </option>
              ))}
            </select>
          </div>
        </div>
      ) : (
        <div className="mt-2 flex items-end gap-1.5">
          <div className="flex-1">
            <label className="mb-0.5 block text-[10px] text-slate-500">
              Rigidez padrão (tf/m)
            </label>
            <input
              type="number"
              min="0"
              step="10"
              value={rigidezPadrao}
              onChange={(evento) =>
                onRigidezPadraoChange(evento.target.value)
              }
              className={`${inputCls} w-full text-xs`}
            />
          </div>
          <button
            type="button"
            onClick={onAplicarTodas}
            className="rounded bg-slate-700 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
          >
            Aplicar a todas
          </button>
        </div>
      )}
    </div>
  );
}

function TabelaAutomatica({ calculo }) {
  if (calculo?.erro) {
    return (
      <div className="border-b border-red-200 bg-red-50 px-3 py-3 text-xs text-red-800">
        <strong>Não foi possível calcular as molas:</strong> {calculo.erro}
      </div>
    );
  }

  const nomes = calculo?.nomes_sondagens || [];
  const metodo = calculo?.metodo || 'vesic_teixeira_godoy';

  const detalharResultado = (resultado) => {
    const base =
      `${resultado.solo}; NSPT=${formatarNumero(resultado.nspt, 2)}; `;

    if (metodo === 'tietz_spt_m') {
      return (
        base +
        `m=${formatarNumero(resultado.m_tf_m4, 2)} tf/m⁴; ` +
        `Cz=${formatarNumero(resultado.cz_tf_m3, 2)} tf/m³; ` +
        `${resultado.classificacao_tietz || 'classe não informada'} ` +
        `(${resultado.faixa_nspt_tietz || 'faixa não informada'}); ` +
        `leitura ${resultado.origem}`
      );
    }

    return (
      base +
      `Es=${formatarNumero(resultado.es_mpa, 2)} MPa; ` +
      `leitura ${resultado.origem}`
    );
  };

  return (
    <>
      <div className="max-h-[500px] overflow-auto">
        <table className="w-full min-w-[820px] text-xs">
          <thead className="sticky top-0 z-10 bg-slate-100">
            <tr className="text-left text-[9px] uppercase tracking-wide text-slate-600">
              <th className="px-2 py-2">Nó</th>
              <th className="px-2 py-2">z estaca</th>
              <th className="px-2 py-2">Cota</th>
              <th className="px-2 py-2 text-right">Δl</th>
              {nomes.map((nome) => (
                <th key={nome} className="min-w-24 px-2 py-2 text-right">
                  {nome}
                </th>
              ))}
              <th className="min-w-24 bg-blue-50 px-2 py-2 text-right text-blue-800">
                Kx adotado
              </th>
            </tr>
          </thead>
          <tbody>
            {calculo.linhas.map((linha, indice) => (
              <tr
                key={linha.profundidade_estaca_m}
                className="border-t border-slate-200 hover:bg-slate-50"
              >
                <td className="px-2 py-1.5 font-mono font-bold">
                  N{indice + 1}
                  {linha.tipo_no === 'ponta' && (
                    <div className="mt-0.5 inline-block rounded bg-amber-100 px-1 py-0.5 font-sans text-[7px] uppercase tracking-wide text-amber-800">
                      ponta · DY
                    </div>
                  )}
                </td>
                <td className="px-2 py-1.5 font-mono">
                  {formatarNumero(linha.profundidade_estaca_m, 2)} m
                </td>
                <td className="px-2 py-1.5 font-mono">
                  {formatarNumero(linha.cota_no_m, 2)} m
                </td>
                <td className="px-2 py-1.5 text-right font-mono">
                  {formatarNumero(linha.comprimento_tributario_m, 2)} m
                </td>
                {nomes.map((nome) => {
                  const resultado = linha.por_sondagem[nome];
                  const disponivel = Number.isFinite(
                    resultado?.rigidez_tf_m
                  );

                  return (
                    <td
                      key={nome}
                      className={`px-2 py-1.5 text-right font-mono ${
                        resultado?.origem === 'interpolada'
                          ? 'bg-amber-50'
                          : ''
                      }`}
                      title={
                        disponivel
                          ? detalharResultado(resultado)
                          : resultado?.erro
                      }
                    >
                      {disponivel ? (
                        <>
                          <div className="font-bold text-slate-700">
                            {formatarNumero(resultado.rigidez_tf_m, 0)}
                          </div>
                          <div className="font-sans text-[8px] text-slate-400">
                            N={formatarNumero(resultado.nspt, 1)}
                            {resultado.origem === 'interpolada' ? ' *' : ''}
                          </div>
                        </>
                      ) : (
                        <span className="text-red-400">—</span>
                      )}
                    </td>
                  );
                })}
                <td className="bg-blue-50 px-2 py-1.5 text-right font-mono font-bold text-blue-900">
                  {formatarNumero(linha.adotada_tf_m, 1)}
                  <div className="font-sans text-[8px] font-normal text-blue-500">
                    tf/m
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="border-t border-slate-200 bg-slate-50 px-3 py-2 text-[9px] leading-relaxed text-slate-500">
        <strong>*</strong> leitura interpolada. Passe o cursor sobre um valor
        para ver solo, NSPT, parâmetros do método e origem.
      </div>
    </>
  );
}

function TabelaManual({ molas, onAlterarMola }) {
  return (
    <div className="max-h-[420px] overflow-auto">
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-slate-100">
          <tr className="text-left text-[11px] uppercase tracking-wide text-slate-600">
            <th className="w-12 px-3 py-2">Nó</th>
            <th className="px-3 py-2">Profundidade (m)</th>
            <th className="px-3 py-2">Condição</th>
            <th className="w-44 px-3 py-2">Rigidez Kx (tf/m)</th>
          </tr>
        </thead>
        <tbody>
          <tr className="border-t border-slate-200 bg-blue-50">
            <td className="px-3 py-2 font-mono text-xs">N0</td>
            <td className="px-3 py-2 font-mono text-xs">0,000</td>
            <td className="px-3 py-2 text-xs text-blue-800">Topo livre</td>
            <td className="px-3 py-2 text-xs text-slate-400">—</td>
          </tr>

          {molas.map((mola, indice) => {
            const ponta = Boolean(mola.ponta) || indice === molas.length - 1;
            return (
              <tr
                key={mola.profundidade_m}
                className={`border-t border-slate-200 hover:bg-slate-50 ${
                  ponta ? 'bg-amber-50/60' : ''
                }`}
              >
              <td className="px-3 py-1.5 font-mono text-xs">
                N{indice + 1}
              </td>
              <td className="px-3 py-1.5 font-mono text-xs">
                {formatarNumero(mola.profundidade_m, 3)}
              </td>
              <td className="px-3 py-1.5 text-xs text-slate-600">
                {ponta ? (
                  <>
                    <strong className="text-amber-900">Ponta:</strong>{' '}
                    mola DX + apoio rígido DY; Rz livre
                  </>
                ) : (
                  'Mola horizontal DX'
                )}
                {Number.isFinite(Number(mola.comprimento_tributario_m)) && (
                  <div className="text-[9px] text-slate-400">
                    Δl = {formatarNumero(mola.comprimento_tributario_m, 2)} m
                  </div>
                )}
              </td>
              <td className="px-3 py-1">
                <input
                  type="number"
                  min="0"
                  step="10"
                  value={mola.rigidez_tf_m}
                  onChange={(evento) =>
                    onAlterarMola(indice, evento.target.value)
                  }
                  className={`${inputCls} w-full text-xs font-mono`}
                />
              </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function TabelaMolasISE({
  comprimento,
  molas,
  rigidezPadrao,
  automaticas,
  metodo,
  criterio,
  calculo,
  onRigidezPadraoChange,
  onAplicarTodas,
  onAlterarMola,
  onAtivarAutomaticas,
  onConverterManual,
  onBaixarMemoria,
  onMetodoChange,
  onCriterioChange,
}) {
  const metodologia =
    RESUMOS_METODOLOGIAS_MOLAS[metodo] ||
    RESUMOS_METODOLOGIAS_MOLAS.vesic_teixeira_godoy;

  return (
    <section className="overflow-hidden rounded border border-slate-300 bg-white">
      <Cabecalho
        quantidade={molas.length}
        automaticas={automaticas}
        metodo={metodo}
        criterio={criterio}
        calculo={calculo}
        rigidezPadrao={rigidezPadrao}
        onMetodoChange={onMetodoChange}
        onCriterioChange={onCriterioChange}
        onRigidezPadraoChange={onRigidezPadraoChange}
        onAplicarTodas={onAplicarTodas}
        onAtivarAutomaticas={onAtivarAutomaticas}
        onConverterManual={onConverterManual}
        onBaixarMemoria={onBaixarMemoria}
      />

      {automaticas ? (
        <TabelaAutomatica calculo={calculo} />
      ) : (
        <TabelaManual
          molas={molas}
          onAlterarMola={onAlterarMola}
        />
      )}

      {automaticas && !calculo?.erro && (
        <div className="border-t border-blue-200 bg-blue-50 px-3 py-2 text-[9px] leading-relaxed text-blue-900">
          <strong>Metodologia:</strong>{' '}
          {metodologia.moduloSolo}; {metodologia.reacaoHorizontal};{' '}
          {metodologia.molaNodal}.
        </div>
      )}

      {automaticas && calculo?.avisos?.length > 0 && (
        <div className="max-h-24 space-y-0.5 overflow-auto border-t border-amber-200 bg-amber-50 px-3 py-2 text-[9px] text-amber-900">
          {calculo.avisos.map((aviso) => (
            <div key={aviso}>⚠ {aviso}</div>
          ))}
        </div>
      )}

      {molas.length === 0 && !calculo?.erro && (
        <div className="border-t border-slate-200 px-3 py-2 text-xs text-amber-800">
          Não há nós disponíveis para receber molas horizontais.
        </div>
      )}
    </section>
  );
}

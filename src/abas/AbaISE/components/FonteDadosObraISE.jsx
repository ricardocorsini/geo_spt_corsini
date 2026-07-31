import React from 'react';
import { inputCls } from '../iseUtils';

export default function FonteDadosObraISE({
  sondagens = {},
  estacas = [],
  nomeEstaca,
  onEstacaChange,
}) {
  const nomesSondagens = Object.keys(sondagens).sort((a, b) =>
    a.localeCompare(b, 'pt-BR', { numeric: true })
  );

  return (
    <section className="mb-3 rounded border border-emerald-200 bg-emerald-50 p-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-bold text-emerald-950">
              Dados geotécnicos da obra
            </h2>
            <span className="rounded-full bg-emerald-200 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-900">
              Estado sincronizado
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-emerald-800">
            As molas são calculadas nas cotas dos nós da estaca usando todas as
            sondagens disponíveis.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[220px_auto] sm:items-end">
          <div>
            <label className="mb-0.5 block text-[10px] text-emerald-900">
              Estaca de referência
            </label>
            <select
              value={nomeEstaca}
              onChange={(evento) => onEstacaChange(evento.target.value)}
              className={`${inputCls} w-full text-xs`}
              disabled={estacas.length === 0}
            >
              {estacas.length === 0 && (
                <option value="">Nenhuma estaca cadastrada</option>
              )}
              {estacas.map((estaca, indice) => (
                <option key={estaca.nome || indice} value={estaca.nome}>
                  {estaca.nome || `Estaca ${indice + 1}`}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded border border-emerald-200 bg-white/80 px-3 py-1.5 text-center">
            <div className="text-lg font-bold leading-none text-emerald-900">
              {nomesSondagens.length}
            </div>
            <div className="mt-0.5 text-[9px] uppercase tracking-wide text-emerald-700">
              sondagens
            </div>
          </div>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap gap-1">
        {nomesSondagens.map((nome) => (
          <span
            key={nome}
            className="rounded border border-emerald-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-emerald-800"
          >
            {nome}
          </span>
        ))}
        {nomesSondagens.length === 0 && (
          <span className="text-[11px] text-amber-800">
            Nenhuma sondagem disponível; utilize molas manuais.
          </span>
        )}
      </div>
    </section>
  );
}

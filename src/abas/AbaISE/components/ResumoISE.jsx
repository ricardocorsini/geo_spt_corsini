import React from 'react';
import { emMilimetros, formatarNumero } from '../iseUtils';

function Cartao({ rotulo, valor, unidade, detalhe, cor = 'blue' }) {
  const classes = {
    blue: 'border-blue-200 bg-blue-50 text-blue-900',
    amber: 'border-amber-200 bg-amber-50 text-amber-900',
    violet: 'border-violet-200 bg-violet-50 text-violet-900',
    emerald: 'border-emerald-200 bg-emerald-50 text-emerald-900',
    slate: 'border-slate-200 bg-slate-50 text-slate-900',
  };

  return (
    <div className={`rounded border p-2.5 ${classes[cor] || classes.slate}`}>
      <div className="text-[10px] font-medium uppercase tracking-wide opacity-70">
        {rotulo}
      </div>
      <div className="mt-0.5 font-mono text-lg font-bold leading-tight">
        {valor}{' '}
        <span className="text-[11px] font-medium opacity-70">{unidade}</span>
      </div>
      {detalhe && <div className="mt-1 text-[10px] opacity-70">{detalhe}</div>}
    </div>
  );
}

function PontoMaximo({ resumo, chave }) {
  return resumo?.[chave] || {};
}

export default function ResumoISE({ resultado }) {
  const resumo = resultado?.resumo || {};
  const equilibrio = resultado?.equilibrio || {};
  const momento = PontoMaximo(resumo, 'momento_fletor_maximo_absoluto');
  const cortante = PontoMaximo(resumo, 'cortante_maximo_absoluto');
  const normal = PontoMaximo(resumo, 'forca_normal_maxima_absoluta');

  const maiorResiduo = Math.max(
    Math.abs(Number(equilibrio.residuo_fx_tf) || 0),
    Math.abs(Number(equilibrio.residuo_fy_tf) || 0),
    Math.abs(Number(equilibrio.residuo_mz_no_topo_tf_m) || 0)
  );
  const equilibrioOk = maiorResiduo <= 1e-6;

  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-800">
            Resumo da análise
          </h2>
          <p className="text-xs text-slate-500">
            Valores com sinal preservado na posição que governa o máximo absoluto.
          </p>
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
            equilibrioOk
              ? 'bg-emerald-100 text-emerald-800'
              : 'bg-red-100 text-red-800'
          }`}
        >
          {equilibrioOk ? '✓ Equilíbrio verificado' : '⚠ Verificar equilíbrio'}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
        <Cartao
          rotulo="Deslocamento do topo"
          valor={formatarNumero(emMilimetros(resumo.deslocamento_topo_x_m), 4)}
          unidade="mm"
          detalhe={`Uy = ${formatarNumero(
            emMilimetros(resumo.deslocamento_topo_y_m),
            4
          )} mm`}
          cor="emerald"
        />
        <Cartao
          rotulo="Rotação do topo"
          valor={formatarNumero(resumo.rotacao_topo_z_rad, 6)}
          unidade="rad"
          cor="slate"
        />
        <Cartao
          rotulo="Momento máximo"
          valor={formatarNumero(momento.valor, 4)}
          unidade="tf·m"
          detalhe={`z = ${formatarNumero(momento.profundidade_m, 2)} m`}
          cor="blue"
        />
        <Cartao
          rotulo="Cortante máximo"
          valor={formatarNumero(cortante.valor, 4)}
          unidade="tf"
          detalhe={`z = ${formatarNumero(cortante.profundidade_m, 2)} m`}
          cor="amber"
        />
        <Cartao
          rotulo="Normal máxima"
          valor={formatarNumero(normal.valor, 4)}
          unidade="tf"
          detalhe={`z = ${formatarNumero(normal.profundidade_m, 2)} m`}
          cor="violet"
        />
      </div>

      <div className="mt-2 grid grid-cols-1 gap-1.5 rounded border border-slate-200 bg-slate-50 p-2 text-[11px] sm:grid-cols-3">
        <div>
          <span className="text-slate-500">Resíduo FX:</span>{' '}
          <strong className="font-mono text-slate-700">
            {formatarNumero(equilibrio.residuo_fx_tf, 8)} tf
          </strong>
        </div>
        <div>
          <span className="text-slate-500">Resíduo FY:</span>{' '}
          <strong className="font-mono text-slate-700">
            {formatarNumero(equilibrio.residuo_fy_tf, 8)} tf
          </strong>
        </div>
        <div>
          <span className="text-slate-500">Resíduo MZ:</span>{' '}
          <strong className="font-mono text-slate-700">
            {formatarNumero(equilibrio.residuo_mz_no_topo_tf_m, 8)} tf·m
          </strong>
        </div>
      </div>
    </section>
  );
}


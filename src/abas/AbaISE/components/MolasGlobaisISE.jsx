import React, { useState } from 'react';
import { emMilimetros, formatarNumero } from '../iseUtils';

function BotaoCopiar({ valor, rotulo, onCopiado }) {
  if (!Number.isFinite(Number(valor))) return null;

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(String(valor));
      onCopiado(rotulo);
    } catch {
      onCopiado('');
    }
  };

  return (
    <button
      type="button"
      onClick={copiar}
      className="rounded border border-current/20 bg-white/70 px-2 py-1 text-[10px] font-bold hover:bg-white"
      title={`Copiar ${rotulo}`}
    >
      Copiar
    </button>
  );
}

function CartaoMola({
  titulo,
  simbolo,
  valor,
  unidade,
  descricao,
  cor,
  onCopiado,
}) {
  const cores = {
    blue: 'border-blue-200 bg-blue-50 text-blue-950',
    violet: 'border-violet-200 bg-violet-50 text-violet-950',
    slate: 'border-slate-200 bg-slate-50 text-slate-800',
  };
  const disponivel = Number.isFinite(Number(valor));

  return (
    <div className={`rounded border p-3 ${cores[cor] || cores.slate}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wide opacity-65">
            {titulo}
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono text-sm font-bold opacity-70">
              {simbolo}
            </span>
            <span className="font-mono text-xl font-bold leading-none">
              {disponivel ? formatarNumero(valor, 3) : 'Pendente'}
            </span>
          </div>
          <div className="mt-1 text-[11px] font-semibold opacity-70">
            {disponivel ? unidade : 'Ainda não calculada'}
          </div>
        </div>

        <BotaoCopiar
          valor={valor}
          rotulo={titulo}
          onCopiado={onCopiado}
        />
      </div>
      <p className="mt-2 text-[10px] leading-relaxed opacity-70">{descricao}</p>
    </div>
  );
}

export default function MolasGlobaisISE({ molas }) {
  const [copiado, setCopiado] = useState('');
  if (!molas) return null;

  const casoH = molas.caso_horizontal_unitario || {};
  const casoM = molas.caso_momento_unitario || {};
  const reciprocidadeOk = molas.verificacao_reciprocidade?.ok !== false;

  const registrarCopia = (rotulo) => {
    setCopiado(rotulo);
    window.setTimeout(() => setCopiado(''), 1600);
  };

  return (
    <section className="rounded border border-slate-300 bg-white p-3 shadow-sm">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-bold text-slate-800">
              Molas globais equivalentes
            </h2>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-600">
              Cabeça livre
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Valores desacoplados para lançamento em software estrutural.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {copiado && (
            <span className="text-[10px] font-bold text-emerald-700">
              ✓ {copiado} copiada
            </span>
          )}
          <span
            className={`rounded-full px-2 py-1 text-[10px] font-bold ${
              reciprocidadeOk
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-amber-100 text-amber-900'
            }`}
          >
            {reciprocidadeOk
              ? '✓ Casos unitários consistentes'
              : '⚠ Verificar reciprocidade'}
          </span>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-3">
        <CartaoMola
          titulo="Mola horizontal"
          simbolo="KH"
          valor={molas.horizontal_tf_m}
          unidade="tf/m"
          descricao="Obtida por H = 1 tf e M = 0, com rotação livre no topo."
          cor="blue"
          onCopiado={registrarCopia}
        />
        <CartaoMola
          titulo="Mola vertical"
          simbolo="KV"
          valor={molas.vertical_tf_m}
          unidade="tf/m"
          descricao="Será calculada após a inclusão do modelo axial de fuste e ponta."
          cor="slate"
          onCopiado={registrarCopia}
        />
        <CartaoMola
          titulo="Mola à rotação"
          simbolo="KR"
          valor={molas.rotacional_tf_m_rad}
          unidade="tf·m/rad"
          descricao="Obtida por M = 1 tf·m e H = 0, com translação livre no topo."
          cor="violet"
          onCopiado={registrarCopia}
        />
      </div>

      <div className="mt-2 grid grid-cols-1 gap-2 rounded border border-slate-200 bg-slate-50 p-2 text-[10px] text-slate-600 lg:grid-cols-2">
        <div>
          <strong className="text-slate-700">Caso H unitário:</strong>{' '}
          Ux = {formatarNumero(emMilimetros(casoH.deslocamento_topo_x_m), 6)} mm
          {' · '}Rz = {formatarNumero(casoH.rotacao_topo_z_rad, 8)} rad
        </div>
        <div>
          <strong className="text-slate-700">Caso M unitário:</strong>{' '}
          Ux = {formatarNumero(emMilimetros(casoM.deslocamento_topo_x_m), 6)} mm
          {' · '}Rz = {formatarNumero(casoM.rotacao_topo_z_rad, 8)} rad
        </div>
      </div>

      <div className="mt-2 border-l-4 border-amber-400 bg-amber-50 px-2.5 py-2 text-[10px] leading-relaxed text-amber-900">
        Como o software recebe somente molas independentes, KH e KR não
        representam o acoplamento entre translação e rotação. Utilize os eixos
        locais equivalentes aos adotados nesta análise.
      </div>
    </section>
  );
}

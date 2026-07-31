import React from 'react';
import { emMilimetros, formatarNumero } from '../iseUtils';

export default function TabelaNosISE({ nos = [] }) {
  return (
    <section className="rounded border border-slate-300 bg-white overflow-hidden">
      <div className="border-b border-slate-200 bg-slate-50 px-3 py-2">
        <h2 className="text-sm font-bold text-slate-700">Resultados nodais</h2>
        <p className="text-[10px] text-slate-500">
          Deslocamentos, rotações, molas e reações em coordenadas globais.
        </p>
      </div>
      <div className="max-h-[520px] overflow-auto">
        <table className="w-full min-w-[940px] text-xs">
          <thead className="sticky top-0 bg-slate-100">
            <tr className="text-left text-[10px] uppercase tracking-wide text-slate-600">
              <th className="px-2 py-2">Nó</th>
              <th className="px-2 py-2">Prof. (m)</th>
              <th className="px-2 py-2">Tipo</th>
              <th className="px-2 py-2">Kx (tf/m)</th>
              <th className="px-2 py-2">Ux (mm)</th>
              <th className="px-2 py-2">Uy (mm)</th>
              <th className="px-2 py-2">Rz (rad)</th>
              <th className="px-2 py-2">Reação mola X (tf)</th>
              <th className="px-2 py-2">Reação Y (tf)</th>
            </tr>
          </thead>
          <tbody>
            {nos.map((no) => (
              <tr
                key={no.no}
                className={`border-t border-slate-200 ${
                  no.tipo === 'topo'
                    ? 'bg-blue-50'
                    : no.tipo === 'ponta'
                    ? 'bg-amber-50'
                    : 'hover:bg-slate-50'
                }`}
              >
                <td className="px-2 py-1.5 font-mono font-bold">{no.no}</td>
                <td className="px-2 py-1.5 font-mono">
                  {formatarNumero(no.profundidade_m, 3)}
                </td>
                <td className="px-2 py-1.5 capitalize">{no.tipo}</td>
                <td className="px-2 py-1.5 font-mono">
                  {formatarNumero(no.rigidez_mola_x_tf_m, 3)}
                </td>
                <td className="px-2 py-1.5 font-mono">
                  {formatarNumero(emMilimetros(no.deslocamento_x_m), 5)}
                </td>
                <td className="px-2 py-1.5 font-mono">
                  {formatarNumero(emMilimetros(no.deslocamento_y_m), 5)}
                </td>
                <td className="px-2 py-1.5 font-mono">
                  {formatarNumero(no.rotacao_z_rad, 7)}
                </td>
                <td className="px-2 py-1.5 font-mono">
                  {formatarNumero(no.reacao_mola_x_tf, 5)}
                </td>
                <td className="px-2 py-1.5 font-mono">
                  {formatarNumero(no.reacao_y_tf, 5)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}


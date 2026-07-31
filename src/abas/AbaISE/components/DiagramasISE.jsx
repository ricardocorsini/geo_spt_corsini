import React from 'react';
import DiagramaProfundidade from './DiagramaProfundidade';

const configuracoes = [
  {
    chave: 'momento_fletor_z_tf_m',
    titulo: 'Momento fletor Mz',
    subtitulo: 'Momento em torno do eixo global Z.',
    unidade: 'tf·m',
    corPositiva: '#dc2626',
    corNegativa: '#2563eb',
    escalaValor: 1,
  },
  {
    chave: 'cortante_x_tf',
    titulo: 'Esforço cortante Vx',
    subtitulo: 'Cortante associado à ação horizontal global X.',
    unidade: 'tf',
    corPositiva: '#d97706',
    corNegativa: '#0284c7',
    escalaValor: 1,
  },
  {
    chave: 'forca_normal_tf',
    titulo: 'Força normal N',
    subtitulo: 'Valor positivo representa compressão.',
    unidade: 'tf',
    corPositiva: '#7c3aed',
    corNegativa: '#0f766e',
    escalaValor: 1,
  },
  {
    chave: 'deslocamento_horizontal_x_m',
    titulo: 'Deslocamento horizontal Ux',
    subtitulo: 'Deslocamento global X convertido de metros para milímetros.',
    unidade: 'mm',
    corPositiva: '#059669',
    corNegativa: '#e11d48',
    escalaValor: 1000,
  },
];

export default function DiagramasISE({ diagramas }) {
  return (
    <section>
      <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-800">
            Diagramas ao longo da estaca
          </h2>
          <p className="text-xs text-slate-500">
            Eixo da estaca em zero; ordenadas à direita são positivas e à
            esquerda são negativas.
          </p>
        </div>
        <div className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] text-slate-500">
          Profundidade positiva para baixo · passe o cursor para inspecionar
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {configuracoes.map((configuracao) => (
          <DiagramaProfundidade
            key={configuracao.chave}
            {...configuracao}
            pontos={diagramas?.[configuracao.chave] || []}
          />
        ))}
      </div>
    </section>
  );
}

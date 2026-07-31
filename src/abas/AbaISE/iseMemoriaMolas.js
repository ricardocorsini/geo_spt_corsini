import {
  CRITERIOS_MOLAS,
  FAIXAS_TIETZ_ARENOSO,
  FAIXAS_TIETZ_ARGILOSO,
  METODOS_MOLAS,
  RESUMOS_METODOLOGIAS_MOLAS,
} from './iseMolasSolo';

const LINHA = '='.repeat(78);
const SUBLINHA = '-'.repeat(78);

function numero(valor, casas = 6) {
  const convertido = Number(valor);
  if (!Number.isFinite(convertido)) return '—';

  return convertido.toLocaleString('pt-BR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: casas,
  });
}

function texto(valor) {
  if (valor === null || valor === undefined || valor === '') return '—';
  return String(valor);
}

function dataHora(valor) {
  const data = valor instanceof Date ? valor : new Date(valor);
  if (Number.isNaN(data.getTime())) return '—';
  return data.toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'medium',
  });
}

function rotuloMetodo(metodo) {
  return (
    METODOS_MOLAS.find((opcao) => opcao.id === metodo)?.rotulo || metodo
  );
}

function rotuloCriterio(criterio, calculo) {
  if (criterio?.startsWith('spt:')) {
    return `Somente ${criterio.slice(4)}`;
  }

  const base =
    CRITERIOS_MOLAS.find((opcao) => opcao.id === criterio)?.rotulo ||
    criterio;
  if (criterio === 'mais_proxima' && calculo?.sondagem_mais_proxima) {
    return `${base} (${calculo.sondagem_mais_proxima.nome}, distância = ${numero(
      calculo.sondagem_mais_proxima.distancia_m,
      3
    )} m)`;
  }
  return base;
}

function fonteValorAdotado(criterio, calculo, linha) {
  if (criterio === 'media') return 'Média das sondagens válidas';
  if (criterio === 'minimo') return 'Menor rigidez entre as sondagens válidas';
  if (criterio === 'mais_proxima') {
    const nome = calculo?.sondagem_mais_proxima?.nome;
    return nome && linha?.por_sondagem?.[nome]?.rigidez_tf_m !== undefined
      ? nome
      : 'Média das sondagens válidas (fallback)';
  }
  if (criterio?.startsWith('spt:')) {
    const nome = criterio.slice(4);
    return linha?.por_sondagem?.[nome]?.rigidez_tf_m !== undefined
      ? nome
      : 'Média das sondagens válidas (fallback)';
  }
  return 'Média das sondagens válidas';
}

function adicionarIdentificacaoObra(linhas, identificacaoObra) {
  const campos = Object.entries(identificacaoObra || {}).filter(
    ([, valor]) =>
      ['string', 'number', 'boolean'].includes(typeof valor) && valor !== ''
  );

  if (campos.length === 0) {
    linhas.push('Obra: não informada');
    return;
  }

  campos.forEach(([chave, valor]) => {
    linhas.push(`Obra — ${chave.replaceAll('_', ' ')}: ${texto(valor)}`);
  });
}

function adicionarTabelaTietz(linhas, titulo, faixas) {
  linhas.push(titulo);
  faixas.forEach((faixa) => {
    linhas.push(
      `  ${faixa.faixa.padEnd(14)} | ${faixa.classificacao.padEnd(24)} | ` +
        `m = ${numero(faixa.m_tf_m4, 0)} tf/m⁴`
    );
  });
}

function adicionarSondagens(linhas, nomes, sondagens) {
  linhas.push('4. SONDAGENS CONSIDERADAS');
  linhas.push(SUBLINHA);

  if (nomes.length === 0) {
    linhas.push('Nenhuma sondagem associada.');
  } else {
    nomes.forEach((nome) => {
      const sondagem = sondagens?.[nome] || {};
      const coordenadas = sondagem.coordenadas || {};
      linhas.push(
        `${nome}: cota do topo = ${numero(sondagem.cotaTopo_m, 3)} m; ` +
          `coordenadas = (${numero(coordenadas.x, 3)}, ${numero(
            coordenadas.y,
            3
          )}); leituras = ${sondagem.leituras?.length ?? '—'}.`
      );
    });
  }
  linhas.push('');
}

function adicionarCalculoVesic(linhas, resultado, largura) {
  linhas.push(
    `    Coeficientes: α = ${numero(resultado.alpha, 4)}; ` +
      `K = ${numero(resultado.k_mpa, 4)} MPa; ν = ${numero(
        resultado.poisson,
        4
      )}.`
  );
  linhas.push(
    `    Es = α × K × NSPT = ${numero(resultado.alpha, 4)} × ` +
      `${numero(resultado.k_mpa, 4)} × ${numero(resultado.nspt, 3)} = ` +
      `${numero(resultado.es_mpa, 6)} MPa.`
  );
  linhas.push(
    `    Es convertido = ${numero(resultado.es_tf_m2, 6)} tf/m².`
  );
  linhas.push(
    `    Ep·Ip = ${numero(
      resultado.rigidez_flexao_estaca_tf_m2,
      8
    )} tf·m².`
  );
  linhas.push(
    `    R = Es·B⁴/(Ep·Ip) = ${numero(
      resultado.fator_rigidez_adimensional,
      10
    )}.`
  );
  linhas.push(
    `    kh = (0,65/B) × R^(1/12) × Es/(1−ν²) = ${numero(
      resultado.kh_tf_m3,
      6
    )} tf/m³.`
  );
  linhas.push(
    `    Kx = kh × B × Δl = ${numero(resultado.kh_tf_m3, 6)} × ` +
      `${numero(largura, 4)} × ${numero(resultado.delta_l_m, 2)} = ` +
      `${numero(resultado.rigidez_tf_m, 6)} tf/m.`
  );
}

function adicionarCalculoTietz(linhas, resultado, largura) {
  linhas.push(
    `    Grupo Tietz = ${texto(resultado.grupo_solo_tietz)}; ` +
      `classificação = ${texto(resultado.classificacao_tietz)}; ` +
      `faixa = ${texto(resultado.faixa_nspt_tietz)}.`
  );
  linhas.push(`    m adotado = ${numero(resultado.m_tf_m4, 4)} tf/m⁴.`);
  linhas.push(
    `    Cz = m × z = ${numero(resultado.m_tf_m4, 4)} × ` +
      `${numero(resultado.profundidade_reacao_m, 4)} = ` +
      `${numero(resultado.cz_tf_m3, 6)} tf/m³.`
  );
  linhas.push(
    `    Área de influência = B × Δl = ${numero(largura, 4)} × ` +
      `${numero(resultado.delta_l_m, 2)} = ${numero(
        resultado.area_influencia_m2,
        6
      )} m².`
  );
  linhas.push(
    `    Kx = Cz × B × Δl = ${numero(resultado.cz_tf_m3, 6)} × ` +
      `${numero(largura, 4)} × ${numero(resultado.delta_l_m, 2)} = ` +
      `${numero(resultado.rigidez_tf_m, 6)} tf/m.`
  );
}

function adicionarMemoriaAutomatica(linhas, calculo, sondagens) {
  const metodo = calculo.metodo || 'vesic_teixeira_godoy';
  const criterio = calculo.criterio || 'media';
  const largura = calculo.propriedades_estaca?.largura_interacao_m;

  adicionarSondagens(linhas, calculo.nomes_sondagens || [], sondagens);

  linhas.push('5. CÁLCULO POR NÓ E POR SONDAGEM');
  linhas.push(SUBLINHA);

  calculo.linhas.forEach((linha, indice) => {
    linhas.push(
      `5.${indice + 1} NÓ N${indice + 1}${
        linha.tipo_no === 'ponta' ? ' [PONTA — DY IMPEDIDO]' : ''
      } — profundidade na estaca = ${numero(
        linha.profundidade_estaca_m,
        3
      )} m; cota = ${numero(linha.cota_no_m, 3)} m; ` +
        `Δl tributário = ${numero(linha.comprimento_tributario_m, 3)} m`
    );

    (calculo.nomes_sondagens || []).forEach((nome) => {
      const resultado = linha.por_sondagem?.[nome];
      linhas.push(`  ${nome}`);

      if (!resultado || resultado.erro) {
        linhas.push(`    NÃO UTILIZADA: ${resultado?.erro || 'sem resultado'}`);
        return;
      }

      linhas.push(
        `    Profundidade geotécnica = ${numero(
          resultado.profundidade_geotecnica_m,
          3
        )} m; leitura SPT = ${numero(
          resultado.profundidade_leitura_m,
          3
        )} m; origem = ${texto(resultado.origem)}.`
      );
      if (resultado.interpolada_entre_m) {
        linhas.push(
          `    Interpolação entre ${resultado.interpolada_entre_m
            .map((valor) => `${numero(valor, 3)} m`)
            .join(' e ')}.`
        );
      }
      linhas.push(
        `    Solo = ${texto(resultado.solo)}; família = ${texto(
          resultado.familia
        )}; NSPT real = ${numero(resultado.nspt_real, 3)}; ` +
          `NSPT de cálculo = ${numero(resultado.nspt, 3)}; ` +
          `impenetrável = ${resultado.impenetravel ? 'sim' : 'não'}.`
      );

      if (metodo === 'tietz_spt_m') {
        adicionarCalculoTietz(linhas, resultado, largura);
      } else {
        adicionarCalculoVesic(linhas, resultado, largura);
      }
    });

    linhas.push(
      `  Estatística: válidas = ${linha.sondagens_validas}; ` +
        `mínimo = ${numero(linha.minimo_tf_m, 6)} tf/m; ` +
        `média = ${numero(linha.media_tf_m, 6)} tf/m; ` +
        `máximo = ${numero(linha.maximo_tf_m, 6)} tf/m.`
    );
    linhas.push(
      `  VALOR ADOTADO (${fonteValorAdotado(
        criterio,
        calculo,
        linha
      )}) = ${numero(linha.adotada_tf_m, 6)} tf/m.`
    );
    linhas.push('');
  });
}

function adicionarMemoriaManual(linhas, molas) {
  linhas.push('4. MOLAS INFORMADAS MANUALMENTE');
  linhas.push(SUBLINHA);
  linhas.push(
    'Não houve correlação automática com as sondagens nesta configuração.'
  );
  linhas.push('Os valores abaixo foram informados ou ajustados pelo usuário:');
  molas.forEach((mola, indice) => {
    linhas.push(
      `  N${indice + 1}${mola.ponta ? ' [PONTA — DY IMPEDIDO]' : ''}: ` +
        `z = ${numero(mola.profundidade_m, 3)} m; ` +
        `Δl = ${numero(mola.comprimento_tributario_m, 3)} m; ` +
        `Kx = ${numero(mola.rigidez_tf_m, 6)} tf/m.`
    );
  });
  linhas.push('');
}

export function gerarMemoriaCalculoMolas({
  formulario,
  calculo,
  molas = [],
  automaticas = true,
  identificacaoObra,
  estacaSelecionada,
  sondagens,
  geradoEm = new Date(),
}) {
  if (automaticas && calculo?.erro) {
    throw new Error(
      `Não é possível gerar a memória: ${calculo.erro}`
    );
  }

  const metodo =
    calculo?.metodo || formulario?.metodo_molas || 'vesic_teixeira_godoy';
  const criterio =
    calculo?.criterio || formulario?.criterio_molas || 'media';
  const resumo =
    RESUMOS_METODOLOGIAS_MOLAS[metodo] ||
    RESUMOS_METODOLOGIAS_MOLAS.vesic_teixeira_godoy;
  const propriedades = calculo?.propriedades_estaca || {};
  const linhas = [];

  linhas.push(LINHA);
  linhas.push('MEMÓRIA DE CÁLCULO — MOLAS HORIZONTAIS DA ESTACA');
  linhas.push('Interação solo–estrutura — modelo de Winkler discretizado');
  linhas.push(LINHA);
  linhas.push(`Gerada em: ${dataHora(geradoEm)}`);
  linhas.push('Unidades-base: metro (m) e tonelada-força (tf).');
  linhas.push('');

  linhas.push('1. IDENTIFICAÇÃO');
  linhas.push(SUBLINHA);
  adicionarIdentificacaoObra(linhas, identificacaoObra);
  linhas.push(
    `Estaca: ${texto(
      formulario?.identificacao || estacaSelecionada?.nome
    )}`
  );
  linhas.push(`Tipo da estaca: ${texto(estacaSelecionada?.tipoEstaca)}`);
  linhas.push('');

  linhas.push('2. DADOS DE ENTRADA');
  linhas.push(SUBLINHA);
  linhas.push(
    `Comprimento = ${numero(formulario?.comprimento_m, 4)} m; ` +
      `cota do topo/base do bloco = ${numero(
        formulario?.cota_inicio_estaca_m,
        4
      )} m.`
  );
  linhas.push(`Seção = ${texto(formulario?.tipo_secao)}.`);
  if (formulario?.tipo_secao === 'circular') {
    linhas.push(
      `Diâmetro/largura de interação B = ${numero(
        formulario?.secao?.diametro_m,
        6
      )} m.`
    );
  } else {
    linhas.push(
      `Área A = ${numero(formulario?.secao?.area_m2, 8)} m²; ` +
        `Iz = ${numero(formulario?.secao?.inercia_z_m4, 10)} m⁴; ` +
        `B = ${numero(formulario?.secao?.largura_interacao_m, 6)} m.`
    );
  }
  linhas.push(
    `Módulo da estaca Ep = ${numero(
      formulario?.material?.modulo_elasticidade_tf_m2,
      4
    )} tf/m²; inércia de flexão Ip = ${numero(
      propriedades.inercia_flexao_m4,
      10
    )} m⁴.`
  );
  linhas.push(
    'Discretização: molas nos nós internos e na ponta; Δl centrado nos nós ' +
      'internos e igual a meio trecho na extremidade inferior.'
  );
  linhas.push(
    'Condição de ponta: DY impedido; DX livre com mola horizontal; RZ livre.'
  );
  linhas.push('');

  linhas.push('3. METODOLOGIA E CRITÉRIO DE ADOÇÃO');
  linhas.push(SUBLINHA);
  linhas.push(
    `Modo = ${automaticas ? 'cálculo automático pelas sondagens' : 'edição manual'}.`
  );
  if (automaticas) {
    linhas.push(`Método = ${rotuloMetodo(metodo)}.`);
    linhas.push(`Etapa 1: ${resumo.moduloSolo}.`);
    linhas.push(`Etapa 2: ${resumo.reacaoHorizontal}.`);
    linhas.push(`Etapa 3: ${resumo.molaNodal}.`);
    linhas.push(
      `Perfil adotado = ${rotuloCriterio(criterio, calculo)}.`
    );

    if (metodo === 'tietz_spt_m') {
      linhas.push('');
      linhas.push('Tabela de associação NSPT–m utilizada:');
      adicionarTabelaTietz(linhas, '  Solos arenosos/intermediários:', FAIXAS_TIETZ_ARENOSO);
      adicionarTabelaTietz(linhas, '  Solos argilosos/coesivos:', FAIXAS_TIETZ_ARGILOSO);
    }
  }
  linhas.push('');

  if (automaticas) {
    adicionarMemoriaAutomatica(linhas, calculo, sondagens);
  } else {
    adicionarMemoriaManual(linhas, molas);
  }

  linhas.push('6. VETOR FINAL DE MOLAS HORIZONTAIS');
  linhas.push(SUBLINHA);
  if (molas.length === 0) {
    linhas.push('Nenhuma mola interna gerada.');
  } else {
    molas.forEach((mola, indice) => {
      linhas.push(
        `N${indice + 1}${mola.ponta ? ' [PONTA]' : ''}: ` +
          `z = ${numero(mola.profundidade_m, 3)} m; ` +
          `Δl = ${numero(mola.comprimento_tributario_m, 3)} m; ` +
          `Kx = ${numero(mola.rigidez_tf_m, 6)} tf/m.`
      );
    });
    const internas = molas.slice(0, -1);
    const ponta = molas[molas.length - 1];
    linhas.push(
      `Vetor interno enviado à API [tf/m] = [${internas
        .map((mola) => numero(mola.rigidez_tf_m, 6))
        .join('; ')}]`
    );
    linhas.push(
      `Mola horizontal da ponta enviada à API = ${numero(
        ponta.rigidez_tf_m,
        6
      )} tf/m.`
    );
  }
  linhas.push('');

  linhas.push('7. AVISOS E HIPÓTESES');
  linhas.push(SUBLINHA);
  const avisos = calculo?.avisos || [];
  if (avisos.length === 0) {
    linhas.push('Nenhum aviso gerado durante o cálculo das molas.');
  } else {
    avisos.forEach((aviso, indice) => linhas.push(`${indice + 1}. ${aviso}`));
  }
  linhas.push(
    'As molas são lineares, horizontais, independentes e aplicadas nos nós internos e na ponta.'
  );
  linhas.push(
    'Na ponta, apenas a translação vertical DY é restringida rigidamente; DX é reagido pela mola horizontal.'
  );
  linhas.push(
    'Os resultados devem ser verificados pelo responsável técnico antes do uso em projeto.'
  );
  linhas.push('');

  linhas.push('8. REFERÊNCIAS DE IMPLEMENTAÇÃO');
  linhas.push(SUBLINHA);
  if (metodo === 'tietz_spt_m') {
    linhas.push(
      'TQS — CRH Estacas, Modelo Conforme SPT/m: ' +
        'https://docs.tqs.com.br/Docs/Details?id=3836&language=pt-br'
    );
  } else {
    linhas.push('Teixeira e Godoy — correlação NSPT–Es.');
    linhas.push('Vesic — módulo de reação horizontal para viga em base elástica.');
  }
  linhas.push('');
  linhas.push(LINHA);
  linhas.push('FIM DA MEMÓRIA DE CÁLCULO');
  linhas.push(LINHA);

  return linhas.join('\r\n');
}

function nomeSeguro(valor) {
  return String(valor || 'estaca')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase();
}

export function baixarMemoriaCalculoMolas(parametros) {
  const conteudo = gerarMemoriaCalculoMolas(parametros);
  const identificacao =
    parametros?.formulario?.identificacao ||
    parametros?.estacaSelecionada?.nome ||
    'estaca';
  const nomeArquivo = `memoria_molas_horizontais_${nomeSeguro(
    identificacao
  )}.txt`;
  const blob = new Blob(['\uFEFF', conteudo], {
    type: 'text/plain;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nomeArquivo;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);

  return nomeArquivo;
}

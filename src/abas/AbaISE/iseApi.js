const API_BASE_URL =
  import.meta.env.VITE_ISE_API_BASE_URL || 'https://api.openstruct.com.br';

export const ISE_ENDPOINT = `${API_BASE_URL}/ise/estacas/analise-linear`;

function mensagemErro(detail) {
  if (typeof detail === 'string') return detail;

  if (Array.isArray(detail)) {
    return detail
      .map((item) => {
        const campo = Array.isArray(item?.loc)
          ? item.loc.filter((parte) => parte !== 'body').join('.')
          : '';
        return `${campo ? `${campo}: ` : ''}${item?.msg || 'Valor inválido'}`;
      })
      .join(' · ');
  }

  return 'Não foi possível executar a análise.';
}

export async function analisarEstacaISE(payload, { signal } = {}) {
  let response;

  try {
    response = await fetch(ISE_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (erro) {
    if (erro?.name === 'AbortError') throw erro;

    throw new Error(
      `Não foi possível conectar à API em ${API_BASE_URL}. ` +
        'Confirme se o backend está disponível e se o CORS permite esta origem.'
    );
  }

  let body;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok) {
    throw new Error(
      mensagemErro(body?.detail) ||
        `A API respondeu com o status ${response.status}.`
    );
  }

  return body;
}

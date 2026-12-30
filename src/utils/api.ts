import type {
  HealthResponse,
  RegimeRegularRequest,
  RegimeRegularResponse,
  SimplesNacionalRequest,
  SimplesNacionalResponse,
  VerificacaoAtualizacoes,
  XmlValidationResponse,
} from '../engines/types';

async function handleJsonResponse<T>(res: Response): Promise<T> {
  // Hospedagem fora do ar ou arquivo grande demais respondem em HTML, não em JSON.
  const data = await res.json().catch(() => null);
  if (data === null) {
    throw new Error(
      res.status === 413
        ? 'O arquivo é grande demais (limite de 5 MB).'
        : 'O servidor não respondeu como esperado. Tente de novo em instantes.'
    );
  }
  if (!res.ok) {
    const issueMessage = Array.isArray(data?.issues) && data.issues.length > 0
      ? data.issues.map((i: { message: string }) => i.message).join(' ')
      : data?.error ?? 'Falha ao processar requisição no BFF.';
    throw new Error(issueMessage);
  }
  return data as T;
}

export async function fetchHealth(): Promise<HealthResponse> {
  const res = await fetch('/api/v1/health');
  return handleJsonResponse<HealthResponse>(res);
}

export async function postRegimeRegular(
  payload: RegimeRegularRequest
): Promise<RegimeRegularResponse> {
  const res = await fetch('/api/v1/regime-regular/calcular', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleJsonResponse<RegimeRegularResponse>(res);
}

export async function postValidarXml(xml: string): Promise<XmlValidationResponse> {
  const res = await fetch('/api/v1/regime-regular/validar-xml', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ xml }),
  });
  return handleJsonResponse<XmlValidationResponse>(res);
}

export async function postSimplesNacional(
  payload: SimplesNacionalRequest
): Promise<SimplesNacionalResponse> {
  const res = await fetch('/api/v1/simples-nacional/calcular', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleJsonResponse<SimplesNacionalResponse>(res);
}

export async function postGerarDanfsePdf(xml: string): Promise<Blob> {
  const res = await fetch('/api/v1/danfse/gerar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ xml }),
  });
  if (!res.ok) {
    let msg = 'Não foi possível gerar o PDF da DANFSe.';
    try {
      const errData = await res.json();
      if (Array.isArray(errData?.erros) && errData.erros.length > 0) {
        msg = errData.erros.join(' ');
      } else if (errData?.error) {
        msg = errData.error;
      }
    } catch {
      // ignore parse error
    }
    throw new Error(msg);
  }
  return res.blob();
}

/** Só informa se há versões novas dos repositórios oficiais; não altera dados. */
export async function fetchAtualizacoes(): Promise<VerificacaoAtualizacoes> {
  const res = await fetch('/api/v1/atualizacoes');
  return handleJsonResponse<VerificacaoAtualizacoes>(res);
}

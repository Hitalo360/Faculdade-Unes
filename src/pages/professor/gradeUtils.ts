export interface ParsedDecimalResult {
  valid: boolean;
  empty: boolean;
  value: number | null;
  error: string | null;
}

/**
 * Faz o parsing estrito de entrada decimal aceitando vírgula ou ponto,
 * até duas casas decimais, sem valores negativos e sem arredondamento implícito.
 */
export function parseDecimalInput(
  raw: string,
  options?: { allowZero?: boolean; fieldLabel?: string }
): ParsedDecimalResult {
  const allowZero = options?.allowZero ?? true;
  const fieldLabel = options?.fieldLabel ?? 'O valor';
  const trimmed = raw.trim();

  if (trimmed === '') {
    return { valid: true, empty: true, value: null, error: null };
  }

  if (trimmed.startsWith('-')) {
    return {
      valid: false,
      empty: false,
      value: null,
      error: `${fieldLabel} não pode ser negativo.`,
    };
  }

  // Aceita inteiro ou decimal com vírgula OU ponto (no máximo 2 casas decimais)
  if (!/^\d+([.,]\d*)?$/.test(trimmed)) {
    return {
      valid: false,
      empty: false,
      value: null,
      error: `${fieldLabel} possui formato numérico inválido.`,
    };
  }

  if (/[.,]$/.test(trimmed)) {
    return {
      valid: false,
      empty: false,
      value: null,
      error: 'Informe os dígitos após o separador decimal.',
    };
  }

  const decimalMatch = trimmed.match(/[.,](\d+)$/);
  if (decimalMatch && decimalMatch[1].length > 2) {
    return {
      valid: false,
      empty: false,
      value: null,
      error: 'Informe no máximo duas casas decimais (ex.: 16,93).',
    };
  }

  const normalized = trimmed.replace(',', '.');
  const parsed = Number(normalized);

  if (!Number.isFinite(parsed) || Number.isNaN(parsed)) {
    return {
      valid: false,
      empty: false,
      value: null,
      error: `${fieldLabel} inválido.`,
    };
  }

  if (!allowZero && parsed <= 0) {
    return {
      valid: false,
      empty: false,
      value: null,
      error: `${fieldLabel} deve ser maior que zero.`,
    };
  }

  if (parsed < 0) {
    return {
      valid: false,
      empty: false,
      value: null,
      error: `${fieldLabel} não pode ser negativo.`,
    };
  }

  return { valid: true, empty: false, value: parsed, error: null };
}

/**
 * Valida uma nota digitada em relação aos limites [0, maxGrade] e até 2 casas decimais.
 */
export function validateGradeInput(raw: string, maxGrade: number): ParsedDecimalResult {
  const parsed = parseDecimalInput(raw, { allowZero: true, fieldLabel: 'A nota' });
  if (!parsed.valid || parsed.empty || parsed.value === null) {
    return parsed;
  }

  const valueCents = Math.round(parsed.value * 100);
  const maxCents = Math.round(maxGrade * 100);
  if (valueCents > maxCents) {
    return {
      valid: false,
      empty: false,
      value: null,
      error: `A nota não pode ultrapassar o máximo de ${formatDecimalPtBr(maxGrade)}.`,
    };
  }

  return parsed;
}

/**
 * Converte nota numérica salva no banco para string de edição sem arredondamento.
 * Diferencia explicitamente 0 de undefined/null.
 */
export function formatGradeForInput(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return '';
  }
  return String(value).replace('.', ',');
}

export function formatDecimalPtBr(value: number, fixedDecimals?: number): string {
  if (fixedDecimals !== undefined) {
    return new Intl.NumberFormat('pt-BR', {
      minimumFractionDigits: fixedDecimals,
      maximumFractionDigits: fixedDecimals,
    }).format(value);
  }
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);
}

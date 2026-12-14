/**
 * Aritmética decimal exata (sem ponto flutuante), baseada em BigInt.
 *
 * Segue a política numérica do motor oficial (ADR003 do repositório
 * ReceitaFederal/calculadora-rtc-regime-regular, tag 1.7.3):
 * - soma, subtração e multiplicação são exatas, sem arredondamento interno;
 * - cada número publicado é arredondado uma única vez, em HALF_EVEN
 *   (ABNT NBR 5891: no empate exato, o algarismo par);
 * - valores monetários com 2 casas; alíquotas publicadas com 4 casas
 *   (em pontos percentuais).
 */

const TEN = 10n;

function pow10(n: number): bigint {
  return TEN ** BigInt(n);
}

export class Decimal {
  /** valor = unscaled / 10^scale */
  private constructor(
    readonly unscaled: bigint,
    readonly scale: number
  ) {}

  static readonly ZERO = new Decimal(0n, 0);
  static readonly ONE = new Decimal(1n, 0);
  static readonly HUNDRED = new Decimal(100n, 0);

  /**
   * Converte número ou texto em decimal exato. Números do JavaScript são
   * lidos pela sua representação decimal mais curta (String(n)), que é a
   * que o usuário digitou: 0.1 vira exatamente 0,1.
   */
  static of(value: number | string | bigint | Decimal): Decimal {
    if (value instanceof Decimal) return value;
    if (typeof value === 'bigint') return new Decimal(value, 0);
    if (typeof value === 'number' && !Number.isFinite(value)) {
      throw new RangeError(`Número inválido: ${value}`);
    }
    const text = String(value).trim();
    const match = /^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(text);
    if (!match || (match[2] === '' && (match[3] ?? '') === '')) {
      throw new RangeError(`Número inválido: "${text}"`);
    }
    const [, sign, intPart, fracPart = '', expPart] = match;
    let digits = BigInt((intPart || '0') + fracPart);
    let scale = fracPart.length - (expPart ? Number(expPart) : 0);
    if (scale < 0) {
      digits *= pow10(-scale);
      scale = 0;
    }
    return new Decimal(sign === '-' ? -digits : digits, scale);
  }

  private static align(a: Decimal, b: Decimal): [bigint, bigint, number] {
    if (a.scale === b.scale) return [a.unscaled, b.unscaled, a.scale];
    if (a.scale > b.scale) return [a.unscaled, b.unscaled * pow10(a.scale - b.scale), a.scale];
    return [a.unscaled * pow10(b.scale - a.scale), b.unscaled, b.scale];
  }

  plus(other: number | string | Decimal): Decimal {
    const [x, y, s] = Decimal.align(this, Decimal.of(other));
    return new Decimal(x + y, s);
  }

  minus(other: number | string | Decimal): Decimal {
    const [x, y, s] = Decimal.align(this, Decimal.of(other));
    return new Decimal(x - y, s);
  }

  times(other: number | string | Decimal): Decimal {
    const o = Decimal.of(other);
    return new Decimal(this.unscaled * o.unscaled, this.scale + o.scale);
  }

  /** Divisão por potência de 10 (exata): converte pontos percentuais em fração. */
  movePointLeft(places: number): Decimal {
    return new Decimal(this.unscaled, this.scale + places);
  }

  /**
   * Divisão que pode não terminar: 34 dígitos significativos (como o
   * CONTEXTO_DIVISAO do motor oficial), em HALF_EVEN.
   */
  dividedBy(other: number | string | Decimal, significantDigits = 34): Decimal {
    const o = Decimal.of(other);
    if (o.unscaled === 0n) throw new RangeError('Divisão por zero');
    const negative = (this.unscaled < 0n) !== (o.unscaled < 0n);
    const a = this.unscaled < 0n ? -this.unscaled : this.unscaled;
    const b = o.unscaled < 0n ? -o.unscaled : o.unscaled;
    // casas extras suficientes para `significantDigits` dígitos significativos
    const extra = Math.max(0, significantDigits + b.toString().length - a.toString().length + 1);
    // (a / 10^sa) / (b / 10^sb) = (a * 10^(sb + extra) / b) / 10^(sa + extra)
    const numerator = a * pow10(o.scale + extra);
    let quotient = numerator / b;
    const twice = (numerator % b) * 2n;
    if (twice > b || (twice === b && quotient % 2n === 1n)) quotient += 1n;
    return new Decimal(negative ? -quotient : quotient, this.scale + extra);
  }

  /** Arredondamento HALF_EVEN (ABNT NBR 5891) para `places` casas decimais. */
  round(places: number): Decimal {
    if (this.scale <= places) {
      return new Decimal(this.unscaled * pow10(places - this.scale), places);
    }
    const divisor = pow10(this.scale - places);
    const negative = this.unscaled < 0n;
    const abs = negative ? -this.unscaled : this.unscaled;
    let quotient = abs / divisor;
    const remainder = abs % divisor;
    const twice = remainder * 2n;
    if (twice > divisor || (twice === divisor && quotient % 2n === 1n)) {
      quotient += 1n;
    }
    return new Decimal(negative ? -quotient : quotient, places);
  }

  compare(other: number | string | Decimal): number {
    const [x, y] = Decimal.align(this, Decimal.of(other));
    return x === y ? 0 : x > y ? 1 : -1;
  }

  isZero(): boolean {
    return this.unscaled === 0n;
  }

  isNegative(): boolean {
    return this.unscaled < 0n;
  }

  max(other: number | string | Decimal): Decimal {
    const o = Decimal.of(other);
    return this.compare(o) >= 0 ? this : o;
  }

  min(other: number | string | Decimal): Decimal {
    const o = Decimal.of(other);
    return this.compare(o) <= 0 ? this : o;
  }

  /** Texto com exatamente `places` casas (arredondando em HALF_EVEN se preciso). */
  toFixed(places: number): string {
    const r = this.round(places);
    const negative = r.unscaled < 0n;
    const digits = (negative ? -r.unscaled : r.unscaled).toString().padStart(places + 1, '0');
    const intPart = places > 0 ? digits.slice(0, -places) : digits;
    const fracPart = places > 0 ? `.${digits.slice(-places)}` : '';
    return `${negative ? '-' : ''}${intPart}${fracPart}`;
  }

  /** Texto sem zeros finais desnecessários. */
  toString(): string {
    if (this.scale === 0) return this.unscaled.toString();
    const fixed = this.toFixed(this.scale);
    return fixed.includes('.') ? fixed.replace(/\.?0+$/, '') : fixed;
  }

  /** Para transporte em JSON e exibição. Use só em números já publicados. */
  toNumber(): number {
    return Number(this.toString());
  }
}

/** Valor monetário publicado: 2 casas, HALF_EVEN. */
export function arredondarValor(value: number | string | Decimal): Decimal {
  return Decimal.of(value).round(2);
}

/** Alíquota publicada (pontos percentuais): até 4 casas, HALF_EVEN. */
export function arredondarAliquota(value: number | string | Decimal): Decimal {
  return Decimal.of(value).round(4);
}

/** Soma exata de valores já publicados (sem novo arredondamento). */
export function somar(values: Array<number | string | Decimal>): Decimal {
  return values.reduce<Decimal>((acc, v) => acc.plus(v), Decimal.ZERO);
}

/**
 * Compatibilidade: arredonda um número em HALF_EVEN usando aritmética
 * decimal exata e devolve `number`.
 */
export function roundHalfEven(value: number | string, decimals = 2): number {
  return Decimal.of(value).round(decimals).toNumber();
}

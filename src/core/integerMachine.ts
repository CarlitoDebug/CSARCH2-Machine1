/**
 * CSARCH2 Machine 1: Integer Machine Core Engine
 *
 * Implements arbitrary-precision (2-bit to 64-bit and beyond) integer
 * representation and hardware-level arithmetic algorithms using JavaScript BigInt:
 *  1. Decimal to Unsigned and Signed (Two's Complement) Binary Conversion
 *  2. Sequential Circuit Binary Multiplier (Shift-and-Add)
 *  3. Non-Restoring Binary Division
 */

export type InputFormat = 'decimal' | 'binary';
export type SignedMode = 'unsigned' | 'signed';

export interface BitRange {
  min: bigint;
  max: bigint;
}

export interface UnsignedConversion {
  valid: boolean;
  binary?: string;
  groupedBinary?: string;
  hex?: string;
  error?: string;
  range: BitRange;
}

export interface SignedConversion {
  valid: boolean;
  binary?: string;
  groupedBinary?: string;
  hex?: string;
  signBit?: '0' | '1';
  onesComplement?: string;
  magnitudeBinary?: string;
  error?: string;
  range: BitRange;
}

export interface ConversionResult {
  ok: boolean;
  decimalValue?: bigint;
  bits: number;
  error?: string;
  unsigned?: UnsignedConversion;
  signed?: SignedConversion;
}

export interface ParsedOperand {
  ok: boolean;
  decimalValue?: bigint;
  binary?: string; // n-bit representation (two's complement if signed & negative)
  magnitudeBinary?: string; // n-bit unsigned magnitude
  isNegative?: boolean;
  error?: string;
}

export interface MultiplierStep {
  cycle: number;
  phase: 'init' | 'add' | 'no-add' | 'shift' | 'sign-adjust';
  description: string;
  q0?: string;
  c: string;
  a: string;
  q: string;
  m: string;
}

export interface MultiplicationResult {
  ok: boolean;
  error?: string;
  bits: number;
  signedMode: SignedMode;
  multiplicand?: ParsedOperand;
  multiplier?: ParsedOperand;
  steps: MultiplierStep[];
  productBinary?: string; // 2n-bit binary
  productGrouped?: string;
  productHex?: string;
  productDecimal?: bigint;
  signNote?: string;
}

export interface DivisionStep {
  cycle: number;
  phase: 'init' | 'shift-sub' | 'shift-add' | 'restore' | 'sign-adjust';
  description: string;
  aBeforeOp: string; // (n+1)-bit A after shift, before add/sub
  a: string;         // (n+1)-bit A after add/sub
  q: string;         // n-bit Q
  m: string;         // (n+1)-bit M
  q0Set?: '0' | '1';
}

export interface DivisionResult {
  ok: boolean;
  error?: string;
  warning?: string;
  bits: number;
  signedMode: SignedMode;
  dividend?: ParsedOperand;
  divisor?: ParsedOperand;
  steps: DivisionStep[];
  quotientBinary?: string;
  quotientDecimal?: bigint;
  remainderBinary?: string;
  remainderDecimal?: bigint;
  signNote?: string;
}

/**
 * Formats a binary string into 4-bit nibble groups from right to left for readability.
 */
export function groupBinaryBits(bin: string, groupSize = 4): string {
  const clean = bin.replace(/\s+/g, '');
  const parts: string[] = [];
  for (let i = clean.length; i > 0; i -= groupSize) {
    parts.unshift(clean.slice(Math.max(0, i - groupSize), i));
  }
  return parts.join(' ');
}

/**
 * Converts a non-negative binary string into uppercase hexadecimal, padded to ceil(bits / 4) hex digits.
 */
export function binaryToHex(bin: string): string {
  const hexDigits = Math.ceil(bin.length / 4);
  const val = BigInt('0b' + bin);
  return '0x' + val.toString(16).toUpperCase().padStart(hexDigits, '0');
}

/**
 * Validates that bit width is an integer >= 2 and <= 256.
 * (Supports 2 bits to 64 bits and beyond, up to 256 bits for responsive UI rendering.)
 */
export function validateBitWidth(bits: number): { valid: boolean; error?: string } {
  if (!Number.isInteger(bits) || Number.isNaN(bits)) {
    return { valid: false, error: 'Data size must be a whole integer.' };
  }
  if (bits < 2) {
    return { valid: false, error: 'Data size must be at least 2 bits.' };
  }
  if (bits > 256) {
    return {
      valid: false,
      error: 'Data size is capped at 256 bits in this UI to keep step-by-step traces responsive.',
    };
  }
  return { valid: true };
}

export function getUnsignedRange(bits: number): BitRange {
  return {
    min: 0n,
    max: (1n << BigInt(bits)) - 1n,
  };
}

export function getSignedRange(bits: number): BitRange {
  const half = 1n << BigInt(bits - 1);
  return {
    min: -half,
    max: half - 1n,
  };
}

/**
 * Parses a decimal integer string into a BigInt.
 */
export function parseDecimalInput(raw: string): { ok: true; value: bigint } | { ok: false; error: string } {
  const trimmed = raw.trim().replace(/_/g, '');
  if (!trimmed) {
    return { ok: false, error: 'Please enter a decimal integer.' };
  }
  if (!/^[+-]?\d+$/.test(trimmed)) {
    return {
      ok: false,
      error: 'Invalid decimal integer. Use only digits 0–9 with an optional leading + or - sign.',
    };
  }
  try {
    return { ok: true, value: BigInt(trimmed) };
  } catch {
    return { ok: false, error: 'Unable to parse decimal integer.' };
  }
}

/**
 * Converts a BigInt value into its n-bit unsigned or two's complement binary string.
 */
export function toNBitsBinary(value: bigint, bits: number): string {
  const mask = (1n << BigInt(bits)) - 1n;
  const masked = value & mask;
  return masked.toString(2).padStart(bits, '0');
}

/**
 * Converts a decimal string into both unsigned and signed (two's complement) n-bit binary
 * with full bounds checking.
 */
export function convertDecimalToBinary(rawDecimal: string, bits: number): ConversionResult {
  const bitCheck = validateBitWidth(bits);
  if (!bitCheck.valid) {
    return { ok: false, bits, error: bitCheck.error };
  }

  const parsed = parseDecimalInput(rawDecimal);
  if (!parsed.ok) {
    return { ok: false, bits, error: parsed.error };
  }

  const value = parsed.value;
  const uRange = getUnsignedRange(bits);
  const sRange = getSignedRange(bits);

  // Unsigned representation
  let unsigned: UnsignedConversion;
  if (value < uRange.min || value > uRange.max) {
    unsigned = {
      valid: false,
      range: uRange,
      error: `Out of bounds for ${bits}-bit unsigned binary (valid range: ${uRange.min.toString()} to ${uRange.max.toString()}).`,
    };
  } else {
    const bin = value.toString(2).padStart(bits, '0');
    unsigned = {
      valid: true,
      binary: bin,
      groupedBinary: groupBinaryBits(bin),
      hex: binaryToHex(bin),
      range: uRange,
    };
  }

  // Signed (Two's Complement) representation
  let signed: SignedConversion;
  if (value < sRange.min || value > sRange.max) {
    signed = {
      valid: false,
      range: sRange,
      error: `Out of bounds for ${bits}-bit signed (two's complement) binary (valid range: ${sRange.min.toString()} to ${sRange.max.toString()}).`,
    };
  } else {
    const bin = toNBitsBinary(value, bits);
    const signBit = bin[0] as '0' | '1';
    const mag = value < 0n ? -value : value;
    const magBin = mag.toString(2).padStart(bits, '0');
    const onesComp = magBin
      .split('')
      .map((b) => (b === '0' ? '1' : '0'))
      .join('');

    signed = {
      valid: true,
      binary: bin,
      groupedBinary: groupBinaryBits(bin),
      hex: binaryToHex(bin),
      signBit,
      magnitudeBinary: magBin,
      onesComplement: value < 0n ? onesComp : undefined,
      range: sRange,
    };
  }

  return {
    ok: true,
    decimalValue: value,
    bits,
    unsigned,
    signed,
  };
}

/**
 * Parses an operand in either decimal or binary format for a given bit-width and signedness.
 */
export function parseOperand(
  raw: string,
  format: InputFormat,
  bits: number,
  signedMode: SignedMode
): ParsedOperand {
  const bitCheck = validateBitWidth(bits);
  if (!bitCheck.valid) {
    return { ok: false, error: bitCheck.error };
  }

  if (format === 'decimal') {
    const parsed = parseDecimalInput(raw);
    if (!parsed.ok) {
      return { ok: false, error: parsed.error };
    }
    const val = parsed.value;
    const range = signedMode === 'unsigned' ? getUnsignedRange(bits) : getSignedRange(bits);
    if (val < range.min || val > range.max) {
      return {
        ok: false,
        error: `Value ${val.toString()} is out of bounds for ${bits}-bit ${signedMode} (${range.min.toString()} to ${range.max.toString()}).`,
      };
    }
    const binary = toNBitsBinary(val, bits);
    const isNegative = val < 0n;
    const mag = isNegative ? -val : val;
    const magnitudeBinary = mag.toString(2).padStart(bits, '0');
    return {
      ok: true,
      decimalValue: val,
      binary,
      magnitudeBinary,
      isNegative,
    };
  }

  // Binary format
  const clean = raw.trim().replace(/[\s_]+/g, '');
  if (!clean) {
    return { ok: false, error: 'Please enter a binary number.' };
  }
  if (!/^[01]+$/.test(clean)) {
    return { ok: false, error: 'Invalid binary input. Use only 0 and 1 (spaces/underscores allowed).' };
  }
  if (clean.length > bits) {
    return {
      ok: false,
      error: `Binary input has ${clean.length} bits, which exceeds the selected data size of ${bits} bits.`,
    };
  }

  const padded = clean.padStart(bits, '0');
  const rawUnsigned = BigInt('0b' + padded);

  if (signedMode === 'unsigned') {
    return {
      ok: true,
      decimalValue: rawUnsigned,
      binary: padded,
      magnitudeBinary: padded,
      isNegative: false,
    };
  }

  // Signed (Two's Complement) interpretation
  const isNegative = padded[0] === '1';
  const decimalValue = isNegative ? rawUnsigned - (1n << BigInt(bits)) : rawUnsigned;
  const mag = isNegative ? -decimalValue : decimalValue;
  const magnitudeBinary = mag.toString(2).padStart(bits, '0');

  return {
    ok: true,
    decimalValue,
    binary: padded,
    magnitudeBinary,
    isNegative,
  };
}

/**
 * Performs Sequential Circuit Binary Multiplication (Shift-and-Add).
 *
 * Hardware registers:
 *  - C: 1-bit carry
 *  - A: n-bit accumulator (initially 0)
 *  - Q: n-bit multiplier
 *  - M: n-bit multiplicand
 *
 * For each of the n cycles:
 *  1. If Q[0] == 1: C, A <- A + M; else No Add (C <- 0)
 *  2. Logical right shift (C, A, Q) by 1 bit
 *
 * In signed mode, negative operands are converted to n-bit magnitudes first,
 * multiplied via the sequential circuit, and the 2n-bit product is negated
 * using two's complement if the operand signs differ.
 */
export function runSequentialMultiplier(
  multiplicandRaw: string,
  multiplicandFormat: InputFormat,
  multiplierRaw: string,
  multiplierFormat: InputFormat,
  bits: number,
  signedMode: SignedMode
): MultiplicationResult {
  const mOp = parseOperand(multiplicandRaw, multiplicandFormat, bits, signedMode);
  if (!mOp.ok) {
    return {
      ok: false,
      bits,
      signedMode,
      steps: [],
      error: `Multiplicand (M): ${mOp.error}`,
    };
  }

  const qOp = parseOperand(multiplierRaw, multiplierFormat, bits, signedMode);
  if (!qOp.ok) {
    return {
      ok: false,
      bits,
      signedMode,
      multiplicand: mOp,
      steps: [],
      error: `Multiplier (Q): ${qOp.error}`,
    };
  }

  const n = BigInt(bits);
  const maskN = (1n << n) - 1n;

  const mVal = BigInt('0b' + mOp.magnitudeBinary!);
  let qVal = BigInt('0b' + qOp.magnitudeBinary!);
  let aVal = 0n;
  let cVal = 0n;

  const mStr = mOp.magnitudeBinary!;
  const steps: MultiplierStep[] = [
    {
      cycle: 0,
      phase: 'init',
      description:
        signedMode === 'signed' && (mOp.isNegative || qOp.isNegative)
          ? `Initialize registers with n-bit magnitudes: |M| = ${mStr}, |Q| = ${qOp.magnitudeBinary!}, A = 0, C = 0`
          : `Initialize registers: M = ${mStr}, Q = ${qOp.magnitudeBinary!}, A = 0, C = 0`,
      c: '0',
      a: aVal.toString(2).padStart(bits, '0'),
      q: qVal.toString(2).padStart(bits, '0'),
      m: mStr,
    },
  ];

  for (let cycle = 1; cycle <= bits; cycle++) {
    const q0 = qVal & 1n;
    if (q0 === 1n) {
      const sum = aVal + mVal;
      cVal = (sum >> n) & 1n;
      aVal = sum & maskN;
      steps.push({
        cycle,
        phase: 'add',
        q0: '1',
        description: `Q₀ = 1 → Add M to A (C, A ← A + M)`,
        c: cVal.toString(),
        a: aVal.toString(2).padStart(bits, '0'),
        q: qVal.toString(2).padStart(bits, '0'),
        m: mStr,
      });
    } else {
      cVal = 0n;
      steps.push({
        cycle,
        phase: 'no-add',
        q0: '0',
        description: `Q₀ = 0 → No addition (A unchanged, C ← 0)`,
        c: '0',
        a: aVal.toString(2).padStart(bits, '0'),
        q: qVal.toString(2).padStart(bits, '0'),
        m: mStr,
      });
    }

    // Logical right shift C, A, Q by 1 bit
    const aLsb = aVal & 1n;
    qVal = (aLsb << (n - 1n)) | (qVal >> 1n);
    aVal = (cVal << (n - 1n)) | (aVal >> 1n);
    cVal = 0n;

    steps.push({
      cycle,
      phase: 'shift',
      description: `Shift Right (C, A, Q) by 1 bit`,
      c: '0',
      a: aVal.toString(2).padStart(bits, '0'),
      q: qVal.toString(2).padStart(bits, '0'),
      m: mStr,
    });
  }

  const productBits = bits * 2;
  const magProduct = (aVal << n) | qVal;
  let finalProduct = magProduct;
  let productBinary = magProduct.toString(2).padStart(productBits, '0');
  let signNote: string | undefined;

  if (signedMode === 'signed') {
    const resultNegative = Boolean(mOp.isNegative) !== Boolean(qOp.isNegative) && magProduct !== 0n;
    if (resultNegative) {
      finalProduct = -magProduct;
      productBinary = toNBitsBinary(finalProduct, productBits);
      signNote = `Operand signs differ (${mOp.isNegative ? '−' : '+'} × ${qOp.isNegative ? '−' : '+'}), so the ${productBits}-bit product is negated via Two's Complement.`;
      steps.push({
        cycle: bits + 1,
        phase: 'sign-adjust',
        description: `Sign Adjustment → Two's complement of ${productBits}-bit product`,
        c: '0',
        a: productBinary.slice(0, bits),
        q: productBinary.slice(bits),
        m: mStr,
      });
    } else if (mOp.isNegative && qOp.isNegative) {
      signNote = `Both operands are negative (− × − = +), so the ${productBits}-bit product remains positive.`;
    }
  }

  return {
    ok: true,
    bits,
    signedMode,
    multiplicand: mOp,
    multiplier: qOp,
    steps,
    productBinary,
    productGrouped: groupBinaryBits(productBinary),
    productHex: binaryToHex(productBinary),
    productDecimal: finalProduct,
    signNote,
  };
}

/**
 * Performs Non-Restoring Binary Division.
 *
 * Hardware registers:
 *  - A: (n+1)-bit accumulator (initially 0, MSB is sign bit)
 *  - Q: n-bit dividend (becomes quotient)
 *  - M: (n+1)-bit divisor
 *
 * For each of the n cycles:
 *  1. If A >= 0 (sign bit 0): Shift Left (A, Q), then A <- A - M
 *     If A <  0 (sign bit 1): Shift Left (A, Q), then A <- A + M
 *  2. If resulting A >= 0: Q[0] <- 1; else Q[0] <- 0
 *
 * Final step:
 *  - If A < 0, restore remainder: A <- A + M
 */
export function runNonRestoringDivision(
  dividendRaw: string,
  dividendFormat: InputFormat,
  divisorRaw: string,
  divisorFormat: InputFormat,
  bits: number,
  signedMode: SignedMode
): DivisionResult {
  const qOp = parseOperand(dividendRaw, dividendFormat, bits, signedMode);
  if (!qOp.ok) {
    return {
      ok: false,
      bits,
      signedMode,
      steps: [],
      error: `Dividend (Q): ${qOp.error}`,
    };
  }

  const mOp = parseOperand(divisorRaw, divisorFormat, bits, signedMode);
  if (!mOp.ok) {
    return {
      ok: false,
      bits,
      signedMode,
      dividend: qOp,
      steps: [],
      error: `Divisor (M): ${mOp.error}`,
    };
  }

  if (mOp.decimalValue === 0n) {
    return {
      ok: false,
      bits,
      signedMode,
      dividend: qOp,
      divisor: mOp,
      steps: [],
      error: 'Division by zero is undefined. Please enter a non-zero divisor.',
    };
  }

  const n = BigInt(bits);
  const maskN = (1n << n) - 1n;
  const maskNPlus1 = (1n << (n + 1n)) - 1n;
  const signBitMask = 1n << n;

  let aVal = 0n; // (n+1)-bit
  let qVal = BigInt('0b' + qOp.magnitudeBinary!); // n-bit
  const mVal = BigInt('0b' + mOp.magnitudeBinary!); // (n+1)-bit (zero-extended)
  const mStr = mVal.toString(2).padStart(bits + 1, '0');

  const steps: DivisionStep[] = [
    {
      cycle: 0,
      phase: 'init',
      description:
        signedMode === 'signed' && (qOp.isNegative || mOp.isNegative)
          ? `Initialize (n+1)-bit A = 0, |Q| = ${qOp.magnitudeBinary!}, |M| = ${mStr}`
          : `Initialize (n+1)-bit A = 0, Q = ${qOp.magnitudeBinary!}, M = ${mStr}`,
      aBeforeOp: aVal.toString(2).padStart(bits + 1, '0'),
      a: aVal.toString(2).padStart(bits + 1, '0'),
      q: qVal.toString(2).padStart(bits, '0'),
      m: mStr,
    },
  ];

  for (let cycle = 1; cycle <= bits; cycle++) {
    const aIsNegative = (aVal & signBitMask) !== 0n;

    // Shift left (A, Q) by 1 bit
    const qMsb = (qVal >> (n - 1n)) & 1n;
    aVal = ((aVal << 1n) | qMsb) & maskNPlus1;
    qVal = (qVal << 1n) & maskN;
    const aAfterShiftStr = aVal.toString(2).padStart(bits + 1, '0');

    // A <- A + M if A was negative, else A <- A - M
    if (aIsNegative) {
      aVal = (aVal + mVal) & maskNPlus1;
    } else {
      aVal = (aVal - mVal) & maskNPlus1;
    }

    const newAIsNegative = (aVal & signBitMask) !== 0n;
    const q0Bit: '0' | '1' = newAIsNegative ? '0' : '1';
    if (!newAIsNegative) {
      qVal = qVal | 1n;
    }

    steps.push({
      cycle,
      phase: aIsNegative ? 'shift-add' : 'shift-sub',
      description: aIsNegative
        ? `A < 0 → Shift Left (A, Q), A ← A + M, then Q₀ ← ${q0Bit}`
        : `A ≥ 0 → Shift Left (A, Q), A ← A − M, then Q₀ ← ${q0Bit}`,
      aBeforeOp: aAfterShiftStr,
      a: aVal.toString(2).padStart(bits + 1, '0'),
      q: qVal.toString(2).padStart(bits, '0'),
      m: mStr,
      q0Set: q0Bit,
    });
  }

  // Final restoration if A < 0
  if ((aVal & signBitMask) !== 0n) {
    const aBeforeRestore = aVal.toString(2).padStart(bits + 1, '0');
    aVal = (aVal + mVal) & maskNPlus1;
    steps.push({
      cycle: bits + 1,
      phase: 'restore',
      description: `Final A < 0 → Restore Remainder (A ← A + M)`,
      aBeforeOp: aBeforeRestore,
      a: aVal.toString(2).padStart(bits + 1, '0'),
      q: qVal.toString(2).padStart(bits, '0'),
      m: mStr,
    });
  }

  let quotientDecimal = qVal;
  let remainderDecimal = aVal;
  let quotientBinary = qVal.toString(2).padStart(bits, '0');
  let remainderBinary = (aVal & maskN).toString(2).padStart(bits, '0');
  let signNote: string | undefined;
  let warning: string | undefined;

  if (signedMode === 'signed') {
    const minSigned = -(1n << (n - 1n));
    const maxSigned = (1n << (n - 1n)) - 1n;
    const quotientNegative = Boolean(qOp.isNegative) !== Boolean(mOp.isNegative) && qVal !== 0n;
    const remainderNegative = Boolean(qOp.isNegative) && aVal !== 0n;

    if (quotientNegative) {
      quotientDecimal = -qVal;
      quotientBinary = toNBitsBinary(quotientDecimal, bits);
    }
    if (remainderNegative) {
      remainderDecimal = -aVal;
      remainderBinary = toNBitsBinary(remainderDecimal, bits);
    }

    if (quotientDecimal < minSigned || quotientDecimal > maxSigned) {
      warning = `Signed quotient overflow: ${qOp.decimalValue!.toString()} ÷ ${mOp.decimalValue!.toString()} = ${quotientDecimal.toString()}, which exceeds ${bits}-bit signed range (${minSigned.toString()} to ${maxSigned.toString()}).`;
    }

    if (qOp.isNegative || mOp.isNegative) {
      signNote = `Signed division: Quotient sign = sign(Q) ⊕ sign(M), Remainder sign = sign(Q).`;
      steps.push({
        cycle: steps[steps.length - 1].cycle + 1,
        phase: 'sign-adjust',
        description: `Sign Adjustment → Q = ${quotientDecimal.toString()}, R = ${remainderDecimal.toString()}`,
        aBeforeOp: aVal.toString(2).padStart(bits + 1, '0'),
        a: remainderBinary.padStart(bits + 1, remainderNegative ? '1' : '0'),
        q: quotientBinary,
        m: mStr,
      });
    }
  }

  return {
    ok: true,
    warning,
    bits,
    signedMode,
    dividend: qOp,
    divisor: mOp,
    steps,
    quotientBinary,
    quotientDecimal,
    remainderBinary,
    remainderDecimal,
    signNote,
  };
}

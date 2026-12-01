import { describe, expect, it } from 'vitest';
import {
  convertDecimalToBinary,
  runNonRestoringDivision,
  runSequentialMultiplier,
} from './integerMachine';

describe('Decimal to Unsigned and Signed Binary Conversion', () => {
  it('converts 2-bit boundary values and flags out-of-bounds', () => {
    const resZero = convertDecimalToBinary('0', 2);
    expect(resZero.ok).toBe(true);
    expect(resZero.unsigned?.valid).toBe(true);
    expect(resZero.unsigned?.binary).toBe('00');
    expect(resZero.signed?.valid).toBe(true);
    expect(resZero.signed?.binary).toBe('00');

    const resNegTwo = convertDecimalToBinary('-2', 2);
    expect(resNegTwo.ok).toBe(true);
    expect(resNegTwo.unsigned?.valid).toBe(false);
    expect(resNegTwo.signed?.valid).toBe(true);
    expect(resNegTwo.signed?.binary).toBe('10');

    const resThree = convertDecimalToBinary('3', 2);
    expect(resThree.ok).toBe(true);
    expect(resThree.unsigned?.valid).toBe(true);
    expect(resThree.unsigned?.binary).toBe('11');
    expect(resThree.signed?.valid).toBe(false);
  });

  it('converts 8-bit positive and negative values accurately', () => {
    const pos = convertDecimalToBinary('42', 8);
    expect(pos.unsigned?.binary).toBe('00101010');
    expect(pos.signed?.binary).toBe('00101010');

    const neg = convertDecimalToBinary('-13', 8);
    expect(neg.unsigned?.valid).toBe(false);
    expect(neg.signed?.valid).toBe(true);
    expect(neg.signed?.binary).toBe('11110011');
  });

  it('supports 64-bit and 128-bit integers without precision loss', () => {
    const max64Signed = convertDecimalToBinary('9223372036854775807', 64);
    expect(max64Signed.unsigned?.valid).toBe(true);
    expect(max64Signed.signed?.valid).toBe(true);
    expect(max64Signed.signed?.binary).toBe('0' + '1'.repeat(63));

    const min64Signed = convertDecimalToBinary('-9223372036854775808', 64);
    expect(min64Signed.unsigned?.valid).toBe(false);
    expect(min64Signed.signed?.valid).toBe(true);
    expect(min64Signed.signed?.binary).toBe('1' + '0'.repeat(63));

    const max128Unsigned = convertDecimalToBinary('340282366920938463463374607431768211455', 128);
    expect(max128Unsigned.unsigned?.valid).toBe(true);
    expect(max128Unsigned.unsigned?.binary).toBe('1'.repeat(128));
    expect(max128Unsigned.signed?.valid).toBe(false);
  });

  it('rejects invalid decimal strings and invalid bit widths', () => {
    expect(convertDecimalToBinary('12.5', 8).ok).toBe(false);
    expect(convertDecimalToBinary('abc', 8).ok).toBe(false);
    expect(convertDecimalToBinary('5', 1).ok).toBe(false);
  });
});

describe('Sequential Circuit Binary Multiplier', () => {
  it('multiplies 4-bit unsigned decimal numbers step-by-step', () => {
    const res = runSequentialMultiplier('11', 'decimal', '13', 'decimal', 4, 'unsigned');
    expect(res.ok).toBe(true);
    expect(res.productDecimal).toBe(143n);
    expect(res.productBinary).toBe('10001111');
    // 1 init + 4 cycles * 2 sub-steps (add/no-add + shift) = 9 steps
    expect(res.steps.length).toBe(9);
  });

  it('supports binary and mixed inputs', () => {
    const res = runSequentialMultiplier('1011', 'binary', '13', 'decimal', 4, 'unsigned');
    expect(res.ok).toBe(true);
    expect(res.productDecimal).toBe(143n);
    expect(res.productBinary).toBe('10001111');
  });

  it('handles zero and max 8-bit multiplication', () => {
    const zeroRes = runSequentialMultiplier('255', 'decimal', '0', 'decimal', 8, 'unsigned');
    expect(zeroRes.ok).toBe(true);
    expect(zeroRes.productDecimal).toBe(0n);
    expect(zeroRes.productBinary).toBe('0'.repeat(16));

    const maxRes = runSequentialMultiplier('255', 'decimal', '255', 'decimal', 8, 'unsigned');
    expect(maxRes.ok).toBe(true);
    expect(maxRes.productDecimal).toBe(65025n);
    expect(maxRes.productBinary).toBe('1111111000000001');
  });

  it('handles 8-bit signed multiplication including negative * negative and -128 * -128', () => {
    const mixed = runSequentialMultiplier('-13', 'decimal', '9', 'decimal', 8, 'signed');
    expect(mixed.ok).toBe(true);
    expect(mixed.productDecimal).toBe(-117n);

    const bothNeg = runSequentialMultiplier('-12', 'decimal', '-7', 'decimal', 8, 'signed');
    expect(bothNeg.ok).toBe(true);
    expect(bothNeg.productDecimal).toBe(84n);

    const minSq = runSequentialMultiplier('-128', 'decimal', '-128', 'decimal', 8, 'signed');
    expect(minSq.ok).toBe(true);
    expect(minSq.productDecimal).toBe(16384n);
  });

  it('handles 64-bit multiplication accurately', () => {
    const res = runSequentialMultiplier('4294967295', 'decimal', '123456789', 'decimal', 64, 'unsigned');
    expect(res.ok).toBe(true);
    expect(res.productDecimal).toBe(4294967295n * 123456789n);
  });
});

describe('Non-Restoring Binary Division', () => {
  it('divides 4-bit exact and non-exact unsigned numbers', () => {
    const exact = runNonRestoringDivision('12', 'decimal', '3', 'decimal', 4, 'unsigned');
    expect(exact.ok).toBe(true);
    expect(exact.quotientDecimal).toBe(4n);
    expect(exact.remainderDecimal).toBe(0n);
    expect(exact.quotientBinary).toBe('0100');

    const withRestore = runNonRestoringDivision('9', 'decimal', '4', 'decimal', 4, 'unsigned');
    expect(withRestore.ok).toBe(true);
    expect(withRestore.quotientDecimal).toBe(2n);
    expect(withRestore.remainderDecimal).toBe(1n);
    expect(withRestore.steps.some((s) => s.phase === 'restore')).toBe(true);
  });

  it('supports binary inputs and dividend < divisor', () => {
    const binRes = runNonRestoringDivision('1101', 'binary', '0011', 'binary', 4, 'unsigned');
    expect(binRes.ok).toBe(true);
    expect(binRes.quotientDecimal).toBe(4n);
    expect(binRes.remainderDecimal).toBe(1n);

    const smallDiv = runNonRestoringDivision('5', 'decimal', '12', 'decimal', 8, 'unsigned');
    expect(smallDiv.ok).toBe(true);
    expect(smallDiv.quotientDecimal).toBe(0n);
    expect(smallDiv.remainderDecimal).toBe(5n);
  });

  it('rejects division by zero', () => {
    const err = runNonRestoringDivision('25', 'decimal', '0', 'decimal', 8, 'unsigned');
    expect(err.ok).toBe(false);
    expect(err.error).toMatch(/zero/i);
  });

  it('handles signed division and flags -128 / -1 overflow', () => {
    const negDiv = runNonRestoringDivision('-25', 'decimal', '4', 'decimal', 8, 'signed');
    expect(negDiv.ok).toBe(true);
    expect(negDiv.quotientDecimal).toBe(-6n);
    expect(negDiv.remainderDecimal).toBe(-1n);

    const overflow = runNonRestoringDivision('-128', 'decimal', '-1', 'decimal', 8, 'signed');
    expect(overflow.ok).toBe(true);
    expect(overflow.warning).toMatch(/overflow/i);
  });

  it('handles 64-bit division accurately', () => {
    const res = runNonRestoringDivision('1000000000000000000', 'decimal', '123456789', 'decimal', 64, 'unsigned');
    expect(res.ok).toBe(true);
    expect(res.quotientDecimal).toBe(1000000000000000000n / 123456789n);
    expect(res.remainderDecimal).toBe(1000000000000000000n % 123456789n);
  });
});

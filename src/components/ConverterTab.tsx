import { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, ArrowRightLeft } from 'lucide-react';
import { convertDecimalToBinary, groupBinaryBits } from '../core/integerMachine';
import { CopyButton } from './CopyButton';

interface ConverterTabProps {
  bits: number;
  onChangeBits: (bits: number) => void;
}

interface ConverterPreset {
  label: string;
  decimal: string;
  bits: number;
}

const CONVERTER_PRESETS: ConverterPreset[] = [
  { label: 'Normal (+13, 8-bit)', decimal: '13', bits: 8 },
  { label: 'Negative (-13, 8-bit)', decimal: '-13', bits: 8 },
  { label: 'Zero (0, 4-bit)', decimal: '0', bits: 4 },
  { label: '4-bit Signed Min (-8)', decimal: '-8', bits: 4 },
  { label: '8-bit Unsigned Max (255)', decimal: '255', bits: 8 },
  { label: 'Out-of-Bounds (+300, 8-bit)', decimal: '300', bits: 8 },
  { label: '64-bit Large (+)', decimal: '9223372036854775807', bits: 64 },
  { label: '64-bit Min (-)', decimal: '-9223372036854775808', bits: 64 },
  { label: '128-bit (>64 bits)', decimal: '340282366920938463463374607431768211455', bits: 128 },
];

/**
 * Tab 1: Decimal to Unsigned and Signed (Two's Complement) Binary Converter
 * Supports arbitrary bit widths (2 to 64+ bits) with explicit bounds checking.
 */
export function ConverterTab({ bits, onChangeBits }: ConverterTabProps) {
  const [decimalInput, setDecimalInput] = useState<string>('42');

  const result = useMemo(() => convertDecimalToBinary(decimalInput, bits), [decimalInput, bits]);

  const applyPreset = (preset: ConverterPreset) => {
    onChangeBits(preset.bits);
    setDecimalInput(preset.decimal);
  };

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <ArrowRightLeft size={18} color="#60a5fa" />
              Decimal to Unsigned &amp; Signed Binary Converter
            </h2>
            <p className="card-subtitle">
              Enter any decimal integer and choose a data size ({bits}-bit). Both unsigned and signed (two&apos;s
              complement) representations are computed with out-of-bounds validation.
            </p>
          </div>
        </div>

        <div className="field">
          <div className="field-header">
            <label htmlFor="converter-decimal-input">Decimal Integer Input</label>
            <span className="range-pill">Data Size: {bits} bits</span>
          </div>
          <input
            id="converter-decimal-input"
            type="text"
            className="input-box"
            value={decimalInput}
            onChange={(e) => setDecimalInput(e.target.value)}
            placeholder="e.g. 42, -13, 18446744073709551615"
            spellCheck={false}
          />
        </div>

        <div className="presets-row">
          <span className="presets-label">Test Cases:</span>
          {CONVERTER_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              className="preset-btn"
              onClick={() => applyPreset(preset)}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {!result.ok && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Input Error:</strong> {result.error}
          </div>
        </div>
      )}

      {result.ok && result.unsigned && result.signed && (
        <div className="grid-2">
          {/* Unsigned Binary Output */}
          <div className={`result-box ${result.unsigned.valid ? 'valid-state' : 'error-state'}`}>
            <div className="result-header">
              <div className="result-title">
                {result.unsigned.valid ? (
                  <CheckCircle2 size={17} color="#10b981" />
                ) : (
                  <AlertCircle size={17} color="#ef4444" />
                )}
                <span>Unsigned Binary ({bits}-bit)</span>
              </div>
              <span className="range-pill">
                [{result.unsigned.range.min.toString()}, {result.unsigned.range.max.toString()}]
              </span>
            </div>

            {result.unsigned.valid ? (
              <>
                <div className="mono-value-row">
                  <span className="mono-value" data-testid="unsigned-grouped">
                    {result.unsigned.groupedBinary}
                  </span>
                  <CopyButton text={result.unsigned.binary!} label="Binary" />
                </div>

                <div className="meta-row">
                  <span>
                    Raw: <code>{result.unsigned.binary}</code>
                  </span>
                  <span>
                    Hex: <code>{result.unsigned.hex}</code>
                  </span>
                </div>
              </>
            ) : (
              <div className="alert alert-error" style={{ marginBottom: 0, marginTop: '0.5rem' }}>
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{result.unsigned.error}</span>
              </div>
            )}
          </div>

          {/* Signed (Two's Complement) Binary Output */}
          <div className={`result-box ${result.signed.valid ? 'valid-state' : 'error-state'}`}>
            <div className="result-header">
              <div className="result-title">
                {result.signed.valid ? (
                  <CheckCircle2 size={17} color="#10b981" />
                ) : (
                  <AlertCircle size={17} color="#ef4444" />
                )}
                <span>Signed Binary — Two&apos;s Complement ({bits}-bit)</span>
              </div>
              <span className="range-pill">
                [{result.signed.range.min.toString()}, {result.signed.range.max.toString()}]
              </span>
            </div>

            {result.signed.valid ? (
              <>
                <div className="mono-value-row">
                  <span className="mono-value" data-testid="signed-grouped">
                    {result.signed.groupedBinary}
                  </span>
                  <CopyButton text={result.signed.binary!} label="Binary" />
                </div>

                <div className="meta-row">
                  <span>
                    Sign Bit (MSB): <code>{result.signed.signBit}</code> (
                    {result.signed.signBit === '1' ? 'Negative' : 'Non-negative'})
                  </span>
                  <span>
                    Hex: <code>{result.signed.hex}</code>
                  </span>
                </div>

                {result.signed.onesComplement && (
                  <div className="internal-preview" style={{ marginTop: '0.75rem' }}>
                    <div>
                      <strong>Two&apos;s Complement Derivation:</strong>
                    </div>
                    <div>1. |{result.decimalValue?.toString()}| = {groupBinaryBits(result.signed.magnitudeBinary!)}</div>
                    <div>2. 1&apos;s Complement (invert) = {groupBinaryBits(result.signed.onesComplement)}</div>
                    <div>3. + 1 (2&apos;s Complement) = {result.signed.groupedBinary}</div>
                  </div>
                )}
              </>
            ) : (
              <div className="alert alert-error" style={{ marginBottom: 0, marginTop: '0.5rem' }}>
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{result.signed.error}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

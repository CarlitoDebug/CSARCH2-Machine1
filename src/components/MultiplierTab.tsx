import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ChevronLeft, ChevronRight, Cpu, Info, ListOrdered } from 'lucide-react';
import {
  groupBinaryBits,
  parseOperand,
  runSequentialMultiplier,
  type InputFormat,
  type SignedMode,
} from '../core/integerMachine';
import { CopyButton } from './CopyButton';

interface MultiplierTabProps {
  bits: number;
  onChangeBits: (bits: number) => void;
}

interface MultiplierPreset {
  label: string;
  bits: number;
  signedMode: SignedMode;
  mRaw: string;
  mFmt: InputFormat;
  qRaw: string;
  qFmt: InputFormat;
}

const MULTIPLIER_PRESETS: MultiplierPreset[] = [
  { label: '4-bit Normal (11 × 13)', bits: 4, signedMode: 'unsigned', mRaw: '11', mFmt: 'decimal', qRaw: '13', qFmt: 'decimal' },
  { label: '4-bit Binary Input (1011 × 1101)', bits: 4, signedMode: 'unsigned', mRaw: '1011', mFmt: 'binary', qRaw: '1101', qFmt: 'binary' },
  { label: '4-bit Zero (9 × 0)', bits: 4, signedMode: 'unsigned', mRaw: '9', mFmt: 'decimal', qRaw: '0', qFmt: 'decimal' },
  { label: '8-bit Max (255 × 255)', bits: 8, signedMode: 'unsigned', mRaw: '255', mFmt: 'decimal', qRaw: '255', qFmt: 'decimal' },
  { label: '8-bit Signed (-13 × 9)', bits: 8, signedMode: 'signed', mRaw: '-13', mFmt: 'decimal', qRaw: '9', qFmt: 'decimal' },
  { label: '8-bit Signed (-12 × -7)', bits: 8, signedMode: 'signed', mRaw: '-12', mFmt: 'decimal', qRaw: '-7', qFmt: 'decimal' },
  { label: '64-bit Large', bits: 64, signedMode: 'unsigned', mRaw: '4294967295', mFmt: 'decimal', qRaw: '123456789', qFmt: 'decimal' },
];

/**
 * Tab 2: Sequential Circuit Binary Multiplier (Shift-and-Add)
 */
export function MultiplierTab({ bits, onChangeBits }: MultiplierTabProps) {
  const [signedMode, setSignedMode] = useState<SignedMode>('unsigned');
  const [mRaw, setMRaw] = useState<string>('11');
  const [mFormat, setMFormat] = useState<InputFormat>('decimal');
  const [qRaw, setQRaw] = useState<string>('13');
  const [qFormat, setQFormat] = useState<InputFormat>('decimal');
  const [showAllSteps, setShowAllSteps] = useState<boolean>(true);
  const [stepCursor, setStepCursor] = useState<number>(0);

  const mPreview = useMemo(() => parseOperand(mRaw, mFormat, bits, signedMode), [mRaw, mFormat, bits, signedMode]);
  const qPreview = useMemo(() => parseOperand(qRaw, qFormat, bits, signedMode), [qRaw, qFormat, bits, signedMode]);

  const result = useMemo(
    () => runSequentialMultiplier(mRaw, mFormat, qRaw, qFormat, bits, signedMode),
    [mRaw, mFormat, qRaw, qFormat, bits, signedMode]
  );

  useEffect(() => {
    setStepCursor(result.steps.length > 0 ? result.steps.length - 1 : 0);
  }, [result.steps.length, mRaw, mFormat, qRaw, qFormat, bits, signedMode]);

  const applyPreset = (p: MultiplierPreset) => {
    onChangeBits(p.bits);
    setSignedMode(p.signedMode);
    setMRaw(p.mRaw);
    setMFormat(p.mFmt);
    setQRaw(p.qRaw);
    setQFormat(p.qFmt);
  };

  const visibleSteps = showAllSteps ? result.steps : result.steps.slice(0, stepCursor + 1);

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <Cpu size={18} color="#60a5fa" />
              Sequential Circuit Binary Multiplier (Shift-and-Add)
            </h2>
            <p className="card-subtitle">
              Simulates hardware registers <code>C</code>, <code>A</code>, <code>Q</code>, and <code>M</code> over{' '}
              {bits} clock cycles to produce a {bits * 2}-bit product.
            </p>
          </div>
          <div className="segmented" role="group" aria-label="Multiplier Signedness">
            <button
              type="button"
              className={signedMode === 'unsigned' ? 'active' : ''}
              onClick={() => setSignedMode('unsigned')}
            >
              Unsigned
            </button>
            <button
              type="button"
              className={signedMode === 'signed' ? 'active' : ''}
              onClick={() => setSignedMode('signed')}
            >
              Signed (2&apos;s Comp)
            </button>
          </div>
        </div>

        <div className="grid-2">
          {/* Multiplicand M */}
          <div className="field">
            <div className="field-header">
              <label htmlFor="mult-m-input">Multiplicand (M)</label>
              <div className="segmented">
                <button
                  type="button"
                  className={mFormat === 'decimal' ? 'active' : ''}
                  onClick={() => setMFormat('decimal')}
                >
                  Decimal
                </button>
                <button
                  type="button"
                  className={mFormat === 'binary' ? 'active' : ''}
                  onClick={() => setMFormat('binary')}
                >
                  Binary
                </button>
              </div>
            </div>
            <input
              id="mult-m-input"
              type="text"
              className="input-box"
              value={mRaw}
              onChange={(e) => setMRaw(e.target.value)}
              placeholder={mFormat === 'decimal' ? 'e.g. 11' : 'e.g. 1011'}
              spellCheck={false}
            />
            {mPreview.ok && (
              <div className="internal-preview">
                Internal {bits}-bit Binary: <strong>{groupBinaryBits(mPreview.binary!)}</strong> (Decimal:{' '}
                <code>{mPreview.decimalValue?.toString()}</code>)
              </div>
            )}
          </div>

          {/* Multiplier Q */}
          <div className="field">
            <div className="field-header">
              <label htmlFor="mult-q-input">Multiplier (Q)</label>
              <div className="segmented">
                <button
                  type="button"
                  className={qFormat === 'decimal' ? 'active' : ''}
                  onClick={() => setQFormat('decimal')}
                >
                  Decimal
                </button>
                <button
                  type="button"
                  className={qFormat === 'binary' ? 'active' : ''}
                  onClick={() => setQFormat('binary')}
                >
                  Binary
                </button>
              </div>
            </div>
            <input
              id="mult-q-input"
              type="text"
              className="input-box"
              value={qRaw}
              onChange={(e) => setQRaw(e.target.value)}
              placeholder={qFormat === 'decimal' ? 'e.g. 13' : 'e.g. 1101'}
              spellCheck={false}
            />
            {qPreview.ok && (
              <div className="internal-preview">
                Internal {bits}-bit Binary: <strong>{groupBinaryBits(qPreview.binary!)}</strong> (Decimal:{' '}
                <code>{qPreview.decimalValue?.toString()}</code>)
              </div>
            )}
          </div>
        </div>

        <div className="presets-row">
          <span className="presets-label">Test Cases:</span>
          {MULTIPLIER_PRESETS.map((p) => (
            <button key={p.label} type="button" className="preset-btn" onClick={() => applyPreset(p)}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {!result.ok && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Error:</strong> {result.error}
          </div>
        </div>
      )}

      {result.ok && (
        <>
          {result.signNote && (
            <div className="alert alert-info">
              <Info size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{result.signNote}</span>
            </div>
          )}

          {/* Final Result KPIs */}
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-label">Final Product (Decimal)</div>
              <div className="kpi-val" data-testid="mult-decimal-result">
                {result.productDecimal?.toString()}
              </div>
              <div className="kpi-sub">
                {result.multiplicand?.decimalValue?.toString()} × {result.multiplier?.decimalValue?.toString()}
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">Final Product ({bits * 2}-bit Binary A‖Q)</div>
              <div className="kpi-val" data-testid="mult-binary-result">
                {result.productGrouped}
              </div>
              <div className="kpi-sub" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.4rem' }}>
                <span>Hex: {result.productHex}</span>
                <CopyButton text={result.productBinary!} label="Binary" />
              </div>
            </div>
          </div>

          {/* Step-by-Step Register Trace */}
          <div className="card">
            <div className="trace-controls">
              <div>
                <h3 className="card-title">
                  <ListOrdered size={17} color="#60a5fa" />
                  Step-by-Step Hardware Register Trace ({result.steps.length} rows)
                </h3>
                <p className="card-subtitle">
                  Each cycle inspects <code>Q₀</code>, conditionally adds <code>M</code> to <code>A</code>, and shifts{' '}
                  <code>(C, A, Q)</code> right by 1 bit.
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setShowAllSteps(false);
                    setStepCursor((c) => Math.max(0, c - 1));
                  }}
                  disabled={!showAllSteps && stepCursor <= 0}
                >
                  <ChevronLeft size={15} />
                  Prev
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setShowAllSteps(false);
                    setStepCursor((c) => Math.min(result.steps.length - 1, c + 1));
                  }}
                  disabled={!showAllSteps && stepCursor >= result.steps.length - 1}
                >
                  Next
                  <ChevronRight size={15} />
                </button>
                <button
                  type="button"
                  className={`btn ${showAllSteps ? 'btn-primary' : ''}`}
                  onClick={() => setShowAllSteps((v) => !v)}
                >
                  {showAllSteps ? 'Showing All' : 'Show All'}
                </button>
              </div>
            </div>

            <div className="table-wrap">
              <table className="trace-table">
                <thead>
                  <tr>
                    <th>Cycle</th>
                    <th>Operation</th>
                    <th>Q₀</th>
                    <th>C</th>
                    <th>A ({bits}-bit)</th>
                    <th>Q ({bits}-bit)</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleSteps.map((s, idx) => {
                    const isLastVisible = !showAllSteps && idx === visibleSteps.length - 1;
                    return (
                      <tr key={`${s.cycle}-${s.phase}-${idx}`} className={isLastVisible ? 'active-row' : ''}>
                        <td className="mono-cell">{s.cycle}</td>
                        <td>
                          <span className={`badge badge-${s.phase}`}>{s.phase.toUpperCase()}</span>
                        </td>
                        <td className="mono-cell">{s.q0 ?? '—'}</td>
                        <td className="mono-cell">{s.c}</td>
                        <td className="mono-cell">{groupBinaryBits(s.a)}</td>
                        <td className="mono-cell">{groupBinaryBits(s.q)}</td>
                        <td>{s.description}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

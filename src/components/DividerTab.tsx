import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, AlertTriangle, ChevronLeft, ChevronRight, Divide, Info, ListOrdered } from 'lucide-react';
import {
  groupBinaryBits,
  parseOperand,
  runNonRestoringDivision,
  type InputFormat,
  type SignedMode,
} from '../core/integerMachine';
import { CopyButton } from './CopyButton';

interface DividerTabProps {
  bits: number;
  onChangeBits: (bits: number) => void;
}

interface DividerPreset {
  label: string;
  bits: number;
  signedMode: SignedMode;
  qRaw: string;
  qFmt: InputFormat;
  mRaw: string;
  mFmt: InputFormat;
}

const DIVIDER_PRESETS: DividerPreset[] = [
  { label: '4-bit Exact (12 ÷ 3)', bits: 4, signedMode: 'unsigned', qRaw: '12', qFmt: 'decimal', mRaw: '3', mFmt: 'decimal' },
  { label: '4-bit With Restore (9 ÷ 4)', bits: 4, signedMode: 'unsigned', qRaw: '9', qFmt: 'decimal', mRaw: '4', mFmt: 'decimal' },
  { label: '4-bit Binary Input (1101 ÷ 0011)', bits: 4, signedMode: 'unsigned', qRaw: '1101', qFmt: 'binary', mRaw: '0011', mFmt: 'binary' },
  { label: '8-bit Dividend < Divisor (5 ÷ 12)', bits: 8, signedMode: 'unsigned', qRaw: '5', qFmt: 'decimal', mRaw: '12', mFmt: 'decimal' },
  { label: '8-bit Divide by Zero (25 ÷ 0)', bits: 8, signedMode: 'unsigned', qRaw: '25', qFmt: 'decimal', mRaw: '0', mFmt: 'decimal' },
  { label: '8-bit Signed (-25 ÷ 4)', bits: 8, signedMode: 'signed', qRaw: '-25', qFmt: 'decimal', mRaw: '4', mFmt: 'decimal' },
  { label: '64-bit Large', bits: 64, signedMode: 'unsigned', qRaw: '1000000000000000000', qFmt: 'decimal', mRaw: '123456789', mFmt: 'decimal' },
];

/**
 * Tab 3: Non-Restoring Binary Division
 */
export function DividerTab({ bits, onChangeBits }: DividerTabProps) {
  const [signedMode, setSignedMode] = useState<SignedMode>('unsigned');
  const [qRaw, setQRaw] = useState<string>('11');
  const [qFormat, setQFormat] = useState<InputFormat>('decimal');
  const [mRaw, setMRaw] = useState<string>('3');
  const [mFormat, setMFormat] = useState<InputFormat>('decimal');
  const [showAllSteps, setShowAllSteps] = useState<boolean>(true);
  const [stepCursor, setStepCursor] = useState<number>(0);

  const qPreview = useMemo(() => parseOperand(qRaw, qFormat, bits, signedMode), [qRaw, qFormat, bits, signedMode]);
  const mPreview = useMemo(() => parseOperand(mRaw, mFormat, bits, signedMode), [mRaw, mFormat, bits, signedMode]);

  const result = useMemo(
    () => runNonRestoringDivision(qRaw, qFormat, mRaw, mFormat, bits, signedMode),
    [qRaw, qFormat, mRaw, mFormat, bits, signedMode]
  );

  useEffect(() => {
    setStepCursor(result.steps.length > 0 ? result.steps.length - 1 : 0);
  }, [result.steps.length, qRaw, qFormat, mRaw, mFormat, bits, signedMode]);

  const applyPreset = (p: DividerPreset) => {
    onChangeBits(p.bits);
    setSignedMode(p.signedMode);
    setQRaw(p.qRaw);
    setQFormat(p.qFmt);
    setMRaw(p.mRaw);
    setMFormat(p.mFmt);
  };

  const visibleSteps = showAllSteps ? result.steps : result.steps.slice(0, stepCursor + 1);

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <Divide size={18} color="#60a5fa" />
              Non-Restoring Binary Division
            </h2>
            <p className="card-subtitle">
              Simulates <code>(n+1)</code>-bit accumulator <code>A</code>, <code>n</code>-bit dividend/quotient{' '}
              <code>Q</code>, and divisor <code>M</code> over {bits} cycles with final remainder restoration if{' '}
              <code>A &lt; 0</code>.
            </p>
          </div>
          <div className="segmented" role="group" aria-label="Divider Signedness">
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
          {/* Dividend Q */}
          <div className="field">
            <div className="field-header">
              <label htmlFor="div-q-input">Dividend (Q)</label>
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
              id="div-q-input"
              type="text"
              className="input-box"
              value={qRaw}
              onChange={(e) => setQRaw(e.target.value)}
              placeholder={qFormat === 'decimal' ? 'e.g. 11' : 'e.g. 1011'}
              spellCheck={false}
            />
            {qPreview.ok && (
              <div className="internal-preview">
                Internal {bits}-bit Binary: <strong>{groupBinaryBits(qPreview.binary!)}</strong> (Decimal:{' '}
                <code>{qPreview.decimalValue?.toString()}</code>)
              </div>
            )}
          </div>

          {/* Divisor M */}
          <div className="field">
            <div className="field-header">
              <label htmlFor="div-m-input">Divisor (M)</label>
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
              id="div-m-input"
              type="text"
              className="input-box"
              value={mRaw}
              onChange={(e) => setMRaw(e.target.value)}
              placeholder={mFormat === 'decimal' ? 'e.g. 3' : 'e.g. 0011'}
              spellCheck={false}
            />
            {mPreview.ok && (
              <div className="internal-preview">
                Internal {bits}-bit Binary: <strong>{groupBinaryBits(mPreview.binary!)}</strong> (Decimal:{' '}
                <code>{mPreview.decimalValue?.toString()}</code>)
              </div>
            )}
          </div>
        </div>

        <div className="presets-row">
          <span className="presets-label">Test Cases:</span>
          {DIVIDER_PRESETS.map((p) => (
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
          {result.warning && (
            <div className="alert alert-warning" role="alert">
              <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{result.warning}</span>
            </div>
          )}

          {result.signNote && (
            <div className="alert alert-info">
              <Info size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{result.signNote}</span>
            </div>
          )}

          {/* Final Result KPIs */}
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-label">Quotient (Q)</div>
              <div className="kpi-val" data-testid="div-quotient-decimal">
                {result.quotientDecimal?.toString()}
              </div>
              <div className="kpi-sub" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.3rem' }}>
                <span>{groupBinaryBits(result.quotientBinary!)}</span>
                <CopyButton text={result.quotientBinary!} label="Q" />
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">Remainder (A)</div>
              <div className="kpi-val" data-testid="div-remainder-decimal">
                {result.remainderDecimal?.toString()}
              </div>
              <div className="kpi-sub" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.3rem' }}>
                <span>{groupBinaryBits(result.remainderBinary!)}</span>
                <CopyButton text={result.remainderBinary!} label="R" />
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">Verification</div>
              <div className="kpi-val" style={{ fontSize: '0.92rem' }}>
                {result.dividend?.decimalValue?.toString()} = ({result.divisor?.decimalValue?.toString()} ×{' '}
                {result.quotientDecimal?.toString()}) + {result.remainderDecimal?.toString()}
              </div>
              <div className="kpi-sub">Dividend = (Divisor × Quotient) + Remainder</div>
            </div>
          </div>

          {/* Step-by-Step Register Trace */}
          <div className="card">
            <div className="trace-controls">
              <div>
                <h3 className="card-title">
                  <ListOrdered size={17} color="#60a5fa" />
                  Step-by-Step Non-Restoring Trace ({result.steps.length} rows)
                </h3>
                <p className="card-subtitle">
                  Register <code>A</code> uses <code>{bits + 1}</code> bits (MSB is sign bit) and <code>Q</code> uses{' '}
                  <code>{bits}</code> bits.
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
                    <th>A After Shift ({bits + 1}-bit)</th>
                    <th>A After ± M ({bits + 1}-bit)</th>
                    <th>Q ({bits}-bit)</th>
                    <th>Q₀ Set</th>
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
                        <td className="mono-cell">{groupBinaryBits(s.aBeforeOp)}</td>
                        <td className="mono-cell">{groupBinaryBits(s.a)}</td>
                        <td className="mono-cell">{groupBinaryBits(s.q)}</td>
                        <td className="mono-cell">{s.q0Set ?? '—'}</td>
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

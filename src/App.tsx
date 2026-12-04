import { useState } from 'react';
import { ArrowRightLeft, Binary, Cpu, Divide } from 'lucide-react';
import { ConverterTab } from './components/ConverterTab';
import { DividerTab } from './components/DividerTab';
import { MultiplierTab } from './components/MultiplierTab';
import { validateBitWidth } from './core/integerMachine';

type TabId = 'converter' | 'multiplier' | 'divider';

const BIT_PRESETS = [2, 4, 8, 16, 32, 64, 128];

/**
 * Main Application Shell for CSARCH2 Machine 1: Integer Machine
 */
export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('converter');
  const [bits, setBits] = useState<number>(8);
  const [customBitInput, setCustomBitInput] = useState<string>('8');

  const handleSetBits = (newBits: number) => {
    setBits(newBits);
    setCustomBitInput(String(newBits));
  };

  const handleCustomBitChange = (raw: string) => {
    setCustomBitInput(raw);
    const parsed = Number(raw);
    if (validateBitWidth(parsed).valid) {
      setBits(parsed);
    }
  };

  const bitCheck = validateBitWidth(Number(customBitInput));

  return (
    <div className="app-shell">
      {/* Header */}
      <header className="app-header">
        <div className="container header-inner">
          <div className="brand">
            <div className="brand-icon">
              <Binary size={24} />
            </div>
            <div>
              <h1>CSARCH2 Machine 1 — Integer Machine</h1>
              <p>Decimal-to-Binary Conversion • Sequential Circuit Multiplier • Non-Restoring Division</p>
            </div>
          </div>

          <div className="bitwidth-control" aria-label="Data Size Selector">
            <span className="bitwidth-label">Data Size (bits):</span>
            {BIT_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                className={`preset-pill ${bits === preset ? 'active' : ''}`}
                onClick={() => handleSetBits(preset)}
              >
                {preset}
              </button>
            ))}
            <div className="bitwidth-custom">
              <input
                type="number"
                min={2}
                max={256}
                value={customBitInput}
                onChange={(e) => handleCustomBitChange(e.target.value)}
                aria-label="Custom bit width"
              />
              <span>bits</span>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav className="tabs-bar" aria-label="Machine Modules">
        <div className="container tabs-list">
          <button
            type="button"
            className={`tab-btn ${activeTab === 'converter' ? 'active' : ''}`}
            onClick={() => setActiveTab('converter')}
          >
            <ArrowRightLeft size={16} />
            1. Decimal to Binary Converter
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'multiplier' ? 'active' : ''}`}
            onClick={() => setActiveTab('multiplier')}
          >
            <Cpu size={16} />
            2. Sequential Circuit Multiplier
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'divider' ? 'active' : ''}`}
            onClick={() => setActiveTab('divider')}
          >
            <Divide size={16} />
            3. Non-Restoring Division
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="main-content">
        <div className="container">
          {!bitCheck.valid && (
            <div className="alert alert-warning" role="alert">
              <span>
                <strong>Invalid Custom Bit Width:</strong> {bitCheck.error} (Currently using {bits}-bit).
              </span>
            </div>
          )}

          {activeTab === 'converter' && <ConverterTab bits={bits} onChangeBits={handleSetBits} />}
          {activeTab === 'multiplier' && <MultiplierTab bits={bits} onChangeBits={handleSetBits} />}
          {activeTab === 'divider' && <DividerTab bits={bits} onChangeBits={handleSetBits} />}
        </div>
      </main>

      <footer className="app-footer">
        <div className="container">
          CSARCH2 Machine 1: Integer Machine • Built with React, TypeScript &amp; Arbitrary-Precision BigInt (2-bit to
          64-bit &amp; beyond)
        </div>
      </footer>
    </div>
  );
}

export default App;

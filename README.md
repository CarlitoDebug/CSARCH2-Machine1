# CSARCH2 Machine 1: Integer Machine

A web-based **Integer Arithmetic and Conversion Simulator** built for **CSARCH2 (Computer Architecture 2)** using **React, TypeScript, Vite**, and arbitrary-precision **`BigInt`** arithmetic (supporting **2-bit to 64-bit and beyond**).

- **Live Deployment**: [https://carlitodebug.github.io/CSARCH2-Machine1/](https://carlitodebug.github.io/CSARCH2-Machine1/) *(auto-deployed via GitHub Actions on push to `main`)*
- **Video Walkthrough (YouTube)**: `TODO: Add your 5–8 minute YouTube walkthrough link here`
- **Analysis Write-Up**: [ANALYSIS.md](./ANALYSIS.md)
- **Test Case Screenshots**: [docs/screenshots/](./docs/screenshots/)

---

## Features

1. **Decimal to Unsigned & Signed Binary Converter**
   - Accepts arbitrary-precision decimal integers and configurable data sizes (`2` to `256` bits, including presets for `2`, `4`, `8`, `16`, `32`, `64`, `128` bits).
   - Outputs both **Unsigned Binary** and **Signed (Two's Complement) Binary**, plus Hexadecimal and 4-bit grouped binary.
   - Includes explicit **out-of-bounds error checking** for both unsigned ($[0, 2^n-1]$) and signed ($[-2^{n-1}, 2^{n-1}-1]$) ranges, plus step-by-step Two's Complement derivation for negative numbers.

2. **Sequential Circuit Binary Multiplier (Shift-and-Add)**
   - Accepts operands in **Decimal** (internally converted to $n$-bit binary and displayed) or **Binary** format.
   - Supports both **Unsigned** and **Signed (Two's Complement)** modes.
   - Displays the complete **cycle-by-cycle hardware register trace** (`C`, `A`, `Q`, `M`, `Q₀`) with interactive `Prev` / `Next` / `Show All` controls and the final $2n$-bit product.

3. **Non-Restoring Binary Division**
   - Accepts operands in **Decimal** or **Binary** format across any bit width (`2` to `256` bits).
   - Supports both **Unsigned** and **Signed (Two's Complement)** modes.
   - Displays the **step-by-step trace** of $(n+1)$-bit `A` and $n$-bit `Q`, including `A ← A − M` / `A ← A + M`, `Q₀` assignment, and the **final remainder restoration step** (`A < 0 → A ← A + M`).
   - Validates **division by zero**, out-of-bounds operands, and signed quotient overflow (`-2^(n-1) ÷ -1`).

---

## Running Locally

```bash
npm install
npm run dev
```

### Running Automated Tests & Production Build

```bash
npm test
npm run build
```

---

## Project Structure

```text
CSARCH2-Machine1/
├── .github/workflows/deploy.yml   # GitHub Pages CI/CD deployment
├── docs/screenshots/              # Captured UI screenshots of test cases
├── src/
│   ├── core/
│   │   ├── integerMachine.ts      # BigInt conversion, multiplier, and division engine
│   │   └── integerMachine.test.ts # Vitest unit tests (normal, edge, 64-bit+, errors)
│   ├── components/
│   │   ├── ConverterTab.tsx       # Decimal -> Unsigned/Signed Binary GUI
│   │   ├── MultiplierTab.tsx      # Sequential Circuit Multiplier GUI
│   │   ├── DividerTab.tsx         # Non-Restoring Division GUI
│   │   └── CopyButton.tsx         # Clipboard helper
│   ├── App.tsx                    # Main shell & global bit-width selector
│   └── index.css                  # Styling
├── ANALYSIS.md                    # Algorithm & test case analysis write-up
└── README.md
```

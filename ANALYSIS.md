# CSARCH2 Machine 1: Integer Machine — Analysis Write-Up

## 1. Overview
This project implements **Machine 1: Integer Machine** for **CSARCH2 (Computer Architecture 2)** as a client-side web application using **React, TypeScript, and Vite**. All integer arithmetic and bit-level register operations are powered by JavaScript's arbitrary-precision `BigInt` engine, enabling exact simulation from **2 bits up to 64 bits and beyond** (up to 256 bits in the UI) without IEEE-754 floating-point precision loss.

---

## 2. Implemented Processes & Algorithms

### 2.1 Decimal to Unsigned and Signed Binary Conversion
- **Inputs**:
  - Arbitrary-precision decimal integer string (validated against `^[+-]?\d+$`).
  - Data size $n$ bits ($n \ge 2$).
- **Bounds Checking**:
  - **Unsigned Range**: $[0,\; 2^n - 1]$
  - **Signed (Two's Complement) Range**: $[-2^{n-1},\; 2^{n-1} - 1]$
  - Values outside either range produce an explicit out-of-bounds error message for that representation while still displaying the other representation if valid (e.g., `-13` in 8-bit is invalid for unsigned, valid as `11110011` for signed).
- **Negative Number Encoding (Two's Complement)**:
  - Computed via modular arithmetic $(2^n + x) \bmod 2^n$, and additionally broken down in the UI into **Magnitude → 1's Complement (bit inversion) → +1 = 2's Complement**.

---

### 2.2 Sequential Circuit Binary Multiplier (Shift-and-Add)
Simulates the classic $n$-bit sequential hardware multiplier using registers:
- **`C`** (1-bit carry flip-flop, initialized to `0`)
- **`A`** ($n$-bit accumulator, initialized to `0`)
- **`Q`** ($n$-bit multiplier)
- **`M`** ($n$-bit multiplicand)

**Algorithm per Clock Cycle ($1 \dots n$):**
1. Inspect $Q_0$ (LSB of `Q`):
   - If $Q_0 = 1$: `C, A ← A + M`
   - If $Q_0 = 0$: No addition (`C ← 0`, `A` unchanged)
2. Perform a **1-bit Logical Right Shift** across `(C, A, Q)` (`C → A[n-1]`, `A[0] → Q[n-1]`, `C ← 0`).
3. After $n$ cycles, the $2n$-bit product is stored in `A || Q`.

**Signed Mode Support:**
- Operands are converted to $n$-bit magnitudes (note that $|-2^{n-1}| = 2^{n-1}$ fits in $n$ unsigned bits), multiplied by the sequential circuit, and negated via $2n$-bit Two's Complement if the operand signs differ.

---

### 2.3 Non-Restoring Binary Division
Simulates $n$-bit non-restoring division using registers:
- **`A`** ($(n+1)$-bit accumulator, initialized to `0`; MSB is the sign bit)
- **`Q`** ($n$-bit dividend, which becomes the quotient)
- **`M`** ($(n+1)$-bit divisor)

**Algorithm per Clock Cycle ($1 \dots n$):**
1. Check sign of `A`:
   - If $A \ge 0$ (MSB = `0`): Shift Left `(A, Q)` by 1 bit, then `A ← A − M`.
   - If $A < 0$ (MSB = `1`): Shift Left `(A, Q)` by 1 bit, then `A ← A + M`.
2. Check new sign of `A`:
   - If $A \ge 0$: Set $Q_0 \leftarrow 1$.
   - If $A < 0$: Set $Q_0 \leftarrow 0$.
3. **Final Restoration Step**: After $n$ cycles, if $A < 0$, perform `A ← A + M` so the remainder is non-negative.

**Error & Edge Case Handling:**
- **Division by Zero**: Immediately blocked with a clear error message.
- **Dividend < Divisor**: Correctly produces `Q = 0` and `R = Dividend` (demonstrating the final restoration step).
- **Signed Overflow**: Flags $-2^{n-1} \div (-1)$ in $n$-bit signed mode since $+2^{n-1}$ exceeds $[-2^{n-1}, 2^{n-1}-1]$.

---

## 3. Verification & Test Cases

All 14 automated unit tests in `src/core/integerMachine.test.ts` pass (`npm test`), covering:

| Category | Test Case | Bit Width | Expected Outcome |
| :--- | :--- | :---: | :--- |
| **Converter (Normal)** | `42` | 8-bit | Unsigned `0010 1010`, Signed `0010 1010` |
| **Converter (Negative)** | `-13` | 8-bit | Unsigned: Out-of-bounds error; Signed: `1111 0011` |
| **Converter (2-bit Boundary)** | `-2` and `3` | 2-bit | `-2`: Signed `10`, Unsigned OOB; `3`: Unsigned `11`, Signed OOB |
| **Converter (64-bit & 128-bit)** | `9223372036854775807`, `2^128 - 1` | 64 / 128 | Exact `BigInt` binary & hex output |
| **Multiplier (Normal)** | `11 × 13` (Decimal & Binary `1011 × 1101`) | 4-bit | `143` (`1000 1111`, 9 trace rows) |
| **Multiplier (Zero & Max)** | `255 × 0`, `255 × 255` | 8-bit | `0`, `65025` (`1111 1110 0000 0001`) |
| **Multiplier (Signed)** | `-13 × 9`, `-12 × -7`, `-128 × -128` | 8-bit | `-117`, `84`, `16384` |
| **Multiplier (64-bit)** | `4294967295 × 123456789` | 64-bit | `530242870838477405` |
| **Divider (Exact)** | `12 ÷ 3` | 4-bit | `Q = 4 (0100)`, `R = 0 (0000)` |
| **Divider (With Restore)** | `9 ÷ 4` | 4-bit | `Q = 2 (0010)`, `R = 1 (0001)` with final `A ← A + M` restore |
| **Divider (Q < M)** | `5 ÷ 12` | 8-bit | `Q = 0`, `R = 5` |
| **Divider (Div by Zero)** | `25 ÷ 0` | 8-bit | Error: Division by zero is undefined |
| **Divider (Signed & Overflow)** | `-25 ÷ 4`, `-128 ÷ -1` | 8-bit | `Q = -6, R = -1`; `-128 ÷ -1` flags signed overflow warning |
| **Divider (64-bit)** | `10^18 ÷ 123456789` | 64-bit | `Q = 8100000073`, `R = 900000003` |

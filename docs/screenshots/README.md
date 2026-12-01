# Test Case Screenshots Checklist

Capture screenshots of each test case in the web application (`http://localhost:5173/` or the live GitHub Pages deployment) and save them in this directory:

## 1. Decimal to Unsigned & Signed Binary Converter
- `01-converter-8bit-normal.png` — `13` (8-bit): Unsigned `0000 1101`, Signed `0000 1101`
- `02-converter-8bit-negative.png` — `-13` (8-bit): Unsigned out-of-bounds error, Signed `1111 0011` with 2's complement steps
- `03-converter-8bit-oob.png` — `300` (8-bit): Both Unsigned and Signed out-of-bounds errors
- `04-converter-2bit-boundary.png` — `-2` and `3` (2-bit)
- `05-converter-64bit-large.png` — `9223372036854775807` (64-bit) & `128-bit` preset

## 2. Sequential Circuit Binary Multiplier
- `06-multiplier-4bit-normal.png` — `11 × 13` (4-bit Decimal): Product `143` (`1000 1111`), 9-row trace
- `07-multiplier-4bit-binary.png` — `1011 × 1101` (4-bit Binary input)
- `08-multiplier-8bit-signed.png` — `-13 × 9` (8-bit Signed): Product `-117`
- `09-multiplier-64bit-large.png` — `4294967295 × 123456789` (64-bit)

## 3. Non-Restoring Binary Division
- `10-divider-4bit-exact.png` — `12 ÷ 3` (4-bit): `Q = 4`, `R = 0`
- `11-divider-4bit-restore.png` — `9 ÷ 4` (4-bit): `Q = 2`, `R = 1` with final `RESTORE` step
- `12-divider-8bit-div-zero.png` — `25 ÷ 0` (8-bit): Division by zero error
- `13-divider-8bit-signed.png` — `-25 ÷ 4` (8-bit Signed): `Q = -6`, `R = -1`
- `14-divider-64bit-large.png` — `1000000000000000000 ÷ 123456789` (64-bit)

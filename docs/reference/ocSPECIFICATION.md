# Retirement Planning: Bucket Strategy Simulation

## Overview

A financial simulation that models a two-bucket retirement portfolio strategy across 30-year horizons. Uses historical market return data (1970–2025) to simulate annual performance, dynamic withdrawal rates, and spending guardrails. Two analysis modes: Monte Carlo simulation (random sampling of returns) and historical-sequence backtesting.

---

## Constants

| Name | Value | Description |
|---|---|---|
| `INITIAL_LOW_RAIL_RATE` | 0.045 (4.5%) | Initial lower spending guardrail as fraction of total savings |
| `HIGH_RAIL_MULTIPLIER` | 1.4 | Upper guardrail = lowRail × this |
| `SAFE_NEGG_MULTIPLIER` | 4 | Safe bucket seeded with lowRail × this (~4 years expenses) |
| `FIXED_INCOME_GROWTH_RATE` | 0.02 (2% p.a.) | Annual growth rate of the safe bucket |
| `LOW_WITHDRAWAL_RATE` | 0.01 (1%) | Minimum withdrawal rate in negative-return years |
| `WITHDRAWAL_RATE_BUMP` | 0.03 (3%) | Extra withdrawal rate when favorable conditions |
| `SPEND_RATE` | 0.20 (20%) | Fraction of safe bucket spent each year |
| `STOCK_PERCENTAGE_FACTOR` | 0.80 (80%) | Stock allocation within the growth bucket |
| `INFLATION_RATE` | 1.02 (2% p.a.) | Annual multiplicative inflation adjustment to guardrails |

## Historical Return Data

56 annual returns (decimal, not percentage) from the Vanguard model-portfolio dataset (1970–2025). These represent the returns of an ~80/20 stock/bond allocation.

```
aoa_returns_pct = [
  -0.0105,  0.18,    0.20,   -0.1252, -0.2061,  0.3234,  0.1629,  0.0105,  0.1274,  0.1219,   # 1970–1979
   0.2393, -0.015,   0.1879,  0.2087,  0.0869,  0.3752,  0.3019,  0.0919,  0.1861,  0.2357,   # 1980–1989
  -0.078,   0.2288,  0.0269,  0.1646,  0.0102,  0.2839,  0.1435,  0.2035,  0.2359,  0.1820,   # 1990–1999
  -0.0507, -0.1089, -0.1339,  0.2737,  0.1315,  0.0691,  0.1669,  0.0796, -0.28,    0.2579,   # 2000–2009
   0.1674, -0.0174,  0.1503,  0.2242,  0.0601, -0.0108,  0.0777,  0.2004, -0.0787,  0.2260,   # 2010–2019
   0.1281,  0.1541, -0.1623,  0.1827,  0.1355,  0.1962                                          # 2020–2025
]
```

---

## State Variables (FinancialSimulator)

| Variable | Type | Description |
|---|---|---|
| `rates` | list[float] | Reference to the historical dataset |
| `wRate` | float | Base annual withdrawal rate (default 0.06) |
| `negg` | float | Growth bucket value (long-term, stocks/bonds) |
| `safeNegg` | float | Safe bucket value (short-term, cash/fixed-income) |
| `spend` | float | Annual spending amount for the current year |
| `lowRail` | float | Lower spending guardrail (floor) |
| `highRail` | float | Upper spending guardrail (ceiling) |
| `pastRates` | list[float] | History of every market return rate encountered so far |
| `averageRate` | float | Running arithmetic mean of `pastRates` |
| `runs` | int | Year counter (number of years simulated so far) |
| `rate` | float | Current year's market return rate |
| `debug` | bool | If true, print verbose state information |

---

## Initialization

### Constructor / `initialize(savings, lowSpend, highSpend)`

Parameters:
- `savings` (default 1,000,000): Total initial portfolio value
- `lowSpend` (default 0): If > 0, overrides the automatic low-rail calculation
- `highSpend` (default 0): If > 0, overrides the automatic high-rail calculation

Procedure:

1. Reset state: `pastRates` ← [], `runs` ← 0, `averageRate` ← 0.0, `spend` ← 0.0
2. Let `total` ← `savings`
3. **Guardrails:**
   - If `lowSpend > 0`: `lowRail` ← `lowSpend`
   - Else: `lowRail` ← `total` × `INITIAL_LOW_RAIL_RATE` (0.045)
   - If `highSpend > 0`: `highRail` ← `highSpend`
   - Else: `highRail` ← `lowRail` × `HIGH_RAIL_MULTIPLIER` (1.4)
4. **Bucket split:**
   - `safeNegg` ← `lowRail` × `SAFE_NEGG_MULTIPLIER` (4)
   - `negg` ← `total` − `safeNegg`
5. **First rate:** `rate` ← random element from `rates` (uniform random)

---

## Core Simulation Loop: `yearly()`

This is called once per simulated year.

### Step 1 — Portfolio Growth

```
negg     ← negg     + negg     × rate
safeNegg ← safeNegg + safeNegg × FIXED_INCOME_GROWTH_RATE (0.02)
```

### Step 2 — Withdrawal Rate Calculation

```
if rate < wRate:
    if rate >= 0:
        wr ← (rate × 2 + wRate) / 3      # blended rate
    else:
        wr ← LOW_WITHDRAWAL_RATE (0.01)  # minimum rate
else:
    wr ← wRate
```

### Step 3 — Base Withdrawal Amount

```
withdrawal ← negg × wr
```

### Step 4 — Guardrail Adjustments (clamp/lift the withdrawal)

Apply in order:

**Rule A — Spending cap:** If `withdrawal + safeNegg > (lowRail × 2 + highRail × 3)`:
```
withdrawal ← (lowRail × 2 + highRail × 3) − safeNegg
```

**Rule B — Rate bump:** Else if `wr == wRate` AND `withdrawal + safeNegg < lowRail × 4` AND the running 2-year average rate (last two elements of `pastRates`) exceeds 10%:
```
withdrawal ← negg × (wr + WITHDRAWAL_RATE_BUMP)   # wr + 0.03
```
Condition details: `len(pastRates) > 1` AND `(pastRates[-1] + rate) / 2 > 0.1`

**Rule C — Spending floor:** Else if `withdrawal + safeNegg < lowRail × 2` AND `negg > 2 × lowRail`:
```
withdrawal ← (lowRail × 2) − safeNegg
```

### Step 5 — Rebalance (transfer withdrawal to safe bucket)

```
negg     ← negg     − withdrawal
safeNegg ← safeNegg + withdrawal
```

### Step 6 — Spend from Safe Bucket

```
spend ← safeNegg × SPEND_RATE (0.20)
if spend > highRail:    spend ← highRail
else if spend < lowRail AND safeNegg > lowRail:    spend ← lowRail
```

```
safeNegg ← safeNegg − spend
```

### Step 7 — Bookkeeping & Next-Year Setup

```
pastRates.append(rate)
averageRate ← arithmetic mean of pastRates
runs ← runs + 1

rate     ← random element from rates        # pick next year's rate
highRail ← highRail × INFLATION_RATE (1.02)
lowRail  ← lowRail  × INFLATION_RATE (1.02)
```

---

## Status Output

`status()` prints:
- Last rate, average rate (4 decimal places)
- Long-term bucket, short-term bucket, total portfolio
- Spend amount, spend as percentage of portfolio
- Low rail, high rail, stock percentage (= (negg × 0.80) / (negg + safeNegg), 4 decimal places)
- Year counter (only if `debug` is true)

---

## Entry Points / Simulations

### Quick Sanity Check (Cell 2)

```
Initialize FinancialSimulator(savings=1,800,000, debug=true)
Print status
```

### Single-Year Manual Rate Test (Cell 3)

```
Set rate ← 0.15
Call yearly()
Print guardrails and spend
Print status
```

### Monte Carlo Simulation (Cell 4) — 1,000 runs

```
fail ← 0
Repeat 1,000 times:
    Initialize FinancialSimulator()          # defaults: $1M, 6% wRate
    Repeat 30 times (years i = 0..29):
        If i == 5:
            highRail ← highRail − 10,000
            lowRail  ← lowRail  − 5,000
        If i == 10:
            highRail ← highRail − 40,000
            lowRail  ← lowRail  − 40,000
        Call yearly()
    If (negg + safeNegg) < 500,000:
        fail ← fail + 1
        Print status of failing simulation
Print "Failures: {fail}"
```

Failure definition: portfolio total < $500K after 30 simulated years.

No random seed is set — results are non-deterministic.

### Historical-Sequence Backtest (Cell 5) — 34 overlapping periods

```
fail ← 0
For j ← 0 to 33 (representing start years 1970–2003):
    Initialize FinancialSimulator(savings=1,000,000)
    debug ← false
    Repeat 30 times (years i = 0..29):
        index ← j + i
        If index < len(aoa_returns_pct):
            rate ← aoa_returns_pct[index]     # historical actual return
        Else:
            rate ← averageRate                 # out of data; use running avg
        If i == 5:
            highRail ← highRail − 10,000
            lowRail  ← lowRail  − 10,000
        If i == 10:
            highRail ← highRail − 40,000
            lowRail  ← lowRail  − 40,000
        Call yearly()
    If (negg + safeNegg) < 500,000:
        fail ← fail + 1
    Print status for each 30-year period
Print "Failures: {fail}"
```

Each simulation runs the actual historical returns in sequence starting from year `j` (1970 + j). For the 1970-start simulation year 0 = 1970 return, year 1 = 1971, etc. When the sequence exceeds the dataset length (index ≥ 56), fall back to the running average rate.

---

## Dependencies (for reference)

- Standard library: `random` (random choice from list), `statistics` (arithmetic mean)
- No external numeric libraries required — all arithmetic is basic float operations

## Notes

- No random seed is fixed; each run produces different results.
- All numeric values are decimal floats (not percentages).
- The simulation is entirely CPU-local with no I/O beyond printing to stdout.
- There is no input validation or error handling.

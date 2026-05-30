# Retirement Simulation Specification: Bucket Strategy with Guardrails

## 1. Overview
This simulation models a "bucket" investment strategy for retirement. It separates a nest egg into two components:
- **Long-term Bucket (`negg`)**: Higher risk/return (e.g., stocks/bonds).
- **Short-term Bucket (`safeNegg`)**: Lower risk/return, liquid (e.g., cash, CDs, short-term bonds).

The goal is to simulate yearly withdrawals from the long-term bucket into the short-term bucket, and then spending from the short-term bucket, while applying "guardrails" to adjust spending and withdrawals based on market performance.

---

## 2. Global Parameters & Constants

### 2.1 Fixed Rates
| Parameter | Value | Description |
| :--- | :--- | :--- |
| `FIXED_INCOME_GROWTH_RATE` | 0.02 (2%) | Annual growth rate for the Short-term Bucket. |
| `INFLATION_RATE` | 1.02 (2%) | Annual multiplier for guardrails (spending targets). |
| `SPEND_RATE` | 0.20 (20%) | Percentage of the Short-term Bucket intended for spending each year. |
| `INITIAL_LOW_RAIL_RATE` | 0.045 (4.5%) | Default percentage of initial savings used to set the `lowRail` spending target. |
| `HIGH_RAIL_MULTIPLIER` | 1.4 | Multiplier applied to `lowRail` to determine the `highRail` spending target. |
| `SAFE_NEGG_MULTIPLIER` | 4 | Multiplier applied to `lowRail` to determine the initial Short-term Bucket size. |
| `LOW_WITHDRAWAL_RATE` | 0.01 (1%) | Minimum withdrawal rate from the long-term bucket during market downturns. |
| `WITHDRAWAL_RATE_BUMP` | 0.03 (3%) | Additional withdrawal percentage applied during high-performance periods. |

### 2.2 Historical Market Returns (`aoa_returns_pct`)
A sequence of historical annual returns used for the simulation.
```
1970-1979: -0.0105, 0.18, 0.20, -0.1252, -0.2061, 0.3234, 0.1629, 0.0105, 0.1274, 0.1219
1980-1989: 0.2393, -0.015, 0.1879, 0.2087, 0.0869, 0.3752, 0.3019, 0.0919, 0.1861, 0.2357
1990-1999: -0.078, 0.2288, 0.0269, 0.1646, 0.0102, 0.2839, 0.1435, 0.2035, 0.2359, 0.1820
2000-2009: -0.0507, -0.1089, -0.1339, 0.2737, 0.1315, 0.0691, 0.1669, 0.0796, -0.28, 0.2579
2010-2019: 0.1674, -0.0174, 0.1503, 0.2242, 0.0601, -0.0108, 0.0777, 0.2004, -0.0787, 0.2260
2020-2025: 0.1281, 0.1541, -0.1623, 0.1827, 0.1355, 0.1962
```

---

## 3. Initialization

**Inputs:**
- `initialSavings` (default: 1,000,000)
- `targetWithdrawalRate` (`wRate`, default: 0.06)
- `initialLowSpend` (optional)
- `initialHighSpend` (optional)

**Step 1: Set Guardrails**
- If `initialLowSpend` is provided: `lowRail = initialLowSpend`
- Else: `lowRail = initialSavings * INITIAL_LOW_RAIL_RATE`
- If `initialHighSpend` is provided: `highRail = initialHighSpend`
- Else: `highRail = lowRail * HIGH_RAIL_MULTIPLIER`

**Step 2: Initialize Buckets**
- `safeNegg = lowRail * SAFE_NEGG_MULTIPLIER`
- `negg = initialSavings - safeNegg`

**Step 3: State Tracking**
- `pastRates = []` (list of rates encountered)
- `yearCount = 0`

---

## 4. Yearly Simulation Logic

Each "year" in the simulation follows these steps in order:

### 4.1 Bucket Growth
1. Select a return `rate` for the current year (either randomly from `aoa_returns_pct` or sequentially).
2. `negg = negg * (1 + rate)`
3. `safeNegg = safeNegg * (1 + FIXED_INCOME_GROWTH_RATE)`

### 4.2 Determine Base Withdrawal Rate (`wr`)
This logic determines the percentage of the Long-term Bucket (`negg`) to move to the Short-term Bucket (`safeNegg`).
- **If `rate` >= `targetWithdrawalRate`**:
    - `wr = targetWithdrawalRate`
- **Else if `rate` >= 0**:
    - `wr = (rate * 2 + targetWithdrawalRate) / 3` (a smoothed reduction)
- **Else (if `rate` < 0)**:
    - `wr = LOW_WITHDRAWAL_RATE`

### 4.3 Apply Guardrails to Withdrawal
Calculate initial `withdrawal = negg * wr`. Then adjust based on the following rules:

1. **Upper Guardrail (Ceiling)**:
   If `(withdrawal + safeNegg) > (lowRail * 2 + highRail * 3)`:
   - `withdrawal = (lowRail * 2 + highRail * 3) - safeNegg`

2. **Performance Bump (Opportunistic)**:
   If `wr == targetWithdrawalRate` AND `(withdrawal + safeNegg) < (lowRail * 4)` AND average of last two rates > 0.10:
   - `wr = targetWithdrawalRate + WITHDRAWAL_RATE_BUMP`
   - `withdrawal = negg * wr`

3. **Lower Guardrail (Floor)**:
   If `(withdrawal + safeNegg) < (lowRail * 2)` AND `negg > (2 * lowRail)`:
   - `withdrawal = (lowRail * 2) - safeNegg`

*Note: Withdrawal cannot be negative in the Floor rule.*

### 4.4 Execute Transfer
1. `negg = negg - withdrawal`
2. `safeNegg = safeNegg + withdrawal`

### 4.5 Spending
Determine the actual amount spent from the Short-term Bucket.
1. `targetSpend = safeNegg * SPEND_RATE`
2. **Clamp `targetSpend`**:
   - If `targetSpend > highRail`: `spend = highRail`
   - Else if `targetSpend < lowRail` AND `safeNegg > lowRail`: `spend = lowRail`
   - Else: `spend = targetSpend`
3. `safeNegg = safeNegg - spend`

### 4.6 Year-End Maintenance
1. Append `rate` to `pastRates`.
2. `yearCount = yearCount + 1`
3. Update Guardrails for Inflation:
   - `lowRail = lowRail * INFLATION_RATE`
   - `highRail = highRail * INFLATION_RATE`

---

## 5. Output / Reporting
At any point, the state of the simulation is defined by:
- `Long-term Bucket (negg)`
- `Short-term Bucket (safeNegg)`
- `Total Wealth = negg + safeNegg`
- `Current Spend`
- `Current Guardrails (lowRail, highRail)`
- `Average Return Rate`

### 5.1 Asset Allocation Reporting
To report the effective stock percentage of the total portfolio, use:
- `STOCK_PERCENTAGE_FACTOR` = 0.8
- `Stock Percentage = (negg * STOCK_PERCENTAGE_FACTOR) / (negg + safeNegg)`

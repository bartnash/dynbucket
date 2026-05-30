# Specification: Dynamic-Bucket Retirement Manager

## 1. Overview
The "Dynamic-Bucket" application is a retirement portfolio management and simulation tool based on a three-bucket strategy:
*   **Bucket 1: Growth Bucket (Long-Term):** Higher-risk investments (e.g., 80/20 stocks/bonds) designed for long-term growth.
*   **Bucket 2: Safety Buffer (Medium-Term):** Lower-risk, inflation-protected assets (e.g., VTIP, CDs) holding approximately 4 years of minimal spending.
*   **Bucket 3: Spend Bucket (Immediate):** Highly liquid cash (e.g., SPAXX/Money Market) holding 1 year of current spending.

The application serves two primary purposes:
1.  **Portfolio Management:** Tracking actual balances across these buckets and calculating mandatory annual rebalancing and spending adjustments.
2.  **Simulation:** Projecting future outcomes using historical market data through Monte Carlo and historical sequence analysis.

---

## 2. Core Data & Constants

### 2.1 Historical Data
The application uses the following data for backtesting against actual historic returns and inflation.

#### 2.1.1 Historical Returns
The application uses a dataset of 56 annual returns (1970–2025) representing a balanced portfolio performance. These are either the actual performance
of iShares 80/20 Aggressive Allocation ETF or an estimate of performance for years prior to the funds existense.

```python
aoa_returns_pct = [
    -0.0105,  0.1800,  0.2000, -0.1252, -0.2061,  0.3234,  0.1629,  0.0105,  0.1274,  0.1219,  # 1970-1979
     0.2393, -0.0150,  0.1879,  0.2087,  0.0869,  0.3752,  0.3019,  0.0919,  0.1861,  0.2357,  # 1980-1989
    -0.0780,  0.2288,  0.0269,  0.1646,  0.0102,  0.2839,  0.1435,  0.2035,  0.2359,  0.1820,  # 1990-1999
    -0.0507, -0.1089, -0.1339,  0.2737,  0.1315,  0.0691,  0.1669,  0.0796, -0.2800,  0.2579,  # 2000-2009
     0.1674, -0.0174,  0.1503,  0.2242,  0.0601, -0.0108,  0.0777,  0.2004, -0.0787,  0.2260,  # 2010-2019
     0.1281,  0.1541, -0.1623,  0.1827,  0.1355,  0.1962                                       # 2020-2025
]
```

#### 2.1.2 CPI-U Inflation (`annual_inflation_pct`)

Annual-average Consumer Price Index change (BLS; 2025 estimated). Indices align with `aoa_returns_pct`.

```
annual_inflation_pct = [
  0.0438, 0.0321, 0.0622, 0.1104, 0.0913,   # 1970–1974
  0.0576, 0.0650, 0.0759, 0.1135, 0.1350,   # 1975–1979
  0.1032, 0.0616, 0.0321, 0.0432, 0.0356,   # 1980–1984
  0.0186, 0.0365, 0.0414, 0.0482, 0.0540,   # 1985–1989
  0.0421, 0.0301, 0.0299, 0.0256, 0.0283,   # 1990–1994
  0.0295, 0.0229, 0.0156, 0.0221, 0.0336,   # 1995–1999
  0.0285, 0.0158, 0.0228, 0.0266, 0.0339,   # 2000–2004
  0.0323, 0.0283, 0.0386, -0.0037, 0.0168,   # 2005–2009
  0.0312, 0.0209, 0.0148, 0.0159, 0.0013,   # 2010–2014
  0.0127, 0.0212, 0.0245, 0.0183, 0.0121,   # 2015–2019
  0.0471, 0.0801, 0.0410, 0.0348, 0.0212,   # 2020–2024
  0.0300,                                      # 2025 (estimated)
]
```
### 2.2 System Constants
| Constant | Value | Description |
| :--- | :--- | :--- |
| `INITIAL_LOW_RAIL_RATE` | 0.045 | 4.5% of total savings used for initial spending floor. |
| `HIGH_RAIL_MULTIPLIER` | 1.4 | Spending ceiling is 140% of the floor. |
| `SAFE_BUFFER_MULTIPLIER` | 4.0 | Safety Buffer initial target is 4x the floor. |
| `FIXED_INCOME_GROWTH` | 0.02 | 2% annual growth for the Safety Buffer (VTIP/CDs). |
| `INFLATION_RATE` | 1.02 | 2% annual increase to spending guardrails. |
| `BASE_WITHDRAWAL_RATE` | 0.06 | Default target withdrawal rate from the Growth Bucket. |
| `MIN_WITHDRAWAL_RATE` | 0.01 | Minimum withdrawal rate during bad market years. |
| `WITHDRAWAL_BUMP` | 0.03 | Additional withdrawal rate during high-performance years. |
| `SPEND_RATE` | 0.20 | 20% of the Safety Buffer is transferred to the Spend Bucket. |
| `STOCK_FACTOR` | 0.80 | Percentage of the Growth Bucket considered "Stock" for reporting. |

---

## 3. Data Structures

### 3.1 PortfolioState
*   `growth_bucket`: Current balance of Growth Bucket (Negg).
*   `safety_buffer`: Current balance of Safety Buffer (SafeNegg).
*   `spend_bucket`: Current balance of Spend Bucket (Cash/SPAXX).
*   `low_rail`: Current annual spending floor.
*   `high_rail`: Current annual spending ceiling.
*   `return_history`: List of past market returns experienced.
*   `growth_history`: List of past balances of growth_bucket.
*   `safety_buffer_history`: List of past balances of safety_buffer.
*   `average_return`: Mean of `return_history`.
*   `year_count`: Number of years since retirement/tracking started.
*   `last_update`: Date of last update

---

## 4. Core Logic (The Engine)

The "Yearly Adjustment" manages the flow of money through the three buckets.

### 4.1 Input
*   Current `PortfolioState`
*   `market_return` (The actual or simulated percentage change for the Growth Bucket)
*   `inflation_rate` (The actual or simulated inflation rate)

### 4.2 Algorithm Steps

1.  **Growth Phase:**
    For simulations adjust growth_bucket and safety buffer as follows:
    *   `growth_bucket` = `growth_bucket` * (1 + `market_return`)
    *   `safety_buffer` = `safety_buffer` * (1 + `FIXED_INCOME_GROWTH`)

2.  **Calculate Rebalance Rate (`wr`):**
    *   If `market_return` < `BASE_WITHDRAWAL_RATE`:
        *   If `market_return` >= 0: `wr` = (`market_return` * 2 + `BASE_WITHDRAWAL_RATE`) / 3
        *   Else: `wr` = `MIN_WITHDRAWAL_RATE`
    *   Else: `wr` = `BASE_WITHDRAWAL_RATE`

3.  **Calculate Preliminary Refill (Growth → Safety Buffer):**
    *   `refill_amount` = `growth_bucket` * `wr`

4.  **Apply Guardrail Logic to Refill:**
    *   **Rule 1 (Cap):** If `refill_amount` + `safety_buffer` > (`low_rail` * 2 + `high_rail` * 3):
        *   `refill_amount` = (`low_rail` * 2 + `high_rail` * 3) - `safety_buffer`
    *   **Rule 2 (Lift):** Else If `wr` == `BASE_WITHDRAWAL_RATE` AND `refill_amount` + `safety_buffer` < `low_rail` * 4 AND (Recent Performance > 10%):
        *   Performance check: `(last_return + market_return) / 2 > 0.1`
        *   `refill_amount` = `growth_bucket` * (`wr` + `WITHDRAWAL_BUMP`)
    *   **Rule 3 (Floor):** Else If `refill_amount` + `safety_buffer` < `low_rail` * 2 AND `growth_bucket` > 2 * `low_rail`:
        *   `refill_amount` = (`low_rail` * 2) - `safety_buffer`

5.  **Execute Refill:**
    *   `growth_bucket` = `growth_bucket` - `refill_amount`
    *   `safety_buffer` = `safety_buffer` + `refill_amount`

6.  **Calculate and Execute Spending (Safety Buffer → Spend Bucket):**
    *   `target_spend` = `safety_buffer` * `SPEND_RATE`
    *   `spend_amount` = Clamp(`target_spend`, `low_rail`, `high_rail`)
    *   `safety_buffer` = `safety_buffer` - `spend_amount`
    *   `spend_bucket` = `spend_amount` (This is the cash available in SPAXX for the upcoming year)

7.  **Post-Processing:**
    *   Capture current values in appropriate `<state>_history` lists.
    *   Update `average_return`.
    *   Increment `year_count`.
    *   Adjust `low_rail` and `high_rail` by `INFLATION_RATE`.

---

## 5. Application Modes

### 5.1 Mode A: Real-World Portfolio Tracking
The application maintains a persistent "Actual Portfolio" state.
*   **Annual Update:** Once a year, the user enters the actual `market_return` for their Growth Bucket and Safety Buffer assets or
    the actual current balances of the Growth Bucket, Safety Buffer and Cash.
*   **Instruction Output:** The app calculates and displays:
    1.  The amount to move from Growth Bucket to Safety Buffer (Refill).
    2.  The amount to move from Safety Buffer to Spend Bucket (Cash for the year).
    3.  The new spending guardrails for the upcoming year.
*   **Manual Adjustments:** Users can manually adjust bucket balances or guardrails if reality deviates from the model.

### 5.2 Mode B: Simulation
Projections can be run using either Monte Carlo (random returns) or Historical Sequence (backtesting starting from 1970).

---

## 6. Functional Requirements

### 6.1 State Persistence
*   Save the "Actual Portfolio" state (including history) to a local file (JSON/SQLite).

### 6.2 Reporting
*   **Dashboard:** Show current balances of all 3 buckets, distance to guardrails, and "Stock Percentage" (`(growth_bucket * STOCK_FACTOR) / Total`).

---

## 7. Implementation Notes
*   **Runway:** This strategy creates a 5-year runway (4 years in Buffer + 1 year in Spend Bucket), shielding the user from the need to sell stocks during a market downturn.

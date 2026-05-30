# Retirement Strategy Summary: The Dynamic-Bucket Model

This "Dynamic-Bucket" strategy utilizes a three-bucket architecture and dynamic spending guardrails to manage sequence of returns risk and ensure long-term portfolio viability.

## 1. The Three-Bucket Architecture
The portfolio is divided into three distinct buckets to create a **5-year liquidity runway**:

1.  **Growth Bucket (Long-Term):** 
    *   **Allocation:** 80% Stocks / 20% Bonds.
    *   **Purpose:** The primary engine for long-term growth and inflation protection.
2.  **Safety Buffer (Medium-Term):**
    *   **Allocation:** VTIP, VSDM, CDs, or Short-Term Treasuries.
    *   **Target Size:** 4 years of "Minimal Spend" (the Spending Floor).
    *   **Purpose:** A shock absorber to avoid selling growth assets during market downturns.
3.  **Spend Bucket (Immediate):**
    *   **Allocation:** Money Market Fund (e.g., SPAXX).
    *   **Target Size:** 1 year of current-year spending.
    *   **Purpose:** Your liquid "paycheck" for monthly expenses.

---

## 2. Dynamic Guardrails
Instead of a fixed 4% withdrawal rule, this strategy uses inflation-adjusted guardrails:
*   **Spending Floor:** The absolute minimum needed to cover essential lifestyle costs.
*   **Spending Ceiling:** A cap on discretionary spending to prevent excessive depletion in boom years.
*   **Inflation Adjustment:** Both guardrails are increased by 2% annually.
*   **Income/need Adjustment:** Both guardrails can be adjusted when Social Security withdrawals begin.

---

## 3. Annual Adjustment Pseudo-Code
This routine is performed once per year to rebalance the portfolio and set the upcoming year's budget.

### Step 1: Update Balances
*   Calculate the actual market return for the **Growth Bucket**.
*   Calculate the interest/yield for the **Safety Buffer** and **Spend Bucket**.

### Step 2: Calculate "Refill" (Growth Bucket → Safety Buffer)
Determine the withdrawal rate from the Growth Bucket based on its performance:
*   **Strong Year (>6% return):** Plan to move 6% of the Growth Bucket.
*   **Average Year (0-6% return):** Move a reduced amount (blended rate).
*   **Negative Year (<0% return):** Move only a minimal 1% to protect the principal.
*   **Performance Bonus:** If the 2-year average return is >10%, increase the refill by an extra 3%.
*   **Cap Check:** The Safety Buffer should never hold more than 5 times the spending ceiling. Reduce or skip the refill.

### Step 3: Set Annual Budget (Safety Buffer → Spend Bucket)
*   **Calculate Target:** Take 20% of the **Safety Buffer** balance.
*   **Apply Guardrails:** 
    *   If Target is above the **Ceiling**, spend the **Ceiling**.
    *   If Target is below the **Floor**, spend the **Floor**.
*   **Transfer:** Move this final amount into the **Spend Bucket (SPAXX)** to fund the next 12 months of expenses.

### Step 4: Reset Guardrails
*   Increase the **Spending Floor** and **Spending Ceiling** by the inflation rate (e.g., 2%) for the next year's calculation.

---

## 4. Key Strategic Advantages
*   **5-Year Runway:** By having 4 years in the Safety Buffer and 1 year in the Spend Bucket, the portfolio can withstand a 5-year market downturn without selling equities at a loss.
*   **Systematic Rebalancing:** Removes emotional decision-making by using pre-defined rules to "harvest" gains in up markets and "hunker down" in down markets.
*   **Variable Spending:** Allows for a higher lifestyle when the market performs well while providing a guaranteed floor for security during poor market sequences.

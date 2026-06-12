# Course: Modulo Ofertas

## Purpose

Prepare operators and analysts to calculate and validate sale offers by unit using official formulas and spreadsheet examples.

## Audience

- Dispatch analysts
- Plant operators
- Commercial/market operations staff
- Technical reviewers

## Learning Outcomes

By the end of the course, learners should be able to:

- Explain the components of incremental price calculation.
- Calculate MW values for reserve products.
- Distinguish thermal and hydro offer rules.
- Calculate cold, warm, and hot start costs.
- Validate Excel outputs against documented formulas.

## Course Structure

### Module 1: Context and Offer Inputs

Lessons:

- Unit, hour, limits, and market context.
- Input sources: fuel prices, maintenance costs, offer parameters.
- Reading the exercise workbook.

### Module 2: Incremental Price

Lessons:

- Thermal incremental price formula.
- Coefficients A/B, fuel mix, O&M, CENACE and transmission tariffs.
- Hourly validation from Excel.

Reference formula:

```text
IncrementalPrice =
  ((2 * coefA * (limMin + incrementNumber * mwIncrement) + coefB) * fuelPrice + omCost)
  * fuelShare
  + transmissionTariff
  + cenaceTariff
```

### Module 3: MW for Ancillary Services

Lessons:

- MW RRSec.
- MW RR10m.
- MW RNR10m.
- MW RRSup.
- MW RNRSup.

Examples:

```text
MW_RR10m = min(incrementalRamp * 10, limMax - limMin, RR10mMax)
MW_RRSup = min(incrementalRamp * 30, limMax - limMin, RRSupMax)
```

### Module 4: Start Costs

Lessons:

- Cold start cost.
- Warm start cost.
- Hot start cost.
- Fuel consumption, electric consumption, average PML, other costs.

Formula:

```text
StartCost =
  fuelPrice * startFuelConsumption
  + averagePml * startElectricConsumption
  + otherStartCosts
```

### Module 5: Reserve Prices

Lessons:

- RRSec price.
- RR10m, RNR10m, RRSup, RNRSup factors.
- Thermal vs hydro opportunity-cost logic.

Thermal examples:

```text
RRSecPrice = 2% * (IncrementalPriceSegment10 - CenaceTariff - TransmissionTariff)
RR10mPrice = 75% * RRSecPrice
RNR10mPrice = 70% * RRSecPrice
RRSupPrice = 65% * RRSecPrice
RNRSupPrice = 60% * RRSecPrice
```

### Module 6: Practical Validation

Lessons:

- Reproduce workbook results.
- Common mistakes.
- Review checklist.

## Initial Assessment

Assessment: Oferta de venta por unidad

Question bank topics:

- Incremental price
- Ancillary MW
- Start costs
- Reserve prices
- Thermal/hydro distinctions


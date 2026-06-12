# Curso: Modulo Ofertas

## Objetivo

Preparar al participante para calcular, revisar y documentar ofertas de venta por unidad, incluyendo precios incrementales, limites operativos, servicios conexos y costos de arranque.

## Audiencia

Personal de operacion, planeacion, comercializacion o administracion tecnica que participa en la preparacion y revision de ofertas.

## Estructura Inicial

### 1. Fundamentos de ofertas de venta

- Concepto de oferta por unidad.
- Datos requeridos por hora.
- Diferencia entre limites, rampas, costos y precios.
- Revision de trazabilidad y soporte documental.

### 2. Precio incremental $/MWh

Formula base para unidades termicas:

```text
[(2 * CoefACombN * (Limmin + #incr * MWincr) + CoefBCombN) * PrecioCombN + O&MCombN] * PorcentajeCombN
+ Tarifa CENACE
+ Tarifa Transmision
```

Puntos clave:

- El incremento se obtiene dividiendo el rango operativo en diez escalones.
- El precio puede variar por tipo de combustible o periodo horario.
- El resultado se expresa en pesos por MWh.

### 3. MW para servicios conexos

Reservas y capacidades:

- RRS: reserva regulacion secundaria.
- RR10m: reserva rodante de 10 minutos.
- RNR10m: reserva no rodante de 10 minutos.
- RRSup: reserva rodante suplementaria.
- RNRSup: reserva no rodante suplementaria.

Formulas de referencia:

```text
MWRR10m = min(RampaIncremental * 10, Limmax - Limmin, RR10mmax)
MWRNR10m = min(si TiempoNot < 10 entonces 10 - TiempoNot, si no 0) * RampaIncremental, Limmax, RNR10mmax
MWRRSup = min(RampaIncremental * 30, Limmax - Limmin, RRSupmax)
MWRNRSup = min(si TiempoNot < 30 entonces 30 - TiempoNot, si no 0) * RampaIncremental, Limmax, RNRSupmax
```

### 4. Costos de arranque

Aplicable a arranque frio, tibio o caliente:

```text
CostoArranque =
  PrecioCombustible * ConsumoCombustibleArranque
  + PromedioPML * ConsumoElectricoArranque
  + OtrosCostosArranque
```

### 5. Precios de servicios conexos

Para unidades termicas:

```text
$RRS = 2% * ($/MWhIncremental10 - TarifaCENACE - TarifaTransmision)
$RR10m = 75% * $RRS
$RNR10m = 70% * $RRS
$RRSup = 65% * $RRS
$RNRSup = 60% * $RRS
```

Para unidades hidroelectricas:

```text
$RRS = 1.0% * CostoOportunidad
$RR10m = 0.8% * CostoOportunidad
$RNR10m = 0.5% * CostoOportunidad
$RRSup = 0.8% * CostoOportunidad
$RNRSup = 0.5% * CostoOportunidad
```

### 6. Caso practico

Caso inicial: unidad `03VDR-PM1`, fecha `26/05/2026`.

Actividades:

- Capturar datos operativos por hora.
- Calcular precio incremental.
- Calcular MW disponibles para servicios conexos.
- Calcular costos de arranque.
- Generar evidencia para revision.

## Evaluacion Inicial

Banco sugerido: `Ofertas de venta por unidad`.

Temas:

- Precio incremental.
- Limites operativos.
- Rampas.
- Costos de arranque.
- Servicios conexos.
- Validacion de errores comunes.

Configuracion recomendada:

- 20 preguntas.
- 45 minutos.
- 2 intentos.
- Aprobacion minima: 80%.
- Preguntas y respuestas mezcladas.

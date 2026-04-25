/**
 * Circuit engine — simplified, slot-based.
 * Sufficient for iGCSE Double Award Science electricity.
 *
 * Supports:
 *  - Series or parallel topology
 *  - Components: wire, cell, battery, switch (open/closed), bulb/lamp (filament, non-ohmic),
 *    LED (polar), resistor, variable resistor, fuse, circuit breaker, ammeter, voltmeter,
 *    diode, LDR (light-dependent), thermistor (NTC), heater appliance
 *  - AC / DC mode
 *  - Environmental inputs (light level, temperature) that drive LDR & thermistor
 *
 * It is a pedagogical simulator, not SPICE — values and curves are tuned for clarity.
 */

export type ComponentKind =
  | 'wire' | 'cell' | 'battery' | 'switch' | 'bulb' | 'lamp' | 'led'
  | 'resistor' | 'var-resistor' | 'fuse' | 'breaker' | 'ammeter' | 'voltmeter'
  | 'diode' | 'ldr' | 'thermistor' | 'heater';

export interface CircuitComponent {
  id: string;
  kind: ComponentKind;
  /** Orientation: true = forward (allows current) for polar items like diode/LED/cell. */
  forward?: boolean;
  /** Fixed resistance in ohms (where applicable). */
  resistance?: number;
  /** EMF (V) for cells / batteries. */
  emf?: number;
  /** Switch state. */
  closed?: boolean;
  /** Fuse rating A. */
  fuseRating?: number;
  /** For variable resistor, 0..1 slider. */
  setting?: number;
  /** For lamp/appliance ratings. */
  ratedPower?: number;
  ratedVoltage?: number;
  /** Dynamically set by engine. */
  blown?: boolean;
  tripped?: boolean;
}

export type Topology = 'series' | 'parallel';

export interface Branch {
  /** Ordered list of components in this branch. */
  components: CircuitComponent[];
}

export interface Circuit {
  topology: Topology;
  /** In series: single branch. In parallel: 2+ branches between same two nodes. */
  source: CircuitComponent; // cell or battery, separate from branches for clarity
  mainline: CircuitComponent[]; // components in the main loop (before branches split in parallel)
  branches: Branch[];          // parallel branches (length 1 for series)
  /** mode for the source. */
  supply: 'dc' | 'ac';
  /** Env inputs. */
  lightLevel?: number;   // 0..1
  temperatureC?: number; // °C
}

export interface ComponentResult {
  id: string;
  current: number;   // A (may be negative if diode blocked etc — we use 0)
  voltage: number;   // V (drop across)
  power: number;     // W
  glow?: number;     // 0..1 visual brightness for bulbs/LEDs
  error?: string;
  blown?: boolean;
  tripped?: boolean;
}

export interface CircuitResult {
  valid: boolean;
  reasons: string[];       // friendly reasons if invalid / not flowing
  totalCurrent: number;    // A through source
  supplyVoltage: number;   // V
  perComponent: Record<string, ComponentResult>;
  warnings: string[];      // non-fatal coach notes (e.g. fuse close to limit)
}

const EPS = 1e-6;

export class CircuitEngine {
  static resistanceOf(c: CircuitComponent, env: { light: number; tempC: number }): number {
    switch (c.kind) {
      case 'wire': case 'ammeter': return 0.01;                  // treat as ~0
      case 'switch': return c.closed ? 0.01 : Number.POSITIVE_INFINITY;
      case 'resistor': return c.resistance ?? 10;
      case 'var-resistor': {
        const max = c.resistance ?? 100;
        return Math.max(0.1, max * (c.setting ?? 0.5));
      }
      case 'fuse': return c.blown ? Number.POSITIVE_INFINITY : 0.02;
      case 'breaker': return c.tripped ? Number.POSITIVE_INFINITY : 0.02;
      case 'bulb': case 'lamp': {
        // filament: R rises with temperature (current). Cold R then use non-linear approx.
        const rCold = c.resistance ?? 4;
        return rCold; // we'll add non-linearity in solver via iteration
      }
      case 'led': return 30;             // effective resistance when conducting
      case 'diode': return 1;            // ideal-ish forward
      case 'ldr': {
        // R: ~ 1MΩ in dark, ~100Ω in bright light
        const light = clamp(env.light, 0, 1);
        const logR = 6 - 4 * light;      // log10 Ω: 6 -> 2
        return Math.pow(10, logR);
      }
      case 'thermistor': {
        // NTC: resistance falls as temperature rises
        const t = clamp(env.tempC ?? 20, -10, 120);
        // ~ 10k at 20°C, 1k at 80°C
        const factor = Math.exp(-(t - 20) / 30);
        return 10000 * factor;
      }
      case 'heater': return c.resistance ?? 50;
      case 'voltmeter': return Number.POSITIVE_INFINITY; // ideal voltmeter — should be in parallel; if in series, blocks
      case 'cell': case 'battery': return 0.05;          // internal resistance (small)
      default: return 0.01;
    }
  }

  static solve(c: Circuit): CircuitResult {
    const env = { light: c.lightLevel ?? 0.5, tempC: c.temperatureC ?? 20 };
    const result: CircuitResult = {
      valid: false, reasons: [], totalCurrent: 0,
      supplyVoltage: c.source.emf ?? 0,
      perComponent: {},
      warnings: [],
    };

    // 1. Validate source
    if (!c.source || !(c.source.emf && c.source.emf > 0)) {
      result.reasons.push('No power source — add a cell or battery.');
      return result;
    }

    // 2. Check switches / fuses / breakers / diode / LED direction in ALL branches
    const polarIssues: string[] = [];
    const allParts: CircuitComponent[] = [
      ...c.mainline,
      ...c.branches.flatMap(b => b.components),
    ];

    if (allParts.length === 0) {
      result.reasons.push('The circuit is empty — add components between the terminals.');
      return result;
    }

    for (const p of allParts) {
      if (p.kind === 'switch' && p.closed === false) {
        result.reasons.push('A switch is open — close it to complete the circuit.');
      }
      if (p.kind === 'voltmeter') {
        result.reasons.push('A voltmeter is placed in series. Voltmeters must sit across a component (in parallel), not in the main path.');
      }
      if ((p.kind === 'diode' || p.kind === 'led') && p.forward === false) {
        polarIssues.push(p.kind === 'led' ? 'An LED is connected backwards — it blocks current.' : 'A diode is reverse-biased — it blocks current.');
      }
      if (p.kind === 'fuse' && p.blown)   result.reasons.push('A fuse has blown — current cannot flow.');
      if (p.kind === 'breaker' && p.tripped) result.reasons.push('A circuit breaker has tripped — reset it.');
    }
    if (c.supply === 'ac' && allParts.some(p => p.kind === 'led' || p.kind === 'diode')) {
      result.warnings.push('On a.c. supply a diode/LED only conducts on half of each cycle — it still lights, but dimmer on average.');
    }

    // Parallel branches: each branch is evaluated; blocked branches just carry zero current.
    // Series: a single blockage stops everything.
    let topologyBlocked = false;
    if (c.topology === 'series') {
      if (polarIssues.length) { result.reasons.push(...polarIssues); topologyBlocked = true; }
    } else {
      // parallel: if EVERY branch is blocked, circuit is dead; else branch-blocked is just reason text
      const blockedBranches = c.branches.filter(b => b.components.some(p =>
        (p.kind === 'switch' && !p.closed) ||
        ((p.kind === 'diode' || p.kind === 'led') && p.forward === false) ||
        (p.kind === 'fuse' && p.blown) || (p.kind === 'breaker' && p.tripped)
      ));
      if (blockedBranches.length === c.branches.length && c.branches.length > 0) {
        if (polarIssues.length) result.reasons.push(...polarIssues);
        topologyBlocked = true;
      }
    }

    if (result.reasons.length && topologyBlocked) return result;

    // 3. Compute equivalent resistance (with simple filament iteration)
    const V = c.source.emf!;
    const internal = CircuitEngine.resistanceOf(c.source, env);

    const mainR = c.mainline.reduce((s, p) => s + safeR(CircuitEngine.resistanceOf(p, env)), 0);

    let branchR: number[] = [];
    let parallelR = 0;

    if (c.topology === 'series') {
      const branchRall = c.branches.flatMap(b =>
        b.components.reduce((s, p) => s + safeR(CircuitEngine.resistanceOf(p, env)), 0)
      );
      // treat as serial extension
      parallelR = branchRall.reduce((s, r) => s + r, 0);
      branchR = branchRall;
    } else {
      branchR = c.branches.map(b => {
        const blocked = b.components.some(p =>
          (p.kind === 'switch' && !p.closed) ||
          ((p.kind === 'diode' || p.kind === 'led') && p.forward === false) ||
          (p.kind === 'fuse' && p.blown) || (p.kind === 'breaker' && p.tripped)
        );
        if (blocked) return Number.POSITIVE_INFINITY;
        return b.components.reduce((s, p) => s + safeR(CircuitEngine.resistanceOf(p, env)), 0);
      });
      const inv = branchR.reduce((s, r) => s + (isFinite(r) ? 1 / Math.max(r, 1e-3) : 0), 0);
      parallelR = inv > 0 ? 1 / inv : Number.POSITIVE_INFINITY;
    }

    let totalR = internal + mainR + parallelR;

    // Iterative hot-filament adjustment: bulbs heat up -> R rises with current
    for (let iter = 0; iter < 6; iter++) {
      const I = V / Math.max(totalR, 1e-3);
      // For each bulb/lamp in the active paths, nudge its effective R with current
      // Simple model: R_hot = R_cold * (1 + k * I)
      const adj = (list: CircuitComponent[]) => list.reduce((s, p) => {
        let r = safeR(CircuitEngine.resistanceOf(p, env));
        if (p.kind === 'bulb' || p.kind === 'lamp') {
          const k = 8;
          r = (p.resistance ?? 4) * (1 + k * I);
        }
        return s + r;
      }, 0);
      const newMainR = adj(c.mainline);
      const newBranchR = c.branches.map(b => {
        const blocked = b.components.some(p =>
          (p.kind === 'switch' && !p.closed) ||
          ((p.kind === 'diode' || p.kind === 'led') && p.forward === false) ||
          (p.kind === 'fuse' && p.blown) || (p.kind === 'breaker' && p.tripped)
        );
        if (blocked) return Number.POSITIVE_INFINITY;
        return b.components.reduce((s, p) => {
          let r = safeR(CircuitEngine.resistanceOf(p, env));
          if (p.kind === 'bulb' || p.kind === 'lamp') {
            const k = 8;
            r = (p.resistance ?? 4) * (1 + k * I);
          }
          return s + r;
        }, 0);
      });
      const newParallelR = c.topology === 'series'
        ? newBranchR.reduce((s, r) => s + (isFinite(r) ? r : 0), 0)
        : (() => {
            const inv = newBranchR.reduce((s, r) => s + (isFinite(r) ? 1 / Math.max(r, 1e-3) : 0), 0);
            return inv > 0 ? 1 / inv : Number.POSITIVE_INFINITY;
          })();
      totalR = internal + newMainR + newParallelR;
      branchR.splice(0, branchR.length, ...newBranchR);
    }

    const totalI = V / Math.max(totalR, 1e-3);
    result.supplyVoltage = V;
    result.totalCurrent = totalI;

    // 4. Per-component results
    const fill = (parts: CircuitComponent[], current: number) => {
      for (const p of parts) {
        const r = (p.kind === 'bulb' || p.kind === 'lamp')
          ? (p.resistance ?? 4) * (1 + 8 * current)
          : safeR(CircuitEngine.resistanceOf(p, env));
        const v = current * r;
        const power = current * v;
        let glow: number | undefined;
        if (p.kind === 'bulb' || p.kind === 'lamp') {
          glow = clamp(power / (p.ratedPower ?? 2), 0, 1.3);
        } else if (p.kind === 'led') {
          glow = current > 0.002 ? clamp(current / 0.02, 0, 1) : 0;
        }
        // Fuse blow check
        let blown = p.blown;
        if (p.kind === 'fuse' && (p.fuseRating ?? 0) > 0 && current > (p.fuseRating ?? 0)) {
          blown = true;
        }
        let tripped = p.tripped;
        if (p.kind === 'breaker' && (p.fuseRating ?? 0) > 0 && current > (p.fuseRating ?? 0)) {
          tripped = true;
        }
        result.perComponent[p.id] = {
          id: p.id,
          current, voltage: v, power,
          glow,
          blown, tripped,
        };
        if (blown) result.warnings.push('A fuse has blown due to overcurrent.');
        if (tripped) result.warnings.push('The circuit breaker has tripped.');
      }
    };

    fill(c.mainline, totalI);

    if (c.topology === 'series') {
      // treat all branch components as in series, same current
      fill(c.branches.flatMap(b => b.components), totalI);
    } else {
      c.branches.forEach((b, i) => {
        const r = branchR[i];
        const branchI = isFinite(r) ? V - totalI * (internal + 0) : 0;
        // Voltage across parallel section = totalI * parallelR
        const vPar = totalI * parallelR;
        const bI = isFinite(r) ? vPar / Math.max(r, 1e-3) : 0;
        fill(b.components, bI);
      });
    }

    // Mark valid if at least some current flows and no blocking reason
    result.valid = totalI > 1e-4 && result.reasons.length === 0;

    // Friendly messaging when no current
    if (totalI <= 1e-4 && result.reasons.length === 0) {
      result.reasons.push('Current is tiny — check the resistance and that the circuit is complete.');
    }

    return result;
  }
}

function clamp(v: number, lo: number, hi: number) { return Math.max(lo, Math.min(hi, v)); }
function safeR(v: number) { return isFinite(v) ? Math.max(v, EPS) : 1e9; }

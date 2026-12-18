import { FAMILY, newId, type Person, type Product, type Trip, type Position } from './types';

/** ISO-Datum JJJJ-MM-TT als UTC-Millisekunden, null wenn es den Tag nicht gibt. */
function parseDay(iso: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const [y, mo, d] = [+m[1], +m[2], +m[3]];
  const t = Date.UTC(y, mo - 1, d);
  const back = new Date(t);
  return back.getUTCMonth() === mo - 1 && back.getUTCDate() === d ? t : null;
}

export function tripDays(start: string, end: string): number | null {
  const s = parseDay(start);
  const e = parseDay(end);
  if (s === null || e === null || e < s) return null;
  return Math.round((e - s) / 86_400_000) + 1;
}

export function ruleText(p: Product): string {
  let result = '';
  
  if (p.rule.kind === 'perDays') {
    if (p.rule.everyDays === 1) {
      result = '1 pro Tag';
    } else {
      result = `1 pro ${p.rule.everyDays} Tage`;
    }
  } else if (p.rule.kind === 'fixed') {
    result = `fest ${p.rule.count}`;
  }
  
  if (p.childExtra > 0) {
    result += `, +${p.childExtra} Kind`;
  }
  
  return result;
}

export function appliesToPerson(p: Product, person: Person): boolean {
  if (p.appliesTo === 'each') {
    return true;
  } else if (p.appliesTo === 'adults') {
    return !person.isChild;
  } else if (p.appliesTo === 'children') {
    return person.isChild;
  } else if (p.appliesTo === 'family') {
    return false; // family wird separat behandelt
  } else {
    // ist ein Objekt mit personIds
    return (p.appliesTo as { personIds: string[] }).personIds.includes(person.id);
  }
}

export function suggestQty(p: Product, person: Person | null, trip: { days: number; washFromDay?: number }): number {
  let effDays = trip.days;
  
  if (p.washLimited && trip.washFromDay) {
    effDays = Math.min(trip.days, trip.washFromDay);
  }
  
  let basis = 0;
  
  if (p.rule.kind === 'perDays') {
    basis = Math.ceil(effDays / p.rule.everyDays);
  } else if (p.rule.kind === 'fixed') {
    basis = p.rule.count;
  }
  
  const extra = person && person.isChild ? p.childExtra : 0;
  
  return basis + extra;
}

export function buildPositions(products: Product[], persons: Person[], trip: Trip): Position[] {
  const result: Position[] = [];
  
  // Filtere Personen, die in der Reise enthalten sind
  const relevantPersons = persons.filter(p => trip.personIds.includes(p.id));
  
  for (const product of products) {
    if (product.appliesTo === 'family') {
      // Für family nur eine Position mit FAMILY
      result.push({
        id: newId(),
        productId: product.id,
        name: product.name,
        category: product.category,
        personId: FAMILY,
        qty: suggestQty(product, null, trip),
        suggested: suggestQty(product, null, trip),
        ruleText: ruleText(product),
        bag: product.bag,
        checked: false,
        manual: false,
        updatedAt: Date.now()
      });
    } else {
      // Für jede passende Person eine Position
      for (const person of relevantPersons) {
        if (appliesToPerson(product, person)) {
          result.push({
            id: newId(),
            productId: product.id,
            name: product.name,
            category: product.category,
            personId: person.id,
            qty: suggestQty(product, person, trip),
            suggested: suggestQty(product, person, trip),
            ruleText: ruleText(product),
            bag: product.bag,
            checked: false,
            manual: false,
            updatedAt: Date.now()
          });
        }
      }
    }
  }
  
  return result;
}

export function recompute(trip: Trip, products: Product[], persons: Person[]): Trip {
  // Erstelle eine Kopie der Reise
  const newTrip = { ...trip };
  
  // Erstelle ein Mapping für Produkte und Personen für bessere Performance
  const productMap = new Map(products.map(p => [p.id, p]));
  const personMap = new Map(persons.map(p => [p.id, p]));
  
  // Verarbeite jede Position
  newTrip.positions = trip.positions.map(pos => {
    if (!pos.productId) {
      return pos; // Position ohne Produkt bleibt unverändert
    }
    
    const product = productMap.get(pos.productId);
    if (!product) {
      return pos; // Kein passendes Produkt gefunden, bleibt unverändert
    }
    
    // Bestimme die Person für das Produkt
    let person: Person | null = null;
    if (pos.personId === FAMILY) {
      person = null;
    } else {
      person = personMap.get(pos.personId) ?? null;
    }
    
    // Berechne neue vorgeschlagene Menge
    const newSuggested = suggestQty(product, person, trip);
    
    // Wenn die Position nicht manuell ist, wird die Menge aktualisiert
    const newQty = pos.manual ? pos.qty : newSuggested;
    
    return {
      ...pos,
      qty: newQty,
      suggested: newSuggested
    };
  });
  
  return newTrip;
}
/** Mitreisende geändert: Positionen entfernter Personen fallen weg, neue bekommen die Produkte, die schon in der Reise sind. */
export function syncPersons(trip: Trip, products: Product[], persons: Person[]): Trip {
  const before = new Set(trip.positions.filter((p) => p.personId !== FAMILY).map((p) => p.personId));
  const kept = trip.positions.filter((p) => p.personId === FAMILY || trip.personIds.includes(p.personId));
  const added = persons.filter((p) => trip.personIds.includes(p.id) && !before.has(p.id));
  const inTrip = new Set(trip.positions.map((p) => p.productId));
  const tripProducts = products.filter((p) => inTrip.has(p.id) && p.appliesTo !== 'family');
  const fresh = buildPositions(tripProducts, added, { ...trip, personIds: added.map((p) => p.id) });
  return { ...trip, positions: [...kept, ...fresh] };
}

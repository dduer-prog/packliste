import type { Product } from './types';

export const defaultTodos: string[] = ['Pflanzen gießen', 'Herd aus', 'Fenster zu', 'Ausweise prüfen', 'Müll raus', 'Kühlschrank leeren'];

export function sampleProducts(): Product[] {
  return [
    // Kleidung
    { id: 'beispiel-t-shirt', name: 'T-Shirt', category: 'Kleidung', appliesTo: 'each', rule: { kind: 'perDays', everyDays: 1 }, childExtra: 2, washLimited: true, bag: 'Koffer' },
    { id: 'beispiel-unterwaesche', name: 'Unterwäsche', category: 'Kleidung', appliesTo: 'each', rule: { kind: 'perDays', everyDays: 1 }, childExtra: 1, washLimited: true },
    { id: 'beispiel-socken', name: 'Socken', category: 'Kleidung', appliesTo: 'each', rule: { kind: 'perDays', everyDays: 1 }, childExtra: 1, washLimited: true },
    { id: 'beispiel-lange-hose', name: 'Lange Hose', category: 'Kleidung', appliesTo: 'each', rule: { kind: 'perDays', everyDays: 3 }, childExtra: 0, washLimited: true },
    { id: 'beispiel-kurze-hose', name: 'Kurze Hose', category: 'Kleidung', appliesTo: 'each', rule: { kind: 'perDays', everyDays: 3 }, childExtra: 0, washLimited: true },
    { id: 'beispiel-pullover', name: 'Pullover', category: 'Kleidung', appliesTo: 'each', rule: { kind: 'perDays', everyDays: 4 }, childExtra: 0, washLimited: true },
    { id: 'beispiel-schlafanzug', name: 'Schlafanzug', category: 'Kleidung', appliesTo: 'children', rule: { kind: 'fixed', count: 1 }, childExtra: 1, washLimited: true },
    { id: 'beispiel-badesachen', name: 'Badesachen', category: 'Kleidung', appliesTo: 'each', rule: { kind: 'fixed', count: 2 }, childExtra: 0, washLimited: true },
    { id: 'beispiel-jacke', name: 'Jacke', category: 'Kleidung', appliesTo: 'each', rule: { kind: 'fixed', count: 1 }, childExtra: 0, washLimited: true },
    { id: 'beispiel-bequeme-schuhe', name: 'Bequeme Schuhe', category: 'Kleidung', appliesTo: 'each', rule: { kind: 'fixed', count: 1 }, childExtra: 0, washLimited: true },
    { id: 'beispiel-sandaletten', name: 'Sandaletten', category: 'Kleidung', appliesTo: 'each', rule: { kind: 'fixed', count: 1 }, childExtra: 0, washLimited: true },
    { id: 'beispiel-sonnenhut', name: 'Sonnenhut', category: 'Kleidung', appliesTo: 'each', rule: { kind: 'fixed', count: 1 }, childExtra: 0, washLimited: false },

    // Dokumente
    { id: 'beispiel-personalausweis', name: 'Personalausweis', category: 'Dokumente', appliesTo: 'adults', rule: { kind: 'fixed', count: 1 }, childExtra: 0, washLimited: false, bag: 'Handgepäck' },
    { id: 'beispiel-kinderreisepass', name: 'Kinderreisepass', category: 'Dokumente', appliesTo: 'children', rule: { kind: 'fixed', count: 1 }, childExtra: 0, washLimited: false, bag: 'Handgepäck' },
    { id: 'beispiel-krankenkassenkarte', name: 'Krankenkassenkarte', category: 'Dokumente', appliesTo: 'each', rule: { kind: 'fixed', count: 1 }, childExtra: 0, washLimited: false, bag: 'Handgepäck' },
    { id: 'beispiel-buchungsbestaetigung', name: 'Buchungsbestätigung', category: 'Dokumente', appliesTo: 'family', rule: { kind: 'fixed', count: 1 }, childExtra: 0, washLimited: false, bag: 'Handgepäck' },

    // Pflege
    { id: 'beispiel-zahnbuerste', name: 'Zahnbürste', category: 'Pflege', appliesTo: 'each', rule: { kind: 'fixed', count: 1 }, childExtra: 0, washLimited: false, bag: 'Kulturbeutel' },
    { id: 'beispiel-zahnpasta', name: 'Zahnpasta', category: 'Pflege', appliesTo: 'family', rule: { kind: 'fixed', count: 1 }, childExtra: 0, washLimited: false, bag: 'Kulturbeutel' },
    { id: 'beispiel-duschgel', name: 'Duschgel', category: 'Pflege', appliesTo: 'family', rule: { kind: 'fixed', count: 1 }, childExtra: 0, washLimited: false },
    { id: 'beispiel-sonnencreme', name: 'Sonnencreme 50+', category: 'Pflege', appliesTo: 'family', rule: { kind: 'perDays', everyDays: 4 }, childExtra: 0, washLimited: false },
    { id: 'beispiel-haarbuerste', name: 'Haarbürste', category: 'Pflege', appliesTo: 'family', rule: { kind: 'fixed', count: 1 }, childExtra: 0, washLimited: false },
    { id: 'beispiel-deo', name: 'Deo', category: 'Pflege', appliesTo: 'adults', rule: { kind: 'fixed', count: 1 }, childExtra: 0, washLimited: false },

    // Technik
    { id: 'beispiel-ladekabel-usb-c', name: 'Ladekabel USB-C', category: 'Technik', appliesTo: 'family', rule: { kind: 'fixed', count: 2 }, childExtra: 0, washLimited: false, bag: 'Handgepäck' },
    { id: 'beispiel-powerbank', name: 'Powerbank', category: 'Technik', appliesTo: 'family', rule: { kind: 'fixed', count: 1 }, childExtra: 0, washLimited: false, bag: 'Handgepäck' },
    { id: 'beispiel-kopfhoerer', name: 'Kopfhörer', category: 'Technik', appliesTo: 'adults', rule: { kind: 'fixed', count: 1 }, childExtra: 0, washLimited: false },

    // Kind
    { id: 'beispiel-kuscheltier', name: 'Kuscheltier', category: 'Kind', appliesTo: 'children', rule: { kind: 'fixed', count: 1 }, childExtra: 0, washLimited: false, bag: 'Handgepäck' },
    { id: 'beispiel-spielzeug-fuer-unterwegs', name: 'Spielzeug für unterwegs', category: 'Kind', appliesTo: 'children', rule: { kind: 'fixed', count: 2 }, childExtra: 0, washLimited: false },
    { id: 'beispiel-trinkflasche', name: 'Trinkflasche', category: 'Kind', appliesTo: 'children', rule: { kind: 'fixed', count: 1 }, childExtra: 0, washLimited: false },

    // Apotheke
    { id: 'beispiel-pflaster', name: 'Pflaster', category: 'Apotheke', appliesTo: 'family', rule: { kind: 'fixed', count: 1 }, childExtra: 0, washLimited: false },
    { id: 'beispiel-fiebermittel', name: 'Fiebermittel', category: 'Apotheke', appliesTo: 'family', rule: { kind: 'fixed', count: 1 }, childExtra: 0, washLimited: false },
    { id: 'beispiel-mueckenschutz', name: 'Mückenschutz', category: 'Apotheke', appliesTo: 'family', rule: { kind: 'fixed', count: 1 }, childExtra: 0, washLimited: false },

    // Sonstiges
    { id: 'beispiel-strandtuch', name: 'Strandtuch', category: 'Sonstiges', appliesTo: 'each', rule: { kind: 'fixed', count: 1 }, childExtra: 0, washLimited: false }
  ];
}
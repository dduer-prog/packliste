import { getAll, getMeta, put, remove, type StoreName } from './db';
import type { Id, Meta, Person, Product, Template, Trip } from './domain/types';

export type View = 'trips' | 'trip' | 'newTrip' | 'products' | 'persons' | 'templates' | 'todos' | 'review' | 'backup' | 'received';

export const app = $state<{
  view: View;
  tripId?: Id;
  loaded: boolean;
  persons: Person[];
  products: Product[];
  templates: Template[];
  trips: Trip[];
  meta: Meta;
}>({ view: 'trips', loaded: false, persons: [], products: [], templates: [], trips: [], meta: { formatVersion: 1 } });

export async function loadAll(): Promise<void> {
  const [persons, products, templates, trips, meta] = await Promise.all([
    getAll<Person>('persons'), getAll<Product>('products'), getAll<Template>('templates'), getAll<Trip>('trips'), getMeta(),
  ]);
  Object.assign(app, { persons, products, templates, trips, meta, loaded: true });
}

export function go(view: View, tripId?: Id): void {
  app.view = view;
  app.tripId = tripId;
}

type Listed = 'persons' | 'products' | 'templates' | 'trips';

// Erst die Ansicht aktualisieren (sofortiges Feedback), dann speichern
async function upsert<T extends { id: Id }>(store: Listed, item: T): Promise<void> {
  const list = app[store] as unknown as T[];
  const i = list.findIndex((x) => x.id === item.id);
  if (i >= 0) list[i] = item;
  else list.push(item);
  await put(store, item);
}

export const saveTrip = (t: Trip) => upsert('trips', { ...t, updatedAt: Date.now() });
export const saveProduct = (p: Product) => upsert('products', p);
/** Mehrere Produkte auf einmal: erst alles speichern, dann eine Aktualisierung der Ansicht. */
export async function saveProducts(list: Product[]): Promise<void> {
  await Promise.all(list.map((p) => put('products', p)));
  const ids = new Set(list.map((p) => p.id));
  app.products = [...app.products.filter((p) => !ids.has(p.id)), ...list];
}
export const savePerson = (p: Person) => upsert('persons', p);
export const saveTemplate = (t: Template) => upsert('templates', t);

export async function deleteItem(store: Listed & StoreName, id: Id): Promise<void> {
  await remove(store, id);
  (app[store] as { id: Id }[]).splice((app[store] as { id: Id }[]).findIndex((x) => x.id === id), 1);
}

export const currentTrip = (): Trip | undefined => app.trips.find((t) => t.id === app.tripId);

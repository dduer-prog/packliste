export type Id = string;

export const FAMILY = 'family' as const;
export type PersonRef = Id | typeof FAMILY;

export interface Person {
  id: Id;
  name: string;
  isChild: boolean;
}

export type AppliesTo = 'each' | 'adults' | 'children' | 'family' | { personIds: Id[] };

export type Rule = { kind: 'perDays'; everyDays: number } | { kind: 'fixed'; count: number };

export interface Product {
  id: Id;
  name: string;
  category: string;
  appliesTo: AppliesTo;
  rule: Rule;
  childExtra: number;
  washLimited: boolean;
  bag?: string;
  lastReview?: { tripId: Id; missing: number; unused: number };
}

export interface Todo {
  id: Id;
  text: string;
  done: boolean;
}

export interface Template {
  id: Id;
  name: string;
  productIds: Id[];
  todos: string[];
}

export interface Position {
  id: Id;
  productId?: Id;
  name: string;
  category: string;
  personId: PersonRef;
  qty: number;
  suggested: number;
  ruleText: string;
  bag?: string;
  checked: boolean;
  manual: boolean;
  updatedAt: number;
  review?: { missing: number; unused: number };
}

export interface Trip {
  id: Id;
  name: string;
  destination?: string;
  start?: string;
  end?: string;
  days: number;
  personIds: Id[];
  washFromDay?: number;
  templateId?: Id;
  bags: string[];
  positions: Position[];
  todos: Todo[];
  celebrated: boolean;
  updatedAt: number;
}

export interface Meta {
  lastBackup?: number;
  formatVersion: 1;
}

export const newId = (): Id => crypto.randomUUID();

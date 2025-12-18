export type SeatStatus = 'available' | 'reserved' | 'sold' | 'held';

export interface Seat {
  id: string;
  col: number;
  x: number;
  y: number;
  priceTier: number;
  status: SeatStatus;
}

export interface Row {
  index: number;
  seats: Seat[];
}

export interface SectionTransform {
  x: number;
  y: number;
  scale: number;
}

export interface Section {
  id: string;
  label: string;
  transform: SectionTransform;
  rows: Row[];
}

export interface VenueMap {
  width: number;
  height: number;
}

export interface Venue {
  venueId: string;
  name: string;
  map: VenueMap;
  sections: Section[];
}

export interface SeatWithLocation extends Seat {
  sectionId: string;
  sectionLabel: string;
  rowIndex: number;
}

export const PRICE_TIERS: Record<number, number> = {
  1: 150, // Premium
  2: 100, // Standard
  3: 75,  // Economy
};

export const SEAT_COLORS: Record<SeatStatus | 'selected' | 'focused', string> = {
  available: '#22c55e',  // green
  reserved: '#eab308',   // yellow
  sold: '#6b7280',       // gray
  held: '#f97316',       // orange
  selected: '#3b82f6',   // blue
  focused: '#8b5cf6',    // purple
};

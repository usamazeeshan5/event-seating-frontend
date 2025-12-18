import { describe, it, expect } from 'vitest';
import {
  getSeatPrice,
  formatPrice,
  canSelectSeat,
  getSeatDisplayName,
  getPriceTierLabel,
  calculateSubtotal,
  buildSeatMap,
} from './seatUtils';
import type { SeatWithLocation, Venue } from '../types/venue';

describe('seatUtils', () => {
  describe('getSeatPrice', () => {
    it('returns correct price for tier 1 (Premium)', () => {
      expect(getSeatPrice(1)).toBe(150);
    });

    it('returns correct price for tier 2 (Standard)', () => {
      expect(getSeatPrice(2)).toBe(100);
    });

    it('returns correct price for tier 3 (Economy)', () => {
      expect(getSeatPrice(3)).toBe(75);
    });

    it('returns 0 for unknown tier', () => {
      expect(getSeatPrice(99)).toBe(0);
    });
  });

  describe('formatPrice', () => {
    it('formats price with currency symbol', () => {
      expect(formatPrice(150)).toBe('$150.00');
    });

    it('formats decimal prices correctly', () => {
      expect(formatPrice(99.99)).toBe('$99.99');
    });

    it('formats zero correctly', () => {
      expect(formatPrice(0)).toBe('$0.00');
    });
  });

  describe('canSelectSeat', () => {
    it('returns true for available seats', () => {
      expect(canSelectSeat('available')).toBe(true);
    });

    it('returns false for reserved seats', () => {
      expect(canSelectSeat('reserved')).toBe(false);
    });

    it('returns false for sold seats', () => {
      expect(canSelectSeat('sold')).toBe(false);
    });

    it('returns false for held seats', () => {
      expect(canSelectSeat('held')).toBe(false);
    });
  });

  describe('getSeatDisplayName', () => {
    it('returns formatted seat name', () => {
      const seat: SeatWithLocation = {
        id: 'A-1-01',
        col: 1,
        x: 50,
        y: 40,
        priceTier: 1,
        status: 'available',
        sectionId: 'A',
        sectionLabel: 'Lower Bowl A',
        rowIndex: 1,
      };
      expect(getSeatDisplayName(seat)).toBe('Section A, Row 1, Seat 1');
    });
  });

  describe('getPriceTierLabel', () => {
    it('returns Premium for tier 1', () => {
      expect(getPriceTierLabel(1)).toBe('Premium');
    });

    it('returns Standard for tier 2', () => {
      expect(getPriceTierLabel(2)).toBe('Standard');
    });

    it('returns Economy for tier 3', () => {
      expect(getPriceTierLabel(3)).toBe('Economy');
    });

    it('returns Unknown for invalid tier', () => {
      expect(getPriceTierLabel(99)).toBe('Unknown');
    });
  });

  describe('buildSeatMap', () => {
    it('creates a map with all seats', () => {
      const venue: Venue = {
        venueId: 'test-venue',
        name: 'Test Arena',
        map: { width: 100, height: 100 },
        sections: [
          {
            id: 'A',
            label: 'Section A',
            transform: { x: 0, y: 0, scale: 1 },
            rows: [
              {
                index: 1,
                seats: [
                  { id: 'A-1-01', col: 1, x: 10, y: 10, priceTier: 1, status: 'available' },
                  { id: 'A-1-02', col: 2, x: 20, y: 10, priceTier: 1, status: 'sold' },
                ],
              },
            ],
          },
        ],
      };

      const seatMap = buildSeatMap(venue);

      expect(seatMap.size).toBe(2);
      expect(seatMap.get('A-1-01')).toBeDefined();
      expect(seatMap.get('A-1-02')).toBeDefined();
      expect(seatMap.get('A-1-01')?.sectionLabel).toBe('Section A');
    });
  });

  describe('calculateSubtotal', () => {
    it('calculates subtotal correctly', () => {
      const seatMap = new Map<string, SeatWithLocation>([
        ['A-1-01', {
          id: 'A-1-01', col: 1, x: 10, y: 10, priceTier: 1, status: 'available',
          sectionId: 'A', sectionLabel: 'A', rowIndex: 1,
        }],
        ['A-1-02', {
          id: 'A-1-02', col: 2, x: 20, y: 10, priceTier: 2, status: 'available',
          sectionId: 'A', sectionLabel: 'A', rowIndex: 1,
        }],
        ['A-1-03', {
          id: 'A-1-03', col: 3, x: 30, y: 10, priceTier: 3, status: 'available',
          sectionId: 'A', sectionLabel: 'A', rowIndex: 1,
        }],
      ]);

      const subtotal = calculateSubtotal(['A-1-01', 'A-1-02', 'A-1-03'], seatMap);
      expect(subtotal).toBe(325); // 150 + 100 + 75
    });

    it('returns 0 for empty selection', () => {
      const seatMap = new Map<string, SeatWithLocation>();
      expect(calculateSubtotal([], seatMap)).toBe(0);
    });
  });
});

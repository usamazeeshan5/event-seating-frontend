import type { Venue, SeatWithLocation, SeatStatus } from '../types/venue';
import { PRICE_TIERS } from '../types/venue';

// Build a map of seat ID to SeatWithLocation for O(1) lookup
export function buildSeatMap(venue: Venue): Map<string, SeatWithLocation> {
  const seatMap = new Map<string, SeatWithLocation>();

  for (const section of venue.sections) {
    for (const row of section.rows) {
      for (const seat of row.seats) {
        seatMap.set(seat.id, {
          ...seat,
          sectionId: section.id,
          sectionLabel: section.label,
          rowIndex: row.index,
        });
      }
    }
  }

  return seatMap;
}

// Get all seats as a flat array with location info
export function getAllSeats(venue: Venue): SeatWithLocation[] {
  const seats: SeatWithLocation[] = [];

  for (const section of venue.sections) {
    for (const row of section.rows) {
      for (const seat of row.seats) {
        seats.push({
          ...seat,
          sectionId: section.id,
          sectionLabel: section.label,
          rowIndex: row.index,
        });
      }
    }
  }

  return seats;
}

// Calculate price based on tier
export function getSeatPrice(priceTier: number): number {
  return PRICE_TIERS[priceTier] ?? 0;
}

// Calculate subtotal for selected seats
export function calculateSubtotal(
  selectedSeatIds: string[],
  seatMap: Map<string, SeatWithLocation>
): number {
  return selectedSeatIds.reduce((total, seatId) => {
    const seat = seatMap.get(seatId);
    if (seat) {
      return total + getSeatPrice(seat.priceTier);
    }
    return total;
  }, 0);
}

// Format price for display
export function formatPrice(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

// Check if seat can be selected
export function canSelectSeat(status: SeatStatus): boolean {
  return status === 'available';
}

// Get seat display name
export function getSeatDisplayName(seat: SeatWithLocation): string {
  return `Section ${seat.sectionId}, Row ${seat.rowIndex}, Seat ${seat.col}`;
}

// Get seat aria label
export function getSeatAriaLabel(
  seat: SeatWithLocation,
  isSelected: boolean
): string {
  const price = formatPrice(getSeatPrice(seat.priceTier));
  const status = isSelected ? 'selected' : seat.status;
  return `${getSeatDisplayName(seat)}, ${price}, ${status}`;
}

// Find seat at coordinates (for canvas hit detection)
export function findSeatAtPosition(
  x: number,
  y: number,
  venue: Venue,
  seatRadius: number,
  scale: number,
  offsetX: number,
  offsetY: number
): SeatWithLocation | null {
  // Transform click coordinates to venue coordinates
  const venueX = (x - offsetX) / scale;
  const venueY = (y - offsetY) / scale;

  for (const section of venue.sections) {
    for (const row of section.rows) {
      for (const seat of row.seats) {
        const dx = venueX - seat.x;
        const dy = venueY - seat.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance <= seatRadius) {
          return {
            ...seat,
            sectionId: section.id,
            sectionLabel: section.label,
            rowIndex: row.index,
          };
        }
      }
    }
  }

  return null;
}

// Get price tier label
export function getPriceTierLabel(priceTier: number): string {
  switch (priceTier) {
    case 1:
      return 'Premium';
    case 2:
      return 'Standard';
    case 3:
      return 'Economy';
    default:
      return 'Unknown';
  }
}

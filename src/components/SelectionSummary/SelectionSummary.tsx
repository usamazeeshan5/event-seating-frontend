import { useMemo } from 'react';
import { useSeating } from '../../context/SeatingContext';
import { MAX_SELECTED_SEATS } from '../../constants';
import { formatPrice, getSeatPrice, buildSeatMap, calculateSubtotal } from '../../utils/seatUtils';
import './SelectionSummary.css';

export function SelectionSummary() {
  const { state, dispatch, getSeatById } = useSeating();
  const { selectedSeatIds, venue } = state;

  // Build seat map for calculations
  const seatMap = useMemo(() => {
    if (!venue) return new Map();
    return buildSeatMap(venue);
  }, [venue]);

  // Get selected seats with details
  const selectedSeats = useMemo(() => {
    return selectedSeatIds
      .map((id) => getSeatById(id))
      .filter((seat) => seat !== null);
  }, [selectedSeatIds, getSeatById]);

  // Calculate subtotal
  const subtotal = useMemo(() => {
    return calculateSubtotal(selectedSeatIds, seatMap);
  }, [selectedSeatIds, seatMap]);

  const handleRemoveSeat = (seatId: string) => {
    dispatch({ type: 'DESELECT_SEAT', payload: seatId });
  };

  const handleClearAll = () => {
    dispatch({ type: 'CLEAR_SELECTION' });
  };

  return (
    <div className="selection-summary" role="region" aria-label="Selection summary">
      <div className="selection-summary__header">
        <h3 className="selection-summary__title">Your Selection</h3>
        <span className="selection-summary__count">
          {selectedSeatIds.length} / {MAX_SELECTED_SEATS}
        </span>
      </div>

      {selectedSeats.length === 0 ? (
        <p className="selection-summary__empty">
          No seats selected. Click on available seats to add them to your selection.
        </p>
      ) : (
        <>
          <ul className="selection-summary__list" aria-label="Selected seats">
            {selectedSeats.map((seat) => (
              <li key={seat.id} className="selection-summary__item">
                <div className="selection-summary__seat-info">
                  <span className="selection-summary__seat-name">
                    {seat.sectionId}-{seat.rowIndex}-{seat.col}
                  </span>
                  <span className="selection-summary__seat-location">
                    {seat.sectionLabel}
                  </span>
                </div>
                <div className="selection-summary__seat-actions">
                  <span className="selection-summary__seat-price">
                    {formatPrice(getSeatPrice(seat.priceTier))}
                  </span>
                  <button
                    className="selection-summary__remove-btn"
                    onClick={() => handleRemoveSeat(seat.id)}
                    aria-label={`Remove seat ${seat.sectionId}-${seat.rowIndex}-${seat.col}`}
                  >
                    ×
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className="selection-summary__footer">
            <div className="selection-summary__subtotal">
              <span>Subtotal</span>
              <span className="selection-summary__subtotal-amount">
                {formatPrice(subtotal)}
              </span>
            </div>

            <div className="selection-summary__actions">
              <button
                className="selection-summary__clear-btn"
                onClick={handleClearAll}
                aria-label="Clear all selected seats"
              >
                Clear All
              </button>
              <button
                className="selection-summary__checkout-btn"
                disabled={selectedSeats.length === 0}
              >
                Checkout
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

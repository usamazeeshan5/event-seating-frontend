import { useSeating } from '../../context/SeatingContext';
import { formatPrice, getSeatPrice, getPriceTierLabel, canSelectSeat } from '../../utils/seatUtils';
import './SeatDetails.css';

export function SeatDetails() {
  const { state, getSeatById, isSeatSelected, canSelectMore, dispatch } = useSeating();

  // Show details for focused or hovered seat
  const seatId = state.focusedSeatId ?? state.hoveredSeatId;
  const seat = seatId ? getSeatById(seatId) : null;

  if (!seat) {
    return (
      <div className="seat-details seat-details--empty">
        <p className="seat-details__placeholder">
          Click or focus on a seat to view details
        </p>
        <div className="seat-details__instructions">
          <p><strong>Controls:</strong></p>
          <ul>
            <li>Click: Select/deselect seat</li>
            <li>Drag: Pan the map</li>
            <li>Scroll: Zoom in/out</li>
            <li>Arrow keys: Navigate seats</li>
            <li>Enter/Space: Select focused seat</li>
          </ul>
        </div>
      </div>
    );
  }

  const isSelected = isSeatSelected(seat.id);
  const price = getSeatPrice(seat.priceTier);
  const canSelect = canSelectSeat(seat.status);

  const handleToggle = () => {
    if (canSelect || isSelected) {
      dispatch({ type: 'TOGGLE_SEAT', payload: seat.id });
    }
  };

  return (
    <div className="seat-details" role="region" aria-label="Seat details">
      <h3 className="seat-details__title">Seat Details</h3>

      <dl className="seat-details__info">
        <div className="seat-details__row">
          <dt>Section</dt>
          <dd>{seat.sectionLabel}</dd>
        </div>
        <div className="seat-details__row">
          <dt>Row</dt>
          <dd>{seat.rowIndex}</dd>
        </div>
        <div className="seat-details__row">
          <dt>Seat</dt>
          <dd>{seat.col}</dd>
        </div>
        <div className="seat-details__row">
          <dt>Price</dt>
          <dd>
            {formatPrice(price)}
            <span className="seat-details__tier">({getPriceTierLabel(seat.priceTier)})</span>
          </dd>
        </div>
        <div className="seat-details__row">
          <dt>Status</dt>
          <dd>
            <span className={`seat-details__status seat-details__status--${isSelected ? 'selected' : seat.status}`}>
              {isSelected ? 'Selected' : seat.status.charAt(0).toUpperCase() + seat.status.slice(1)}
            </span>
          </dd>
        </div>
      </dl>

      {canSelect && !isSelected && !canSelectMore() && (
        <p className="seat-details__warning">
          Maximum 8 seats selected. Deselect a seat to select this one.
        </p>
      )}

      <button
        className={`seat-details__action ${isSelected ? 'seat-details__action--deselect' : ''}`}
        onClick={handleToggle}
        disabled={!canSelect && !isSelected}
        aria-pressed={isSelected}
      >
        {isSelected ? 'Remove from Selection' : canSelect ? 'Add to Selection' : 'Not Available'}
      </button>
    </div>
  );
}

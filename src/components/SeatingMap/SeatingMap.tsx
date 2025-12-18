import { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { useSeating } from '../../context/SeatingContext';
import type { Venue, SeatWithLocation } from '../../types/venue';
import { SEAT_COLORS } from '../../types/venue';
import { findSeatAtPosition, canSelectSeat, buildSeatMap, getAllSeats } from '../../utils/seatUtils';
import './SeatingMap.css';

const SEAT_RADIUS = 7;
const MIN_SCALE = 0.1;
const MAX_SCALE = 3;
const ZOOM_SENSITIVITY = 0.001;

interface SeatingMapProps {
  venue: Venue;
}

export function SeatingMap({ venue }: SeatingMapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { state, dispatch, isSeatSelected } = useSeating();

  // Viewport state
  const [scale, setScale] = useState(0.3);
  const [offset, setOffset] = useState({ x: 50, y: 50 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [canvasSize, setCanvasSize] = useState({ width: 800, height: 600 });

  // Memoize seat map for O(1) lookups
  const seatMap = useMemo(() => buildSeatMap(venue), [venue]);
  const allSeats = useMemo(() => getAllSeats(venue), [venue]);

  // Draw legend helper (defined before useEffect to avoid hoisting issues)
  const drawLegend = useCallback((ctx: CanvasRenderingContext2D, width: number) => {
    const legendItems = [
      { label: 'Available', color: SEAT_COLORS.available },
      { label: 'Reserved', color: SEAT_COLORS.reserved },
      { label: 'Sold', color: SEAT_COLORS.sold },
      { label: 'Held', color: SEAT_COLORS.held },
      { label: 'Selected', color: SEAT_COLORS.selected },
    ];

    const startX = width - 120;
    let y = 20;

    ctx.font = '12px system-ui';
    ctx.textAlign = 'left';

    for (const item of legendItems) {
      ctx.beginPath();
      ctx.arc(startX, y, 6, 0, Math.PI * 2);
      ctx.fillStyle = item.color;
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.fillText(item.label, startX + 15, y + 4);
      y += 22;
    }
  }, []);

  // Handle canvas resize
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        setCanvasSize({ width, height });
      }
    });

    resizeObserver.observe(container);
    return () => resizeObserver.disconnect();
  }, []);

  // Render canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas dimensions
    canvas.width = canvasSize.width * window.devicePixelRatio;
    canvas.height = canvasSize.height * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    // Clear canvas
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, canvasSize.width, canvasSize.height);

    // Save context state
    ctx.save();

    // Apply viewport transform
    ctx.translate(offset.x, offset.y);
    ctx.scale(scale, scale);

    // Draw section labels
    ctx.font = 'bold 14px system-ui';
    ctx.textAlign = 'center';
    for (const section of venue.sections) {
      ctx.fillStyle = '#ffffff';
      const firstRow = section.rows[0];
      if (firstRow && firstRow.seats.length > 0) {
        const midSeat = firstRow.seats[Math.floor(firstRow.seats.length / 2)];
        ctx.fillText(section.label, midSeat.x, section.rows[0].seats[0].y - 20);
      }
    }

    // Draw all seats
    for (const seat of allSeats) {
      const isSelected = isSeatSelected(seat.id);
      const isFocused = state.focusedSeatId === seat.id;
      const isHovered = state.hoveredSeatId === seat.id;

      // Determine seat color
      let color: string;
      if (isSelected) {
        color = SEAT_COLORS.selected;
      } else if (isFocused) {
        color = SEAT_COLORS.focused;
      } else {
        color = SEAT_COLORS[seat.status];
      }

      // Draw seat circle
      ctx.beginPath();
      ctx.arc(seat.x, seat.y, SEAT_RADIUS, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();

      // Draw border for selected/hovered/focused seats
      if (isSelected || isFocused || isHovered) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // Restore context state
    ctx.restore();

    // Draw legend
    drawLegend(ctx, canvasSize.width);

  }, [venue, allSeats, scale, offset, canvasSize, state.selectedSeatIds, state.focusedSeatId, state.hoveredSeatId, isSeatSelected, drawLegend]);

  // Get seat at canvas position
  const getSeatAtPosition = useCallback(
    (clientX: number, clientY: number): SeatWithLocation | null => {
      const canvas = canvasRef.current;
      if (!canvas) return null;

      const rect = canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;

      return findSeatAtPosition(x, y, venue, SEAT_RADIUS, scale, offset.x, offset.y);
    },
    [venue, scale, offset]
  );

  // Mouse event handlers
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
  }, [offset]);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (isDragging) {
        setOffset({
          x: e.clientX - dragStart.x,
          y: e.clientY - dragStart.y,
        });
      } else {
        // Update hovered seat
        const seat = getSeatAtPosition(e.clientX, e.clientY);
        dispatch({ type: 'SET_HOVERED_SEAT', payload: seat?.id ?? null });
      }
    },
    [isDragging, dragStart, getSeatAtPosition, dispatch]
  );

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      if (isDragging) return;

      const seat = getSeatAtPosition(e.clientX, e.clientY);
      if (seat && canSelectSeat(seat.status)) {
        dispatch({ type: 'TOGGLE_SEAT', payload: seat.id });
        dispatch({ type: 'SET_FOCUSED_SEAT', payload: seat.id });
      }
    },
    [isDragging, getSeatAtPosition, dispatch]
  );

  // Wheel zoom handler - using useEffect to attach with passive: false
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();

      const rect = canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      // Calculate new scale
      const delta = -e.deltaY * ZOOM_SENSITIVITY;
      setScale((prevScale) => {
        const newScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, prevScale * (1 + delta)));

        // Adjust offset to zoom toward mouse position
        const scaleFactor = newScale / prevScale;
        setOffset((prevOffset) => ({
          x: mouseX - (mouseX - prevOffset.x) * scaleFactor,
          y: mouseY - (mouseY - prevOffset.y) * scaleFactor,
        }));

        return newScale;
      });
    };

    canvas.addEventListener('wheel', handleWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', handleWheel);
  }, []);

  // Touch event handlers for mobile
  const [lastTouchDistance, setLastTouchDistance] = useState<number | null>(null);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      const touch = e.touches[0];
      setIsDragging(true);
      setDragStart({ x: touch.clientX - offset.x, y: touch.clientY - offset.y });
    } else if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      setLastTouchDistance(Math.sqrt(dx * dx + dy * dy));
    }
  }, [offset]);

  const handleTouchMove = useCallback(
    (e: React.TouchEvent) => {
      if (e.touches.length === 1 && isDragging) {
        const touch = e.touches[0];
        setOffset({
          x: touch.clientX - dragStart.x,
          y: touch.clientY - dragStart.y,
        });
      } else if (e.touches.length === 2 && lastTouchDistance !== null) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        const scaleFactor = distance / lastTouchDistance;
        const newScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale * scaleFactor));
        setScale(newScale);
        setLastTouchDistance(distance);
      }
    },
    [isDragging, dragStart, lastTouchDistance, scale]
  );

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 0) {
      // Single tap for selection
      if (!isDragging && e.changedTouches.length === 1) {
        const touch = e.changedTouches[0];
        const seat = getSeatAtPosition(touch.clientX, touch.clientY);
        if (seat && canSelectSeat(seat.status)) {
          dispatch({ type: 'TOGGLE_SEAT', payload: seat.id });
          dispatch({ type: 'SET_FOCUSED_SEAT', payload: seat.id });
        }
      }
      setIsDragging(false);
      setLastTouchDistance(null);
    }
  }, [isDragging, getSeatAtPosition, dispatch]);

  // Keyboard navigation
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      const { focusedSeatId } = state;

      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (focusedSeatId) {
          const seat = seatMap.get(focusedSeatId);
          if (seat && canSelectSeat(seat.status)) {
            dispatch({ type: 'TOGGLE_SEAT', payload: focusedSeatId });
          }
        }
        return;
      }

      // Arrow key navigation
      if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        return;
      }

      e.preventDefault();

      const currentSeat = focusedSeatId ? seatMap.get(focusedSeatId) : null;

      if (!currentSeat) {
        // Focus first available seat
        const firstAvailable = allSeats.find((s) => s.status === 'available');
        if (firstAvailable) {
          dispatch({ type: 'SET_FOCUSED_SEAT', payload: firstAvailable.id });
        }
        return;
      }

      // Find nearest seat in direction
      let bestSeat: SeatWithLocation | null = null;
      let bestDistance = Infinity;

      for (const seat of allSeats) {
        if (seat.id === currentSeat.id) continue;

        const dx = seat.x - currentSeat.x;
        const dy = seat.y - currentSeat.y;

        // Check if seat is in the right direction
        let isInDirection = false;
        switch (e.key) {
          case 'ArrowUp':
            isInDirection = dy < -5 && Math.abs(dx) < Math.abs(dy);
            break;
          case 'ArrowDown':
            isInDirection = dy > 5 && Math.abs(dx) < Math.abs(dy);
            break;
          case 'ArrowLeft':
            isInDirection = dx < -5 && Math.abs(dy) < Math.abs(dx);
            break;
          case 'ArrowRight':
            isInDirection = dx > 5 && Math.abs(dy) < Math.abs(dx);
            break;
        }

        if (isInDirection) {
          const distance = Math.sqrt(dx * dx + dy * dy);
          if (distance < bestDistance) {
            bestDistance = distance;
            bestSeat = seat;
          }
        }
      }

      if (bestSeat) {
        dispatch({ type: 'SET_FOCUSED_SEAT', payload: bestSeat.id });

        // Auto-scroll to keep focused seat visible
        const canvas = canvasRef.current;
        if (canvas) {
          const screenX = bestSeat.x * scale + offset.x;
          const screenY = bestSeat.y * scale + offset.y;
          const margin = 50;

          let newOffsetX = offset.x;
          let newOffsetY = offset.y;

          if (screenX < margin) {
            newOffsetX = offset.x + (margin - screenX);
          } else if (screenX > canvasSize.width - margin) {
            newOffsetX = offset.x - (screenX - canvasSize.width + margin);
          }

          if (screenY < margin) {
            newOffsetY = offset.y + (margin - screenY);
          } else if (screenY > canvasSize.height - margin) {
            newOffsetY = offset.y - (screenY - canvasSize.height + margin);
          }

          if (newOffsetX !== offset.x || newOffsetY !== offset.y) {
            setOffset({ x: newOffsetX, y: newOffsetY });
          }
        }
      }
    },
    [state, seatMap, allSeats, dispatch, scale, offset, canvasSize]
  );

  // Zoom controls
  const handleZoomIn = () => {
    setScale((s) => Math.min(MAX_SCALE, s * 1.2));
  };

  const handleZoomOut = () => {
    setScale((s) => Math.max(MIN_SCALE, s / 1.2));
  };

  const handleResetView = () => {
    setScale(0.3);
    setOffset({ x: 50, y: 50 });
  };

  return (
    <div className="seating-map" ref={containerRef}>
      <canvas
        ref={canvasRef}
        className="seating-map__canvas"
        style={{ width: canvasSize.width, height: canvasSize.height }}
        tabIndex={0}
        role="application"
        aria-label={`Seating map for ${venue.name}. Use arrow keys to navigate seats, Enter or Space to select.`}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onClick={handleClick}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onKeyDown={handleKeyDown}
      />
      <div className="seating-map__controls">
        <button
          onClick={handleZoomIn}
          aria-label="Zoom in"
          className="seating-map__control-btn"
        >
          +
        </button>
        <button
          onClick={handleZoomOut}
          aria-label="Zoom out"
          className="seating-map__control-btn"
        >
          -
        </button>
        <button
          onClick={handleResetView}
          aria-label="Reset view"
          className="seating-map__control-btn"
        >
          Reset
        </button>
      </div>
      <div className="seating-map__info">
        <span>Zoom: {Math.round(scale * 100)}%</span>
        <span>Seats: {allSeats.length.toLocaleString()}</span>
      </div>
    </div>
  );
}

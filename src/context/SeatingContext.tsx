import {
  createContext,
  useContext,
  useReducer,
  useEffect,
  useRef,
  type ReactNode,
  type Dispatch,
} from 'react';
import type { Venue, SeatWithLocation } from '../types/venue';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { MAX_SELECTED_SEATS } from '../constants';

// State types
interface SeatingState {
  venue: Venue | null;
  isLoading: boolean;
  error: string | null;
  selectedSeatIds: string[];
  focusedSeatId: string | null;
  hoveredSeatId: string | null;
}

// Action types
type SeatingAction =
  | { type: 'SET_VENUE'; payload: Venue }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'SELECT_SEAT'; payload: string }
  | { type: 'DESELECT_SEAT'; payload: string }
  | { type: 'TOGGLE_SEAT'; payload: string }
  | { type: 'SET_FOCUSED_SEAT'; payload: string | null }
  | { type: 'SET_HOVERED_SEAT'; payload: string | null }
  | { type: 'CLEAR_SELECTION' }
  | { type: 'RESTORE_SELECTION'; payload: string[] };

// Initial state
const initialState: SeatingState = {
  venue: null,
  isLoading: true,
  error: null,
  selectedSeatIds: [],
  focusedSeatId: null,
  hoveredSeatId: null,
};

// Reducer
function seatingReducer(state: SeatingState, action: SeatingAction): SeatingState {
  switch (action.type) {
    case 'SET_VENUE':
      return { ...state, venue: action.payload, isLoading: false, error: null };

    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };

    case 'SET_ERROR':
      return { ...state, error: action.payload, isLoading: false };

    case 'SELECT_SEAT':
      if (state.selectedSeatIds.length >= MAX_SELECTED_SEATS) {
        return state;
      }
      if (state.selectedSeatIds.includes(action.payload)) {
        return state;
      }
      return {
        ...state,
        selectedSeatIds: [...state.selectedSeatIds, action.payload],
      };

    case 'DESELECT_SEAT':
      return {
        ...state,
        selectedSeatIds: state.selectedSeatIds.filter((id) => id !== action.payload),
      };

    case 'TOGGLE_SEAT': {
      const isSelected = state.selectedSeatIds.includes(action.payload);
      if (isSelected) {
        return {
          ...state,
          selectedSeatIds: state.selectedSeatIds.filter((id) => id !== action.payload),
        };
      }
      if (state.selectedSeatIds.length >= MAX_SELECTED_SEATS) {
        return state;
      }
      return {
        ...state,
        selectedSeatIds: [...state.selectedSeatIds, action.payload],
      };
    }

    case 'SET_FOCUSED_SEAT':
      return { ...state, focusedSeatId: action.payload };

    case 'SET_HOVERED_SEAT':
      return { ...state, hoveredSeatId: action.payload };

    case 'CLEAR_SELECTION':
      return { ...state, selectedSeatIds: [] };

    case 'RESTORE_SELECTION':
      return { ...state, selectedSeatIds: action.payload.slice(0, MAX_SELECTED_SEATS) };

    default:
      return state;
  }
}

// Context types
interface SeatingContextValue {
  state: SeatingState;
  dispatch: Dispatch<SeatingAction>;
  getSeatById: (seatId: string) => SeatWithLocation | null;
  isSeatSelected: (seatId: string) => boolean;
  canSelectMore: () => boolean;
}

const SeatingContext = createContext<SeatingContextValue | null>(null);

// Provider component
interface SeatingProviderProps {
  children: ReactNode;
}

export function SeatingProvider({ children }: SeatingProviderProps) {
  const [state, dispatch] = useReducer(seatingReducer, initialState);
  const [persistedSelection, setPersistedSelection] = useLocalStorage<string[]>(
    'seating-selection',
    []
  );
  const hasRestoredRef = useRef(false);

  // Restore selection from localStorage on mount
  useEffect(() => {
    if (!hasRestoredRef.current && persistedSelection.length > 0) {
      dispatch({ type: 'RESTORE_SELECTION', payload: persistedSelection });
      hasRestoredRef.current = true;
    }
  }, [persistedSelection]);

  // Persist selection to localStorage whenever it changes
  useEffect(() => {
    setPersistedSelection(state.selectedSeatIds);
  }, [state.selectedSeatIds, setPersistedSelection]);

  // Helper to get seat by ID with location info
  const getSeatById = (seatId: string): SeatWithLocation | null => {
    if (!state.venue) return null;

    for (const section of state.venue.sections) {
      for (const row of section.rows) {
        for (const seat of row.seats) {
          if (seat.id === seatId) {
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
  };

  const isSeatSelected = (seatId: string): boolean => {
    return state.selectedSeatIds.includes(seatId);
  };

  const canSelectMore = (): boolean => {
    return state.selectedSeatIds.length < MAX_SELECTED_SEATS;
  };

  const value: SeatingContextValue = {
    state,
    dispatch,
    getSeatById,
    isSeatSelected,
    canSelectMore,
  };

  return (
    <SeatingContext.Provider value={value}>{children}</SeatingContext.Provider>
  );
}

// Hook to use the context
// eslint-disable-next-line react-refresh/only-export-components
export function useSeating(): SeatingContextValue {
  const context = useContext(SeatingContext);
  if (!context) {
    throw new Error('useSeating must be used within a SeatingProvider');
  }
  return context;
}

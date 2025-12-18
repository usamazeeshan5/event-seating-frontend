import { useEffect } from 'react';
import { useSeating } from '../context/SeatingContext';
import type { Venue } from '../types/venue';

export function useVenueData() {
  const { state, dispatch } = useSeating();

  useEffect(() => {
    let isMounted = true;

    async function fetchVenue() {
      dispatch({ type: 'SET_LOADING', payload: true });

      try {
        const response = await fetch('/venue.json');

        if (!response.ok) {
          throw new Error(`Failed to load venue data: ${response.status}`);
        }

        const data: Venue = await response.json();

        if (isMounted) {
          dispatch({ type: 'SET_VENUE', payload: data });
        }
      } catch (error) {
        if (isMounted) {
          const message = error instanceof Error ? error.message : 'Unknown error';
          dispatch({ type: 'SET_ERROR', payload: message });
        }
      }
    }

    fetchVenue();

    return () => {
      isMounted = false;
    };
  }, [dispatch]);

  return {
    venue: state.venue,
    isLoading: state.isLoading,
    error: state.error,
  };
}

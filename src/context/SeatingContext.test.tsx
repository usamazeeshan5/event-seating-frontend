import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { SeatingProvider, useSeating } from './SeatingContext';
import { MAX_SELECTED_SEATS } from '../constants';
import type { ReactNode } from 'react';

const wrapper = ({ children }: { children: ReactNode }) => (
  <SeatingProvider>{children}</SeatingProvider>
);

describe('SeatingContext', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('initial state', () => {
    it('has no selected seats initially', () => {
      const { result } = renderHook(() => useSeating(), { wrapper });
      expect(result.current.state.selectedSeatIds).toEqual([]);
    });

    it('is in loading state initially', () => {
      const { result } = renderHook(() => useSeating(), { wrapper });
      expect(result.current.state.isLoading).toBe(true);
    });

    it('has no venue initially', () => {
      const { result } = renderHook(() => useSeating(), { wrapper });
      expect(result.current.state.venue).toBeNull();
    });
  });

  describe('seat selection', () => {
    it('can select a seat', () => {
      const { result } = renderHook(() => useSeating(), { wrapper });

      act(() => {
        result.current.dispatch({ type: 'SELECT_SEAT', payload: 'A-1-01' });
      });

      expect(result.current.state.selectedSeatIds).toContain('A-1-01');
    });

    it('can deselect a seat', () => {
      const { result } = renderHook(() => useSeating(), { wrapper });

      act(() => {
        result.current.dispatch({ type: 'SELECT_SEAT', payload: 'A-1-01' });
        result.current.dispatch({ type: 'DESELECT_SEAT', payload: 'A-1-01' });
      });

      expect(result.current.state.selectedSeatIds).not.toContain('A-1-01');
    });

    it('can toggle a seat', () => {
      const { result } = renderHook(() => useSeating(), { wrapper });

      // Toggle on
      act(() => {
        result.current.dispatch({ type: 'TOGGLE_SEAT', payload: 'A-1-01' });
      });
      expect(result.current.state.selectedSeatIds).toContain('A-1-01');

      // Toggle off
      act(() => {
        result.current.dispatch({ type: 'TOGGLE_SEAT', payload: 'A-1-01' });
      });
      expect(result.current.state.selectedSeatIds).not.toContain('A-1-01');
    });

    it('enforces maximum seat limit', () => {
      const { result } = renderHook(() => useSeating(), { wrapper });

      // Select MAX_SELECTED_SEATS
      act(() => {
        for (let i = 1; i <= MAX_SELECTED_SEATS; i++) {
          result.current.dispatch({ type: 'SELECT_SEAT', payload: `A-1-${i.toString().padStart(2, '0')}` });
        }
      });

      expect(result.current.state.selectedSeatIds.length).toBe(MAX_SELECTED_SEATS);

      // Try to select one more
      act(() => {
        result.current.dispatch({ type: 'SELECT_SEAT', payload: 'A-1-99' });
      });

      // Should still be at max
      expect(result.current.state.selectedSeatIds.length).toBe(MAX_SELECTED_SEATS);
      expect(result.current.state.selectedSeatIds).not.toContain('A-1-99');
    });

    it('can clear all selections', () => {
      const { result } = renderHook(() => useSeating(), { wrapper });

      act(() => {
        result.current.dispatch({ type: 'SELECT_SEAT', payload: 'A-1-01' });
        result.current.dispatch({ type: 'SELECT_SEAT', payload: 'A-1-02' });
        result.current.dispatch({ type: 'CLEAR_SELECTION' });
      });

      expect(result.current.state.selectedSeatIds).toEqual([]);
    });
  });

  describe('helper functions', () => {
    it('isSeatSelected returns correct value', () => {
      const { result } = renderHook(() => useSeating(), { wrapper });

      act(() => {
        result.current.dispatch({ type: 'SELECT_SEAT', payload: 'A-1-01' });
      });

      expect(result.current.isSeatSelected('A-1-01')).toBe(true);
      expect(result.current.isSeatSelected('A-1-02')).toBe(false);
    });

    it('canSelectMore returns correct value', () => {
      const { result } = renderHook(() => useSeating(), { wrapper });

      expect(result.current.canSelectMore()).toBe(true);

      // Fill up selection
      act(() => {
        for (let i = 1; i <= MAX_SELECTED_SEATS; i++) {
          result.current.dispatch({ type: 'SELECT_SEAT', payload: `A-1-${i.toString().padStart(2, '0')}` });
        }
      });

      expect(result.current.canSelectMore()).toBe(false);
    });
  });

  describe('focus management', () => {
    it('can set focused seat', () => {
      const { result } = renderHook(() => useSeating(), { wrapper });

      act(() => {
        result.current.dispatch({ type: 'SET_FOCUSED_SEAT', payload: 'A-1-01' });
      });

      expect(result.current.state.focusedSeatId).toBe('A-1-01');
    });

    it('can clear focused seat', () => {
      const { result } = renderHook(() => useSeating(), { wrapper });

      act(() => {
        result.current.dispatch({ type: 'SET_FOCUSED_SEAT', payload: 'A-1-01' });
        result.current.dispatch({ type: 'SET_FOCUSED_SEAT', payload: null });
      });

      expect(result.current.state.focusedSeatId).toBeNull();
    });
  });
});

import { SeatingProvider } from './context/SeatingContext';
import { useVenueData } from './hooks/useVenueData';
import { SeatingMap } from './components/SeatingMap/SeatingMap';
import { SeatDetails } from './components/SeatDetails/SeatDetails';
import { SelectionSummary } from './components/SelectionSummary/SelectionSummary';
import './App.css';

function SeatingApp() {
  const { venue, isLoading, error } = useVenueData();

  if (isLoading) {
    return (
      <div className="app__loading" role="status" aria-live="polite">
        <div className="app__spinner" aria-hidden="true"></div>
        <p>Loading venue data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="app__error" role="alert">
        <h2>Error Loading Venue</h2>
        <p>{error}</p>
        <button onClick={() => window.location.reload()}>Retry</button>
      </div>
    );
  }

  if (!venue) {
    return (
      <div className="app__error" role="alert">
        <h2>No Venue Data</h2>
        <p>Unable to load venue information.</p>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="app__header">
        <h1 className="app__title">{venue.name}</h1>
        <p className="app__subtitle">Select up to 8 seats for your event</p>
      </header>

      <main className="app__main">
        <div className="app__map-container">
          <SeatingMap venue={venue} />
        </div>

        <aside className="app__sidebar">
          <SeatDetails />
          <SelectionSummary />
        </aside>
      </main>

      {/* Screen reader announcements */}
      <div
        className="sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      />
    </div>
  );
}

function App() {
  return (
    <SeatingProvider>
      <SeatingApp />
    </SeatingProvider>
  );
}

export default App;

// Script to generate venue.json with ~15,000 seats
const fs = require('fs');
const path = require('path');

const STATUSES = ['available', 'reserved', 'sold', 'held'];

function generateVenue() {
  const venue = {
    venueId: 'arena-01',
    name: 'Metropolis Arena',
    map: { width: 3800, height: 1900 },
    sections: []
  };

  // Create arena-style layout with sections around a central stage
  // Target: ~15,400 seats total
  const sectionConfigs = [
    // Lower bowl - premium pricing (3 sections x 25 rows x 40 seats = 3,000)
    { id: 'A', label: 'Lower Bowl A', x: 50, y: 50, rows: 25, seatsPerRow: 40, priceTier: 1 },
    { id: 'B', label: 'Lower Bowl B', x: 800, y: 50, rows: 25, seatsPerRow: 40, priceTier: 1 },
    { id: 'C', label: 'Lower Bowl C', x: 1550, y: 50, rows: 25, seatsPerRow: 40, priceTier: 1 },

    // Middle sections - standard pricing (4 sections x 30 rows x 45 seats = 5,400)
    { id: 'D', label: 'Middle D', x: 50, y: 550, rows: 30, seatsPerRow: 45, priceTier: 2 },
    { id: 'E', label: 'Middle E', x: 900, y: 550, rows: 30, seatsPerRow: 45, priceTier: 2 },
    { id: 'F', label: 'Middle F', x: 1750, y: 550, rows: 30, seatsPerRow: 45, priceTier: 2 },
    { id: 'G', label: 'Middle G', x: 2600, y: 550, rows: 30, seatsPerRow: 45, priceTier: 2 },

    // Upper sections - economy pricing (4 sections x 35 rows x 50 seats = 7,000)
    { id: 'H', label: 'Upper H', x: 50, y: 1150, rows: 35, seatsPerRow: 50, priceTier: 3 },
    { id: 'I', label: 'Upper I', x: 1000, y: 1150, rows: 35, seatsPerRow: 50, priceTier: 3 },
    { id: 'J', label: 'Upper J', x: 1950, y: 1150, rows: 35, seatsPerRow: 50, priceTier: 3 },
    { id: 'K', label: 'Upper K', x: 2900, y: 1150, rows: 35, seatsPerRow: 50, priceTier: 3 },
  ];

  let totalSeats = 0;
  const seatRadius = 8;
  const seatSpacing = 18;

  sectionConfigs.forEach(config => {
    const section = {
      id: config.id,
      label: config.label,
      transform: { x: config.x, y: config.y, scale: 1 },
      rows: []
    };

    for (let rowIdx = 1; rowIdx <= config.rows; rowIdx++) {
      const row = {
        index: rowIdx,
        seats: []
      };

      for (let seatCol = 1; seatCol <= config.seatsPerRow; seatCol++) {
        // Randomly assign status with most being available
        const rand = Math.random();
        let status;
        if (rand < 0.7) status = 'available';
        else if (rand < 0.85) status = 'sold';
        else if (rand < 0.95) status = 'reserved';
        else status = 'held';

        const seat = {
          id: `${config.id}-${rowIdx}-${String(seatCol).padStart(2, '0')}`,
          col: seatCol,
          x: config.x + (seatCol - 1) * seatSpacing,
          y: config.y + (rowIdx - 1) * seatSpacing,
          priceTier: config.priceTier,
          status: status
        };

        row.seats.push(seat);
        totalSeats++;
      }

      section.rows.push(row);
    }

    venue.sections.push(section);
  });

  console.log(`Generated ${totalSeats} seats across ${venue.sections.length} sections`);

  // Write to public folder
  const outputPath = path.join(__dirname, '..', 'public', 'venue.json');
  fs.writeFileSync(outputPath, JSON.stringify(venue, null, 2));
  console.log(`Written to ${outputPath}`);
}

generateVenue();

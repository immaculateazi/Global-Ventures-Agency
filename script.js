// app.js - handles UI interactions, mock flight results, and template for real API
document.addEventListener('DOMContentLoaded', () => {
  // Elements
  const passDecr = document.getElementById('pass-decr');
  const passIncr = document.getElementById('pass-incr');
  const passCount = document.getElementById('pass-count');
  const passengersInput = document.getElementById('passengers');
  const form = document.getElementById('bookingForm');
  const resultsList = document.getElementById('resultsList');
  const loader = document.getElementById('loader');
  const pagination = document.getElementById('pagination');
  const prevPage = document.getElementById('prevPage');
  const nextPage = document.getElementById('nextPage');
  const pageInfo = document.getElementById('pageInfo');
  const resultsTitle = document.getElementById('resultsTitle');
  const modalBackdrop = document.getElementById('modalBackdrop');
  const summary = document.getElementById('summary');
  const modalClose = document.getElementById('modalClose');
  const modalConfirm = document.getElementById('modalConfirm');

  // simple state
  let passengers = 1;
  let currentPage = 1;
  const pageSize = 5;
  let currentResults = [];

  function updatePassengers() {
    passCount.textContent = passengers;
    passengersInput.value = passengers;
  }
  passDecr.addEventListener('click', () => {
    if (passengers > 1) passengers--;
    updatePassengers();
  });
  passIncr.addEventListener('click', () => {
    if (passengers < 9) passengers++;
    updatePassengers();
  });

  // Mock data generator (simulate real flight results)
  function generateMockResults(from, to, depart, passengers, num = 12) {
    // simple deterministic seed based on input for variety
    const airlines = ['Air Nova', 'GlobalAir', 'SkyLuxe', 'SunWings', 'InterGlobe'];
    const durations = [6, 8, 10, 12, 14];
    const basePrice = 300; // USD baseline
    const results = [];
    for (let i = 0; i < num; i++) {
      const airline = airlines[i % airlines.length];
      const departTime = new Date(depart);
      departTime.setHours(6 + (i % 12), 15 * (i % 4));
      const arrive = new Date(departTime);
      arrive.setHours(departTime.getHours() + durations[i % durations.length]);
      const stops = (i % 3); // 0,1,2 stops
      const price = Math.round((basePrice + (i * 45) + (stops * 60)) * passengers);
      results.push({
        // CORRECTION 1: Used backticks for template literal
        id: `mock-${i}-${from}-${to}`,
        airline,
        // CORRECTION 2: Used backticks for template literal
        flightNumber: `${airline.slice(0,2).toUpperCase()}${100 + i}`,
        from,
        to,
        departAt: departTime.toISOString(),
        arriveAt: arrive.toISOString(),
        stops,
        durationHours: durations[i % durations.length],
        price,
        currency: 'USD',
        bookingLink: '#'
      });
    }
    return results;
  }

  // Render results with pagination
  function renderResults(results, page = 1) {
    resultsList.innerHTML = '';
    if (!results || results.length === 0) {
      resultsList.innerHTML = '<li class="empty">No flights found. Try a different date or route.</li>';
      pagination.hidden = true;
      return;
    }

    const start = (page - 1) * pageSize;
    const paged = results.slice(start, start + pageSize);

    paged.forEach(r => {
      const li = document.createElement('li');
      li.innerHTML = `
        <div class="flight-left">
          <div style="font-weight:800">${r.from} → ${r.to}</div>
          <div style="color:var(--muted); font-size:13px">${new Date(r.departAt).toLocaleString()} — ${new Date(r.arriveAt).toLocaleString()} • ${r.durationHours}h • ${r.stops} ${r.stops === 1 ? 'stop' : 'stops'}</div>
          <div style="margin-top:8px; color:var(--muted); font-size:13px">${r.airline} • ${r.flightNumber}</div>
        </div>
        <div style="text-align:right; min-width:120px;">
          <div class="price">${r.currency} ${r.price.toLocaleString()}</div>
          <div style="margin-top:8px"><button class="btn-secondary viewDetails" data-id="${r.id}">View</button> <a class="btn-primary" href="${r.bookingLink}" aria-label="Book this flight">Book</a></div>
        </div>
      `;
      resultsList.appendChild(li);
    });

    // pagination
    const totalPages = Math.ceil(results.length / pageSize);
    if (totalPages > 1) {
      pagination.hidden = false;
      // CORRECTION 3: Used backticks for template literal
      pageInfo.textContent = `Page ${page} of ${totalPages}`;
      prevPage.disabled = page <= 1;
      nextPage.disabled = page >= totalPages;
    } else {
      pagination.hidden = true;
    }

    // attach view detail handlers
    document.querySelectorAll('.viewDetails').forEach(btn => {
      btn.addEventListener('click', (ev) => {
        const id = ev.currentTarget.getAttribute('data-id');
        const found = results.find(x => x.id === id);
        if (found) openSummary(found);
      });
    });
  }

  function openSummary(flight) {
    summary.innerHTML = `
      <p><strong>${flight.airline} ${flight.flightNumber}</strong></p>
      <p>${flight.from} → ${flight.to}</p>
      <p>Departure: ${new Date(flight.departAt).toLocaleString()}</p>
      <p>Arrival: ${new Date(flight.arriveAt).toLocaleString()}</p>
      <p>Duration: ${flight.durationHours}h • ${flight.stops} ${flight.stops === 1 ? 'stop' : 'stops'}</p>
      <p style="margin-top:8px; font-weight:800">${flight.currency} ${flight.price.toLocaleString()}</p>
    `;
    modalBackdrop.style.display = 'flex';
    modalBackdrop.setAttribute('aria-hidden', 'false');
  }
  modalClose.addEventListener('click', () => {
    modalBackdrop.style.display = 'none';
    modalBackdrop.setAttribute('aria-hidden', 'true');
  });
  modalConfirm.addEventListener('click', () => {
    alert('Proceeding to booking (demo).');
    modalBackdrop.style.display = 'none';
    modalBackdrop.setAttribute('aria-hidden', 'true');
  });

  // Pagination handlers
  prevPage && prevPage.addEventListener('click', () => {
    if (currentPage > 1) currentPage--;
    renderResults(currentResults, currentPage);
  });
  nextPage && nextPage.addEventListener('click', () => {
    const totalPages = Math.ceil(currentResults.length / pageSize);
    if (currentPage < totalPages) currentPage++;
    renderResults(currentResults, currentPage);
  });

  // Lightweight validation and search flow
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const from = form.from.value.trim();
    const to = form.to.value.trim();
    const depart = form.depart.value;
    const ret = form.return.value;
    const cls = form['class'].value;
    const pass = parseInt(form.passengers.value || "1", 10) || 1;

    if (!from || !to) {
      alert('Please enter both origin and destination.');
      return;
    }
    if (!depart) {
      alert('Select a departure date.');
      return;
    }

    // Update UI
    // CORRECTION 4: Used backticks for template literal
    resultsTitle.textContent = `Search Results: ${from} → ${to} (${new Date(depart).toLocaleDateString()})`;
    loader.hidden = false;
    resultsList.innerHTML = '';
    pagination.hidden = true;

    // Try to fetch from a real API (template). If it fails or not configured, fallback to mock results.
    try {
      // Uncomment and configure the section below to connect to a real flights API.
      // -------------------------
      // const API_URL = 'https://api.example.com/flights/search'; // <-- replace with real endpoint
      // const API_KEY = 'YOUR_API_KEY_HERE'; // <-- add your API key
      //
      // const query = new URLSearchParams({
      //   from: from,
      //   to: to,
      //   depart: depart,
      //   return: ret || '',
      //   passengers: pass,
      //   cabin: cls.toLowerCase()
      // }).toString();
      //
      // // Use backticks if you uncomment this section for URL construction
      // // const res = await fetch(`${API_URL}?${query}`, { 
      // //   headers: {
      // //     'Content-Type': 'application/json',
      // //     'Authorization': `Bearer ${API_KEY}` // Use backticks here too
      // //   }
      // // });
      // // if (!res.ok) throw new Error('API request failed: ' + res.status);
      // // const data = await res.json();
      // // // Transform provider-specific data into the UI model expected by renderResults.
      // // currentResults = transformProviderDataToResults(data);
      // -------------------------

      // Simulate network time for demo
      await new Promise(r => setTimeout(r, 600));

      // Use mock results as fallback or default for demo
      currentResults = generateMockResults(from, to, depart, pass, 18);
      currentPage = 1;
      renderResults(currentResults, currentPage);

    } catch (err) {
      // If API call fails, show fallback mock results and a friendly message.
      console.error('Search failed, using local mock results:', err);
      currentResults = generateMockResults(from, to, depart, pass, 10);
      currentPage = 1;
      renderResults(currentResults, currentPage);
      alert('Could not reach the flights API. Showing demo results instead.');
    } finally {
      loader.hidden = true;
    }
  });

  // Templates for transforming provider API responses:
  // NOTE: When you wire a real provider, implement transformProviderDataToResults(data)
  // that takes the provider's JSON and returns an array of objects matching the mock:
  // {
  //   id, airline, flightNumber, from, to, departAt, arriveAt, stops, durationHours, price, currency, bookingLink
  // }
  // This keeps UI code unchanged.

  // accessible shortcut: open booking if header CTA clicked
  document.getElementById('open-booking-shortcut').addEventListener('click', () => {
    document.getElementById('from').focus();
    window.scrollTo({ top: document.getElementById('book').offsetTop - 20, behavior: 'smooth' });
  });

  // keyboard: ESC to close modal
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalBackdrop.style.display === 'flex') {
      modalBackdrop.style.display = 'none';
      modalBackdrop.setAttribute('aria-hidden', 'true');
    }
  });

  // Set year in footer
  document.getElementById('year').textContent = new Date().getFullYear();

  // Initial render: show an inviting placeholder
  resultsList.innerHTML = '<li class="empty">Search for flights above to see results here.</li>';
});
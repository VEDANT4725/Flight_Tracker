document.addEventListener("DOMContentLoaded", () => {
  const API_KEY = "0a227953ebae086da6edd29a1952ddb0"; 
  const API_URL = "https://api.aviationstack.com/v1/flights";

  let currentView = "search";
  let currentFetchedFlights = [];
  let favourites = JSON.parse(localStorage.getItem("flightFavourites")) || [];

  const tabSearch = document.getElementById("tabSearch");
  const tabFavourite = document.getElementById("tabFavourites");
  const searchPanel = document.getElementById("search-panel");
  const favouritesCount = document.getElementById("favourites-count");
  const favouritesPanel = document.getElementById("favourites_panel");

  const tabFlightNumber = document.getElementById("tabFlightNumber");
  const tabRoute = document.getElementById("tabRoute");

  const flightNumberInput = document.getElementById("flight_iata");
  const depInput = document.getElementById("dep_iata");
  const arrInput = document.getElementById("arr_iata");

  const Flightnumbersearch = document.getElementById("Flightnumbersearch");
  const routeSearch = document.getElementById("routeSearch");
  const searchFlighterBtn = document.getElementById("searchFlighterBtn");
  const searchRouteBtn = document.getElementById("searchRouteBtn");
  const resultContainer = document.getElementById("results");
  const loader = document.getElementById("loader");
  const messageEl = document.getElementById("message");

  const filterSection = document.getElementById("filter-section");
  const statusFilter = document.getElementById("status-filter");

  updateFavouritesCount();

  tabSearch.addEventListener("click", () => switchMainView("search"));
  tabFavourite.addEventListener("click", () => switchMainView("favourites"));

  tabFlightNumber.addEventListener("click", () => switchSearchTab("flight"));
  tabRoute.addEventListener("click", () => switchSearchTab("route"));

  searchFlighterBtn.addEventListener("click", () => {
    const flightData = flightNumberInput.value.trim();
    if (!flightData) {
      displayMessage("Please enter a flight IATA number", "error");
      return;
    }
    fetchFlights({ flight_iata: flightData });
  });

  searchRouteBtn.addEventListener("click", () => {
    const dep = depInput.value.trim();
    const arr = arrInput.value.trim();
    if (!dep || !arr) {
      displayMessage(
        "Please enter both departure and arrival IATA codes",
        "error"
      );
      return;
    }
    fetchFlights({ dep_iata: dep, arr_iata: arr });
  });

  function switchMainView(view) {
    currentView = view;
    if (view === "search") {
      tabSearch.classList.add("active");
      tabFavourite.classList.remove("active");
      searchPanel.classList.remove("hidden");
      favouritesPanel.classList.add("hidden");
      renderResult();
    } else {
      tabFavourite.classList.add("active");
      tabSearch.classList.remove("active");
      searchPanel.classList.add("hidden");
      favouritesPanel.classList.remove("hidden");
      renderFavourites();
    }
  }

  function switchSearchTab(tab) {
    if (tab === "flight") {
      tabFlightNumber.classList.add("active");
      tabRoute.classList.remove("active");
      Flightnumbersearch.classList.remove("hidden");
      routeSearch.classList.add("hidden");
    } else {
      tabRoute.classList.add("active");
      tabFlightNumber.classList.remove("active");
      routeSearch.classList.remove("hidden");
      Flightnumbersearch.classList.add("hidden");
    }
  }

  async function fetchFlights(params) {
    clearResults();
    showLoader(true);

    const queryParams = new URLSearchParams({
      access_key: API_KEY,
      ...params,
    }).toString();

    try {
      const response = await fetch(`${API_URL}?${queryParams}`);
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

      const data = await response.json();
      if (data.error) throw new Error(data.error.info || "API error occurred");

      currentFetchedFlights = data.data || [];

      if (currentFetchedFlights.length > 0) {
        renderResult();
        filterSection.classList.remove("hidden");
      } else {
        displayMessage("No flights for your search criteria", "info");
        filterSection.classList.add("hidden");
      }
    } catch (error) {
      console.error("Fetch error:", error);
      displayMessage(`Error: ${error.message}`, "error");
    } finally {
      showLoader(false);
    }
  }

  function showLoader(show) {
    loader.style.display = show ? "flex" : "none";
    if (show) messageEl.classList.add("hidden");
  }

  function clearResults() {
    resultContainer.innerHTML = "";
  }

  function displayMessage(message, type = "info") {
    clearResults();
    const colorClass = type === "error" ? "text-red-500" : "text-gray-500";
    resultContainer.innerHTML = `
      <div class="text-center py-10">
        <p class="${colorClass}">${message}</p>
      </div>
    `;
  }

  function renderResult() {
    const filterValue = statusFilter.value;
    let flightsToDisplay = currentFetchedFlights;

    if (filterValue !== "all") {
      flightsToDisplay = currentFetchedFlights.filter((flight) => {
        if (filterValue === "delayed") {
          return (
            flight.flight_status === "delayed" ||
            (flight.departure && flight.departure.delay > 0) ||
            (flight.arrival && flight.arrival.delay > 0)
          );
        }
        return flight.flight_status === filterValue;
      });
    }

    if (flightsToDisplay.length > 0) {
      displayFlights(flightsToDisplay);
    } else {
      displayMessage("No flights match the current filter.", "info");
    }
  }

  function displayFlights(flights) {
    clearResults();
    flights.forEach((flight) => {
      const flightCard = createFlightCard(flight);
      resultContainer.appendChild(flightCard);
    });
  }

function createFlightCard(flight) {
  const { departure, arrival, airline, flight: flightInfo, flight_status } =
    flight;
  const flightIata = flightInfo?.iata || flightInfo?.number || "N/A";
  const isFavourite = favourites.includes(flightIata);

  const statusColor = {
    scheduled: "bg-blue-100 text-blue-800",
    "en-route": "bg-green-100 text-green-800",
    landed: "bg-purple-100 text-purple-800",
    cancelled: "bg-red-100 text-red-800",
    delayed: "bg-yellow-100 text-yellow-800",
  }[flight_status] || "bg-gray-100 text-gray-800";

  const formatTime = (dateString) =>
    dateString
      ? new Date(dateString).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        })
      : "N/A";

  const card = document.createElement("div");
  card.className = "bg-white p-6 rounded-2xl shadow-md relative";

  card.innerHTML = `
 
    <div class="absolute top-4 right-4 flex flex-col items-end gap-2">
      <!-- Heart Favourite Button -->
      <button 
        class="favourite-btn transition" 
        data-flight="${flightIata}"
        aria-label="Toggle Favourite"
      >
        <svg xmlns="http://www.w3.org/2000/svg"
             viewBox="0 0 24 24" 
             class="w-7 h-7 transition-colors duration-300 ${
               isFavourite ? "text-red-500 fill-red-500" : "text-gray-400 hover:text-red-400"
             }"
             stroke="currentColor" stroke-width="2"
             fill="${isFavourite ? "currentColor" : "none"}">
          <path stroke-linecap="round" stroke-linejoin="round"
            d="M12 21C12 21 4 13.5 4 8.5C4 5.462 6.462 3 9.5 3C11.245 3 12.735 4.007 13.5 5.354C14.265 4.007 15.755 3 17.5 3C20.538 3 23 5.462 23 8.5C23 13.5 15 21 15 21H12Z"/>
        </svg>
      </button>

     
      <span class="px-3 py-1 text-sm rounded-full ${statusColor}">
        ${flight_status || "Unknown"}
      </span>
    </div>

    
    <div class="mb-4 border-b border-gray-200 pb-4">
      <p class="text-lg font-semibold">${airline?.name || "N/A"}</p>
      <p class="text-sm text-gray-500">${flightIata}</p>
    </div>

    
    <div class="grid grid-cols-2 gap-4 text-sm">
      <div>
        <p class="font-medium">Departure</p>
        <p>${departure?.airport || "N/A"} (${departure?.iata || "?"})</p>
        <p>${formatTime(departure?.scheduled)}</p>
        ${departure?.delay ? `<p class="text-red-500">Delay: ${departure.delay} min</p>` : ""}
      </div>
      <div>
        <p class="font-medium">Arrival</p>
        <p>${arrival?.airport || "N/A"} (${arrival?.iata || "?"})</p>
        <p>${formatTime(arrival?.scheduled)}</p>
        ${arrival?.delay ? `<p class="text-red-500">Delay: ${arrival.delay} min</p>` : ""}
      </div>
    </div>
  `;

 
  card.querySelector(".favourite-btn").addEventListener("click", () => {
    toggleFavourite(flightIata);
    renderResult(); 
  });

  return card;
}




  function toggleFavourite(flightIata) {
    if (favourites.includes(flightIata)) {
      favourites = favourites.filter((f) => f !== flightIata);
    } else {
      favourites.push(flightIata);
    }
    localStorage.setItem("flightFavourites", JSON.stringify(favourites));
    updateFavouritesCount();
   
  }

  function updateFavouritesCount() {
    favouritesCount.textContent = favourites.length;
  }

  function renderFavourites() {
  const favContainer = document.getElementById("favourites");
  favContainer.innerHTML = "";

  favourites.forEach((iata) => {
    const favItem = document.createElement("div");
    favItem.className = "bg-white p-4 rounded-xl shadow-md flex justify-between items-center";

    favItem.innerHTML = `
      <div>
        <p class="font-semibold">${iata}</p>
      </div>
      <button 
        class="remove-fav bg-red-500 text-white px-3 py-1 rounded-lg hover:bg-red-600 transition"
        data-flight="${iata}">
        Remove
      </button>
    `;

    favContainer.appendChild(favItem);
  });

  favContainer.querySelectorAll(".remove-fav").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const flightIata = e.target.dataset.flight;
      toggleFavourite(flightIata); 
      renderResult(); 
      renderFavourites(); 
    });
  });
}


 
  statusFilter.addEventListener("change", renderResult);
});

// Stores the shows we get back from TVMaze
let allShows = [];

// Remembers which View details button opened the details panel
let lastFocusedButton = null;

// Removes HTML tags like <p> and <b> from TVMaze summaries
function removeHtmlTags(text) {
    if (!text) {
        return "No summary available.";
    }

    let cleanText = "";
    let insideTag = false;

    for (let i = 0; i < text.length; i++) {
        if (text[i] === "<") {
            insideTag = true;
        } else if (text[i] === ">") {
            insideTag = false;
        } else if (!insideTag) {
            cleanText = cleanText + text[i];
        }
    }

    return cleanText;
}

// Class to store the cleaned data for one TV show
class TVShow {
    constructor(showData) {
        this.id = showData.id;
        this.title = showData.name;
        this.genres = showData.genres;
        this.status = showData.status;
        this.premiered = showData.premiered;
        this.summary = removeHtmlTags(showData.summary);

        if (showData.rating && showData.rating.average) {
            this.rating = showData.rating.average;
        } else {
            this.rating = null;
        }

        if (showData.network) {
            this.network = showData.network.name;
        } else if (showData.webChannel) {
            this.network = showData.webChannel.name;
        } else {
            this.network = "Unknown";
        }

        if (showData.schedule && showData.schedule.days && showData.schedule.days.length > 0) {
            let days = showData.schedule.days.join(", ");
            let time = showData.schedule.time ? " at " + showData.schedule.time : "";
            this.schedule = days + time;
        } else {
            this.schedule = "Not listed";
        }

        if (showData.image) {
            this.poster = showData.image.medium;
        } else {
            this.poster = "https://via.placeholder.com/210x295?text=No+Poster";
        }
    }

    getRatingText() {
        if (this.rating !== null) {
            return this.rating + "/10";
        }
        return "Not rated";
    }

    getGenreText() {
        if (this.genres && this.genres.length > 0) {
            return this.genres.join(", ");
        }
        return "Uncategorized";
    }
}

// Fetches shows from TVMaze by search term and returns TVShow objects
async function fetchShows(searchTerm) {
    let url = "https://api.tvmaze.com/search/shows?q=" + encodeURIComponent(searchTerm);

    try {
        let response = await fetch(url);
        if (!response.ok) {
            throw new Error("Could not fetch shows from TVMaze.");
        }

        let rawData = await response.json();
        let showList = [];

        for (let item of rawData) {
            let newShow = new TVShow(item.show);
            showList.push(newShow);
        }

        return showList;
    } catch (error) {
        let statsBar = document.getElementById("stats-bar");
        statsBar.textContent = "Error loading shows from TVMaze. Please try again.";
        return null;
    }
}

// Fetches details and cast for one show by its ID
async function fetchShowDetails(showId) {
    let url = "https://api.tvmaze.com/shows/" + showId + "?embed=cast";

    try {
        let response = await fetch(url);
        if (!response.ok) {
            throw new Error("Could not fetch show details.");
        }

        let data = await response.json();
        return data;
    } catch (error) {
        return null;
    }
}

// Updates the stats bar using .filter() and .reduce()
function updateStatsBar(shows) {
    let statsBar = document.getElementById("stats-bar");

    if (shows.length === 0) {
        statsBar.textContent = "0 shows found";
        return;
    }

    let ratedShows = shows.filter(function(show) {
        return show.rating !== null;
    });

    let totalRating = ratedShows.reduce(function(sum, show) {
        return sum + show.rating;
    }, 0);

    let averageText = "N/A";
    if (ratedShows.length > 0) {
        averageText = (totalRating / ratedShows.length).toFixed(1);
    }

    statsBar.textContent = shows.length + " shows found | Avg rating: " + averageText;
}

// Builds one show card element using document.createElement()
function createShowCard(show) {
    let card = document.createElement("article");
    card.className = "show-card";

    let img = document.createElement("img");
    img.src = show.poster;
    img.alt = "Poster for " + show.title;
    img.className = "show-poster";

    let title = document.createElement("h3");
    title.textContent = show.title;

    let info = document.createElement("p");
    info.textContent = show.getGenreText() + " - " + show.getRatingText();

    let statusText = document.createElement("p");
    statusText.textContent = "Status: " + show.status;

    let detailsBtn = document.createElement("button");
    detailsBtn.type = "button";
    detailsBtn.textContent = "View details";
    detailsBtn.setAttribute("aria-label", "View details for " + show.title);
    detailsBtn.addEventListener("click", function() {
        lastFocusedButton = detailsBtn;
        showDetails(show.id);
    });

    card.appendChild(img);
    card.appendChild(title);
    card.appendChild(info);
    card.appendChild(statusText);
    card.appendChild(detailsBtn);

    return card;
}

// Puts all shows into the page using a DocumentFragment
function renderShows(shows) {
    let container = document.getElementById("shows-container");
    container.textContent = "";

    if (shows.length === 0) {
        let message = document.createElement("p");
        message.textContent = "No matching shows found. Try another search or filter.";
        container.appendChild(message);
        return;
    }

    let fragment = document.createDocumentFragment();

    for (let show of shows) {
        let card = createShowCard(show);
        fragment.appendChild(card);
    }

    container.appendChild(fragment);
}

// Fetches and renders the full details and cast for one clicked show
async function showDetails(showId) {
    let detailsSection = document.getElementById("details");
    let detailsContainer = document.getElementById("details-container");

    detailsSection.classList.remove("hidden");
    detailsContainer.textContent = "Loading show details...";
    detailsSection.scrollIntoView({ behavior: "smooth" });

    let rawData = await fetchShowDetails(showId);

    if (!rawData) {
        detailsContainer.textContent = "Could not load details for this show.";
        return;
    }

    let show = new TVShow(rawData);
    detailsContainer.textContent = "";

    let img = document.createElement("img");
    img.src = show.poster;
    img.alt = "Poster for " + show.title;
    img.className = "details-poster";

    let infoDiv = document.createElement("div");

    let title = document.createElement("h3");
    title.textContent = show.title;

    let meta = document.createElement("p");
    meta.textContent = "Rating: " + show.getRatingText() +
        " | Network: " + show.network +
        " | Status: " + show.status;

    let genres = document.createElement("p");
    genres.textContent = "Genres: " + show.getGenreText();

    let schedule = document.createElement("p");
    schedule.textContent = "Schedule: " + show.schedule;

    let summary = document.createElement("p");
    summary.textContent = show.summary;

    let castHeading = document.createElement("h4");
    castHeading.textContent = "Main Cast";

    let castList = document.createElement("ul");
    castList.className = "cast-list";

    let castData = [];
    if (rawData._embedded && rawData._embedded.cast) {
        castData = rawData._embedded.cast;
    }

    if (castData.length === 0) {
        let emptyItem = document.createElement("li");
        emptyItem.textContent = "No cast information available.";
        castList.appendChild(emptyItem);
    } else {
        let limit = Math.min(6, castData.length);
        for (let i = 0; i < limit; i++) {
            let member = castData[i];
            let li = document.createElement("li");
            li.textContent = member.person.name + " as " + member.character.name;
            castList.appendChild(li);
        }
    }

    infoDiv.appendChild(title);
    infoDiv.appendChild(meta);
    infoDiv.appendChild(genres);
    infoDiv.appendChild(schedule);
    infoDiv.appendChild(summary);
    infoDiv.appendChild(castHeading);
    infoDiv.appendChild(castList);

    detailsContainer.appendChild(img);
    detailsContainer.appendChild(infoDiv);

    document.getElementById("close-details-btn").focus();
}

// Hides the Show Details panel and returns focus to the button that opened it
function closeDetails() {
    let detailsSection = document.getElementById("details");
    let detailsContainer = document.getElementById("details-container");

    if (detailsSection.classList.contains("hidden")) {
        return;
    }

    detailsSection.classList.add("hidden");
    detailsContainer.textContent = "";

    if (lastFocusedButton) {
        lastFocusedButton.focus();
        lastFocusedButton = null;
    }
}

// Updates the Genre dropdown based on the genres present in the current search results
function updateGenreOptions(shows) {
    let genreSelect = document.getElementById("genre-filter");
    genreSelect.textContent = "";

    let allOption = document.createElement("option");
    allOption.value = "all";
    allOption.textContent = "All Genres";
    genreSelect.appendChild(allOption);

    let uniqueGenres = [];
    for (let show of shows) {
        for (let genre of show.genres) {
            if (!uniqueGenres.includes(genre)) {
                uniqueGenres.push(genre);
            }
        }
    }

    uniqueGenres.sort();

    for (let genre of uniqueGenres) {
        let option = document.createElement("option");
        option.value = genre;
        option.textContent = genre;
        genreSelect.appendChild(option);
    }
}

// Filters and sorts allShows based on the dropdown selections and re-renders the DOM
function applyFiltersAndSort() {
    let selectedGenre = document.getElementById("genre-filter").value;
    let selectedStatus = document.getElementById("status-filter").value;
    let selectedSort = document.getElementById("sort-select").value;

    let filteredShows = allShows.filter(function(show) {
        let matchesGenre = true;
        if (selectedGenre !== "all") {
            matchesGenre = show.genres.includes(selectedGenre);
        }

        let matchesStatus = true;
        if (selectedStatus !== "all") {
            matchesStatus = show.status === selectedStatus;
        }

        return matchesGenre && matchesStatus;
    });

    if (selectedSort === "rating") {
        filteredShows.sort(function(a, b) {
            let ratingA = a.rating !== null ? a.rating : 0;
            let ratingB = b.rating !== null ? b.rating : 0;
            return ratingB - ratingA;
        });
    } else if (selectedSort === "newest") {
        filteredShows.sort(function(a, b) {
            let dateA = a.premiered || "";
            let dateB = b.premiered || "";
            if (dateB > dateA) {
                return 1;
            }
            if (dateB < dateA) {
                return -1;
            }
            return 0;
        });
    } else if (selectedSort === "title") {
        filteredShows.sort(function(a, b) {
            return a.title.localeCompare(b.title);
        });
    }

    updateStatsBar(filteredShows);
    renderShows(filteredShows);
}

// Handles submitting a new search term
async function handleSearch(event) {
    event.preventDefault();

    let searchInput = document.getElementById("search-input");
    let query = searchInput.value.trim();

    if (query === "") {
        let statsBar = document.getElementById("stats-bar");
        statsBar.textContent = "Please type a show name before searching.";
        searchInput.focus();
        return;
    }

    closeDetails();

    let statsBar = document.getElementById("stats-bar");
    statsBar.textContent = "Searching TVMaze for \"" + query + "\"...";

    let results = await fetchShows(query);
    if (results === null) {
        return;
    }

    allShows = results;
    updateGenreOptions(allShows);
    document.getElementById("status-filter").value = "all";
    applyFiltersAndSort();
}

// Basic email check
function isValidEmail(email) {
    if (email.includes(" ")) {
        return false;
    }

    let atIndex = email.indexOf("@");
    let dotIndex = email.lastIndexOf(".");

    if (atIndex < 1) {
        return false;
    }
    if (dotIndex < atIndex + 2) {
        return false;
    }
    if (dotIndex >= email.length - 1) {
        return false;
    }

    return true;
}

// Shows an inline error message on a form input
function showFieldError(inputElement, errorElement, message) {
    inputElement.classList.add("input-error");
    inputElement.setAttribute("aria-invalid", "true");
    errorElement.textContent = message;
}

// Clears an inline error message on a form input
function clearFieldError(inputElement, errorElement) {
    inputElement.classList.remove("input-error");
    inputElement.removeAttribute("aria-invalid");
    errorElement.textContent = "";
}

// Validates all 3 fields in the Suggest a Show
function handleSuggestionSubmit(event) {
    event.preventDefault();

    let nameInput = document.getElementById("user-name");
    let emailInput = document.getElementById("user-email");
    let showInput = document.getElementById("recommended-show");

    let nameError = document.getElementById("name-error");
    let emailError = document.getElementById("email-error");
    let showError = document.getElementById("show-error");
    let formMessage = document.getElementById("form-message");

    let nameValue = nameInput.value.trim();
    let emailValue = emailInput.value.trim();
    let showValue = showInput.value.trim();

    clearFieldError(nameInput, nameError);
    clearFieldError(emailInput, emailError);
    clearFieldError(showInput, showError);
    formMessage.textContent = "";

    let firstInvalidInput = null;

    if (nameValue.length < 2) {
        showFieldError(nameInput, nameError, "Please enter your name (at least 2 letters).");
        firstInvalidInput = nameInput;
    }

    if (emailValue === "") {
        showFieldError(emailInput, emailError, "Please enter your email address.");
        if (!firstInvalidInput) {
            firstInvalidInput = emailInput;
        }
    } else if (!isValidEmail(emailValue)) {
        showFieldError(emailInput, emailError, "Please enter a valid email (like name@example.com).");
        if (!firstInvalidInput) {
            firstInvalidInput = emailInput;
        }
    }

    if (showValue.length < 2) {
        showFieldError(showInput, showError, "Please enter a show title (at least 2 characters).");
        if (!firstInvalidInput) {
            firstInvalidInput = showInput;
        }
    }

    if (firstInvalidInput) {
        firstInvalidInput.focus();
        return;
    }

    formMessage.textContent = "Thanks, " + nameValue + "! Your suggestion for \"" + showValue + "\" has been submitted.";
    document.getElementById("suggestion-form").reset();
}

// Attaches event listeners to all interactive controls and forms
function setupEventListeners() {
    let searchForm = document.getElementById("search-form");
    let genreFilter = document.getElementById("genre-filter");
    let statusFilter = document.getElementById("status-filter");
    let sortSelect = document.getElementById("sort-select");
    let closeBtn = document.getElementById("close-details-btn");
    let topRatedLink = document.getElementById("top-rated-link");
    let suggestionForm = document.getElementById("suggestion-form");

    let nameInput = document.getElementById("user-name");
    let emailInput = document.getElementById("user-email");
    let showInput = document.getElementById("recommended-show");

    searchForm.addEventListener("submit", handleSearch);
    genreFilter.addEventListener("change", applyFiltersAndSort);
    statusFilter.addEventListener("change", applyFiltersAndSort);
    sortSelect.addEventListener("change", applyFiltersAndSort);
    closeBtn.addEventListener("click", closeDetails);
    suggestionForm.addEventListener("submit", handleSuggestionSubmit);

    // Sort by top rating when clicking "Top Rated" in the navigation bar
    topRatedLink.addEventListener("click", function() {
        sortSelect.value = "rating";
        applyFiltersAndSort();
    });

    // Clear each field's error
    nameInput.addEventListener("input", function() {
        clearFieldError(nameInput, document.getElementById("name-error"));
    });
    emailInput.addEventListener("input", function() {
        clearFieldError(emailInput, document.getElementById("email-error"));
    });
    showInput.addEventListener("input", function() {
        clearFieldError(showInput, document.getElementById("show-error"));
    });

    // Close the details panel when the user presses Escape
    document.addEventListener("keydown", function(event) {
        if (event.key === "Escape") {
            closeDetails();
        }
    });
}

// Loads a starting set of shows
async function startApp() {
    setupEventListeners();

    let results = await fetchShows("stranger things");
    if (results === null) {
        return;
    }

    allShows = results;
    updateGenreOptions(allShows);
    applyFiltersAndSort();
}

startApp();
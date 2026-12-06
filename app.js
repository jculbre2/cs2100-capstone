// Stores the shows we get back from TVMaze
let allShows = [];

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
        return [];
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

// Loads a starting set of shows when the page opens
async function startApp() {
    allShows = await fetchShows("stranger things");
    updateStatsBar(allShows);
    renderShows(allShows);
}

startApp();
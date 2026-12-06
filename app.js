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

    describe() {
        let ratingText = "Not rated";
        if (this.rating !== null) {
            ratingText = this.rating + "/10";
        }
        return this.title + " (" + this.status + ") - Rating: " + ratingText;
    }
}

// Fetches shows from TVMaze by search term and returns an array of TVShow objects
async function fetchShows(searchTerm) {
    let url = "https://api.tvmaze.com/search/shows?q=" + encodeURIComponent(searchTerm);

    try {
        let response = await fetch(url);
        if (!response.ok) {
            throw new Error("Could not fetch shows from TVMaze.");
        }

        let rawData = await response.json();
        console.log("Raw JSON from TVMaze:", rawData);

        let showList = [];
        for (let item of rawData) {
            let newShow = new TVShow(item.show);
            showList.push(newShow);
        }

        return showList;
    } catch (error) {
        console.log("Error:", error);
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
        console.log("Error:", error);
        return null;
    }
}

// Test function
async function runTest() {
    let shows = await fetchShows("stranger things");
    console.log("Cleaned TVShow Objects:", shows);

    for (let show of shows) {
        console.log(show.describe());
    }

    if (shows.length > 0) {
        let details = await fetchShowDetails(shows[0].id);
        console.log("First Show Details with Cast:", details);
    }
}

runTest();
import { View } from './View.js';

export class AnimeView extends View {
    // DOM elements
    #productList = document.querySelector('#productList');
    #similarUsersList = document.querySelector('#similarUsersList');

    #buttons;
    // Templates and callbacks
    #animeTemplate;
    #onWatchAnime;

    constructor() {
        super();
        this.init();
    }

    async init() {
        this.#animeTemplate = await this.loadTemplate('./src/view/templates/anime-card.html');
    }

    onUserSelected(user) {
        // Enable buttons if a user is selected, otherwise disable them
        this.setButtonsState(user.id ? false : true);
    }

    registerWatchAnimeCallback(callback) {
        this.#onWatchAnime = callback;
    }

    render(animes, disableButtons = true, similarUsers = []) {
        if (!this.#animeTemplate) return;
        const html = animes.map(anime => {
            return this.replaceTemplate(this.#animeTemplate, {
                id: anime.id,
                name: anime.name,
                genre: anime.genre,
                popularity: anime.popularity,
                rating: anime.rating,
                score: anime.score ? anime.score.toFixed(3) : 'N/A',
                anime: JSON.stringify(anime)
            });
        }).join('');

        this.#productList.innerHTML = html;
        this.attachWatchButtonListeners();

        // Disable all buttons by default
        this.setButtonsState(disableButtons);

        // Render similar users if available
        this.renderSimilarUsers(similarUsers);
    }

    renderSimilarUsers(similarUsers) {
        if (!similarUsers || similarUsers.length === 0) {
            this.#similarUsersList.innerHTML = '<p class="text-muted">No similar users found yet.</p>';
            return;
        }

        const html = similarUsers.map((user, index) => {
            const similarity = user.similarity !== undefined && user.similarity !== null && !isNaN(user.similarity)
                ? (user.similarity * 100).toFixed(1)
                : 'N/A';
            return `
            <div class="col-md-12 mb-2">
                <div class="card">
                    <div class="card-body py-2">
                        <small>
                            <strong>${index + 1}. ${user.name}</strong> (Age: ${user.age}) 
                            <span class="badge bg-info">Similarity: ${similarity}%</span>
                        </small>
                    </div>
                </div>
            </div>
        `}).join('');

        this.#similarUsersList.innerHTML = html;
    }

    setButtonsState(disabled) {
        if (!this.#buttons) {
            this.#buttons = document.querySelectorAll('.watch-now-btn');
        }
        this.#buttons.forEach(button => {
            button.disabled = disabled;
        });
    }

    attachWatchButtonListeners() {
        this.#buttons = document.querySelectorAll('.watch-now-btn');
        this.#buttons.forEach(button => {

            button.addEventListener('click', (event) => {
                const anime = JSON.parse(button.dataset.anime);
                const originalText = button.innerHTML;

                button.innerHTML = '<i class="bi bi-check-circle-fill"></i> Watched';
                button.classList.remove('btn-primary');
                button.classList.add('btn-success');
                setTimeout(() => {
                    button.innerHTML = originalText;
                    button.classList.remove('btn-success');
                    button.classList.add('btn-primary');
                }, 500);
                this.#onWatchAnime(anime, button);

            });
        });
    }
}
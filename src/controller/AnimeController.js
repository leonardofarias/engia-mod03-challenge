export class AnimeController {
    #animeView;
    #currentUser = null;
    #events;
    #animeService;
    constructor({
        animeView,
        events,
        animeService
    }) {
        this.#animeView = animeView;
        this.#animeService = animeService;
        this.#events = events;
        this.init();
    }

    static init(deps) {
        return new AnimeController(deps);
    }

    async init() {
        this.setupCallbacks();
        this.setupEventListeners();
        const animes = await this.#animeService.getAnimes();
        this.#animeView.render(animes, true);
    }

    setupEventListeners() {

        this.#events.onUserSelected((user) => {
            this.#currentUser = user;
            this.#animeView.onUserSelected(user);
            this.#events.dispatchRecommend(user)
        })

        this.#events.onRecommendationsReady(({ recommendations, similarUsers }) => {
            this.#animeView.render(recommendations, false, similarUsers);
        });
    }

    setupCallbacks() {
        this.#animeView.registerWatchAnimeCallback(this.handleWatchAnime.bind(this));
    }

    async handleWatchAnime(anime) {
        const user = this.#currentUser;
        this.#events.dispatchPurchaseAdded({ user, product: anime }); // keeping same event name for compatibility
    }

}
export class AnimeService {
    async getAnimes() {
        const response = await fetch('./data/animes.json');
        return await response.json();
    }

    async getAnimeById(id) {
        const animes = await this.getAnimes();
        return animes.find(anime => anime.id === id);
    }

    async getAnimesByIds(ids) {
        const animes = await this.getAnimes();
        return animes.filter(anime => ids.includes(anime.id));
    }
}
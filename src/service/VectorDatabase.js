/**
 * Simple Vector Database for similarity search
 * Stores vectors and performs cosine similarity search
 */
class VectorDatabase {
    constructor() {
        this.vectors = new Map(); // id -> { vector, metadata }
        this.nextId = 1;
    }

    /**
     * Insert a vector with metadata
     * @param {Array<number>} vector - The vector to store
     * @param {Object} metadata - Associated metadata
     * @returns {number} - The ID of the inserted vector
     */
    insert(vector, metadata = {}) {
        const id = this.nextId++;
        this.vectors.set(id, { vector, metadata });
        return id;
    }

    /**
     * Calculate cosine similarity between two vectors
     * @param {Array<number>} vecA 
     * @param {Array<number>} vecB 
     * @returns {number} - Similarity score between -1 and 1
     */
    cosineSimilarity(vecA, vecB) {
        if (vecA.length !== vecB.length) {
            throw new Error('Vectors must have the same length');
        }

        let dotProduct = 0;
        let normA = 0;
        let normB = 0;

        for (let i = 0; i < vecA.length; i++) {
            // Check for NaN values
            if (isNaN(vecA[i]) || isNaN(vecB[i])) {
                console.warn('NaN value found in vectors at index', i, vecA[i], vecB[i]);
                return 0;
            }
            dotProduct += vecA[i] * vecB[i];
            normA += vecA[i] * vecA[i];
            normB += vecB[i] * vecB[i];
        }

        if (normA === 0 || normB === 0) {
            return 0;
        }

        const similarity = dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));

        // Check for NaN result
        if (isNaN(similarity)) {
            console.warn('Cosine similarity resulted in NaN:', { dotProduct, normA, normB });
            return 0;
        }

        return similarity;
    }

    /**
     * Find the k nearest neighbors to a query vector
     * @param {Array<number>} queryVector - The vector to find neighbors for
     * @param {number} k - Number of neighbors to return
     * @returns {Array<{id: number, similarity: number, metadata: Object}>}
     */
    findNearestNeighbors(queryVector, k = 5) {
        const similarities = [];

        for (const [id, data] of this.vectors) {
            const similarity = this.cosineSimilarity(queryVector, data.vector);
            similarities.push({
                id,
                similarity,
                metadata: data.metadata
            });
        }

        // Sort by similarity (descending) and return top k
        similarities.sort((a, b) => b.similarity - a.similarity);
        return similarities.slice(0, k);
    }

    /**
     * Get a vector by ID
     * @param {number} id 
     * @returns {Object|null}
     */
    get(id) {
        return this.vectors.get(id) || null;
    }

    /**
     * Get all vectors
     * @returns {Array<{id: number, vector: Array<number>, metadata: Object}>}
     */
    getAll() {
        const result = [];
        for (const [id, data] of this.vectors) {
            result.push({ id, ...data });
        }
        return result;
    }

    /**
     * Clear all vectors
     */
    clear() {
        this.vectors.clear();
        this.nextId = 1;
    }

    /**
     * Get the number of vectors stored
     * @returns {number}
     */
    size() {
        return this.vectors.size;
    }
}

export default VectorDatabase;
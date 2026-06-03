import 'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js';
import { workerEvents } from '../events/constants.js';
import VectorDatabase from '../service/VectorDatabase.js';

let _globalCtx = {};
let _model = null;
let _vectorDB = new VectorDatabase(); // Vector database for all vectors
let _userVectorDB = new VectorDatabase(); // Separate DB for user vectors only

const WEIGHTS = {
    genre: 0.5,      // Weight for genre (most important)
    popularity: 0.3, // Weight for popularity
    rating: 0.2      // Weight for rating
};

// Normalize continuous values (popularity, rating) to [0, 1] range
// Formula: norm = (value - min) / (max - min)
const normalize = (value, min, max) => (value - min) / ((max - min) || 1);

console.log('Anime recommendation worker initialized');

function makeContext(animes, users) {
    const ages = users.map(u => u.age);
    const popularities = animes.map(a => a.popularity);
    const ratings = animes.map(a => a.rating);

    const minAge = Math.min(...ages);
    const maxAge = Math.max(...ages);

    const minPopularity = Math.min(...popularities);
    const maxPopularity = Math.max(...popularities);

    const minRating = Math.min(...ratings);
    const maxRating = Math.max(...ratings);

    const genres = [...new Set(animes.map(a => a.genre))];
    const genreIndex = Object.fromEntries(
        genres.map((genre, index) => [genre, index])
    );

    // Calculate average age of users who watched each anime
    const midAge = (minAge + maxAge) / 2;
    const ageSums = {};
    const ageCounts = {};

    users.forEach(user => {
        user.purchases.forEach(anime => {
            ageSums[anime.name] = (ageSums[anime.name] || 0) + user.age;
            ageCounts[anime.name] = (ageCounts[anime.name] || 0) + 1;
        });
    });

    const animeAvgAgeNorm = Object.fromEntries(
        animes.map(anime => {
            const avg = ageCounts[anime.name] 
                ? ageSums[anime.name] / ageCounts[anime.name] 
                : midAge;
            return [anime.name, normalize(avg, minAge, maxAge)];
        })
    );

    return {
        animes,
        users,
        genreIndex,
        animeAvgAgeNorm,
        minAge,
        maxAge,
        minPopularity,
        maxPopularity,
        minRating,
        maxRating,
        numGenres: genres.length,
        // popularity + rating + age + one-hot genres
        dimensions: 3 + genres.length 
    };
}

const oneHotWeighted = (index, length, weight) => 
    tf.oneHot(index, length).cast('float32').mul(weight);

function encodeAnime(anime, context) {
    // Normalize continuous features and apply weights
    const popularity = tf.tensor1d([
        normalize(anime.popularity, context.minPopularity, context.maxPopularity) * WEIGHTS.popularity
    ]);

    const rating = tf.tensor1d([
        normalize(anime.rating, context.minRating, context.maxRating) * WEIGHTS.rating
    ]);

    const age = tf.tensor1d([
        (context.animeAvgAgeNorm[anime.name] ?? 0.5) * WEIGHTS.genre // Reuse weight for age
    ]);

    const genre = oneHotWeighted(
        context.genreIndex[anime.genre], 
        context.numGenres, 
        WEIGHTS.genre
    );

    return tf.concat1d([popularity, rating, age, genre]);
}

function encodeUser(user, context) {
    if (user.purchases.length) {
        return tf.stack(
            user.purchases.map(anime => encodeAnime(anime, context))
        )
        .mean(0)
        .reshape([1, context.dimensions]);
    }

    // For users without purchases, use only age
    return tf.concat1d([
        tf.zeros([1]), // popularity ignored
        tf.zeros([1]), // rating ignored
        tf.tensor1d([normalize(user.age, context.minAge, context.maxAge) * WEIGHTS.genre]),
        tf.zeros([context.numGenres]) // genre ignored
    ]).reshape([1, context.dimensions]);
}

function createTrainingData(context) {
    const inputs = [];
    const labels = [];
    
    context.users
        .filter(user => user.purchases.length)
        .forEach(user => {
            const userVector = encodeUser(user, context).dataSync();
            context.animes.forEach(anime => {
                const animeVector = encodeAnime(anime, context).dataSync();
                
                const label = user.purchases.some(
                    purchase => purchase.name === anime.name
                ) ? 1 : 0;
                
                // Combine user and anime vectors
                inputs.push([...userVector, ...animeVector]);
                labels.push(label);
            });
        });

    return {
        xs: tf.tensor2d(inputs),
        ys: tf.tensor2d(labels, [labels.length, 1]),
        inputDimension: context.dimensions * 2
    };
}

async function configureNeuralNetAndTrain(trainData) {
    const model = tf.sequential();
    
    // Input layer
    model.add(tf.layers.dense({
        inputShape: [trainData.inputDimension],
        units: 128,
        activation: 'relu'
    }));
    
    // Hidden layers
    model.add(tf.layers.dense({
        units: 64,
        activation: 'relu'
    }));
    
    model.add(tf.layers.dense({
        units: 32,
        activation: 'relu'
    }));
    
    // Output layer
    model.add(tf.layers.dense({
        units: 1,
        activation: 'sigmoid'
    }));

    model.compile({
        optimizer: tf.train.adam(0.01),
        loss: 'binaryCrossentropy',
        metrics: ['accuracy']
    });

    await model.fit(trainData.xs, trainData.ys, {
        epochs: 100,
        batchSize: 32,
        shuffle: true,
        callbacks: {
            onEpochEnd: (epoch, logs) => {
                postMessage({
                    type: workerEvents.trainingLog,
                    epoch: epoch,
                    loss: logs.loss,
                    accuracy: logs.acc
                });
            }
        }
    });

    return model;
}

async function trainModel({ users }) {
    console.log('Training anime recommendation model with users:', users);
    postMessage({ type: workerEvents.progressUpdate, progress: { progress: 1 } });
    
    const animes = await (await fetch('/data/animes.json')).json();
    const context = makeContext(animes, users);
    
    // Store anime vectors in vector database
    _vectorDB.clear();
    _userVectorDB.clear(); // Clear user DB as well
    context.animeVectors = animes.map(anime => {
        const vector = encodeAnime(anime, context).dataSync();
        const vectorId = _vectorDB.insert(vector, {
            type: 'anime',
            name: anime.name,
            genre: anime.genre,
            popularity: anime.popularity,
            rating: anime.rating
        });
        return {
            name: anime.name,
            meta: { ...anime },
            vector: vector,
            vectorId: vectorId
        };
    });

    // Store user vectors in SEPARATE vector database for similarity search
    context.userVectors = users.map(user => {
        const vector = encodeUser(user, context).dataSync();
        console.log(`User ${user.name} vector:`, vector);
        const vectorId = _userVectorDB.insert(vector, {
            type: 'user',
            userId: user.id,
            name: user.name,
            age: user.age
        });
        return {
            userId: user.id,
            name: user.name,
            vector: vector,
            vectorId: vectorId
        };
    });

    console.log('Total anime vectors:', _vectorDB.size());
    console.log('Total user vectors:', _userVectorDB.size());

    _globalCtx = context;
    const trainData = createTrainingData(context);
    _model = await configureNeuralNetAndTrain(trainData);

    postMessage({ type: workerEvents.progressUpdate, progress: { progress: 100 } });
    postMessage({ type: workerEvents.trainingComplete });
}

function recommend({ user }) {
    if (!_model) return;

    const context = _globalCtx;

    // 1. Encode the user
    const userVector = encodeUser(user, context).dataSync();
    console.log('User vector:', userVector);

    // 2. Find similar users using USER vector database similarity search
    const similarUsers = _userVectorDB.findNearestNeighbors(userVector, 10); // Get more to filter
    console.log('Similar users found (before filter):', similarUsers);

    // Filter out the current user from similar users
    const filteredSimilarUsers = similarUsers.filter(u => u.metadata.userId !== user.id);
    console.log('Similar users found (after filter):', filteredSimilarUsers);

    // Take top 3 after filtering
    const topSimilarUsers = filteredSimilarUsers.slice(0, 3);
    console.log('Top 3 similar users:', topSimilarUsers);
    console.log('User vector DB size:', _userVectorDB.size());
    
    // 3. Get anime vectors (in a real system, you might filter animes based on similar users' preferences)
    const inputs = context.animeVectors.map(({ vector }) => {
        return [...userVector, ...vector];
    });

    // 4. Create tensor and predict
    const inputTensor = tf.tensor2d(inputs);
    const predictions = _model.predict(inputTensor);
    const scores = predictions.dataSync();
    
    // 5. Format recommendations
    const recommendations = context.animeVectors.map((item, index) => {
        return {
            ...item.meta,
            name: item.name,
            score: scores[index]
        };
    });

    const sortedItems = recommendations
        .sort((a, b) => b.score - a.score)
        .slice(0, 10); // Return top 10 recommendations

    postMessage({
        type: workerEvents.recommend,
        user,
        recommendations: sortedItems,
        similarUsers: topSimilarUsers.map(u => ({
            ...u.metadata,
            similarity: u.similarity
        }))
    });
}

const handlers = {
    [workerEvents.trainModel]: trainModel,
    [workerEvents.recommend]: recommend,
};

self.onmessage = e => {
    const { action, ...data } = e.data;
    if (handlers[action]) handlers[action](data);
};
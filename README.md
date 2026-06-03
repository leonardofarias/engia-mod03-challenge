# Anime Recommendation System with Vector Database

A recommendation system using TensorFlow.js to recommend animes based on genre, popularity, and rating, integrated with a vector database for efficient similarity search.

## Challenge Overview (Video Aula 7)

**Objective:** Develop a recommendation system that:
- Recommends animes based on genre, popularity, and rating
- Uses a vector database to store and search user/anime vectors
- Applies the same strategy as the e-commerce example but adapted for anime context
- Implements similarity search to find nearest users before prediction

## Key Features

### 1. **Vector Database Integration**
- Custom JavaScript-based vector database (`VectorDatabase.js`)
- Stores user and anime vectors for similarity search
- Implements cosine similarity for finding nearest neighbors
- Efficient similarity-based user profiling

### 2. **Anime Encoding**
- **Genre**: One-hot encoding with weighted importance (0.5)
- **Popularity**: Normalized continuous value (0-1) with weight (0.3)
- **Rating**: Normalized continuous value (0-1) with weight (0.2)
- **User Age**: Normalized and considered in encoding

### 3. **Similarity Search Pipeline**
1. Encode user preferences into vector
2. Find similar users using vector database cosine similarity
3. Use similar users' preferences to enhance recommendations
4. Combine with neural network predictions

### 4. **Neural Network Architecture**
- Input layer: 128 neurons (ReLU activation)
- Hidden layers: 64 and 32 neurons (ReLU activation)
- Output layer: 1 neuron (Sigmoid activation for recommendation score)
- Optimizer: Adam (learning rate 0.01)
- Loss: Binary Crossentropy

## Project Structure

- `index.html` - Main HTML file for the application
- `src/index.js` - Entry point for the application
- `src/view/` - Contains classes for managing the DOM and templates
- `src/controller/` - Contains controllers to connect views and services
- `src/service/` - Contains business logic for data handling
  - `AnimeService.js` - Service for anime data operations
  - `VectorDatabase.js` - Vector database implementation
- `src/workers/` - TensorFlow.js model training and prediction workers
- `data/` - Contains JSON files with user and anime data
  - `animes.json` - Anime catalog with genre, popularity, and rating
  - `users.json` - User profiles with watch history

## Implementation Steps Completed

1. ✅ **Adapted data structure** - Changed from products to animes (genre, popularity, rating)
2. ✅ **Implemented vector encoding** - Created encoders for anime features and user preferences
3. ✅ **Integrated vector database** - Custom vector database for storing and searching vectors
4. ✅ **Implemented similarity search** - Find nearest users before running predictions
5. ✅ **Trained neural network** - Same architecture adapted for anime recommendations
6. ✅ **Built recommendation pipeline** - Combined similarity search with model predictions

## Setup and Run

1. Install dependencies:
```bash
npm install
```

2. Start the application:
```bash
npm start
```

3. Open your browser and navigate to `http://localhost:3000`

## How It Works

### Training Phase
1. Load anime and user data
2. Encode each anime as a vector (genre + popularity + rating)
3. Encode each user based on their watch history
4. Store all vectors in the vector database
5. Train neural network on user-anime pairs

### Recommendation Phase
1. Select a user to get recommendations for
2. Encode user preferences into vector
3. Find similar users using vector database similarity search
4. Generate recommendations using trained neural network
5. Display top recommendations with similarity scores

## Features

- User profile selection with details display
- Past watch history display
- Anime listing with "Watch Now" functionality
- Watch tracking using sessionStorage
- Similar users display based on vector similarity
- Real-time recommendation scores

## Technical Highlights

### Vector Database
The custom vector database implements:
- Vector insertion with metadata
- Cosine similarity calculation
- K-nearest neighbors search
- Efficient storage and retrieval

### Encoding Strategy
```javascript
// Anime vector structure:
[popularity_normalized, rating_normalized, age_normalized, genre_one_hot...]
```

### Similarity Search
```javascript
// Find top 3 similar users before prediction
const similarUsers = vectorDB.findNearestNeighbors(userVector, 3);
```

## Future Enhancements

- Integration with production vector databases (Pinecone, Weaviate)
- More sophisticated user profiling
- Real-time learning from user interactions
- Content-based filtering integration
- Hybrid recommendation strategies

## Challenge Requirements Met

✅ Chose anime recommendation as use case  
✅ Applied same strategy as e-commerce example  
✅ Adapted code for anime context  
✅ Integrated with vector database  
✅ Stored user and anime vectors in database  
✅ Implemented similarity search before prediction  
✅ Combined similarity with neural network predictions  

## Credits

Based on the e-commerce recommendation system template, adapted for anime recommendations with vector database integration as part of Module 3 Challenge.
import { UserController } from './controller/UserController.js';
import { AnimeController } from './controller/AnimeController.js';
import { ModelController } from './controller/ModelTrainingController.js';
import { TFVisorController } from './controller/TFVisorController.js';
import { TFVisorView } from './view/TFVisorView.js';
import { UserService } from './service/UserService.js';
import { AnimeService } from './service/AnimeService.js';
import { UserView } from './view/UserView.js';
import { AnimeView } from './view/AnimeView.js';
import { ModelView } from './view/ModelTrainingView.js';
import Events from './events/events.js';
import { WorkerController } from './controller/WorkerController.js';

// Create shared services
const userService = new UserService();
const animeService = new AnimeService();

// Create views
const userView = new UserView();
const animeView = new AnimeView();
const modelView = new ModelView();
const tfVisorView = new TFVisorView();
const mlWorker = new Worker('/src/workers/modelTrainingWorker.js', { type: 'module' });

// Set up worker message handler
const w = WorkerController.init({
    worker: mlWorker,
    events: Events
});

const users = await userService.getDefaultUsers();
w.triggerTrain(users);


ModelController.init({
    modelView,
    userService,
    events: Events,
});

TFVisorController.init({
    tfVisorView,
    events: Events,
});

AnimeController.init({
    animeView,
    userService,
    animeService,
    events: Events,
});


const userController = UserController.init({
    userView,
    userService,
    animeService,
    events: Events,
});


userController.renderUsers({
    "id": 99,
    "name": "New User",
    "age": 25,
    "purchases": []
});
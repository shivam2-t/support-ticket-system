import { Router } from 'express';
import { healthRouter } from './health.routes.js';
import { ticketRouter } from './ticket.routes.js';
import { userRouter } from './user.routes.js';

export const apiRouter = Router();

apiRouter.use(healthRouter);
apiRouter.use('/users', userRouter);
apiRouter.use('/tickets', ticketRouter);

import { Router, type IRouter } from "express";
import healthRouter from "./health";
import servicesRouter from "./services";
import incidentsRouter from "./incidents";
import alertsRouter from "./alerts";
import runbooksRouter from "./runbooks";
import analyticsRouter from "./analytics";
import aiRouter from "./ai";

const router: IRouter = Router();

router.use(healthRouter);
router.use(servicesRouter);
router.use(incidentsRouter);
router.use(alertsRouter);
router.use(runbooksRouter);
router.use(analyticsRouter);
router.use(aiRouter);

export default router;

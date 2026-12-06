import { Router } from 'express';
import {
  createIncidentController,
  type IncidentControllerDeps,
} from '../controllers/incidentController.js';
import { analyzeEndpointLimiter } from '../middleware/rateLimiter.js';
import { evidenceUpload } from '../middleware/upload.js';

export function createIncidentsRouter(deps: IncidentControllerDeps = {}): Router {
  const router = Router();
  const controller = createIncidentController(deps);

  router.get('/', controller.listIncidents);
  router.get('/:id', controller.getIncident);
  router.get('/:id/report', controller.downloadReport);
  router.patch('/:id', controller.correctIncident);
  router.post(
    '/analyze',
    analyzeEndpointLimiter,
    evidenceUpload.array('files', 3),
    controller.analyzeIncident,
  );

  return router;
}

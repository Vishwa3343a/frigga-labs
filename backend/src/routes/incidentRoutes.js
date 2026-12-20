const express = require('express');
const {
  listIncidents,
  exportIncidents,
  getSummary,
  getIncident,
  createIncident,
  updateIncident,
  addNote,
  deleteIncident,
} = require('../controllers/incidentController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  createIncidentSchema,
  updateIncidentSchema,
  addNoteSchema,
  listIncidentsQuerySchema,
  exportIncidentsQuerySchema,
} = require('../validators/incidentValidators');

const router = express.Router();

router.use(protect);

router.get('/summary', getSummary);
router.get('/', validate(listIncidentsQuerySchema, 'query'), listIncidents);
router.get('/export', validate(exportIncidentsQuerySchema, 'query'), exportIncidents);
router.post('/', validate(createIncidentSchema), createIncident);
router.get('/:id', getIncident);
router.patch('/:id', validate(updateIncidentSchema), updateIncident);
router.post('/:id/notes', validate(addNoteSchema), addNote);
router.delete('/:id', deleteIncident);

module.exports = router;


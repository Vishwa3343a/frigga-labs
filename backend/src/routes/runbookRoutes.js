const express = require('express');
const {
  listRunbooks,
  getRunbook,
  createRunbook,
  updateRunbook,
  deleteRunbook,
} = require('../controllers/runbookController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  createRunbookSchema,
  updateRunbookSchema,
  listRunbooksQuerySchema,
} = require('../validators/runbookValidators');

const router = express.Router();

router.use(protect);

router.get('/', validate(listRunbooksQuerySchema, 'query'), listRunbooks);
router.post('/', validate(createRunbookSchema), createRunbook);
router.get('/:id', getRunbook);
router.patch('/:id', validate(updateRunbookSchema), updateRunbook);
router.delete('/:id', deleteRunbook);

module.exports = router;


const router = require('express').Router();
const authenticate = require('../middleware/auth');
const incidents = require('../controllers/incidents');

router.use(authenticate);
router.post('/', incidents.create);
router.get('/', incidents.list);
router.get('/:id', incidents.getById);
router.post('/:id/comments', incidents.addComment);
router.patch('/:id/status', incidents.updateStatus);
router.patch('/:id/assign', incidents.assign);
router.patch('/:id/postmortem', incidents.savePostmortem);
router.patch('/:id/release', incidents.release);
module.exports = router;

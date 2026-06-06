const router = require('express').Router();
const ctrl = require('../controllers/projectController');
const { upload } = require('../config/cloudinary');

router.get('/', ctrl.list);
router.get('/:id', ctrl.get);
router.post('/', ctrl.create);
router.put('/:id', ctrl.update);
router.delete('/:id', ctrl.remove);

router.post('/:id/phases', ctrl.addPhase);
router.put('/:id/phases/:phaseId', ctrl.updatePhase);
router.delete('/:id/phases/:phaseId', ctrl.deletePhase);

router.post('/:id/documents', upload.single('file'), ctrl.uploadDocument);

module.exports = router;

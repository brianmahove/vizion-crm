const router = require('express').Router();
const ctrl = require('../controllers/clientController');
const { upload } = require('../config/cloudinary');

router.get('/', ctrl.list);
router.get('/:id', ctrl.get);
router.post('/', ctrl.create);
router.put('/:id', ctrl.update);
router.delete('/:id', ctrl.remove);
router.post('/:id/documents', upload.single('file'), ctrl.uploadDocument);
router.delete('/:id/documents/:docId', ctrl.deleteDocument);

module.exports = router;

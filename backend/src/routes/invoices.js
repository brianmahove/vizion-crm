const router = require('express').Router();
const ctrl = require('../controllers/invoiceController');

router.get('/', ctrl.list);
router.get('/:id', ctrl.get);
router.post('/', ctrl.create);
router.put('/:id', ctrl.update);
router.delete('/:id', ctrl.remove);

router.post('/:id/milestones', ctrl.addMilestone);
router.put('/:id/milestones/:msId', ctrl.updateMilestone);
router.delete('/:id/milestones/:msId', ctrl.deleteMilestone);

module.exports = router;

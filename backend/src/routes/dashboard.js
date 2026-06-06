const router = require('express').Router();
const { summary } = require('../controllers/dashboardController');

router.get('/', summary);

module.exports = router;

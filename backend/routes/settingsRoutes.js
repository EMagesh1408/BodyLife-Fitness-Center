const router = require('express').Router();
const c = require('../controllers/settingsController');
const { protect, adminOnly } = require('../middleware/auth');
router.get('/', protect, c.get);
router.put('/', protect, adminOnly, c.update);
module.exports = router;

const router = require('express').Router();
const c = require('../controllers/pushController');
const { protect } = require('../middleware/auth');
router.use(protect);
router.get('/vapid-public-key', c.publicKey);
router.post('/subscribe', c.subscribe);
router.post('/unsubscribe', c.unsubscribe);
router.put('/preferences', c.preferences);
module.exports = router;

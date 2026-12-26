const router = require('express').Router();
const c = require('../controllers/userController');
const { protect, adminOnly } = require('../middleware/auth');
router.use(protect);
// Member routes (any logged-in user): favorites + picker list
router.get('/members', c.listMembers);
router.get('/me/favorites', c.myFavorites);
router.post('/me/favorites', c.addFavorite);
router.delete('/me/favorites/:id', c.removeFavorite);
// Admin routes
router.use(adminOnly);
router.get('/', c.listUsers);
router.post('/', c.createUser);
router.put('/:id', c.updateUser);
router.delete('/:id', c.deleteUser);
module.exports = router;

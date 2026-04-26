const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { getSuggestions, breakdownTask, parseNaturalLanguage, getInsights, chat } = require('../controllers/aiController');

router.use(protect);

router.post('/suggest', getSuggestions);
router.post('/breakdown', breakdownTask);
router.post('/parse', parseNaturalLanguage);
router.get('/insights', getInsights);
router.post('/chat', chat);

module.exports = router;

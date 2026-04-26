const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  getTodos,
  createTodo,
  updateTodo,
  deleteTodo,
  toggleStatus,
  updateSubtask,
  getStats,
} = require('../controllers/todoController');

router.use(protect);

router.get('/stats', getStats);
router.get('/', getTodos);
router.post('/', createTodo);
router.put('/:id', updateTodo);
router.delete('/:id', deleteTodo);
router.patch('/:id/status', toggleStatus);
router.patch('/:id/subtasks/:subtaskId', updateSubtask);

module.exports = router;

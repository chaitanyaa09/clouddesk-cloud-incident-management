const express = require('express');
const teamController = require('../controllers/teamController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/', teamController.listTeamMembers);
router.get('/:id', teamController.getTeamMemberById);

module.exports = router;

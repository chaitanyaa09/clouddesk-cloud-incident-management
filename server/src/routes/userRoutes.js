const express = require('express');
const userController = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { updateProfileSchema, changePasswordSchema } = require('../validators/userValidator');

const router = express.Router();

router.use(protect);

router
  .route('/profile')
  .get(userController.getProfile)
  .patch(validate(updateProfileSchema), userController.updateProfile);

router.patch('/change-password', validate(changePasswordSchema), userController.changePassword);

module.exports = router;

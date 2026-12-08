import { Router } from 'express';
import { getMe, updateProfile } from '../controllers/authController.js';
import { authenticate } from '../middleware/authenticate.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { profileUpdateSchema } from '../validators/schemas.js';

const router = Router();

router.use(authenticate);
router.get('/me', getMe);
router.post('/profile', validateRequest(profileUpdateSchema), updateProfile);

export default router;

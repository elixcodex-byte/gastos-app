import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { requireAuth, requireEconomyMember } from '../middlewares/auth.js';
import { pool } from '../db/pool.js';
import {
  createEconomy,
  joinEconomy,
  listMyEconomies,
  listMembers,
} from '../controllers/economyController.js';
import categoryRoutes from './categoryRoutes.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  next();
}

router.use(requireAuth);

router.get('/', asyncHandler(listMyEconomies));

router.post(
  '/',
  body('name').trim().isLength({ min: 1, max: 100 }),
  body('bankInitialBalance').optional().isFloat({ min: 0 }),
  body('cashInitialBalance').optional().isFloat({ min: 0 }),
  validate,
  asyncHandler(createEconomy)
);

router.post('/join', body('joinCode').trim().isLength({ min: 1 }), validate, asyncHandler(joinEconomy));

router.get('/:economyId/members', requireEconomyMember(pool), asyncHandler(listMembers));

router.use('/:economyId/categories', requireEconomyMember(pool), categoryRoutes);

export default router;

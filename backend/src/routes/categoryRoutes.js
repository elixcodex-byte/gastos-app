import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  listCategoryTransactions,
} from '../controllers/categoryController.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// mergeParams para heredar :economyId de la ruta padre (economyRoutes.js).
const router = Router({ mergeParams: true });

function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  next();
}

router.get('/', asyncHandler(listCategories));

router.post(
  '/',
  body('name').trim().isLength({ min: 1, max: 100 }),
  body('type').isIn(['expense', 'income']),
  body('color').optional().isHexColor(),
  validate,
  asyncHandler(createCategory)
);

router.patch(
  '/:categoryId',
  body('name').optional().trim().isLength({ min: 1, max: 100 }),
  body('color').optional().isHexColor(),
  body('is_active').optional().isBoolean(),
  validate,
  asyncHandler(updateCategory)
);

router.delete('/:categoryId', asyncHandler(deleteCategory));

router.get('/:categoryId/transactions', asyncHandler(listCategoryTransactions));

export default router;

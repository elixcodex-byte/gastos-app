import { Router } from 'express';
import { body, query, validationResult } from 'express-validator';
import {
  createTransaction,
  listTransactions,
  updateTransaction,
  deleteTransaction,
} from '../controllers/transactionController.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router({ mergeParams: true });

function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  next();
}

router.get(
  '/',
  query('year').optional().isInt(),
  query('month').optional().isInt({ min: 1, max: 12 }),
  validate,
  asyncHandler(listTransactions)
);

router.post(
  '/',
  body('accountId').isInt(),
  body('type').isIn(['expense', 'income', 'transfer']),
  body('amount').isFloat({ gt: 0 }),
  body('transactionDate').isISO8601(),
  body('categoryId').optional().isInt(),
  body('transferToAccountId').optional().isInt(),
  body('source').optional().isString().trim().isLength({ max: 100 }),
  body('description').optional().isString().trim().isLength({ max: 255 }),
  validate,
  asyncHandler(createTransaction)
);

router.patch(
  '/:transactionId',
  body('amount').optional().isFloat({ gt: 0 }),
  body('categoryId').optional().isInt(),
  body('description').optional().isString().trim().isLength({ max: 255 }),
  body('transactionDate').optional().isISO8601(),
  body('source').optional().isString().trim().isLength({ max: 100 }),
  validate,
  asyncHandler(updateTransaction)
);

router.delete('/:transactionId', asyncHandler(deleteTransaction));

export default router;

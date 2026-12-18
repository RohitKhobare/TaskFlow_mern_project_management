import { body, query } from 'express-validator';
import { PROJECT_STATUSES } from '../models/Project.js';

const nameRule = (optional = false) => {
  let rule = body('name');
  if (optional) rule = rule.optional();
  return rule
    .isString()
    .withMessage('Project name must be text.')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Project name must be between 2 and 100 characters long.');
};

const descriptionRule = body('description')
  .optional({ values: 'falsy' })
  .isString()
  .withMessage('Description must be text.')
  .trim()
  .isLength({ max: 2000 })
  .withMessage('Description cannot be longer than 2000 characters.');

const statusRule = body('status')
  .optional({ values: 'falsy' })
  .isIn(PROJECT_STATUSES)
  .withMessage(`Status must be one of: ${PROJECT_STATUSES.join(', ')}.`);

const dateRule = (field, label, { required = false } = {}) => {
  let rule = body(field);
  rule = required ? rule.notEmpty().withMessage(`${label} is required.`) : rule.optional({ values: 'falsy' });
  return rule
    .isISO8601()
    .withMessage(`${label} must be a valid date.`)
    .toDate();
};

export const validateCreateProject = [
  nameRule(),
  descriptionRule,
  statusRule,
  dateRule('startDate', 'Start date'),
  dateRule('dueDate', 'Deadline', { required: true }),
];

export const validateUpdateProject = [
  nameRule(true),
  descriptionRule,
  statusRule,
  dateRule('startDate', 'Start date'),
  dateRule('dueDate', 'Deadline'),
];

export const validateProjectQuery = [
  query('search')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Search must be text.')
    .trim()
    .isLength({ max: 100 })
    .withMessage('Search cannot be longer than 100 characters.'),
  query('status')
    .optional({ values: 'falsy' })
    .isIn(PROJECT_STATUSES)
    .withMessage(`Status must be one of: ${PROJECT_STATUSES.join(', ')}.`),
  query('sort')
    .optional({ values: 'falsy' })
    .isIn(['newest', 'oldest', 'name_asc', 'deadline'])
    .withMessage('Unsupported sort option.'),
  query('page').optional({ values: 'falsy' }).isInt({ min: 1 }).withMessage('Page must be a positive number.').toInt(),
  query('limit').optional({ values: 'falsy' }).isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50.').toInt(),
];

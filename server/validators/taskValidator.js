import { body, query } from 'express-validator';
import { TASK_PRIORITIES, TASK_STATUSES } from '../models/Task.js';

const TASK_SORTS = ['newest', 'oldest', 'due_date_asc', 'due_date_desc', 'priority', 'title'];
const TASK_DEADLINES = ['overdue', 'today', 'week', 'upcoming'];

const titleRule = (optional = false) => {
  let rule = body('title');
  if (optional) rule = rule.optional();
  return rule
    .isString()
    .withMessage('Task title must be text.')
    .trim()
    .isLength({ min: 2, max: 150 })
    .withMessage('Task title must be between 2 and 150 characters long.');
};

const descriptionRule = body('description')
  .optional({ values: 'falsy' })
  .isString()
  .withMessage('Description must be text.')
  .trim()
  .isLength({ max: 2000 })
  .withMessage('Description cannot be longer than 2000 characters.');

const projectRule = (optional = false) => {
  let rule = body('project');
  if (optional) rule = rule.optional({ values: 'falsy' });
  return rule.isMongoId().withMessage('A valid project is required.');
};

const assignedToRule = body('assignedTo')
  .optional({ values: 'falsy' })
  .isMongoId()
  .withMessage('Assigned user must be a valid user id.');

const priorityRule = body('priority')
  .optional({ values: 'falsy' })
  .isIn(TASK_PRIORITIES)
  .withMessage(`Priority must be one of: ${TASK_PRIORITIES.join(', ')}.`);

const statusRule = body('status')
  .optional({ values: 'falsy' })
  .isIn(TASK_STATUSES)
  .withMessage(`Status must be one of: ${TASK_STATUSES.join(', ')}.`);

const dateRule = (field, label, { required = false } = {}) => {
  let rule = body(field);
  rule = required ? rule.notEmpty().withMessage(`${label} is required.`) : rule.optional({ values: 'falsy' });
  return rule.isISO8601().withMessage(`${label} must be a valid date.`).toDate();
};

export const validateCreateTask = [
  titleRule(),
  descriptionRule,
  projectRule(),
  assignedToRule,
  priorityRule,
  statusRule,
  dateRule('startDate', 'Start date'),
  dateRule('dueDate', 'Due date', { required: true }),
];

export const validateUpdateTask = [
  titleRule(true),
  descriptionRule,
  projectRule(true),
  assignedToRule,
  priorityRule,
  statusRule,
  dateRule('startDate', 'Start date'),
  dateRule('dueDate', 'Due date'),
];

export const validateTaskQuery = [
  query('search')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Search must be text.')
    .trim()
    .isLength({ max: 100 })
    .withMessage('Search cannot be longer than 100 characters.'),
  query('status')
    .optional({ values: 'falsy' })
    .isIn(TASK_STATUSES)
    .withMessage(`Status must be one of: ${TASK_STATUSES.join(', ')}.`),
  query('priority')
    .optional({ values: 'falsy' })
    .isIn(TASK_PRIORITIES)
    .withMessage(`Priority must be one of: ${TASK_PRIORITIES.join(', ')}.`),
  query('project').optional({ values: 'falsy' }).isMongoId().withMessage('Project filter must be a valid project id.'),
  query('deadline')
    .optional({ values: 'falsy' })
    .isIn(TASK_DEADLINES)
    .withMessage(`Deadline filter must be one of: ${TASK_DEADLINES.join(', ')}.`),
  query('sort')
    .optional({ values: 'falsy' })
    .isIn(TASK_SORTS)
    .withMessage('Unsupported sort option.'),
  query('page').optional({ values: 'falsy' }).isInt({ min: 1 }).withMessage('Page must be a positive number.').toInt(),
  query('limit').optional({ values: 'falsy' }).isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50.').toInt(),
];

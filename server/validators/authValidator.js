import { body } from 'express-validator';

const passwordRule = (field, label) =>
  body(field)
    .isString()
    .withMessage(`${label} must be text.`)
    .isLength({ min: 8, max: 72 })
    .withMessage(`${label} must be between 8 and 72 characters long.`)
    .matches(/[A-Za-z]/)
    .withMessage(`${label} must include at least one letter.`)
    .matches(/\d/)
    .withMessage(`${label} must include at least one number.`);

const emailRule = (optional = false) => {
  let rule = body('email');
  if (optional) rule = rule.optional();
  return rule
    .isString()
    .withMessage('Email must be text.')
    .customSanitizer((value) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
    .isEmail()
    .withMessage('Please provide a valid email address.')
    .isLength({ max: 254 })
    .withMessage('Email is too long.');
};

const nameRule = (optional = false) => {
  let rule = body('name');
  if (optional) rule = rule.optional();
  return rule
    .isString()
    .withMessage('Name must be text.')
    .trim()
    .isLength({ min: 2, max: 60 })
    .withMessage('Name must be between 2 and 60 characters long.');
};

export const validateRegister = [nameRule(), emailRule(), passwordRule('password', 'Password')];

export const validateLogin = [
  emailRule(),
  body('password')
    .isString()
    .withMessage('Password is required.')
    .notEmpty()
    .withMessage('Password is required.'),
];

export const validateProfileUpdate = [
  nameRule(true),
  emailRule(true),
  body()
    .custom((_value, { req }) => req.body.name !== undefined || req.body.email !== undefined)
    .withMessage('Provide a name or an email to update.'),
];

export const validateChangePassword = [
  body('currentPassword').isString().withMessage('Current password is required.').notEmpty().withMessage('Current password is required.'),
  passwordRule('newPassword', 'New password'),
  body('confirmPassword')
    .isString()
    .withMessage('Please confirm your new password.')
    .custom((value, { req }) => value === req.body.newPassword)
    .withMessage('New password and confirmation do not match.'),
];

const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const feedbackController = require('../controllers/feedbackController');

const validateFeedback = [
    body('text')
        .notEmpty().withMessage('Feedback text is required')
        .trim()
        .escape(), 
    body('by').optional().trim().escape(),
    body('when').optional()
];

const checkValidation = (req, res, next) => {
    const { validationResult } = require('express-validator');
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }
    next();
};

router.get('/', feedbackController.getAllFeedback);

router.post('/', validateFeedback, checkValidation, feedbackController.createFeedback);

module.exports = router;
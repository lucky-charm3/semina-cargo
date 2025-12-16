const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const kvController = require('../controllers/kvController');

const validateKV = [
    body('key').notEmpty().withMessage('Key is required'),
    body('value').exists().withMessage('Value is required')
];

router.post('/', validateKV, (req, res, next) => {
    const { validationResult } = require('express-validator');
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    next();
}, kvController.saveKey);

module.exports = router;
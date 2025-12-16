const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const cargoController = require('../controllers/cargoController');

const validateCargo = [
    body('id').notEmpty().withMessage('ID is required'),
    body('listno').notEmpty().withMessage('List Number is required'),
    body('truck').trim().escape(),
    body('status').isIn(['Pending', 'In Transit', 'Delivered']).withMessage('Invalid status')
];

router.get('/', cargoController.getAllCargos);

router.post('/', validateCargo, (req, res, next) => {
    const { validationResult } = require('express-validator');
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }
    next();
}, cargoController.upsertCargo);

router.delete('/:id', [
    param('id').notEmpty().withMessage('ID required')
], cargoController.deleteCargo);

module.exports = router;
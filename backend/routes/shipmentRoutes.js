const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const shipmentController = require('../controllers/shipmentController');

const validateShipment = [
    body('id').notEmpty(),
    body('parentId').notEmpty().withMessage('Cargo ID required'),
    body('waybill').notEmpty().withMessage('Waybill required'),
    body('freight').isNumeric(),
    body('payment').isNumeric()
];

router.get('/', shipmentController.getAllShipments);

router.post('/', validateShipment, (req, res, next) => {
    const { validationResult } = require('express-validator');
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    next();
}, shipmentController.upsertShipment);

router.delete('/:id', shipmentController.deleteShipment);

module.exports = router;
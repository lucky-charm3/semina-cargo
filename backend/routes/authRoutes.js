const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const authController = require('../controllers/authController');

router.post('/login', [
    body('username').notEmpty().trim().escape(),
    body('password').notEmpty()
], authController.login);

router.get('/', authController.getUsers); 

router.post('/create', [
    body('username').isLength({ min: 3 }),
    body('password').isLength({ min: 4 })
], authController.createUser);

router.delete('/:username', authController.deleteUser);

module.exports = router;
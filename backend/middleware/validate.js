const Joi = require('joi');

const validate = (schema) => (req, res, next) => {
  const { error } = schema.validate(req.body);
  if (error) return res.status(400).json({ error: error.details[0].message });
  next();
};

const schemas = {
  login: Joi.object({
    username: Joi.string().required(),
    password: Joi.string().required()
  }),
  cargo: Joi.object({
    id: Joi.string().required(),
    listno: Joi.string().required(),
    truck: Joi.string().allow(''),
    supervisor: Joi.string().allow(''),
    driver: Joi.string().allow(''),
    date: Joi.string().allow(''),
    status: Joi.string(),
    notes: Joi.string().allow('')
  }),

};

module.exports = { validate, schemas };
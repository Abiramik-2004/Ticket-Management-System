const { Schema, model } = require('mongoose');
const tidyJson = require('./tidyJson');
const { ROLES } = require('../constants');

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: 'user' },
  },
  { timestamps: true }
);

userSchema.plugin(tidyJson);
module.exports = model('User', userSchema);

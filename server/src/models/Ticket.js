const { Schema, model } = require('mongoose');
const tidyJson = require('./tidyJson');
const { CATEGORIES, PRIORITIES, STATUSES } = require('../constants');

const ticketSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    category: { type: String, enum: CATEGORIES, default: 'other' },
    priority: { type: String, enum: PRIORITIES, default: 'medium' },
    status: { type: String, enum: STATUSES, default: 'open' },
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// "my tickets" screen, and the admin board filters
ticketSchema.index({ author: 1, createdAt: -1 });
ticketSchema.index({ status: 1, priority: 1, createdAt: -1 });

ticketSchema.plugin(tidyJson);
module.exports = model('Ticket', ticketSchema);

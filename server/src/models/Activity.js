const { Schema, model } = require('mongoose');
const tidyJson = require('./tidyJson');

// append-only trail; the ticket may be gone later (deleted tickets keep their history)
const activitySchema = new Schema(
  {
    ticket: { type: Schema.Types.ObjectId, ref: 'Ticket', required: true },
    actor: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    kind: { type: String, required: true },
    meta: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

activitySchema.index({ ticket: 1, createdAt: -1 });
activitySchema.index({ createdAt: -1 });
activitySchema.plugin(tidyJson);
module.exports = model('Activity', activitySchema);

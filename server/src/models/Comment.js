const { Schema, model } = require('mongoose');
const tidyJson = require('./tidyJson');

const commentSchema = new Schema(
  {
    ticket: { type: Schema.Types.ObjectId, ref: 'Ticket', required: true },
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    body: { type: String, required: true, trim: true, maxlength: 2000 },
  },
  { timestamps: true }
);

commentSchema.index({ ticket: 1, createdAt: 1 });
commentSchema.plugin(tidyJson);
module.exports = model('Comment', commentSchema);

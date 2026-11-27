// shared toJSON: expose `id`, hide mongo internals and secrets
module.exports = function tidyJson(schema) {
  schema.set('toJSON', {
    versionKey: false,
    transform(_doc, ret) {
      ret.id = String(ret._id);
      delete ret._id;
      delete ret.passwordHash;
      return ret;
    },
  });
};

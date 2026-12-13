/** Mongoose plugin: expose `id` instead of `_id`, and hide internals. */
export default function cleanJSON(schema) {
  schema.set('toJSON', {
    virtuals: false,
    versionKey: false,
    transform(_doc, ret) {
      ret.id = String(ret._id);
      delete ret._id;
      delete ret.user;
      delete ret.passwordHash;
      return ret;
    },
  });
}

/**
 * Soft delete for admin-managed collections. A deleted document stays in the
 * database (isDeleted + deletedAt) but is hidden from every list and lookup.
 *
 * Unique string fields (name, slug, code, platform) are suffixed on delete so
 * the admin can create a new item with the same name afterwards.
 */
function softDeletePlugin(schema) {
  schema.add({
    isDeleted: { type: Boolean, default: false, index: true },
    deletedAt: { type: Date, default: null },
  });

  schema.statics.NOT_DELETED = Object.freeze({ isDeleted: { $ne: true } });

  const uniquePaths = [];
  schema.eachPath((path, type) => {
    if (type.instance === "String" && type.options?.unique) uniquePaths.push(path);
  });

  schema.methods.softDelete = function softDelete() {
    const suffix = `__deleted_${this._id}`;
    for (const path of uniquePaths) {
      const value = this.get(path);
      if (value && !String(value).endsWith(suffix)) this.set(path, `${value}${suffix}`);
    }
    this.isDeleted = true;
    this.deletedAt = new Date();
    this.isActive = false;
    return this.save({ validateBeforeSave: true });
  };
}

module.exports = { softDeletePlugin };

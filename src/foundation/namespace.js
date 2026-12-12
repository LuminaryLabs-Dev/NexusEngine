export function defineHidden(target, name, value) {
  Object.defineProperty(target, name, {
    value,
    enumerable: false,
    configurable: false,
    writable: false
  });
}

export function defineReservedMethod(target, name, value, ownerLabel) {
  if (Object.prototype.hasOwnProperty.call(target, name)) {
    throw new TypeError(`engine.n.${name} is reserved for ${ownerLabel}.`);
  }
  defineHidden(target, name, value);
}

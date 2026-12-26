export const name = 'removeUnusedNS';
export const description = 'removes unused namespaces declaration';

/**
 * Remove unused namespaces declarations
 * which are not used in elements or attributes
 * within the scope of the element that declares them
 *
 * @author Kir Belevich
 *
 * @type {import('../lib/types.js').Plugin}
 * @since 0.0.8
 */
export const fn = () => {
  /**
   * Stack of elements declaring namespaces, each with the set of its
   * declared prefixes that have not been used yet.
   *
   * @type {Array<{ node: import('../lib/types.js').XastElement, unused: Set<string> }>}
   */
  const scopes = [];

  /**
   * Mark the prefix as used in the nearest scope that declares it.
   *
   * @param {string} prefix
   */
  const markUsed = (prefix) => {
    for (let i = scopes.length - 1; i >= 0; i--) {
      if (scopes[i].unused.has(prefix)) {
        scopes[i].unused.delete(prefix);
        return;
      }
      if (scopes[i].node.attributes[`xmlns:${prefix}`] != null) {
        return;
      }
    }
  };

  return {
    element: {
      enter: (node) => {
        // collect namespaces declared on the element
        // (such as xmlns:xlink="http://www.w3.org/1999/xlink")
        /** @type {Set<string>} */
        const declared = new Set();
        for (const name of Object.keys(node.attributes)) {
          if (name.startsWith('xmlns:')) {
            declared.add(name.slice('xmlns:'.length));
          }
        }
        if (declared.size !== 0) {
          scopes.push({ node, unused: declared });
        }
        if (scopes.length !== 0) {
          // preserve namespace used in element name
          if (node.name.includes(':')) {
            const [ns] = node.name.split(':');
            markUsed(ns);
          }
          // preserve namespace used in element attributes
          for (const name of Object.keys(node.attributes)) {
            if (name.includes(':')) {
              const [ns] = name.split(':');
              markUsed(ns);
            }
          }
        }
      },
      exit: (node) => {
        // remove unused namespace declarations once the scope is left
        if (scopes.length !== 0 && scopes[scopes.length - 1].node === node) {
          const { unused } = /** @type {{ unused: Set<string> }} */ (
            scopes.pop()
          );
          for (const name of unused) {
            delete node.attributes[`xmlns:${name}`];
          }
        }
      },
    },
  };
};

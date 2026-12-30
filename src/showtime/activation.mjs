// The content that opened, the control that opened it, and the item that earns
// credit can all be different. Capture the actual opener before DOM updates.
export function activation(id, { opener = null, key, discovery } = {}) {
  const data = opener?.dataset
  return {
    id,
    key: key || data?.key || id,
    discovery: discovery || data?.prDiscovery || id,
    opener,
  }
}

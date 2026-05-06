/**
 * Find the shortest path between two nodes in an undirected graph.
 *
 * @param {Array<{source: string, target: string}>} links - resolved slug pairs
 * @param {string} start
 * @param {string} end
 * @returns {{ nodes: Set<string>, edges: Set<string> } | null}
 *   null when no path exists; edges use sorted "a|b" keys
 */
export function findPath(links, start, end) {
  if (start === end) return { nodes: new Set([start]), edges: new Set() }

  const adj = {}
  for (const { source, target } of links) {
    ;(adj[source] ??= []).push(target)
    ;(adj[target] ??= []).push(source)
  }

  const prev  = { [start]: null }
  const queue = [start]

  while (queue.length) {
    const curr = queue.shift()
    if (curr === end) break
    for (const nb of (adj[curr] ?? [])) {
      if (!(nb in prev)) {
        prev[nb] = curr
        queue.push(nb)
      }
    }
  }

  if (!(end in prev)) return null

  const nodes = new Set()
  const edges = new Set()
  let curr = end
  while (curr !== null) {
    nodes.add(curr)
    const p = prev[curr]
    if (p !== null) edges.add([p, curr].sort().join('|'))
    curr = p
  }

  return { nodes, edges }
}

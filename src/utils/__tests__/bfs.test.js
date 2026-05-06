import { describe, it, expect } from 'vitest'
import { findPath } from '../bfs.js'

const link = (source, target) => ({ source, target })

describe('findPath', () => {
  describe('degenerate cases', () => {
    it('returns single-node result when start equals end', () => {
      const result = findPath([], 'a', 'a')
      expect(result).not.toBeNull()
      expect(result.nodes).toEqual(new Set(['a']))
      expect(result.edges.size).toBe(0)
    })

    it('returns null when graph has no edges', () => {
      expect(findPath([], 'a', 'b')).toBeNull()
    })

    it('returns null when nodes are disconnected', () => {
      const links = [link('a', 'b'), link('c', 'd')]
      expect(findPath(links, 'a', 'd')).toBeNull()
    })
  })

  describe('direct connection', () => {
    it('finds a direct edge in the declared direction', () => {
      const result = findPath([link('a', 'b')], 'a', 'b')
      expect(result).not.toBeNull()
      expect(result.nodes).toEqual(new Set(['a', 'b']))
      expect(result.edges).toEqual(new Set(['a|b']))
    })

    it('traverses edges in reverse (undirected)', () => {
      const result = findPath([link('b', 'a')], 'a', 'b')
      expect(result).not.toBeNull()
      expect(result.nodes).toEqual(new Set(['a', 'b']))
    })
  })

  describe('multi-hop paths', () => {
    it('finds a two-hop path', () => {
      const links = [link('a', 'b'), link('b', 'c')]
      const result = findPath(links, 'a', 'c')
      expect(result).not.toBeNull()
      expect(result.nodes).toEqual(new Set(['a', 'b', 'c']))
      expect(result.edges).toEqual(new Set(['a|b', 'b|c']))
    })

    it('always includes start and end in the node set', () => {
      const links = [link('x', 'y'), link('y', 'z'), link('z', 'w')]
      const result = findPath(links, 'x', 'w')
      expect(result.nodes.has('x')).toBe(true)
      expect(result.nodes.has('w')).toBe(true)
    })
  })

  describe('shortest path (BFS guarantee)', () => {
    it('picks the shorter of two routes', () => {
      // Short: a → c (1 hop)
      // Long:  a → b → c (2 hops)
      const links = [link('a', 'b'), link('b', 'c'), link('a', 'c')]
      const result = findPath(links, 'a', 'c')
      expect(result.nodes.size).toBe(2)   // only a and c
      expect(result.edges).toEqual(new Set(['a|c']))
    })

    it('returns a path with the minimum number of edges', () => {
      // a-b-c-d and a-d directly
      const links = [link('a', 'b'), link('b', 'c'), link('c', 'd'), link('a', 'd')]
      const result = findPath(links, 'a', 'd')
      expect(result.edges.size).toBe(1)
    })
  })

  describe('edge key format', () => {
    it('edge keys are alphabetically sorted slug pairs', () => {
      const result = findPath([link('z', 'a')], 'z', 'a')
      expect([...result.edges][0]).toBe('a|z')
    })

    it('produces the same key regardless of traversal direction', () => {
      const fwd = findPath([link('a', 'b')], 'a', 'b')
      const rev = findPath([link('b', 'a')], 'b', 'a')
      expect(fwd.edges).toEqual(rev.edges)
    })
  })
})

<template>
  <div style="width:100%;height:100%;position:relative">
    <div ref="containerEl" style="width:100%;height:100%" />
    <div class="graph-controls">
      <button :class="['path-btn', { active: pathMode }]" @click="togglePathMode">
        {{ t('path_mode') }}
      </button>
    </div>
    <div v-if="noPathFound" class="no-path-overlay">{{ t('no_path_found') }}</div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue'
import { useI18n } from 'vue-i18n'
import ForceGraph from 'force-graph'
import { TYPE_COLORS } from '../utils/types.js'
import { findPath } from '../utils/bfs.js'

const { t } = useI18n()
const DEFAULT_COLOR = '#95a5a6'

const props = defineProps({
  data:         { type: Object, default: () => ({ nodes: [], links: [] }) },
  selectedSlug: { type: String, default: null },
  filterQuery:  { type: String, default: '' },
})
const emit = defineEmits(['select', 'search-matches'])

const containerEl = ref(null)
let fg = null

// ── Path mode state ────────────────────────────────────────────────────────
const pathMode    = ref(false)
const pathStart   = ref(null)
const pathEnd     = ref(null)
const pathNodes   = ref(new Set())
const pathLinks   = ref(new Set())
const noPathFound = ref(false)

function togglePathMode() {
  pathMode.value = !pathMode.value
  if (!pathMode.value) resetPath()
}

function resetPath() {
  pathStart.value   = null
  pathEnd.value     = null
  pathNodes.value   = new Set()
  pathLinks.value   = new Set()
  noPathFound.value = false
}

function slugOf(nodeOrSlug) {
  return typeof nodeOrSlug === 'object' ? nodeOrSlug.slug : nodeOrSlug
}

function runBFS(start, end) {
  const resolvedLinks = fg.graphData().links.map(l => ({
    source: slugOf(l.source),
    target: slugOf(l.target),
  }))

  const result = findPath(resolvedLinks, start, end)

  if (!result) {
    noPathFound.value = true
    pathNodes.value   = new Set()
    pathLinks.value   = new Set()
    return
  }

  pathNodes.value   = result.nodes
  pathLinks.value   = result.edges
  noPathFound.value = false
}

function handleNodeClick(node) {
  if (!pathMode.value) {
    emit('select', node.slug)
    return
  }

  // Phase 1: no start yet, OR result already shown — begin a new selection
  if (pathStart.value === null || pathEnd.value !== null) {
    pathStart.value   = node.slug
    pathEnd.value     = null
    pathNodes.value   = new Set()
    pathLinks.value   = new Set()
    noPathFound.value = false
    return
  }

  // Phase 2: start set, waiting for end
  if (node.slug === pathStart.value) return
  pathEnd.value = node.slug
  runBFS(pathStart.value, pathEnd.value)
}

// ── Canvas rendering ───────────────────────────────────────────────────────

function nodeAlpha(node) {
  if (pathMode.value && pathNodes.value.size > 0) {
    return pathNodes.value.has(node.slug) ? 1 : 0.2
  }
  if (props.filterQuery) {
    return node.title.toLowerCase().includes(props.filterQuery.toLowerCase()) ? 1 : 0.2
  }
  return 1
}

function isPathNode(slug) {
  return pathMode.value && pathNodes.value.has(slug)
}

// ── Force graph init ───────────────────────────────────────────────────────

onMounted(() => {
  fg = ForceGraph()(containerEl.value)
    .graphData(props.data)
    .nodeId('slug')
    .nodeLabel('title')
    .autoPauseRedraw(false)
    .linkColor(link => {
      if (!pathMode.value) return '#334455'
      const key = [slugOf(link.source), slugOf(link.target)].sort().join('|')
      return pathLinks.value.has(key) ? '#ffd700' : 'rgba(51,68,85,0.2)'
    })
    .linkWidth(link => {
      if (!pathMode.value) return 1
      const key = [slugOf(link.source), slugOf(link.target)].sort().join('|')
      return pathLinks.value.has(key) ? 2.5 : 0.5
    })
    .linkDirectionalArrowLength(3)
    .linkDirectionalArrowRelPos(1)
    .linkLabel('label')
    .backgroundColor('#1a1a2e')
    .onNodeClick(handleNodeClick)
    .nodeCanvasObject((node, ctx, globalScale) => {
      const alpha = nodeAlpha(node)
      ctx.globalAlpha = alpha

      const isSelected = !pathMode.value && node.slug === props.selectedSlug
      const inPath     = isPathNode(node.slug)
      const isEndpoint = node.slug === pathStart.value || node.slug === pathEnd.value
      const color      = TYPE_COLORS[node.type] || DEFAULT_COLOR
      const r          = (isSelected || inPath) ? 7 : 4

      ctx.beginPath()
      ctx.arc(node.x, node.y, r, 0, 2 * Math.PI)
      ctx.fillStyle = color
      ctx.fill()

      if (isSelected) {
        ctx.beginPath()
        ctx.arc(node.x, node.y, r + 2.5, 0, 2 * Math.PI)
        ctx.strokeStyle = '#ffffff'
        ctx.lineWidth = 1.5
        ctx.stroke()
      } else if (isEndpoint) {
        ctx.beginPath()
        ctx.arc(node.x, node.y, r + 3, 0, 2 * Math.PI)
        ctx.strokeStyle = '#ffd700'
        ctx.lineWidth = 2
        ctx.stroke()
      } else if (inPath) {
        ctx.beginPath()
        ctx.arc(node.x, node.y, r + 2.5, 0, 2 * Math.PI)
        ctx.strokeStyle = '#ffd700'
        ctx.lineWidth = 1.5
        ctx.stroke()
      }

      if (globalScale >= 1.2) {
        const fontSize = Math.min(12 / globalScale, 3)
        ctx.font = `${fontSize}px Sans-Serif`
        ctx.fillStyle = 'rgba(220,220,220,0.85)'
        ctx.textAlign = 'center'
        ctx.fillText(node.title, node.x, node.y + r + fontSize + 1)
      }

      ctx.globalAlpha = 1
    })
    .nodeCanvasObjectMode(() => 'replace')

  const { width, height } = containerEl.value.getBoundingClientRect()
  if (width && height) fg.width(width).height(height)

  const ro = new ResizeObserver(([e]) => {
    fg?.width(e.contentRect.width).height(e.contentRect.height)
  })
  ro.observe(containerEl.value)
  onUnmounted(() => ro.disconnect())
})

onUnmounted(() => {
  fg?.pauseAnimation()
  fg = null
})

watch(() => props.data, d => fg?.graphData(d))

watch(() => props.selectedSlug, slug => {
  if (!slug || !fg) return
  const node = fg.graphData().nodes.find(n => n.slug === slug)
  if (node?.x != null) fg.centerAt(node.x, node.y, 400)
})

watch(() => props.filterQuery, query => {
  if (!fg) return
  const count = query
    ? fg.graphData().nodes.filter(n => n.title.toLowerCase().includes(query.toLowerCase())).length
    : 0
  emit('search-matches', count)
})
</script>

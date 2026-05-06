<template>
  <div class="app">
    <header class="app-header">
      <h1>Wiki Knowledge Graph</h1>
      <nav class="tabs">
        <button :class="['tab', { active: tab === 'graph' }]" @click="tab = 'graph'">{{ t('tab_graph') }}</button>
        <button :class="['tab', { active: tab === 'sources' }]" @click="tab = 'sources'">{{ t('tab_sources') }}</button>
      </nav>

      <template v-if="tab === 'graph'">
        <div class="search-box">
          <input
            ref="searchInputEl"
            v-model="searchQuery"
            class="search-input"
            :placeholder="t('search_placeholder')"
            @keydown.escape="searchQuery = ''"
          />
          <span v-if="searchQuery" class="search-matches">{{ t('search_matches', searchMatchCount) }}</span>
          <button v-if="searchQuery" class="search-clear" @click="searchQuery = ''">&#x2715;</button>
        </div>
        <span class="status">
          {{ t('chunks_count', graphData.nodes.length) }} · {{ t('links_count', graphData.links.length) }}
        </span>
      </template>

      <div class="lang-switcher">
        <button :class="['lang-btn', { active: locale === 'en' }]" @click="locale = 'en'">EN</button>
        <span class="lang-sep">|</span>
        <button :class="['lang-btn', { active: locale === 'pl' }]" @click="locale = 'pl'">PL</button>
      </div>
    </header>

    <div v-if="tab === 'graph'" class="app-body">
      <div class="graph-pane">
        <Graph
          :data="graphData"
          :selected-slug="selectedSlug"
          :filter-query="searchQuery"
          @select="onSelect"
          @search-matches="searchMatchCount = $event"
        />
      </div>
      <div :class="['detail-pane', { open: !!selectedSlug }]">
        <div v-if="chunkLoading" class="panel-loading">{{ t('loading') }}</div>
        <ChunkPanel
          v-else-if="chunk"
          :chunk="chunk"
          @navigate="selectedSlug = $event"
          @close="selectedSlug = null"
        />
        <div v-else class="empty-state">{{ t('empty_state') }}</div>
      </div>
    </div>

    <SourcesView v-if="tab === 'sources'" />
  </div>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { graphData, getChunk } from './data/mock.js'
import Graph from './components/Graph.vue'
import ChunkPanel from './components/ChunkPanel.vue'
import SourcesView from './components/SourcesView.vue'

const { t, locale } = useI18n()

const tab = ref('graph')
const selectedSlug = ref(null)
const chunk = ref(null)
const chunkLoading = ref(false)
const searchQuery = ref('')
const searchMatchCount = ref(0)
const searchInputEl = ref(null)

function onSelect(slug) {
  selectedSlug.value = selectedSlug.value === slug ? null : slug
}

watch(selectedSlug, async (slug) => {
  if (!slug) { chunk.value = null; return }
  chunkLoading.value = true
  await new Promise(r => setTimeout(r, 80))
  chunk.value = getChunk(slug)
  chunkLoading.value = false
})

function focusSearch(e) {
  if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && tab.value === 'graph') {
    e.preventDefault()
    searchInputEl.value?.focus()
  }
}

window.addEventListener('keydown', focusSearch)
</script>

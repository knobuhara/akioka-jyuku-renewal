<template>
  <div class="news-page">
    <section class="news">
      <div class="container">
        <h1 class="page-title">ニュース</h1>
        
        <div class="breadcrumb">
          <RouterLink to="/">ホーム</RouterLink> / <span>ニュース</span>
        </div>

        <p v-if="newsLoading" role="status">ニュースを読み込んでいます。</p>
        <p v-else-if="newsError" role="alert">{{ newsError }}</p>
        <div v-else class="news-grid">
          <div v-for="newsItem in newsItems" :key="newsItem.id" class="news-card">
            <div class="news-date">
              {{ newsItem.date }}
              <span v-if="newsItem.isNew" class="news-badge">NEW</span>
            </div>
            <h3>{{ newsItem.title }}</h3>
            <template v-for="(content, index) in newsItem.content" :key="index">
              <p v-if="content.type === 'body'" class="news-body">{{ content.text }}</p>
              <img v-else-if="content.type === 'image'" class="news-image" :src="content.src" :alt="content.alt">
              <p v-else><a :href="content.href" target="_blank" rel="noopener noreferrer">{{ content.text }}</a></p>
            </template>
            <div v-if="newsItem.category" class="news-category">
              <span class="category-tag">{{ newsItem.category }}</span>
            </div>
          </div>
        </div>
        <p v-if="!newsLoading && !newsError && newsItems.length === 0" class="news-empty">現在、ニュースはありません。</p>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { loadNews, newsError, newsItems, newsLoading } from '../data/news'

onMounted(loadNews)
</script>

<style scoped>
.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 2rem;
}

.news-page {
  min-height: calc(100vh - 200px);
}

.news {
  background: white;
  padding: 3rem 2rem;
}

.page-title {
  font-size: 3rem;
  font-weight: 700;
  margin-bottom: 1rem;
  color: #1a1a1a;
  text-align: center;
}

.breadcrumb {
  text-align: center;
  margin-bottom: 3rem;
  font-size: 0.95rem;
  color: #666;
}

.breadcrumb a {
  color: #7c3aed;
  text-decoration: none;
}

.breadcrumb a:hover {
  text-decoration: underline;
}

.news-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 2rem;
}

.news-card {
  background: #f8f9fa;
  padding: 2rem;
  border-radius: 10px;
  overflow: hidden;
  transition: all 0.3s ease;
  border-top: 4px solid #7c3aed;
}

.news-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
  background: white;
}

.news-date {
  font-size: 0.9rem;
  color: #7c3aed;
  font-weight: 600;
  margin-bottom: 0.5rem;
}

.news-badge {
  display: inline-block;
  margin-left: 0.5rem;
  padding: 0.1rem 0.4rem;
  border-radius: 999px;
  background: #4c1d95;
  color: white;
  font-size: 0.65rem;
  line-height: 1.2;
}

.news-card h3 {
  font-size: 1.2rem;
  margin-bottom: 1rem;
  color: #1a1a1a;
  line-height: 1.4;
}

.news-card p {
  font-size: 0.95rem;
  color: #666;
  line-height: 1.6;
  margin-bottom: 1rem;
}

.news-body {
  white-space: pre-line;
}

.news-image {
  display: block;
  max-width: 100%;
  height: auto;
  margin-bottom: 1rem;
}

.news-card a {
  color: #5b21b6;
  overflow-wrap: anywhere;
}

.news-category {
  display: flex;
  gap: 0.5rem;
}

.category-tag {
  display: inline-block;
  background: linear-gradient(135deg, #7c3aed 0%, #5b21b6 100%);
  color: white;
  padding: 0.3rem 0.8rem;
  border-radius: 20px;
  font-size: 0.8rem;
  font-weight: 600;
}

/* Responsive */
@media (max-width: 768px) {
  .page-title {
    font-size: 2rem;
  }

  .news-grid {
    grid-template-columns: 1fr;
  }
}
</style>

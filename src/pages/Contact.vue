<template>
  <div class="contact-page">
    <section class="contact">
      <div class="container">
        <h1 class="page-title">お問い合わせ</h1>
        
        <div class="breadcrumb">
          <RouterLink to="/">ホーム</RouterLink> / <span>お問い合わせ</span>
        </div>

        <div class="contact-info">
          <div class="contact-item">
            <h3>📞 電話</h3>
            <a href="tel:096-285-3508" class="contact-link">096-285-3508</a>
            <p class="contact-hours">受付時間: 9:00 - 20:00 (月～土)</p>
          </div>
          <div class="contact-item">
            <h3>📍 所在地</h3>
            <p>〒861-8010</p>
            <p>熊本県熊本市東区上南部３丁目４−１５</p>
            <p><a href="https://goo.gl/maps/N4i1LrYufHe7oSxMA" target="_blank" class="contact-link">地図を見る</a></p>
          </div>
          <div class="contact-item">
            <h3>📱 SNS</h3>
            <a href="https://www.instagram.com/akioka_juku/" target="_blank" class="contact-link">Instagram</a>
            <p>DMでもお問い合わせいただけます</p>
          </div>
        </div>

        <div class="contact-form-section">
          <h2>体験申し込み・お問い合わせ</h2>
          <p>以下の情報をご入力の上、送信してください。入力内容はGoogleフォームに保存され、秋岡塾へメール通知されます。</p>
          
          <form :action="submissionUrl" method="post" @submit="checkSubmission" class="contact-form">
            <div class="form-group">
              <label for="name">お名前 *</label>
              <input 
                v-model="form.name" 
                name="name"
                type="text" 
                id="name" 
                required 
                placeholder="山田 太郎"
              >
            </div>

            <div class="form-row">
              <div class="form-group">
                <label for="age">年齢（またはお子さんの年齢）*</label>
                <select v-model="form.age" name="age" id="age" required>
                  <option value="">選択してください</option>
                  <option>3～5歳</option>
                  <option>6～9歳</option>
                  <option>10～12歳</option>
                  <option>13～15歳</option>
                  <option>16～19歳</option>
                  <option>20～39歳</option>
                  <option>40～59歳</option>
                  <option>60歳以上</option>
                </select>
              </div>
              <div class="form-group">
                <label for="gender">性別 *</label>
                <select v-model="form.gender" name="gender" id="gender" required>
                  <option value="">選択してください</option>
                  <option>男性</option>
                  <option>女性</option>
                  <option>回答しない</option>
                </select>
              </div>
            </div>

            <div class="form-group">
              <label for="phone">電話番号 *</label>
              <input 
                v-model="form.phone" 
                name="phone"
                type="tel" 
                id="phone" 
                required 
                placeholder="090-XXXX-XXXX"
              >
            </div>

            <div class="form-group">
              <label for="email">メールアドレス</label>
              <input 
                v-model="form.email" 
                name="email"
                type="email" 
                id="email" 
                placeholder="example@email.com"
              >
            </div>

            <div class="form-group">
              <label for="experience">運動経験 *</label>
              <select v-model="form.experience" name="experience" id="experience" required>
                <option value="">選択してください</option>
                <option>ない</option>
                <option>少しある</option>
                <option>ある</option>
                <option>経験豊富</option>
              </select>
            </div>

            <div class="form-group">
              <label for="class">希望クラス・その他 *</label>
              <select v-model="form.class" name="class" id="class" required>
                <option value="">選択してください</option>
                <option>キッズクラス（3～12歳）</option>
                <option>一般クラス</option>
                <option>選手強化クラス</option>
                <option>その他問い合わせ</option>
              </select>
            </div>

            <div class="form-group">
              <label for="message">メッセージ（ご質問など）</label>
              <textarea 
                v-model="form.message" 
                name="message"
                id="message" 
                rows="5" 
                placeholder="ご質問や特別なご要望があればこちらにご記入ください"
              ></textarea>
            </div>

            <div class="form-group checkbox">
              <input 
                v-model="form.agree" 
                name="agree"
                value="yes"
                type="checkbox" 
                id="agree" 
                required
              >
              <label for="agree">プライバシーポリシーに同意します *</label>
            </div>

            <p v-if="submissionStatus" role="status">{{ submissionStatus }}</p>
            <button type="submit" class="submit-btn" :disabled="!submissionUrl">送信</button>
          </form>
        </div>

        <div class="contact-note">
          <h3>ご注意事項</h3>
          <ul>
            <li>送信いただいた内容は、秋岡塾からのご連絡の目的以外に使用いたしません</li>
            <li>営業時間中（9:00～20:00）にご連絡させていただきます</li>
            <li>ご質問の内容によっては、ご回答にお時間をいただく場合があります</li>
            <li>お急ぎの場合は、お電話でのお問い合わせをお勧めします</li>
          </ul>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'

const form = ref({
  name: '',
  age: '',
  gender: '',
  phone: '',
  email: '',
  experience: '',
  class: '',
  message: '',
  agree: false
})

const submissionUrl = ref('')
const submissionStatus = ref('送信先を確認しています。')

onMounted(async () => {
  try {
    const configUrl = new URL(`${import.meta.env.BASE_URL}contact-config.json`, window.location.origin)
    const response = await fetch(configUrl, { cache: 'no-store' })
    if (!response.ok) throw new Error(`送信先設定を取得できません (${response.status})`)
    const config: unknown = await response.json()
    if (!config || typeof config !== 'object' || !('appsScriptUrl' in config) || typeof config.appsScriptUrl !== 'string') {
      throw new Error('送信先設定の形式が正しくありません')
    }
    if (!config.appsScriptUrl) {
      submissionStatus.value = 'お問い合わせフォームは現在準備中です。お電話をご利用ください。'
      return
    }
    const url = new URL(config.appsScriptUrl)
    if (url.origin !== 'https://script.google.com' ||
        !/^\/macros\/s\/[a-zA-Z0-9_-]+\/exec$/.test(url.pathname) ||
        url.username || url.password || url.search || url.hash) {
      throw new Error('Apps Scriptの公開URLが正しくありません')
    }
    submissionUrl.value = url.href
    submissionStatus.value = '送信後、Googleのページに結果が表示されます。'
  } catch (error) {
    console.error('お問い合わせ送信先の設定エラー:', error)
    submissionStatus.value = '送信先を確認できません。お電話をご利用ください。'
  }
})

const checkSubmission = (event: Event) => {
  if (!submissionUrl.value) event.preventDefault()
}
</script>

<style scoped>
.container {
  max-width: 1000px;
  margin: 0 auto;
  padding: 0 2rem;
}

.contact-page {
  min-height: calc(100vh - 200px);
}

.contact {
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

.contact-info {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 2rem;
  margin-bottom: 3rem;
}

.contact-item {
  background: rgba(124, 58, 237, 0.05);
  padding: 2rem;
  border-radius: 10px;
  text-align: center;
  border-top: 4px solid #7c3aed;
}

.contact-item h3 {
  font-size: 1.3rem;
  margin-bottom: 1rem;
  color: #1a1a1a;
}

.contact-link {
  color: #7c3aed;
  text-decoration: none;
  font-weight: 600;
  transition: color 0.3s ease;
  display: inline-block;
  margin-bottom: 0.5rem;
}

.contact-link:hover {
  color: #5b21b6;
  text-decoration: underline;
}

.contact-hours {
  font-size: 0.9rem;
  color: #666;
  margin-top: 0.5rem;
}

.contact-form-section {
  background: #f8f9fa;
  padding: 2.5rem;
  border-radius: 10px;
  margin-bottom: 2rem;
}

.contact-form-section h2 {
  font-size: 1.8rem;
  margin-bottom: 0.5rem;
  color: #1a1a1a;
}

.contact-form-section > p {
  font-size: 0.95rem;
  color: #666;
  margin-bottom: 2rem;
}

.contact-form {
  display: grid;
  gap: 1.5rem;
}

.form-row {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1.5rem;
}

.form-group {
  display: flex;
  flex-direction: column;
}

.form-group label {
  font-size: 0.95rem;
  font-weight: 600;
  color: #1a1a1a;
  margin-bottom: 0.5rem;
}

.form-group input,
.form-group select,
.form-group textarea {
  padding: 0.75rem;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: 0.95rem;
  font-family: inherit;
  transition: all 0.3s ease;
}

.form-group input:focus,
.form-group select:focus,
.form-group textarea:focus {
  outline: none;
  border-color: #7c3aed;
  box-shadow: 0 0 0 3px rgba(124, 58, 237, 0.1);
}

.form-group.checkbox {
  flex-direction: row;
  align-items: center;
  gap: 0.5rem;
}

.form-group.checkbox input {
  width: 20px;
  height: 20px;
  margin: 0;
}

.form-group.checkbox label {
  margin-bottom: 0;
  cursor: pointer;
}

.submit-btn {
  background: linear-gradient(135deg, #7c3aed 0%, #5b21b6 100%);
  color: white;
  padding: 1rem;
  font-size: 1rem;
  font-weight: 600;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.submit-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 5px 15px rgba(124, 58, 237, 0.3);
}

.submit-btn:disabled {
  cursor: not-allowed;
  opacity: 0.6;
  transform: none;
  box-shadow: none;
}

.contact-note {
  background: linear-gradient(135deg, #f8f9fa 0%, #fff 100%);
  padding: 2rem;
  border-radius: 10px;
  border-left: 4px solid #7c3aed;
}

.contact-note h3 {
  font-size: 1.2rem;
  margin-bottom: 1rem;
  color: #1a1a1a;
}

.contact-note ul {
  list-style: none;
  padding: 0;
}

.contact-note li {
  font-size: 0.95rem;
  color: #666;
  margin-bottom: 0.8rem;
  padding-left: 1.5rem;
  position: relative;
  line-height: 1.6;
}

.contact-note li::before {
  content: '✓';
  position: absolute;
  left: 0;
  color: #7c3aed;
  font-weight: 600;
}

/* Responsive */
@media (max-width: 768px) {
  .page-title {
    font-size: 2rem;
  }

  .contact-info {
    grid-template-columns: 1fr;
  }

  .form-row {
    grid-template-columns: 1fr;
  }
}
</style>

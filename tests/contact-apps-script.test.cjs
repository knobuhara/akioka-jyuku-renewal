const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')

const source = fs.readFileSync(path.join(__dirname, '..', 'google-apps-script', 'Code.gs'), 'utf8')
const validInput = {
  name: 'テスト',
  age: '3～5歳',
  gender: '回答しない',
  phone: '000-0000-0000',
  email: 'test@example.invalid',
  experience: 'ない',
  class: '一般クラス',
  message: 'テスト',
  agree: 'yes'
}

function createHarness(options = {}) {
  const submissions = []
  const emails = []
  const definitions = [
    ['TEXT', 'お名前'],
    ['LIST', '年齢（またはお子さんの年齢）', ['3～5歳']],
    ['LIST', '性別', ['回答しない']],
    ['TEXT', '電話番号'],
    ['TEXT', 'メールアドレス'],
    ['LIST', '運動経験', ['ない']],
    ['LIST', '希望クラス・その他', ['一般クラス']],
    ['PARAGRAPH_TEXT', 'メッセージ（ご質問など）'],
    ['CHECKBOX', 'プライバシーポリシーに同意します', ['同意']]
  ]
  const form = {
    getItems(type) {
      return definitions.filter(item => item[0] === type).map(([, title, choices = []]) => {
        const item = {
          getTitle: () => title,
          getChoices: () => choices.map(value => ({ getValue: () => value })),
          createResponse: value => ({ title, value })
        }
        return {
          ...item,
          asTextItem: () => item,
          asListItem: () => item,
          asParagraphTextItem: () => item,
          asCheckboxItem: () => item
        }
      })
    },
    createResponse() {
      const responses = []
      return {
        withItemResponse(item) { responses.push(item); return this },
        submit() {
          if (options.formError) throw new Error('test form error')
          submissions.push(responses)
        }
      }
    }
  }
  const context = {
    FormApp: {
      ItemType: { TEXT: 'TEXT', LIST: 'LIST', PARAGRAPH_TEXT: 'PARAGRAPH_TEXT', CHECKBOX: 'CHECKBOX' },
      openById: () => form
    },
    PropertiesService: { getScriptProperties: () => ({ getProperty: name => name === 'FORM_ID' ? 'test-form-id' : options.homeUrl }) },
    MailApp: { sendEmail(...args) { if (options.mailError) throw new Error('test mail error'); emails.push(args) } },
    HtmlService: { createHtmlOutput: html => ({ html, setTitle() { return this } }) },
    console: { error() {} }
  }
  vm.runInNewContext(source, context)
  return { submit: input => context.doPost({ parameter: input }), submissions, emails }
}

test('valid submission saves Google Form answers and sends an email', () => {
  const harness = createHarness()
  const result = harness.submit(validInput)
  assert.match(result.html, /お問い合わせを受け付けました/)
  assert.equal(harness.submissions.length, 1)
  assert.equal(harness.emails.length, 1)
  assert.equal(harness.submissions[0].find(item => item.title === '希望クラス・その他').value, '一般クラス')
  assert.match(harness.emails[0][2], /お名前: テスト/)
})

test('invalid input or form failure does not send an email', () => {
  for (const [options, input] of [
    [{}, { ...validInput, agree: '' }],
    [{}, { ...validInput, class: '不正な選択肢' }],
    [{ formError: true }, validInput]
  ]) {
    const harness = createHarness(options)
    assert.match(harness.submit(input).html, /送信結果を確認できませんでした/)
    assert.equal(harness.submissions.length, 0)
    assert.equal(harness.emails.length, 0)
  }
})

test('mail failure reports that the form was already saved', () => {
  const harness = createHarness({ mailError: true })
  const result = harness.submit(validInput)
  assert.equal(harness.submissions.length, 1)
  assert.match(result.html, /Googleフォームには保存されましたが、通知に失敗しました/)
  assert.match(result.html, /再送せず/)
})

test('success page links to the configured HTTPS home URL', () => {
  const harness = createHarness({ homeUrl: 'https://test.example.com/' })
  const result = harness.submit(validInput)
  assert.match(result.html, /<a href="https:\/\/test\.example\.com\/" target="_top">ホームページに戻る<\/a>/)
})

test('missing or unsafe home URL does not produce a link or change submission outcome', () => {
  for (const homeUrl of [undefined, 'javascript:alert(1)', 'https://example.com/" onclick="alert(1)']) {
    const harness = createHarness({ homeUrl })
    const result = harness.submit(validInput)
    assert.match(result.html, /お問い合わせを受け付けました/)
    assert.doesNotMatch(result.html, /ホームページに戻る/)
    assert.equal(harness.submissions.length, 1)
    assert.equal(harness.emails.length, 1)
  }
})

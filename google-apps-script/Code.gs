const NOTIFICATION_EMAIL = 'nagano2kumamoto@gmail.com'

function doPost(event) {
  let values
  let form
  try {
    values = validateSubmission(event && event.parameter)
    const formId = PropertiesService.getScriptProperties().getProperty('FORM_ID')
    if (!formId) throw new Error('FORM_ID is not configured')
    form = FormApp.openById(formId)
    const response = form.createResponse()
    addTextResponse(form, response, 'お名前', values.name)
    addListResponse(form, response, '年齢（またはお子さんの年齢）', values.age)
    addListResponse(form, response, '性別', values.gender)
    addTextResponse(form, response, '電話番号', values.phone)
    if (values.email) addTextResponse(form, response, 'メールアドレス', values.email)
    addListResponse(form, response, '運動経験', values.experience)
    addListResponse(form, response, '希望クラス・その他', values.className)
    if (values.message) {
      const item = findItem(form, 'メッセージ（ご質問など）', FormApp.ItemType.PARAGRAPH_TEXT).asParagraphTextItem()
      response.withItemResponse(item.createResponse(values.message))
    }
    const agreement = findItem(form, 'プライバシーポリシーに同意します', FormApp.ItemType.CHECKBOX).asCheckboxItem()
    if (!agreement.getChoices().some(choice => choice.getValue() === '同意')) {
      throw new Error('Agreement choice not found')
    }
    response.withItemResponse(agreement.createResponse(['同意']))
    response.submit()
  } catch (error) {
    console.error('Contact submission failed:', error)
    return resultPage('送信結果を確認できませんでした', '重複を避けるため再送せず、お電話でお問い合わせください。')
  }

  try {
    MailApp.sendEmail(
      NOTIFICATION_EMAIL,
      '秋岡塾へのお問い合わせ',
      [
        `お名前: ${values.name}`,
        `年齢: ${values.age}`,
        `性別: ${values.gender}`,
        `電話番号: ${values.phone}`,
        `メールアドレス: ${values.email || '未入力'}`,
        `運動経験: ${values.experience}`,
        `希望クラス・その他: ${values.className}`,
        `メッセージ: ${values.message || 'なし'}`,
        'プライバシーポリシー: 同意'
      ].join('\n')
    )
  } catch (error) {
    console.error('Contact notification failed:', error)
    return resultPage('お問い合わせを記録しました', 'Googleフォームには保存されましたが、通知に失敗しました。再送せず、お電話でご連絡ください。')
  }

  return resultPage('お問い合わせを受け付けました', '内容を送信しました。秋岡塾からのご連絡をお待ちください。', true)
}

function validateSubmission(input) {
  if (!input || input.agree !== 'yes') throw new Error('Consent is required')
  function text(key, required, maxLength) {
    const value = typeof input[key] === 'string' ? input[key].trim() : ''
    if ((required && !value) || value.length > maxLength) throw new Error(`Invalid field: ${key}`)
    return value
  }
  function choice(key, options) {
    const value = text(key, true, 100)
    if (!options.includes(value)) throw new Error(`Invalid option: ${key}`)
    return value
  }
  const email = text('email', false, 254)
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Invalid email')
  return {
    name: text('name', true, 200),
    age: choice('age', ['3～5歳', '6～9歳', '10～12歳', '13～15歳', '16～19歳', '20～39歳', '40～59歳', '60歳以上']),
    gender: choice('gender', ['男性', '女性', '回答しない']),
    phone: text('phone', true, 50),
    email,
    experience: choice('experience', ['ない', '少しある', 'ある', '経験豊富']),
    className: choice('class', ['キッズクラス（3～12歳）', '一般クラス', '選手強化クラス', 'その他問い合わせ']),
    message: text('message', false, 10000)
  }
}

function findItem(form, title, type) {
  const items = form.getItems(type).filter(item => item.getTitle().trim() === title)
  if (items.length !== 1) throw new Error(`Expected one form item: ${title}`)
  return items[0]
}

function addTextResponse(form, response, title, value) {
  const item = findItem(form, title, FormApp.ItemType.TEXT).asTextItem()
  response.withItemResponse(item.createResponse(value))
}

function addListResponse(form, response, title, value) {
  const item = findItem(form, title, FormApp.ItemType.LIST).asListItem()
  if (!item.getChoices().some(choice => choice.getValue() === value)) {
    throw new Error(`Form choice not found: ${title}`)
  }
  response.withItemResponse(item.createResponse(value))
}

function resultPage(title, message, showHomeLink = false) {
  let homeLink = ''
  if (showHomeLink) {
    try {
      const homeUrl = PropertiesService.getScriptProperties().getProperty('SITE_HOME_URL')
      if (homeUrl && /^https:\/\/[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?(?::[0-9]{1,5})?(?:\/[a-z0-9._~%/-]*)?$/i.test(homeUrl)) {
        homeLink = '<p><a href="' + homeUrl + '" target="_top">ホームページに戻る</a></p>'
      } else if (homeUrl) {
        console.error('SITE_HOME_URL is invalid')
      }
    } catch (error) {
      console.error('Failed to read SITE_HOME_URL:', error)
    }
  }
  return HtmlService.createHtmlOutput(
    '<!doctype html><html lang="ja"><head><meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<title>' + title + '</title><style>body{font-family:sans-serif;line-height:1.6;max-width:40rem;margin:4rem auto;padding:0 1.5rem;color:#222}</style>' +
    '</head><body><h1>' + title + '</h1><p>' + message + '</p><p>電話: <a href="tel:0962853508">096-285-3508</a></p>' +
    homeLink + '</body></html>'
  ).setTitle(title)
}

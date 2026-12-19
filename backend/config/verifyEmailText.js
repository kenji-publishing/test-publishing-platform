/**
 * 確認メール（登録時・再送時）の文。登録した人の言語で送る。
 * 画面側の言語コードと同じ11言語。知らない言語コードは英語にする。
 * 文を足す・直すときは11言語とも揃えること。
 */
const TEXT = {
  subject: {"en": "Confirm your email address – AuctLect", "ja": "AuctLect メールアドレスの確認", "zh": "确认您的邮箱 – AuctLect", "zh-TW": "確認您的信箱 – AuctLect", "es": "Confirma tu correo – AuctLect", "fr": "Confirmez votre adresse e-mail – AuctLect", "de": "Bitte bestätigen Sie Ihre E-Mail-Adresse – AuctLect", "ko": "이메일 주소 확인 – AuctLect", "ar": "تأكيد بريدك الإلكتروني – AuctLect", "pt": "Confirme seu e-mail – AuctLect", "it": "Conferma il tuo indirizzo email – AuctLect"},
  hello: {"en": "Hello {name},", "ja": "{name} 様", "zh": "{name}，您好：", "zh-TW": "{name}，您好：", "es": "Hola, {name}:", "fr": "Bonjour {name},", "de": "Hallo {name},", "ko": "{name} 님, 안녕하세요.", "ar": "مرحبًا {name}،", "pt": "Olá, {name}!", "it": "Ciao {name},"},
  intro: {"en": "Thank you for signing up for AuctLect. Please confirm your email address with the button below (valid for 24 hours).", "ja": "AuctLectへのご登録ありがとうございます。下のボタンからメールアドレスを確認してください（24時間有効）。", "zh": "感谢您注册AuctLect。请点击下方按钮确认您的邮箱（24小时内有效）。", "zh-TW": "感謝您註冊AuctLect。請點選下方按鈕確認您的信箱（24小時內有效）。", "es": "Gracias por registrarte en AuctLect. Confirma tu correo con el botón de abajo (válido durante 24 horas).", "fr": "Merci de votre inscription sur AuctLect. Confirmez votre adresse e-mail avec le bouton ci-dessous (valable 24 heures).", "de": "Vielen Dank für Ihre Registrierung bei AuctLect. Bitte bestätigen Sie Ihre E-Mail-Adresse über die Schaltfläche unten (24 Stunden gültig).", "ko": "AuctLect에 가입해 주셔서 감사합니다. 아래 버튼을 눌러 이메일 주소를 확인해 주세요(24시간 동안 유효).", "ar": "شكرًا لتسجيلك في AuctLect. يرجى تأكيد بريدك الإلكتروني بالزر أدناه (صالح لمدة 24 ساعة).", "pt": "Obrigado por se cadastrar no AuctLect. Confirme seu e-mail com o botão abaixo (válido por 24 horas).", "it": "Grazie per la registrazione su AuctLect. Conferma il tuo indirizzo email con il pulsante qui sotto (valido per 24 ore)."},
  button: {"en": "Confirm email address", "ja": "メールアドレスを確認する", "zh": "确认邮箱", "zh-TW": "確認信箱", "es": "Confirmar correo", "fr": "Confirmer mon adresse", "de": "E-Mail-Adresse bestätigen", "ko": "이메일 주소 확인", "ar": "تأكيد البريد الإلكتروني", "pt": "Confirmar e-mail", "it": "Conferma email"},
  fallback: {"en": "If the button does not work, open this address:", "ja": "ボタンが押せない場合は、こちらのURLを開いてください:", "zh": "如果按钮无法点击，请打开以下网址：", "zh-TW": "如果按鈕無法點選，請開啟以下網址：", "es": "Si el botón no funciona, abre esta dirección:", "fr": "Si le bouton ne fonctionne pas, ouvrez cette adresse :", "de": "Falls die Schaltfläche nicht funktioniert, öffnen Sie diese Adresse:", "ko": "버튼이 눌리지 않으면 아래 주소를 열어 주세요:", "ar": "إذا لم يعمل الزر، افتح هذا العنوان:", "pt": "Se o botão não funcionar, abra este endereço:", "it": "Se il pulsante non funziona, apri questo indirizzo:"},
  ignore: {"en": "If you did not create this account, please ignore this email.", "ja": "心当たりがない場合は、このメールを無視してください。", "zh": "如果这不是您本人的操作，请忽略此邮件。", "zh-TW": "如果這不是您本人的操作，請忽略此郵件。", "es": "Si no has creado esta cuenta, ignora este correo.", "fr": "Si vous n’êtes pas à l’origine de cette inscription, ignorez cet e-mail.", "de": "Falls Sie dieses Konto nicht erstellt haben, ignorieren Sie bitte diese E-Mail.", "ko": "본인이 가입하지 않았다면 이 이메일을 무시해 주세요.", "ar": "إذا لم تنشئ هذا الحساب، تجاهل هذه الرسالة.", "pt": "Se você não criou esta conta, ignore este e-mail.", "it": "Se non hai creato tu questo account, ignora questa email."}
};

const LANGS = Object.keys(TEXT.subject);

function pickLang(...candidates) {
  for (const c of candidates) {
    if (typeof c === 'string' && LANGS.includes(c)) return c;
  }
  return 'en';
}

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

/** { subject, text, html } を返す。link は確認リンク（言語つき） */
function buildVerificationEmail(lang, firstName, link) {
  const l = pickLang(lang);
  const t = k => TEXT[k][l];
  const name = String(firstName || '').trim();
  const hello = t('hello').replace('{name}', name);
  const dir = l === 'ar' ? 'rtl' : 'ltr';
  const text = `${hello}\n\n${t('intro')}\n${link}\n\n${t('ignore')}`;
  const html = `<div dir="${dir}" lang="${l}" style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
      <h2>📚 AuctLect</h2>
      <p>${esc(hello)}</p>
      <p>${esc(t('intro'))}</p>
      <p style="text-align:center; margin: 28px 0;">
        <a href="${link}" style="background: #8B7355; color: white; padding: 12px 28px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold;">${esc(t('button'))}</a>
      </p>
      <p style="color:#666; font-size: 13px;">${esc(t('fallback'))}<br><a href="${link}">${link}</a></p>
      <p style="color:#666; font-size: 13px;">${esc(t('ignore'))}</p>
    </div>`;
  return { subject: t('subject'), text, html };
}

module.exports = { buildVerificationEmail, pickLang, LANGS };

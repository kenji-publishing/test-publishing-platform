/**
 * 「パスワードの再設定」と「メールでログイン」のメールの文。相手の言語で送る。
 * 画面側と同じ11言語。知らない言語コードは英語にする（pickLang は verifyEmailText と共通）。
 * 文を足す・直すときは11言語とも揃えること。
 */
const { pickLang } = require('./verifyEmailText');

const HELLO = {"en": "Hello {name},", "ja": "{name} 様", "zh": "{name}，您好：", "zh-TW": "{name}，您好：", "es": "Hola, {name}:", "fr": "Bonjour {name},", "de": "Hallo {name},", "ko": "{name} 님, 안녕하세요.", "ar": "مرحبًا {name}،", "pt": "Olá, {name}!", "it": "Ciao {name},"};
const FALLBACK = {"en": "If the button does not work, open this address:", "ja": "ボタンが押せない場合は、こちらのURLを開いてください:", "zh": "如果按钮无法点击，请打开以下网址：", "zh-TW": "如果按鈕無法點選，請開啟以下網址：", "es": "Si el botón no funciona, abre esta dirección:", "fr": "Si le bouton ne fonctionne pas, ouvrez cette adresse :", "de": "Falls die Schaltfläche nicht funktioniert, öffnen Sie diese Adresse:", "ko": "버튼이 눌리지 않으면 아래 주소를 열어 주세요:", "ar": "إذا لم يعمل الزر، افتح هذا العنوان:", "pt": "Se o botão não funcionar, abra este endereço:", "it": "Se il pulsante non funziona, apri questo indirizzo:"};

const RESET = {
  subject: {"en": "Reset your password – AuctLect", "ja": "AuctLect パスワードの再設定", "zh": "重置密码 – AuctLect", "zh-TW": "重設密碼 – AuctLect", "es": "Restablece tu contraseña – AuctLect", "fr": "Réinitialisez votre mot de passe – AuctLect", "de": "Passwort zurücksetzen – AuctLect", "ko": "비밀번호 재설정 – AuctLect", "ar": "إعادة تعيين كلمة المرور – AuctLect", "pt": "Redefina sua senha – AuctLect", "it": "Reimposta la password – AuctLect"},
  intro: {"en": "Use the button below to choose a new password (valid for 1 hour).", "ja": "下のボタンからパスワードを再設定してください（1時間有効）。", "zh": "请点击下方按钮重新设置密码（1小时内有效）。", "zh-TW": "請點選下方按鈕重新設定密碼（1小時內有效）。", "es": "Usa el botón de abajo para elegir una contraseña nueva (válido durante 1 hora).", "fr": "Utilisez le bouton ci-dessous pour choisir un nouveau mot de passe (valable 1 heure).", "de": "Über die Schaltfläche unten können Sie ein neues Passwort festlegen (1 Stunde gültig).", "ko": "아래 버튼을 눌러 새 비밀번호를 설정해 주세요(1시간 동안 유효).", "ar": "استخدم الزر أدناه لاختيار كلمة مرور جديدة (صالح لمدة ساعة واحدة).", "pt": "Use o botão abaixo para escolher uma nova senha (válido por 1 hora).", "it": "Usa il pulsante qui sotto per scegliere una nuova password (valido per 1 ora)."},
  button: {"en": "Reset password", "ja": "パスワードを再設定する", "zh": "重置密码", "zh-TW": "重設密碼", "es": "Restablecer contraseña", "fr": "Réinitialiser le mot de passe", "de": "Passwort zurücksetzen", "ko": "비밀번호 재설정", "ar": "إعادة تعيين كلمة المرور", "pt": "Redefinir senha", "it": "Reimposta password"},
  ignore: {"en": "If you did not ask for this, please ignore this email. Your password will not change.", "ja": "心当たりがない場合は、このメールを無視してください。パスワードは変更されません。", "zh": "如果这不是您本人的操作，请忽略此邮件。您的密码不会更改。", "zh-TW": "如果這不是您本人的操作，請忽略此郵件。您的密碼不會變更。", "es": "Si no lo has solicitado, ignora este correo. Tu contraseña no cambiará.", "fr": "Si vous n’êtes pas à l’origine de cette demande, ignorez cet e-mail. Votre mot de passe ne changera pas.", "de": "Falls Sie dies nicht angefordert haben, ignorieren Sie bitte diese E-Mail. Ihr Passwort bleibt unverändert.", "ko": "본인이 요청하지 않았다면 이 이메일을 무시해 주세요. 비밀번호는 변경되지 않습니다.", "ar": "إذا لم تطلب ذلك، تجاهل هذه الرسالة. لن تتغير كلمة مرورك.", "pt": "Se você não pediu isso, ignore este e-mail. Sua senha não será alterada.", "it": "Se non hai fatto tu questa richiesta, ignora questa email. La tua password non cambierà."}
};

const LOGIN = {
  subject: {"en": "Your sign-in link – AuctLect", "ja": "AuctLect ログイン用のリンク", "zh": "您的登录链接 – AuctLect", "zh-TW": "您的登入連結 – AuctLect", "es": "Tu enlace para iniciar sesión – AuctLect", "fr": "Votre lien de connexion – AuctLect", "de": "Ihr Anmeldelink – AuctLect", "ko": "로그인 링크 – AuctLect", "ar": "رابط تسجيل الدخول – AuctLect", "pt": "Seu link de acesso – AuctLect", "it": "Il tuo link di accesso – AuctLect"},
  intro: {"en": "Use the button below to sign in (valid for 15 minutes). No password is needed.", "ja": "下のボタンからログインしてください（15分間有効）。パスワードは要りません。", "zh": "请点击下方按钮登录（15分钟内有效），无需密码。", "zh-TW": "請點選下方按鈕登入（15分鐘內有效），不需要密碼。", "es": "Usa el botón de abajo para iniciar sesión (válido durante 15 minutos). No necesitas contraseña.", "fr": "Utilisez le bouton ci-dessous pour vous connecter (valable 15 minutes). Aucun mot de passe n’est nécessaire.", "de": "Über die Schaltfläche unten können Sie sich anmelden (15 Minuten gültig). Ein Passwort ist nicht nötig.", "ko": "아래 버튼을 눌러 로그인해 주세요(15분 동안 유효). 비밀번호는 필요 없습니다.", "ar": "استخدم الزر أدناه لتسجيل الدخول (صالح لمدة 15 دقيقة). لا حاجة إلى كلمة مرور.", "pt": "Use o botão abaixo para entrar (válido por 15 minutos). Não é preciso senha.", "it": "Usa il pulsante qui sotto per accedere (valido per 15 minuti). Non serve la password."},
  button: {"en": "Sign in to AuctLect", "ja": "AuctLect にログインする", "zh": "登录 AuctLect", "zh-TW": "登入 AuctLect", "es": "Iniciar sesión en AuctLect", "fr": "Se connecter à AuctLect", "de": "Bei AuctLect anmelden", "ko": "AuctLect 로그인", "ar": "تسجيل الدخول إلى AuctLect", "pt": "Entrar no AuctLect", "it": "Accedi ad AuctLect"},
  ignore: {"en": "If you did not ask for this, please ignore this email.", "ja": "心当たりがない場合は、このメールを無視してください。", "zh": "如果这不是您本人的操作，请忽略此邮件。", "zh-TW": "如果這不是您本人的操作，請忽略此郵件。", "es": "Si no lo has solicitado, ignora este correo.", "fr": "Si vous n’êtes pas à l’origine de cette demande, ignorez cet e-mail.", "de": "Falls Sie dies nicht angefordert haben, ignorieren Sie bitte diese E-Mail.", "ko": "본인이 요청하지 않았다면 이 이메일을 무시해 주세요.", "ar": "إذا لم تطلب ذلك، تجاهل هذه الرسالة.", "pt": "Se você não pediu isso, ignore este e-mail.", "it": "Se non hai fatto tu questa richiesta, ignora questa email."}
};

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function build(T, lang, firstName, link) {
  const l = pickLang(lang);
  const name = String(firstName || '').trim();
  // 名前が無い人には、あいさつの行を出さない（「 様」だけにならないように）
  const hello = name ? HELLO[l].replace('{name}', name) : '';
  const dir = l === 'ar' ? 'rtl' : 'ltr';
  const text = `${hello ? hello + '\n\n' : ''}${T.intro[l]}\n${link}\n\n${T.ignore[l]}`;
  const html = `<div dir="${dir}" lang="${l}" style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
      <h2>📚 AuctLect</h2>
      ${hello ? `<p>${esc(hello)}</p>` : ''}
      <p>${esc(T.intro[l])}</p>
      <p style="text-align:center; margin: 28px 0;">
        <a href="${link}" style="background: #8B7355; color: white; padding: 12px 28px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold;">${esc(T.button[l])}</a>
      </p>
      <p style="color:#666; font-size: 13px;">${esc(FALLBACK[l])}<br><a href="${link}">${link}</a></p>
      <p style="color:#666; font-size: 13px;">${esc(T.ignore[l])}</p>
    </div>`;
  return { subject: T.subject[l], text, html };
}

/** { subject, text, html } を返す。link は言語つき（&lang=）で渡す */
const buildResetEmail = (lang, firstName, link) => build(RESET, lang, firstName, link);
const buildLoginEmail = (lang, firstName, link) => build(LOGIN, lang, firstName, link);

module.exports = { buildResetEmail, buildLoginEmail, pickLang };

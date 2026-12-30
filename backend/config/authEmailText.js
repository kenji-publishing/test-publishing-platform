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

// 退会（アカウントの削除）の確認メール。リンクを開いて、ページのボタンを押すまで削除されない
const DELETE_CONFIRM = {
  subject: {"en": "Confirm deleting your account – AuctLect", "ja": "【重要】アカウント削除の確認 - AuctLect", "zh": "【重要】确认删除账户 – AuctLect", "zh-TW": "【重要】確認刪除帳戶 – AuctLect", "es": "Confirma la eliminación de tu cuenta – AuctLect", "fr": "Confirmez la suppression de votre compte – AuctLect", "de": "Löschung Ihres Kontos bestätigen – AuctLect", "ko": "[중요] 계정 삭제 확인 – AuctLect", "ar": "تأكيد حذف حسابك – AuctLect", "pt": "Confirme a exclusão da sua conta – AuctLect", "it": "Conferma l’eliminazione del tuo account – AuctLect"},
  intro: {"en": "We received a request to delete your account. It has not been deleted yet. To finish, open the button below and press the delete button on that page (the link is valid for 24 hours).", "ja": "アカウント削除のリクエストを受け付けました。まだ削除されていません。削除を完了するには、下のボタンを開き、開いたページで削除のボタンを押してください（リンクは24時間有効です）。", "zh": "我们已收到删除账户的请求。账户尚未删除。要完成删除，请点击下方按钮，并在打开的页面上按下删除按钮（链接24小时内有效）。", "zh-TW": "我們已收到刪除帳戶的請求。帳戶尚未刪除。要完成刪除，請點選下方按鈕，並在開啟的頁面上按下刪除按鈕（連結24小時內有效）。", "es": "Hemos recibido una solicitud para eliminar tu cuenta. Todavía no se ha eliminado. Para terminar, abre el botón de abajo y pulsa el botón de eliminar en esa página (el enlace es válido durante 24 horas).", "fr": "Nous avons reçu une demande de suppression de votre compte. Il n’a pas encore été supprimé. Pour terminer, ouvrez le bouton ci-dessous puis appuyez sur le bouton de suppression de la page (le lien est valable 24 heures).", "de": "Wir haben eine Anfrage zur Löschung Ihres Kontos erhalten. Es wurde noch nicht gelöscht. Öffnen Sie zum Abschluss die Schaltfläche unten und drücken Sie auf der Seite die Löschen-Schaltfläche (der Link ist 24 Stunden gültig).", "ko": "계정 삭제 요청을 접수했습니다. 아직 삭제되지 않았습니다. 삭제를 완료하려면 아래 버튼을 열고, 열린 페이지에서 삭제 버튼을 눌러 주세요(링크는 24시간 동안 유효합니다).", "ar": "تلقّينا طلبًا لحذف حسابك. لم يُحذف الحساب بعد. لإتمام الحذف، افتح الزر أدناه ثم اضغط زر الحذف في تلك الصفحة (الرابط صالح لمدة 24 ساعة).", "pt": "Recebemos um pedido para excluir a sua conta. Ela ainda não foi excluída. Para concluir, abra o botão abaixo e pressione o botão de excluir nessa página (o link é válido por 24 horas).", "it": "Abbiamo ricevuto una richiesta di eliminazione del tuo account. Non è ancora stato eliminato. Per completare, apri il pulsante qui sotto e premi il pulsante di eliminazione in quella pagina (il link è valido per 24 ore)."},
  button: {"en": "Go to delete my account", "ja": "アカウントの削除へ進む", "zh": "前往删除账户", "zh-TW": "前往刪除帳戶", "es": "Ir a eliminar mi cuenta", "fr": "Aller à la suppression du compte", "de": "Weiter zur Kontolöschung", "ko": "계정 삭제로 이동", "ar": "الانتقال إلى حذف الحساب", "pt": "Ir para excluir a conta", "it": "Vai all’eliminazione dell’account"},
  ignore: {"en": "If you did not ask for this, please ignore this email. Your account will stay as it is.", "ja": "心当たりがない場合は、このメールを無視してください。アカウントはそのまま残ります。", "zh": "如果这不是您本人的操作，请忽略此邮件。您的账户将保持不变。", "zh-TW": "如果這不是您本人的操作，請忽略此郵件。您的帳戶將保持不變。", "es": "Si no lo has solicitado, ignora este correo. Tu cuenta seguirá como está.", "fr": "Si vous n’êtes pas à l’origine de cette demande, ignorez cet e-mail. Votre compte restera tel quel.", "de": "Falls Sie dies nicht angefordert haben, ignorieren Sie diese E-Mail. Ihr Konto bleibt unverändert.", "ko": "요청하신 적이 없다면 이 메일을 무시해 주세요. 계정은 그대로 유지됩니다.", "ar": "إذا لم تطلب ذلك، يُرجى تجاهل هذه الرسالة. سيبقى حسابك كما هو.", "pt": "Se não foi você quem pediu, ignore este e-mail. A sua conta continuará como está.", "it": "Se non hai fatto tu questa richiesta, ignora questa email. Il tuo account resterà com’è."}
};

// 退会が済んだことの知らせ
const DELETE_DONE = {
  subject: {"en": "Your account has been deleted – AuctLect", "ja": "アカウント削除完了 - AuctLect", "zh": "账户已删除 – AuctLect", "zh-TW": "帳戶已刪除 – AuctLect", "es": "Tu cuenta ha sido eliminada – AuctLect", "fr": "Votre compte a été supprimé – AuctLect", "de": "Ihr Konto wurde gelöscht – AuctLect", "ko": "계정이 삭제되었습니다 – AuctLect", "ar": "تم حذف حسابك – AuctLect", "pt": "A sua conta foi excluída – AuctLect", "it": "Il tuo account è stato eliminato – AuctLect"},
  body: {"en": "Your account has been deleted.", "ja": "アカウントの削除が完了しました。", "zh": "您的账户已删除。", "zh-TW": "您的帳戶已刪除。", "es": "Tu cuenta ha sido eliminada.", "fr": "Votre compte a été supprimé.", "de": "Ihr Konto wurde gelöscht.", "ko": "계정 삭제가 완료되었습니다.", "ar": "تم حذف حسابك.", "pt": "A sua conta foi excluída.", "it": "Il tuo account è stato eliminato."},
  thanks: {"en": "Thank you for using AuctLect.", "ja": "ご利用いただきありがとうございました。", "zh": "感谢您使用 AuctLect。", "zh-TW": "感謝您使用 AuctLect。", "es": "Gracias por usar AuctLect.", "fr": "Merci d’avoir utilisé AuctLect.", "de": "Vielen Dank, dass Sie AuctLect genutzt haben.", "ko": "AuctLect를 이용해 주셔서 감사합니다.", "ar": "شكرًا لاستخدامك AuctLect.", "pt": "Obrigado por usar o AuctLect.", "it": "Grazie per aver usato AuctLect."}
};

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function build(T, lang, firstName, link, color) {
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
        <a href="${link}" style="background: ${color || '#8B7355'}; color: white; padding: 12px 28px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold;">${esc(T.button[l])}</a>
      </p>
      <p style="color:#666; font-size: 13px;">${esc(FALLBACK[l])}<br><a href="${link}">${link}</a></p>
      <p style="color:#666; font-size: 13px;">${esc(T.ignore[l])}</p>
    </div>`;
  return { subject: T.subject[l], text, html };
}

/** { subject, text, html } を返す。link は言語つき（&lang=）で渡す */
const buildResetEmail = (lang, firstName, link) => build(RESET, lang, firstName, link);
const buildLoginEmail = (lang, firstName, link) => build(LOGIN, lang, firstName, link);

// 退会の確認（ボタンは赤）。link は言語つき（&lang=）で渡す
const buildDeleteConfirmEmail = (lang, firstName, link) => build(DELETE_CONFIRM, lang, firstName, link, '#dc3545');

/** 退会が済んだ知らせ。リンクは無い */
function buildDeleteDoneEmail(lang, firstName) {
  const l = pickLang(lang);
  const name = String(firstName || '').trim();
  const hello = name ? HELLO[l].replace('{name}', name) : '';
  const dir = l === 'ar' ? 'rtl' : 'ltr';
  const text = `${hello ? hello + '\n\n' : ''}${DELETE_DONE.body[l]}\n\n${DELETE_DONE.thanks[l]}\n\nAuctLect`;
  const html = `<div dir="${dir}" lang="${l}" style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
      <h2>📚 AuctLect</h2>
      ${hello ? `<p>${esc(hello)}</p>` : ''}
      <p>${esc(DELETE_DONE.body[l])}</p>
      <p>${esc(DELETE_DONE.thanks[l])}</p>
    </div>`;
  return { subject: DELETE_DONE.subject[l], text, html };
}

module.exports = { buildResetEmail, buildLoginEmail, buildDeleteConfirmEmail, buildDeleteDoneEmail, pickLang };

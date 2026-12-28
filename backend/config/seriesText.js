/**
 * 連載まわりの通知とメールの文。受け取る人の言語（users.preferred_language）で出す。
 * 画面側と同じ11言語。知らない言語コードは英語にする。
 * 文を足す・直すときは11言語とも揃えること。
 *
 * {series}=連載の題名 {n}=話数 {title}=話の題名 {max}=上限の数 {days}=日数 {date}=次に公開できる日
 */
const TEXT = {
  // ---- フォローしている読者へ：新しい話が出た ----
  newTitle: {
    en: 'New episode: {series}', ja: '「{series}」の新しい話が公開されました', zh: '《{series}》更新了', 'zh-TW': '《{series}》更新了',
    es: 'Nuevo episodio: {series}', fr: 'Nouvel épisode : {series}', de: 'Neue Folge: {series}', ko: '「{series}」 새 회차가 공개되었습니다',
    ar: 'حلقة جديدة: {series}', pt: 'Novo episódio: {series}', it: 'Nuovo episodio: {series}'
  },
  newMessage: {
    en: 'Episode {n}: {title}', ja: '第{n}話「{title}」', zh: '第{n}话《{title}》', 'zh-TW': '第{n}話《{title}》',
    es: 'Episodio {n}: {title}', fr: 'Épisode {n} : {title}', de: 'Folge {n}: {title}', ko: '제{n}화 「{title}」',
    ar: 'الحلقة {n}: {title}', pt: 'Episódio {n}: {title}', it: 'Episodio {n}: {title}'
  },
  emailSubject: {
    en: 'New episode of {series} – AuctLect', ja: '【AuctLect】「{series}」の新しい話が公開されました', zh: '【AuctLect】《{series}》更新了', 'zh-TW': '【AuctLect】《{series}》更新了',
    es: 'Nuevo episodio de {series} – AuctLect', fr: 'Nouvel épisode de {series} – AuctLect', de: 'Neue Folge von {series} – AuctLect', ko: '【AuctLect】「{series}」 새 회차 공개',
    ar: 'حلقة جديدة من {series} – AuctLect', pt: 'Novo episódio de {series} – AuctLect', it: 'Nuovo episodio di {series} – AuctLect'
  },
  emailWhy: {
    en: 'You are receiving this email because you follow this series. You can stop these emails or unfollow on the series page.',
    ja: 'この連載をフォローしているため、お知らせしています。メールの停止とフォローの解除は、連載のページからできます。',
    zh: '您关注了这部连载，因此收到此通知。可在连载页面停止邮件或取消关注。',
    'zh-TW': '您追蹤了這部連載，因此收到此通知。可在連載頁面停止郵件或取消追蹤。',
    es: 'Recibes este correo porque sigues esta serie. Puedes desactivar los correos o dejar de seguirla en la página de la serie.',
    fr: 'Vous recevez cet e-mail parce que vous suivez cette série. Vous pouvez arrêter ces e-mails ou ne plus la suivre depuis la page de la série.',
    de: 'Sie erhalten diese E-Mail, weil Sie dieser Serie folgen. Auf der Serienseite können Sie die E-Mails abstellen oder der Serie nicht mehr folgen.',
    ko: '이 연재를 팔로우하고 있어 알려 드립니다. 메일 중지와 팔로우 해제는 연재 페이지에서 할 수 있습니다.',
    ar: 'تصلك هذه الرسالة لأنك تتابع هذه السلسلة. يمكنك إيقاف الرسائل أو إلغاء المتابعة من صفحة السلسلة.',
    pt: 'Você recebe este e-mail porque segue esta série. É possível parar os e-mails ou deixar de seguir na página da série.',
    it: 'Ricevi questa email perché segui questa serie. Puoi disattivare le email o smettere di seguirla dalla pagina della serie.'
  },
  emailButton: {
    en: 'Read the episode', ja: 'この話を読む', zh: '阅读本话', 'zh-TW': '閱讀本話', es: 'Leer el episodio', fr: 'Lire l’épisode',
    de: 'Folge lesen', ko: '이 회차 읽기', ar: 'اقرأ الحلقة', pt: 'Ler o episódio', it: 'Leggi l’episodio'
  },

  // ---- 作家へ：予約した作品の結果 ----
  publishedTitle: {
    en: 'Your scheduled work is now published', ja: '予約した作品が公開されました', zh: '您预约的作品已发布', 'zh-TW': '您預約的作品已發布',
    es: 'Tu obra programada ya está publicada', fr: 'Votre œuvre programmée est publiée', de: 'Ihr geplantes Werk ist jetzt veröffentlicht', ko: '예약한 작품이 공개되었습니다',
    ar: 'تم نشر عملك المجدول', pt: 'Sua obra agendada foi publicada', it: 'La tua opera programmata è stata pubblicata'
  },
  publishedMessage: {
    en: '"{title}" has been published.', ja: '「{title}」を公開しました。', zh: '《{title}》已发布。', 'zh-TW': '《{title}》已發布。',
    es: '«{title}» se ha publicado.', fr: '« {title} » a été publié.', de: '„{title}“ wurde veröffentlicht.', ko: '「{title}」을(를) 공개했습니다.',
    ar: 'تم نشر «{title}».', pt: '“{title}” foi publicada.', it: '«{title}» è stata pubblicata.'
  },
  failedTitle: {
    en: 'Your scheduled work could not be published', ja: '予約した作品を公開できませんでした', zh: '预约的作品未能发布', 'zh-TW': '預約的作品未能發布',
    es: 'No se pudo publicar tu obra programada', fr: 'Votre œuvre programmée n’a pas pu être publiée', de: 'Ihr geplantes Werk konnte nicht veröffentlicht werden', ko: '예약한 작품을 공개하지 못했습니다',
    ar: 'تعذّر نشر عملك المجدول', pt: 'Não foi possível publicar sua obra agendada', it: 'Non è stato possibile pubblicare la tua opera programmata'
  },
  failedEmpty: {
    en: '"{title}" has no text or pages yet, so it was not published. The schedule was cancelled and the work is still saved as a draft.',
    ja: '「{title}」は本文（マンガの場合はページ）がまだ無いため、公開しませんでした。予約は取り消され、作品は下書きのまま残っています。',
    zh: '《{title}》还没有正文或页面，因此未发布。预约已取消，作品仍保存为草稿。',
    'zh-TW': '《{title}》還沒有正文或頁面，因此未發布。預約已取消，作品仍保存為草稿。',
    es: '«{title}» aún no tiene texto ni páginas, así que no se publicó. La programación se canceló y la obra sigue guardada como borrador.',
    fr: '« {title} » n’a pas encore de texte ni de pages et n’a donc pas été publié. La programmation est annulée et l’œuvre reste enregistrée comme brouillon.',
    de: '„{title}“ hat noch keinen Text und keine Seiten und wurde daher nicht veröffentlicht. Die Planung wurde aufgehoben; das Werk bleibt als Entwurf gespeichert.',
    ko: '「{title}」은(는) 아직 본문이나 페이지가 없어 공개하지 않았습니다. 예약은 취소되었고 작품은 초안으로 남아 있습니다.',
    ar: 'لا يحتوي «{title}» على نص أو صفحات بعد، لذلك لم يُنشر. أُلغيت الجدولة وما زال العمل محفوظًا كمسودة.',
    pt: '“{title}” ainda não tem texto nem páginas, por isso não foi publicada. O agendamento foi cancelado e a obra continua salva como rascunho.',
    it: '«{title}» non ha ancora testo né pagine, quindi non è stata pubblicata. La programmazione è stata annullata e l’opera resta salvata come bozza.'
  },
  failedLimit: {
    en: '"{title}" was not published because AI-generated works are limited to {max} per {days} days. You can publish it from {date}. The schedule was cancelled and the work is still saved as a draft.',
    ja: '「{title}」は、AIが主に書いた作品の上限（{days}日で{max}作品）に達しているため公開しませんでした。{date} 以降に公開できます。予約は取り消され、作品は下書きのまま残っています。',
    zh: '由于AI生成作品的上限（{days}天内{max}部），《{title}》未发布。{date} 起可以发布。预约已取消，作品仍保存为草稿。',
    'zh-TW': '由於AI生成作品的上限（{days}天內{max}部），《{title}》未發布。{date} 起可以發布。預約已取消，作品仍保存為草稿。',
    es: '«{title}» no se publicó porque las obras generadas por IA están limitadas a {max} cada {days} días. Podrás publicarla a partir del {date}. La programación se canceló y la obra sigue guardada como borrador.',
    fr: '« {title} » n’a pas été publié, car les œuvres générées par IA sont limitées à {max} par période de {days} jours. Vous pourrez le publier à partir du {date}. La programmation est annulée et l’œuvre reste enregistrée comme brouillon.',
    de: '„{title}“ wurde nicht veröffentlicht, da KI-generierte Werke auf {max} pro {days} Tage begrenzt sind. Ab dem {date} können Sie es veröffentlichen. Die Planung wurde aufgehoben; das Werk bleibt als Entwurf gespeichert.',
    ko: 'AI 생성 작품의 상한({days}일에 {max}작품)에 도달하여 「{title}」을(를) 공개하지 않았습니다. {date} 이후에 공개할 수 있습니다. 예약은 취소되었고 작품은 초안으로 남아 있습니다.',
    ar: 'لم يُنشر «{title}» لأن الأعمال المولَّدة بالذكاء الاصطناعي محدودة بـ {max} كل {days} يومًا. يمكنك نشره ابتداءً من {date}. أُلغيت الجدولة وما زال العمل محفوظًا كمسودة.',
    pt: '“{title}” não foi publicada porque obras geradas por IA são limitadas a {max} a cada {days} dias. Você poderá publicá-la a partir de {date}. O agendamento foi cancelado e a obra continua salva como rascunho.',
    it: '«{title}» non è stata pubblicata perché le opere generate dall’IA sono limitate a {max} ogni {days} giorni. Potrai pubblicarla dal {date}. La programmazione è stata annullata e l’opera resta salvata come bozza.'
  }
};

const LANGS = Object.keys(TEXT.newTitle);

function pickLang(...candidates) {
  for (const c of candidates) {
    if (typeof c === 'string' && LANGS.includes(c)) return c;
  }
  return 'en';
}

/** t('newTitle', 'ja', { series: '…' }) */
function t(key, lang, vars) {
  const row = TEXT[key] || {};
  let s = row[pickLang(lang)] || row.en || '';
  for (const k of Object.keys(vars || {})) {
    s = s.split('{' + k + '}').join(String(vars[k] == null ? '' : vars[k]));
  }
  return s;
}

module.exports = { t, pickLang, LANGS };

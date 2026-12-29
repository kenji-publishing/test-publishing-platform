/**
 * 連載（シリーズ）まわりの画面の文と、共通の小さな関数。
 *
 * 使うページ: series.html（連載のページ）・my-series.html（連載の管理）・upload.html・
 *             work-detail.html・my-works.html・browse.html・reader.html
 * 文はここ1か所（11言語）。文を足す・直すときは11言語とも揃えること。
 * 値は textContent で入れるので、HTMLの実体（&mdash; など）ではなく実際の文字を書くこと。
 *
 * 名前はすべて series で始める（navbar.js は全ページで読み込まれるので、ページの関数と重ならないように）。
 */
var SERIES_TEXT = {
    // ---- 更新の間隔 ----
    cad_daily: { en: 'Updates daily', ja: '毎日更新', zh: '每日更新', 'zh-TW': '每日更新', es: 'Se actualiza a diario', fr: 'Mise à jour quotidienne', de: 'Täglich neu', ko: '매일 업데이트', ar: 'يُحدَّث يوميًا', pt: 'Atualiza todos os dias', it: 'Aggiornata ogni giorno' },
    cad_every2days: { en: 'Updates every 2 days', ja: '2日おきに更新', zh: '每两天更新', 'zh-TW': '每兩天更新', es: 'Se actualiza cada 2 días', fr: 'Mise à jour tous les 2 jours', de: 'Alle 2 Tage neu', ko: '이틀마다 업데이트', ar: 'يُحدَّث كل يومين', pt: 'Atualiza a cada 2 dias', it: 'Aggiornata ogni 2 giorni' },
    cad_weekly: { en: 'Updates weekly', ja: '毎週更新', zh: '每周更新', 'zh-TW': '每週更新', es: 'Se actualiza cada semana', fr: 'Mise à jour hebdomadaire', de: 'Wöchentlich neu', ko: '매주 업데이트', ar: 'يُحدَّث أسبوعيًا', pt: 'Atualiza toda semana', it: 'Aggiornata ogni settimana' },
    cad_biweekly: { en: 'Updates every 2 weeks', ja: '隔週更新', zh: '每两周更新', 'zh-TW': '每兩週更新', es: 'Se actualiza cada 2 semanas', fr: 'Mise à jour toutes les 2 semaines', de: 'Alle 2 Wochen neu', ko: '격주 업데이트', ar: 'يُحدَّث كل أسبوعين', pt: 'Atualiza a cada 2 semanas', it: 'Aggiornata ogni 2 settimane' },
    cad_monthly: { en: 'Updates monthly', ja: '毎月更新', zh: '每月更新', 'zh-TW': '每月更新', es: 'Se actualiza cada mes', fr: 'Mise à jour mensuelle', de: 'Monatlich neu', ko: '매월 업데이트', ar: 'يُحدَّث شهريًا', pt: 'Atualiza todo mês', it: 'Aggiornata ogni mese' },
    cad_quarterly: { en: 'Updates quarterly', ja: '季刊（3か月ごと）', zh: '季刊（每三个月）', 'zh-TW': '季刊（每三個月）', es: 'Trimestral (cada 3 meses)', fr: 'Trimestriel (tous les 3 mois)', de: 'Vierteljährlich (alle 3 Monate)', ko: '계간(3개월마다)', ar: 'فصلي (كل 3 أشهر)', pt: 'Trimestral (a cada 3 meses)', it: 'Trimestrale (ogni 3 mesi)' },
    cad_irregular: { en: 'Updates irregularly', ja: '不定期更新', zh: '不定期更新', 'zh-TW': '不定期更新', es: 'Actualización irregular', fr: 'Mise à jour irrégulière', de: 'Unregelmäßig neu', ko: '비정기 업데이트', ar: 'تحديث غير منتظم', pt: 'Atualização irregular', it: 'Aggiornamento irregolare' },

    // ---- 連載の状態 ----
    st_ongoing: { en: 'Ongoing', ja: '連載中', zh: '连载中', 'zh-TW': '連載中', es: 'En curso', fr: 'En cours', de: 'Laufend', ko: '연재 중', ar: 'مستمرة', pt: 'Em andamento', it: 'In corso' },
    st_hiatus: { en: 'On hiatus', ja: 'お休み中', zh: '暂停更新', 'zh-TW': '暫停更新', es: 'En pausa', fr: 'En pause', de: 'Pausiert', ko: '휴재 중', ar: 'متوقفة مؤقتًا', pt: 'Em pausa', it: 'In pausa' },
    st_completed: { en: 'Completed', ja: '完結', zh: '已完结', 'zh-TW': '已完結', es: 'Completa', fr: 'Terminée', de: 'Abgeschlossen', ko: '완결', ar: 'مكتملة', pt: 'Concluída', it: 'Conclusa' },

    // ---- どのページでも使う ----
    badge: { en: 'Series', ja: '連載', zh: '连载', 'zh-TW': '連載', es: 'Serie', fr: 'Série', de: 'Serie', ko: '연재', ar: 'سلسلة', pt: 'Série', it: 'Serie' },
    epNo: { en: 'Episode {n}', ja: '第{n}話', zh: '第{n}话', 'zh-TW': '第{n}話', es: 'Episodio {n}', fr: 'Épisode {n}', de: 'Folge {n}', ko: '제{n}화', ar: 'الحلقة {n}', pt: 'Episódio {n}', it: 'Episodio {n}' },
    free: { en: 'Free', ja: '無料', zh: '免费', 'zh-TW': '免費', es: 'Gratis', fr: 'Gratuit', de: 'Kostenlos', ko: '무료', ar: 'مجاني', pt: 'Grátis', it: 'Gratis' },
    owned: { en: 'Purchased', ja: '購入済み', zh: '已购买', 'zh-TW': '已購買', es: 'Comprado', fr: 'Acheté', de: 'Gekauft', ko: '구매 완료', ar: 'تم الشراء', pt: 'Comprado', it: 'Acquistato' },
    nextAt: { en: 'Next episode: {date}', ja: '次回の予定：{date}', zh: '下次更新：{date}', 'zh-TW': '下次更新：{date}', es: 'Próximo episodio: {date}', fr: 'Prochain épisode : {date}', de: 'Nächste Folge: {date}', ko: '다음 회차 예정: {date}', ar: 'الحلقة القادمة: {date}', pt: 'Próximo episódio: {date}', it: 'Prossimo episodio: {date}' },
    followers: { en: '{n} following', ja: '{n}人がフォロー中', zh: '{n}人关注', 'zh-TW': '{n}人追蹤', es: '{n} siguiendo', fr: '{n} abonnés', de: '{n} folgen', ko: '{n}명이 팔로우 중', ar: '{n} متابعًا', pt: '{n} seguindo', it: '{n} follower' },
    loadFailed: { en: 'Could not load. Please reload the page.', ja: '読み込めませんでした。ページを読み込み直してください。', zh: '无法加载。请刷新页面。', 'zh-TW': '無法載入。請重新整理頁面。', es: 'No se pudo cargar. Recarga la página.', fr: 'Chargement impossible. Rechargez la page.', de: 'Laden fehlgeschlagen. Bitte laden Sie die Seite neu.', ko: '불러오지 못했습니다. 페이지를 새로고침해 주세요.', ar: 'تعذّر التحميل. يرجى إعادة تحميل الصفحة.', pt: 'Não foi possível carregar. Recarregue a página.', it: 'Impossibile caricare. Ricarica la pagina.' },
    notFound: { en: 'This series could not be found.', ja: 'この連載は見つかりませんでした。', zh: '找不到这部连载。', 'zh-TW': '找不到這部連載。', es: 'No se encontró esta serie.', fr: 'Cette série est introuvable.', de: 'Diese Serie wurde nicht gefunden.', ko: '이 연재를 찾을 수 없습니다.', ar: 'تعذّر العثور على هذه السلسلة.', pt: 'Esta série não foi encontrada.', it: 'Serie non trovata.' },
    prevEp: { en: 'Previous episode', ja: '前の話', zh: '上一话', 'zh-TW': '上一話', es: 'Episodio anterior', fr: 'Épisode précédent', de: 'Vorherige Folge', ko: '이전 회차', ar: 'الحلقة السابقة', pt: 'Episódio anterior', it: 'Episodio precedente' },
    nextEp: { en: 'Next episode', ja: '次の話', zh: '下一话', 'zh-TW': '下一話', es: 'Episodio siguiente', fr: 'Épisode suivant', de: 'Nächste Folge', ko: '다음 회차', ar: 'الحلقة التالية', pt: 'Próximo episódio', it: 'Episodio successivo' },
    allEpisodes: { en: 'All episodes', ja: '話の一覧', zh: '全部章节', 'zh-TW': '全部章節', es: 'Todos los episodios', fr: 'Tous les épisodes', de: 'Alle Folgen', ko: '전체 회차', ar: 'كل الحلقات', pt: 'Todos os episódios', it: 'Tutti gli episodi' },

    // ---- 連載のページ（読者） ----
    follow: { en: 'Follow', ja: 'フォローする', zh: '关注', 'zh-TW': '追蹤', es: 'Seguir', fr: 'Suivre', de: 'Folgen', ko: '팔로우', ar: 'متابعة', pt: 'Seguir', it: 'Segui' },
    following: { en: 'Following', ja: 'フォロー中', zh: '已关注', 'zh-TW': '追蹤中', es: 'Siguiendo', fr: 'Suivi', de: 'Folge ich', ko: '팔로우 중', ar: 'أتابعها', pt: 'Seguindo', it: 'Segui già' },
    unfollow: { en: 'Unfollow', ja: 'フォローをやめる', zh: '取消关注', 'zh-TW': '取消追蹤', es: 'Dejar de seguir', fr: 'Ne plus suivre', de: 'Nicht mehr folgen', ko: '팔로우 해제', ar: 'إلغاء المتابعة', pt: 'Deixar de seguir', it: 'Non seguire più' },
    followEmail: { en: 'Also email me when a new episode is out', ja: '新しい話をメールでも受け取る', zh: '新章节发布时同时发邮件通知我', 'zh-TW': '新章節發布時同時寄信通知我', es: 'Avisarme también por correo de cada episodio nuevo', fr: 'Me prévenir aussi par e-mail à chaque nouvel épisode', de: 'Neue Folgen auch per E-Mail melden', ko: '새 회차를 메일로도 받기', ar: 'أرسل لي بريدًا أيضًا عند صدور حلقة جديدة', pt: 'Avisar também por e-mail a cada novo episódio', it: 'Avvisami anche via email a ogni nuovo episodio' },
    followHelp: { en: 'Follow to get a notification when a new episode is published.', ja: 'フォローすると、新しい話が公開されたときに通知が届きます。', zh: '关注后，新章节发布时会收到通知。', 'zh-TW': '追蹤後，新章節發布時會收到通知。', es: 'Sigue la serie para recibir un aviso cuando se publique un episodio nuevo.', fr: 'Suivez la série pour être averti à chaque nouvel épisode.', de: 'Folgen Sie der Serie, um bei jeder neuen Folge benachrichtigt zu werden.', ko: '팔로우하면 새 회차가 공개될 때 알림을 받습니다.', ar: 'تابِع السلسلة ليصلك إشعار عند نشر حلقة جديدة.', pt: 'Siga para receber um aviso quando sair um novo episódio.', it: 'Segui la serie per ricevere una notifica a ogni nuovo episodio.' },
    noEpisodes: { en: 'No episodes have been published yet.', ja: 'まだ公開された話はありません。', zh: '还没有已发布的章节。', 'zh-TW': '還沒有已發布的章節。', es: 'Aún no se ha publicado ningún episodio.', fr: 'Aucun épisode n’a encore été publié.', de: 'Es wurde noch keine Folge veröffentlicht.', ko: '아직 공개된 회차가 없습니다.', ar: 'لم تُنشر أي حلقة بعد.', pt: 'Nenhum episódio foi publicado ainda.', it: 'Nessun episodio pubblicato per ora.' },
    read: { en: 'Read', ja: '読む', zh: '阅读', 'zh-TW': '閱讀', es: 'Leer', fr: 'Lire', de: 'Lesen', ko: '읽기', ar: 'اقرأ', pt: 'Ler', it: 'Leggi' },
    sample: { en: 'Free sample', ja: '試し読み', zh: '试读', 'zh-TW': '試讀', es: 'Muestra gratis', fr: 'Extrait gratuit', de: 'Leseprobe', ko: '미리보기', ar: 'عيّنة مجانية', pt: 'Amostra grátis', it: 'Anteprima gratuita' },
    details: { en: 'Details', ja: 'くわしく見る', zh: '查看详情', 'zh-TW': '查看詳情', es: 'Ver detalles', fr: 'Voir le détail', de: 'Details', ko: '자세히 보기', ar: 'التفاصيل', pt: 'Ver detalhes', it: 'Dettagli' },
    orderOld: { en: 'From episode 1', ja: '1話から', zh: '从第1话开始', 'zh-TW': '從第1話開始', es: 'Desde el episodio 1', fr: 'Depuis l’épisode 1', de: 'Ab Folge 1', ko: '1화부터', ar: 'من الحلقة 1', pt: 'Desde o episódio 1', it: 'Dall’episodio 1' },
    orderNew: { en: 'Newest first', ja: '最新話から', zh: '从最新一话开始', 'zh-TW': '從最新一話開始', es: 'Los más recientes primero', fr: 'Les plus récents d’abord', de: 'Neueste zuerst', ko: '최신 회차부터', ar: 'الأحدث أولًا', pt: 'Mais recentes primeiro', it: 'Prima i più recenti' },
    manage: { en: 'Manage this series', ja: 'この連載を管理する', zh: '管理这部连载', 'zh-TW': '管理這部連載', es: 'Gestionar esta serie', fr: 'Gérer cette série', de: 'Diese Serie verwalten', ko: '이 연재 관리', ar: 'إدارة هذه السلسلة', pt: 'Gerenciar esta série', it: 'Gestisci questa serie' },

    // ---- 連載の管理（作家） ----
    mTitle: { en: 'My series', ja: '連載の管理', zh: '连载管理', 'zh-TW': '連載管理', es: 'Mis series', fr: 'Mes séries', de: 'Meine Serien', ko: '연재 관리', ar: 'سلاسلي', pt: 'Minhas séries', it: 'Le mie serie' },
    mLead: { en: 'A series is a work you publish one episode at a time, at an interval you choose. Each episode can be free or have its own price.', ja: '連載は、話をひとつずつ、決めた間隔で公開していく作品です。各話は無料にも有料にもできます。', zh: '连载是按您选择的间隔一话一话发布的作品。每一话可以免费，也可以单独定价。', 'zh-TW': '連載是按您選擇的間隔一話一話發布的作品。每一話可以免費，也可以單獨定價。', es: 'Una serie es una obra que publicas episodio a episodio, con el intervalo que elijas. Cada episodio puede ser gratis o tener su propio precio.', fr: 'Une série est une œuvre publiée épisode par épisode, au rythme que vous choisissez. Chaque épisode peut être gratuit ou avoir son propre prix.', de: 'Eine Serie veröffentlichen Sie Folge für Folge in dem Abstand, den Sie wählen. Jede Folge kann kostenlos sein oder einen eigenen Preis haben.', ko: '연재는 정한 간격으로 한 회씩 공개하는 작품입니다. 각 회차는 무료로도, 유료로도 할 수 있습니다.', ar: 'السلسلة عمل تنشره حلقةً حلقة وفق الفاصل الذي تختاره. يمكن أن تكون كل حلقة مجانية أو بسعر خاص بها.', pt: 'Uma série é uma obra publicada episódio a episódio, no intervalo que você escolher. Cada episódio pode ser grátis ou ter seu próprio preço.', it: 'Una serie è un’opera che pubblichi un episodio alla volta, con l’intervallo che scegli. Ogni episodio può essere gratuito o avere un suo prezzo.' },
    mNew: { en: 'Create a new series', ja: '新しい連載を作る', zh: '创建新连载', 'zh-TW': '建立新連載', es: 'Crear una serie nueva', fr: 'Créer une nouvelle série', de: 'Neue Serie anlegen', ko: '새 연재 만들기', ar: 'إنشاء سلسلة جديدة', pt: 'Criar uma nova série', it: 'Crea una nuova serie' },
    mNone: { en: 'You have no series yet.', ja: '連載はまだありません。', zh: '还没有连载。', 'zh-TW': '還沒有連載。', es: 'Aún no tienes ninguna serie.', fr: 'Vous n’avez pas encore de série.', de: 'Sie haben noch keine Serie.', ko: '아직 연재가 없습니다.', ar: 'ليست لديك سلاسل بعد.', pt: 'Você ainda não tem séries.', it: 'Non hai ancora nessuna serie.' },
    fTitle: { en: 'Series title', ja: '連載の題名', zh: '连载标题', 'zh-TW': '連載標題', es: 'Título de la serie', fr: 'Titre de la série', de: 'Titel der Serie', ko: '연재 제목', ar: 'عنوان السلسلة', pt: 'Título da série', it: 'Titolo della serie' },
    fDesc: { en: 'Description', ja: 'あらすじ・紹介', zh: '简介', 'zh-TW': '簡介', es: 'Descripción', fr: 'Présentation', de: 'Beschreibung', ko: '소개', ar: 'الوصف', pt: 'Descrição', it: 'Descrizione' },
    fCover: { en: 'Cover image (optional)', ja: '表紙（任意）', zh: '封面（可选）', 'zh-TW': '封面（選填）', es: 'Portada (opcional)', fr: 'Couverture (facultatif)', de: 'Titelbild (optional)', ko: '표지(선택)', ar: 'صورة الغلاف (اختياري)', pt: 'Capa (opcional)', it: 'Copertina (facoltativa)' },
    fLang: { en: 'Language', ja: '言語', zh: '语言', 'zh-TW': '語言', es: 'Idioma', fr: 'Langue', de: 'Sprache', ko: '언어', ar: 'اللغة', pt: 'Idioma', it: 'Lingua' },
    fCadence: { en: 'How often you update', ja: '更新の間隔', zh: '更新间隔', 'zh-TW': '更新間隔', es: 'Frecuencia de actualización', fr: 'Rythme de publication', de: 'Erscheinungsrhythmus', ko: '업데이트 간격', ar: 'وتيرة التحديث', pt: 'Frequência de atualização', it: 'Frequenza di aggiornamento' },
    fCadenceHelp: { en: 'This is a guide for readers. Episodes are not published automatically: write an episode and schedule it, and it goes out at that time.', ja: '読者への目安です。話は自動では公開されません。書いた話を予約しておくと、その時刻に公開されます。', zh: '这是给读者的参考。章节不会自动发布：写好后预约，届时就会发布。', 'zh-TW': '這是給讀者的參考。章節不會自動發布：寫好後預約，屆時就會發布。', es: 'Es una referencia para los lectores. Los episodios no se publican solos: escribe un episodio y prográmalo, y saldrá a esa hora.', fr: 'C’est un repère pour les lecteurs. Les épisodes ne se publient pas tout seuls : écrivez un épisode et programmez-le, il paraîtra à l’heure choisie.', de: 'Das ist ein Anhaltspunkt für Leser. Folgen erscheinen nicht von selbst: Schreiben Sie eine Folge und planen Sie sie ein, dann erscheint sie zu diesem Zeitpunkt.', ko: '독자에게 알리는 기준입니다. 회차는 자동으로 공개되지 않습니다. 쓴 회차를 예약해 두면 그 시각에 공개됩니다.', ar: 'هذا مؤشر للقراء. لا تُنشر الحلقات تلقائيًا: اكتب الحلقة وحدّد موعدها فتُنشر في ذلك الوقت.', pt: 'É uma referência para os leitores. Os episódios não são publicados sozinhos: escreva um episódio e agende-o, e ele sairá nesse horário.', it: 'È un riferimento per i lettori. Gli episodi non si pubblicano da soli: scrivi un episodio e programmalo, uscirà a quell’ora.' },
    fStatus: { en: 'Status', ja: '状態', zh: '状态', 'zh-TW': '狀態', es: 'Estado', fr: 'État', de: 'Status', ko: '상태', ar: 'الحالة', pt: 'Situação', it: 'Stato' },
    fNext: { en: 'Next episode expected (optional)', ja: '次回の予定（任意）', zh: '下次更新预计（可选）', 'zh-TW': '下次更新預計（選填）', es: 'Próximo episodio previsto (opcional)', fr: 'Prochain épisode prévu (facultatif)', de: 'Nächste Folge voraussichtlich (optional)', ko: '다음 회차 예정(선택)', ar: 'موعد الحلقة القادمة المتوقع (اختياري)', pt: 'Próximo episódio previsto (opcional)', it: 'Prossimo episodio previsto (facoltativo)' },
    fNextHelp: { en: 'If an episode is scheduled, its date is shown to readers instead.', ja: '予約した話があるときは、その日時が読者に表示されます。', zh: '如果有已预约的章节，读者看到的是该章节的日期。', 'zh-TW': '如果有已預約的章節，讀者看到的是該章節的日期。', es: 'Si hay un episodio programado, los lectores verán esa fecha.', fr: 'Si un épisode est programmé, c’est sa date qui est affichée aux lecteurs.', de: 'Ist eine Folge eingeplant, sehen Leser stattdessen deren Datum.', ko: '예약한 회차가 있으면 그 일시가 독자에게 표시됩니다.', ar: 'إذا كانت هناك حلقة مجدولة، يظهر للقراء موعدها بدلًا من ذلك.', pt: 'Se houver um episódio agendado, a data dele é a que aparece para os leitores.', it: 'Se c’è un episodio programmato, ai lettori viene mostrata quella data.' },
    save: { en: 'Save', ja: '保存', zh: '保存', 'zh-TW': '儲存', es: 'Guardar', fr: 'Enregistrer', de: 'Speichern', ko: '저장', ar: 'حفظ', pt: 'Salvar', it: 'Salva' },
    cancel: { en: 'Cancel', ja: 'キャンセル', zh: '取消', 'zh-TW': '取消', es: 'Cancelar', fr: 'Annuler', de: 'Abbrechen', ko: '취소', ar: 'إلغاء', pt: 'Cancelar', it: 'Annulla' },
    saveFailed: { en: 'Could not save. ', ja: '保存できませんでした。', zh: '无法保存。', 'zh-TW': '無法儲存。', es: 'No se pudo guardar. ', fr: 'Enregistrement impossible. ', de: 'Speichern fehlgeschlagen. ', ko: '저장하지 못했습니다. ', ar: 'تعذّر الحفظ. ', pt: 'Não foi possível salvar. ', it: 'Impossibile salvare. ' },
    mCounts: { en: 'Published {p} · Scheduled {s} · Drafts {d}', ja: '公開 {p}・予約 {s}・下書き {d}', zh: '已发布 {p}・已预约 {s}・草稿 {d}', 'zh-TW': '已發布 {p}・已預約 {s}・草稿 {d}', es: 'Publicados {p} · Programados {s} · Borradores {d}', fr: 'Publiés {p} · Programmés {s} · Brouillons {d}', de: 'Veröffentlicht {p} · Geplant {s} · Entwürfe {d}', ko: '공개 {p}・예약 {s}・초안 {d}', ar: 'منشورة {p} · مجدولة {s} · مسودات {d}', pt: 'Publicados {p} · Agendados {s} · Rascunhos {d}', it: 'Pubblicati {p} · Programmati {s} · Bozze {d}' },
    edit: { en: 'Edit', ja: '編集', zh: '编辑', 'zh-TW': '編輯', es: 'Editar', fr: 'Modifier', de: 'Bearbeiten', ko: '편집', ar: 'تعديل', pt: 'Editar', it: 'Modifica' },
    open: { en: 'Episodes and schedule', ja: '話と予約を見る', zh: '查看章节与预约', 'zh-TW': '查看章節與預約', es: 'Episodios y programación', fr: 'Épisodes et programmation', de: 'Folgen und Planung', ko: '회차와 예약 보기', ar: 'الحلقات والجدولة', pt: 'Episódios e agendamento', it: 'Episodi e programmazione' },
    viewPage: { en: 'View the series page', ja: '連載のページを見る', zh: '查看连载页面', 'zh-TW': '查看連載頁面', es: 'Ver la página de la serie', fr: 'Voir la page de la série', de: 'Serienseite ansehen', ko: '연재 페이지 보기', ar: 'عرض صفحة السلسلة', pt: 'Ver a página da série', it: 'Vedi la pagina della serie' },
    addEpisode: { en: 'Add an episode', ja: '話を追加する', zh: '添加章节', 'zh-TW': '新增章節', es: 'Añadir un episodio', fr: 'Ajouter un épisode', de: 'Folge hinzufügen', ko: '회차 추가', ar: 'إضافة حلقة', pt: 'Adicionar um episódio', it: 'Aggiungi un episodio' },
    deleteSeries: { en: 'Delete series', ja: '連載を削除', zh: '删除连载', 'zh-TW': '刪除連載', es: 'Eliminar serie', fr: 'Supprimer la série', de: 'Serie löschen', ko: '연재 삭제', ar: 'حذف السلسلة', pt: 'Excluir série', it: 'Elimina serie' },
    deleteConfirm: { en: 'Delete the series “{title}”? Its episodes are not deleted: they stay as separate works. Readers’ follows are removed.', ja: '連載「{title}」を削除しますか？話は消えず、単独の作品として残ります。読者のフォローは解除されます。', zh: '要删除连载《{title}》吗？章节不会被删除，会作为单独的作品保留。读者的关注将被取消。', 'zh-TW': '要刪除連載《{title}》嗎？章節不會被刪除，會作為單獨的作品保留。讀者的追蹤將被取消。', es: '¿Eliminar la serie «{title}»? Sus episodios no se borran: quedan como obras independientes. Se quitan los seguimientos de los lectores.', fr: 'Supprimer la série « {title} » ? Ses épisodes ne sont pas supprimés : ils restent comme œuvres séparées. Les abonnements des lecteurs sont retirés.', de: 'Serie „{title}“ löschen? Die Folgen werden nicht gelöscht, sondern bleiben als einzelne Werke bestehen. Die Leser folgen der Serie dann nicht mehr.', ko: '연재 「{title}」을(를) 삭제할까요? 회차는 삭제되지 않고 개별 작품으로 남습니다. 독자의 팔로우는 해제됩니다.', ar: 'هل تريد حذف السلسلة «{title}»؟ لن تُحذف حلقاتها، بل تبقى أعمالًا مستقلة. تُزال متابعات القراء.', pt: 'Excluir a série “{title}”? Os episódios não são apagados: ficam como obras separadas. Os leitores deixam de segui-la.', it: 'Eliminare la serie «{title}»? Gli episodi non vengono eliminati: restano come opere separate. I lettori non la seguiranno più.' },
    episodesYetNone: { en: 'No episodes yet. Use “Add an episode” to register the first one.', ja: 'まだ話がありません。「話を追加する」から最初の話を登録してください。', zh: '还没有章节。请通过“添加章节”登记第一话。', 'zh-TW': '還沒有章節。請透過「新增章節」登記第一話。', es: 'Aún no hay episodios. Usa «Añadir un episodio» para registrar el primero.', fr: 'Pas encore d’épisode. Utilisez « Ajouter un épisode » pour enregistrer le premier.', de: 'Noch keine Folgen. Legen Sie mit „Folge hinzufügen“ die erste an.', ko: '아직 회차가 없습니다. ‘회차 추가’에서 첫 회차를 등록해 주세요.', ar: 'لا توجد حلقات بعد. استخدم «إضافة حلقة» لتسجيل الأولى.', pt: 'Ainda não há episódios. Use “Adicionar um episódio” para registrar o primeiro.', it: 'Nessun episodio per ora. Usa «Aggiungi un episodio» per registrare il primo.' },
    sPublished: { en: 'Published', ja: '公開中', zh: '已发布', 'zh-TW': '已發布', es: 'Publicado', fr: 'Publié', de: 'Veröffentlicht', ko: '공개 중', ar: 'منشورة', pt: 'Publicado', it: 'Pubblicato' },
    sScheduled: { en: 'Scheduled: {date}', ja: '予約中：{date}', zh: '已预约：{date}', 'zh-TW': '已預約：{date}', es: 'Programado: {date}', fr: 'Programmé : {date}', de: 'Geplant: {date}', ko: '예약 중: {date}', ar: 'مجدولة: {date}', pt: 'Agendado: {date}', it: 'Programmato: {date}' },
    sDraft: { en: 'Draft', ja: '下書き', zh: '草稿', 'zh-TW': '草稿', es: 'Borrador', fr: 'Brouillon', de: 'Entwurf', ko: '초안', ar: 'مسودة', pt: 'Rascunho', it: 'Bozza' },
    publishAt: { en: 'Publish date and time', ja: '公開日時', zh: '发布日期和时间', 'zh-TW': '發布日期和時間', es: 'Fecha y hora de publicación', fr: 'Date et heure de publication', de: 'Datum und Uhrzeit der Veröffentlichung', ko: '공개 일시', ar: 'تاريخ ووقت النشر', pt: 'Data e hora da publicação', it: 'Data e ora di pubblicazione' },
    schedule: { en: 'Schedule', ja: '予約する', zh: '预约', 'zh-TW': '預約', es: 'Programar', fr: 'Programmer', de: 'Einplanen', ko: '예약하기', ar: 'جدولة', pt: 'Agendar', it: 'Programma' },
    cancelSchedule: { en: 'Cancel schedule', ja: '予約を取り消す', zh: '取消预约', 'zh-TW': '取消預約', es: 'Cancelar programación', fr: 'Annuler la programmation', de: 'Planung aufheben', ko: '예약 취소', ar: 'إلغاء الجدولة', pt: 'Cancelar agendamento', it: 'Annulla programmazione' },
    pickDate: { en: 'Please choose a date and time in the future.', ja: 'いまより後の日時を選んでください。', zh: '请选择晚于现在的日期和时间。', 'zh-TW': '請選擇晚於現在的日期和時間。', es: 'Elige una fecha y hora futuras.', fr: 'Choisissez une date et une heure à venir.', de: 'Bitte wählen Sie einen Zeitpunkt in der Zukunft.', ko: '지금보다 나중의 일시를 선택해 주세요.', ar: 'يرجى اختيار تاريخ ووقت في المستقبل.', pt: 'Escolha uma data e hora no futuro.', it: 'Scegli una data e un’ora future.' },
    bulkTitle: { en: 'Schedule drafts in one go', ja: '下書きをまとめて予約', zh: '批量预约草稿', 'zh-TW': '批次預約草稿', es: 'Programar los borradores de una vez', fr: 'Programmer les brouillons en une fois', de: 'Entwürfe auf einmal einplanen', ko: '초안 한꺼번에 예약', ar: 'جدولة المسودات دفعة واحدة', pt: 'Agendar os rascunhos de uma vez', it: 'Programma le bozze in una volta' },
    bulkHelp: { en: 'Choose when the first one goes out. Draft episodes are then scheduled in episode order at this series’ interval ({cadence}).', ja: '最初の公開日時を選ぶと、下書きの話を話数の順に、この連載の間隔（{cadence}）で予約します。', zh: '选择第一话的发布时间后，草稿章节将按话数顺序、以本连载的间隔（{cadence}）预约。', 'zh-TW': '選擇第一話的發布時間後，草稿章節將按話數順序、以本連載的間隔（{cadence}）預約。', es: 'Elige cuándo sale el primero. Los borradores se programan por orden de episodio con el intervalo de esta serie ({cadence}).', fr: 'Choisissez la date du premier. Les brouillons sont ensuite programmés dans l’ordre des épisodes, au rythme de cette série ({cadence}).', de: 'Wählen Sie, wann die erste erscheint. Die Entwürfe werden dann in Folgenreihenfolge im Rhythmus dieser Serie ({cadence}) eingeplant.', ko: '첫 공개 일시를 선택하면, 초안 회차를 회차 순서대로 이 연재의 간격({cadence})으로 예약합니다.', ar: 'اختر موعد نشر الأولى. تُجدوَل المسودات بعدها بترتيب الحلقات وفق وتيرة هذه السلسلة ({cadence}).', pt: 'Escolha quando sai o primeiro. Os rascunhos são agendados na ordem dos episódios, no intervalo desta série ({cadence}).', it: 'Scegli quando esce il primo. Le bozze vengono poi programmate in ordine di episodio con l’intervallo di questa serie ({cadence}).' },
    bulkStart: { en: 'First publish date and time', ja: '最初の公開日時', zh: '首次发布时间', 'zh-TW': '首次發布時間', es: 'Primera fecha y hora de publicación', fr: 'Première date et heure de publication', de: 'Erster Veröffentlichungszeitpunkt', ko: '첫 공개 일시', ar: 'أول تاريخ ووقت للنشر', pt: 'Primeira data e hora de publicação', it: 'Prima data e ora di pubblicazione' },
    bulkDo: { en: 'Schedule all drafts', ja: 'まとめて予約する', zh: '全部预约', 'zh-TW': '全部預約', es: 'Programar todos', fr: 'Tout programmer', de: 'Alle einplanen', ko: '한꺼번에 예약하기', ar: 'جدولة الكل', pt: 'Agendar todos', it: 'Programma tutte' },
    bulkDone: { en: '{n} episodes scheduled.', ja: '{n}話を予約しました。', zh: '已预约{n}话。', 'zh-TW': '已預約{n}話。', es: '{n} episodios programados.', fr: '{n} épisodes programmés.', de: '{n} Folgen eingeplant.', ko: '{n}화를 예약했습니다.', ar: 'تمت جدولة {n} حلقة.', pt: '{n} episódios agendados.', it: '{n} episodi programmati.' },
    bulkNone: { en: 'There are no draft episodes to schedule.', ja: '予約できる下書きの話がありません。', zh: '没有可预约的草稿章节。', 'zh-TW': '沒有可預約的草稿章節。', es: 'No hay borradores para programar.', fr: 'Aucun brouillon à programmer.', de: 'Es gibt keine Entwürfe zum Einplanen.', ko: '예약할 수 있는 초안 회차가 없습니다.', ar: 'لا توجد مسودات لجدولتها.', pt: 'Não há rascunhos para agendar.', it: 'Non ci sono bozze da programmare.' },
    tzNote: { en: 'Dates and times are in your device’s time zone.', ja: '日時は、お使いの端末の時刻です。', zh: '日期和时间以您设备的时区为准。', 'zh-TW': '日期和時間以您裝置的時區為準。', es: 'Las fechas y horas usan la zona horaria de tu dispositivo.', fr: 'Les dates et heures sont dans le fuseau horaire de votre appareil.', de: 'Datum und Uhrzeit gelten in der Zeitzone Ihres Geräts.', ko: '일시는 사용 중인 기기의 시간 기준입니다.', ar: 'التواريخ والأوقات بحسب المنطقة الزمنية لجهازك.', pt: 'Datas e horas seguem o fuso horário do seu aparelho.', it: 'Date e orari seguono il fuso orario del tuo dispositivo.' },
    back: { en: 'Back to my series', ja: '連載の一覧に戻る', zh: '返回连载列表', 'zh-TW': '返回連載列表', es: 'Volver a mis series', fr: 'Retour à mes séries', de: 'Zurück zu meinen Serien', ko: '연재 목록으로', ar: 'العودة إلى سلاسلي', pt: 'Voltar às minhas séries', it: 'Torna alle mie serie' },

    // ---- アップロード画面 ----
    upCard: { en: 'Series and publish date', ja: '連載と公開日', zh: '连载与发布日期', 'zh-TW': '連載與發布日期', es: 'Serie y fecha de publicación', fr: 'Série et date de publication', de: 'Serie und Veröffentlichungsdatum', ko: '연재와 공개일', ar: 'السلسلة وتاريخ النشر', pt: 'Série e data de publicação', it: 'Serie e data di pubblicazione' },
    upSeries: { en: 'Series', ja: '連載', zh: '连载', 'zh-TW': '連載', es: 'Serie', fr: 'Série', de: 'Serie', ko: '연재', ar: 'السلسلة', pt: 'Série', it: 'Serie' },
    upSeriesNone: { en: 'Not part of a series (a single work)', ja: '連載に入れない（単独の作品）', zh: '不加入连载（单独作品）', 'zh-TW': '不加入連載（單獨作品）', es: 'No forma parte de una serie (obra independiente)', fr: 'Hors série (œuvre indépendante)', de: 'Gehört zu keiner Serie (Einzelwerk)', ko: '연재에 넣지 않음(단독 작품)', ar: 'ليس ضمن سلسلة (عمل مستقل)', pt: 'Não faz parte de uma série (obra avulsa)', it: 'Non fa parte di una serie (opera singola)' },
    upEpisodeNo: { en: 'Episode number', ja: '話数', zh: '话数', 'zh-TW': '話數', es: 'Número de episodio', fr: 'Numéro d’épisode', de: 'Folgennummer', ko: '회차 번호', ar: 'رقم الحلقة', pt: 'Número do episódio', it: 'Numero dell’episodio' },
    upEpisodeAuto: { en: 'Leave empty to put it after the last episode.', ja: '空欄なら、最後の話の次になります。', zh: '留空则排在最后一话之后。', 'zh-TW': '留空則排在最後一話之後。', es: 'Déjalo vacío para ponerlo después del último episodio.', fr: 'Laissez vide pour le placer après le dernier épisode.', de: 'Leer lassen, um sie hinter die letzte Folge zu setzen.', ko: '비워 두면 마지막 회차 다음이 됩니다.', ar: 'اتركه فارغًا ليأتي بعد آخر حلقة.', pt: 'Deixe em branco para ficar depois do último episódio.', it: 'Lascia vuoto per metterlo dopo l’ultimo episodio.' },
    upWhen: { en: 'When to publish', ja: '公開する時期', zh: '发布时间', 'zh-TW': '發布時間', es: 'Cuándo publicar', fr: 'Quand publier', de: 'Wann veröffentlichen', ko: '공개 시기', ar: 'موعد النشر', pt: 'Quando publicar', it: 'Quando pubblicare' },
    upNow: { en: 'Publish now', ja: 'いますぐ公開', zh: '立即发布', 'zh-TW': '立即發布', es: 'Publicar ahora', fr: 'Publier maintenant', de: 'Jetzt veröffentlichen', ko: '지금 공개', ar: 'النشر الآن', pt: 'Publicar agora', it: 'Pubblica ora' },
    upSchedule: { en: 'Schedule a date and time', ja: '日時を予約して公開', zh: '预约发布时间', 'zh-TW': '預約發布時間', es: 'Programar fecha y hora', fr: 'Programmer une date et une heure', de: 'Datum und Uhrzeit einplanen', ko: '일시를 예약해서 공개', ar: 'جدولة تاريخ ووقت', pt: 'Agendar data e hora', it: 'Programma data e ora' },
    upKeepDraft: { en: 'Keep as a draft', ja: '下書きのまま保存', zh: '保存为草稿', 'zh-TW': '儲存為草稿', es: 'Dejar como borrador', fr: 'Garder en brouillon', de: 'Als Entwurf behalten', ko: '초안으로 저장', ar: 'الإبقاء كمسودة', pt: 'Manter como rascunho', it: 'Tieni come bozza' },
    // 公開の前の確認画面（upload.html）。予約・下書きのときは、ボタンと案内の文を変える
    pvSchedule: { en: 'Schedule with these details', ja: 'この内容で予約する', zh: '按此内容预约', 'zh-TW': '以此內容預約', es: 'Programar con estos datos', fr: 'Programmer avec ces informations', de: 'Mit diesen Angaben planen', ko: '이 내용으로 예약하기', ar: 'جدولة بهذه التفاصيل', pt: 'Agendar com estes dados', it: 'Programma con questi dati' },
    pvScheduleNote: { en: 'Nothing has been published yet. Check the details below. It will be published on {date}.', ja: 'まだ公開されていません。以下の内容を確認してください。{date} に公開されます。', zh: '尚未发布。请确认以下内容。将于 {date} 发布。', 'zh-TW': '尚未發布。請確認以下內容。將於 {date} 發布。', es: 'Aún no se ha publicado nada. Revisa los datos. Se publicará el {date}.', fr: 'Rien n’est encore publié. Vérifiez les informations ci-dessous. La publication aura lieu le {date}.', de: 'Noch ist nichts veröffentlicht. Prüfe die Angaben unten. Die Veröffentlichung erfolgt am {date}.', ko: '아직 공개되지 않았습니다. 아래 내용을 확인해 주세요. {date}에 공개됩니다.', ar: 'لم يُنشر شيء بعد. راجع التفاصيل أدناه. سيُنشر في {date}.', pt: 'Nada foi publicado ainda. Confira os dados abaixo. Será publicado em {date}.', it: 'Non è ancora stato pubblicato nulla. Controlla i dati qui sotto. Sarà pubblicato il {date}.' },
    pvKeepDraft: { en: 'Save as a draft', ja: '下書きとして保存する', zh: '保存为草稿', 'zh-TW': '儲存為草稿', es: 'Guardar como borrador', fr: 'Enregistrer comme brouillon', de: 'Als Entwurf speichern', ko: '임시 저장하기', ar: 'حفظ كمسودة', pt: 'Salvar como rascunho', it: 'Salva come bozza' },
    pvKeepDraftNote: { en: 'This will be saved as a draft and will not be published. Check the details below.', ja: '下書きとして保存します。公開はされません。以下の内容を確認してください。', zh: '将保存为草稿，不会发布。请确认以下内容。', 'zh-TW': '將儲存為草稿，不會發布。請確認以下內容。', es: 'Se guardará como borrador y no se publicará. Revisa los datos.', fr: 'Ce sera enregistré comme brouillon et non publié. Vérifiez les informations ci-dessous.', de: 'Dies wird als Entwurf gespeichert und nicht veröffentlicht. Prüfe die Angaben unten.', ko: '임시 저장되며 공개되지 않습니다. 아래 내용을 확인해 주세요.', ar: 'سيُحفظ كمسودة ولن يُنشر. راجع التفاصيل أدناه.', pt: 'Será salvo como rascunho e não será publicado. Confira os dados abaixo.', it: 'Sarà salvato come bozza e non verrà pubblicato. Controlla i dati qui sotto.' },
    upScheduled: { en: 'Scheduled. It will be published on {date}.', ja: '予約しました。{date} に公開されます。', zh: '已预约。将于 {date} 发布。', 'zh-TW': '已預約。將於 {date} 發布。', es: 'Programado. Se publicará el {date}.', fr: 'Programmé. La publication aura lieu le {date}.', de: 'Eingeplant. Die Veröffentlichung erfolgt am {date}.', ko: '예약했습니다. {date}에 공개됩니다.', ar: 'تمت الجدولة. سيُنشر في {date}.', pt: 'Agendado. Será publicado em {date}.', it: 'Programmato. Sarà pubblicato il {date}.' },
    upSavedDraft: { en: 'Saved as a draft.', ja: '下書きとして保存しました。', zh: '已保存为草稿。', 'zh-TW': '已儲存為草稿。', es: 'Guardado como borrador.', fr: 'Enregistré comme brouillon.', de: 'Als Entwurf gespeichert.', ko: '초안으로 저장했습니다.', ar: 'تم الحفظ كمسودة.', pt: 'Salvo como rascunho.', it: 'Salvato come bozza.' },
    upManage: { en: 'Create or manage series', ja: '連載を作る・管理する', zh: '创建或管理连载', 'zh-TW': '建立或管理連載', es: 'Crear o gestionar series', fr: 'Créer ou gérer des séries', de: 'Serien anlegen oder verwalten', ko: '연재 만들기・관리', ar: 'إنشاء السلاسل أو إدارتها', pt: 'Criar ou gerenciar séries', it: 'Crea o gestisci le serie' },
    // ライブラリーの「フォロー中の連載」
    libTab: { en: 'Followed series', ja: 'フォロー中の連載', zh: '关注的连载', 'zh-TW': '追蹤的連載', es: 'Series que sigues', fr: 'Séries suivies', de: 'Serien, denen ich folge', ko: '팔로우 중인 연재', ar: 'السلاسل التي أتابعها', pt: 'Séries que você segue', it: 'Serie che segui' },
    libEpisodes: { en: 'Episodes: {n}', ja: '{n}話', zh: '{n}话', 'zh-TW': '{n}話', es: 'Episodios: {n}', fr: 'Épisodes : {n}', de: 'Folgen: {n}', ko: '{n}화', ar: 'الحلقات: {n}', pt: 'Episódios: {n}', it: 'Episodi: {n}' },
    libLatest: { en: 'Latest episode: {date}', ja: '最新の話：{date}', zh: '最新一话：{date}', 'zh-TW': '最新一話：{date}', es: 'Último episodio: {date}', fr: 'Dernier épisode : {date}', de: 'Neueste Folge: {date}', ko: '최신 화: {date}', ar: 'أحدث حلقة: {date}', pt: 'Último episódio: {date}', it: 'Ultimo episodio: {date}' },
    libNone: { en: 'You are not following any series yet', ja: 'フォロー中の連載はまだありません', zh: '还没有关注的连载', 'zh-TW': '還沒有追蹤的連載', es: 'Aún no sigues ninguna serie', fr: 'Vous ne suivez encore aucune série', de: 'Sie folgen noch keiner Serie', ko: '아직 팔로우 중인 연재가 없습니다', ar: 'لا تتابع أي سلسلة بعد', pt: 'Você ainda não segue nenhuma série', it: 'Non segui ancora nessuna serie' },
    libNoneHelp: { en: 'Press “{follow}” on a series page and it will appear here.', ja: '連載のページで「{follow}」を押すと、ここに並びます。', zh: '在连载页面点击“{follow}”，就会显示在这里。', 'zh-TW': '在連載頁面按下「{follow}」，就會顯示在這裡。', es: 'Pulsa «{follow}» en la página de una serie y aparecerá aquí.', fr: 'Appuyez sur « {follow} » sur la page d’une série et elle apparaîtra ici.', de: 'Klicken Sie auf der Seite einer Serie auf „{follow}“, dann erscheint sie hier.', ko: '연재 페이지에서 "{follow}"를 누르면 여기에 표시됩니다.', ar: 'اضغط «{follow}» في صفحة السلسلة وستظهر هنا.', pt: 'Toque em “{follow}” na página de uma série e ela aparecerá aqui.', it: 'Premi «{follow}» nella pagina di una serie e comparirà qui.' },
    // 翻訳版（連載のページで言語を選ぶ）
    readIn: { en: 'Read in', ja: '読む言語', zh: '阅读语言', 'zh-TW': '閱讀語言', es: 'Leer en', fr: 'Lire en', de: 'Lesen auf', ko: '읽을 언어', ar: 'اقرأ بـ', pt: 'Ler em', it: 'Leggi in' },
    langOriginal: { en: '{lang} (original)', ja: '{lang}（原文）', zh: '{lang}（原文）', 'zh-TW': '{lang}（原文）', es: '{lang} (original)', fr: '{lang} (original)', de: '{lang} (Original)', ko: '{lang} (원문)', ar: '{lang} (الأصل)', pt: '{lang} (original)', it: '{lang} (originale)' },
    notTranslated: { en: 'Not yet translated — shown in the original language', ja: 'まだ翻訳されていません（原文で表示）', zh: '尚未翻译（显示原文）', 'zh-TW': '尚未翻譯（顯示原文）', es: 'Aún sin traducir: se muestra en el idioma original', fr: 'Pas encore traduit — affiché dans la langue d’origine', de: 'Noch nicht übersetzt – in der Originalsprache angezeigt', ko: '아직 번역되지 않았습니다 (원문으로 표시)', ar: 'لم تُترجم بعد — تُعرض باللغة الأصلية', pt: 'Ainda não traduzido — exibido no idioma original', it: 'Non ancora tradotto: mostrato nella lingua originale' },
    // 連載の題名とあらすじを、ほかの言語で登録する（連載の管理）
    trTitle: { en: 'Title and synopsis in other languages', ja: 'ほかの言語の題名とあらすじ', zh: '其他语言的标题和简介', 'zh-TW': '其他語言的標題和簡介', es: 'Título y sinopsis en otros idiomas', fr: 'Titre et résumé dans d’autres langues', de: 'Titel und Inhaltsangabe in anderen Sprachen', ko: '다른 언어의 제목과 소개', ar: 'العنوان والملخص بلغات أخرى', pt: 'Título e sinopse em outros idiomas', it: 'Titolo e sinossi in altre lingue' },
    trHelp: { en: 'Readers who view this series in that language see the title and synopsis you enter here. The episodes themselves are translated separately, one by one.', ja: 'その言語で連載を見る読者には、ここに入れた題名とあらすじが出ます。話の本文は、話ごとに別に翻訳します。', zh: '以该语言查看连载的读者会看到您在此填写的标题和简介。各话正文需要逐话另行翻译。', 'zh-TW': '以該語言查看連載的讀者會看到您在此填寫的標題和簡介。各話正文需要逐話另行翻譯。', es: 'Quienes vean la serie en ese idioma verán el título y la sinopsis que escribas aquí. Los episodios se traducen aparte, uno por uno.', fr: 'Les lecteurs qui consultent la série dans cette langue verront le titre et le résumé saisis ici. Les épisodes sont traduits séparément, un par un.', de: 'Wer die Serie in dieser Sprache ansieht, sieht den hier eingegebenen Titel und die Inhaltsangabe. Die Folgen selbst werden einzeln übersetzt.', ko: '해당 언어로 연재를 보는 독자에게 여기에 입력한 제목과 소개가 표시됩니다. 각 화의 본문은 화마다 따로 번역합니다.', ar: 'القراء الذين يشاهدون السلسلة بتلك اللغة سيرون العنوان والملخص اللذين تدخلهما هنا. أما الحلقات فتُترجم على حدة، حلقةً حلقة.', pt: 'Quem vê a série nesse idioma verá o título e a sinopse que você inserir aqui. Os episódios são traduzidos à parte, um a um.', it: 'Chi visualizza la serie in quella lingua vedrà il titolo e la sinossi inseriti qui. Gli episodi vengono tradotti a parte, uno per uno.' },
    trDelete: { en: 'Delete', ja: '削除', zh: '删除', 'zh-TW': '刪除', es: 'Eliminar', fr: 'Supprimer', de: 'Löschen', ko: '삭제', ar: 'حذف', pt: 'Excluir', it: 'Elimina' },
    trDeleteConfirm: { en: 'Delete the {lang} title and synopsis?', ja: '{lang}の題名とあらすじを削除しますか？', zh: '要删除{lang}的标题和简介吗？', 'zh-TW': '要刪除{lang}的標題和簡介嗎？', es: '¿Eliminar el título y la sinopsis en {lang}?', fr: 'Supprimer le titre et le résumé en {lang} ?', de: 'Titel und Inhaltsangabe auf {lang} löschen?', ko: '{lang} 제목과 소개를 삭제할까요?', ar: 'هل تريد حذف العنوان والملخص بـ{lang}؟', pt: 'Excluir o título e a sinopse em {lang}?', it: 'Eliminare titolo e sinossi in {lang}?' },
    trSaved: { en: 'Saved.', ja: '保存しました。', zh: '已保存。', 'zh-TW': '已儲存。', es: 'Guardado.', fr: 'Enregistré.', de: 'Gespeichert.', ko: '저장했습니다.', ar: 'تم الحفظ.', pt: 'Salvo.', it: 'Salvato.' }
};

function seriesLang() {
    return (typeof getCurrentLanguage === 'function') ? getCurrentLanguage() : (localStorage.getItem('preferredLanguage') || 'en');
}

/** seriesT('epNo', { n: 3 }) → いまの言語の文 */
function seriesT(key, vars) {
    var row = SERIES_TEXT[key] || {};
    var s = row[seriesLang()] || row.en || '';
    Object.keys(vars || {}).forEach(function (k) {
        s = s.split('{' + k + '}').join(vars[k] == null ? '' : String(vars[k]));
    });
    return s;
}

function seriesLocale() {
    var l = seriesLang();
    return l === 'zh' ? 'zh-CN' : l;
}

/** 日付だけ（読者に見せる「次回の予定」など） */
function seriesDate(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    try { return d.toLocaleDateString(seriesLocale(), { year: 'numeric', month: 'short', day: 'numeric' }); }
    catch (e) { return d.toLocaleDateString(); }
}

/** 日付と時刻（作家に見せる予約の日時） */
function seriesDateTime(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    try { return d.toLocaleString(seriesLocale(), { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); }
    catch (e) { return d.toLocaleString(); }
}

/** <input type="datetime-local"> に入れる形（端末の時刻で YYYY-MM-DDTHH:MM） */
function seriesToInputValue(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes());
}

/** 連載の間隔ぶん先の日時。月・季刊は月を進める（31日→翌月に同じ日が無ければ月末） */
function seriesAddCadence(date, cadence, steps) {
    var d = new Date(date.getTime());
    var days = { daily: 1, every2days: 2, weekly: 7, biweekly: 14 }[cadence];
    if (days) { d.setDate(d.getDate() + days * steps); return d; }
    var months = { monthly: 1, quarterly: 3 }[cadence];
    if (!months) return null;   // 不定期は間隔が無い
    var day = d.getDate();
    d.setDate(1);
    d.setMonth(d.getMonth() + months * steps);
    var last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(day, last));
    return d;
}

function seriesEsc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
}

/** 認証つきで /api を呼ぶ。応答の JSON と状態を返す（エラー文は navbar.js が利用者の言語に差し替える） */
async function seriesApi(method, path, body) {
    var headers = {};
    var token = localStorage.getItem('token');
    if (token) headers['Authorization'] = 'Bearer ' + token;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    var resp = await fetch((window.API_ORIGIN || '') + '/api' + path, {
        method: method, headers: headers, body: body !== undefined ? JSON.stringify(body) : undefined
    });
    var data = null;
    try { data = await resp.json(); } catch (e) {}
    return { ok: resp.ok, status: resp.status, data: data || {} };
}

/** 言語コードを、いまの画面の言語での呼び名にする（例: en → 英語）。分からなければコードのまま */
function seriesLangName(code) {
    try {
        var name = new Intl.DisplayNames([seriesLocale()], { type: 'language' }).of(code);
        if (name) return name.charAt(0).toUpperCase() + name.slice(1);
    } catch (e) {}
    return String(code || '').toUpperCase();
}

/** 連載のページへのリンク。翻訳版を読んでいるときは、その言語で開く */
function seriesPageUrl(seriesId, lang) {
    return 'series.html?id=' + encodeURIComponent(seriesId) + (lang ? '&lang=' + encodeURIComponent(lang) : '');
}

/**
 * いま読んでいる作品の「次の話」を調べる（リーダーの最後のページ用）。
 * 連載の話でも、連載の話の翻訳版でもなければ null。
 * 翻訳版のときは、同じ言語の翻訳版がある話だけを「次の話」にする。
 * 戻り値: { series, next, canReadNext, lang }
 */
async function seriesNextInfo(workId) {
    var ref = await seriesApi('GET', '/series/ref/' + encodeURIComponent(workId));
    if (!ref.ok || !ref.data.seriesId) return null;
    var sid = encodeURIComponent(ref.data.seriesId), lang = ref.data.lang || null, no = ref.data.episodeNo;
    var r = await seriesApi('GET', '/series/' + sid + (lang ? '?lang=' + encodeURIComponent(lang) : ''));
    if (!r.ok) return null;
    var next = null;
    if (no != null) {
        (r.data.episodes || []).forEach(function (e) {
            if (e.originalOnly || e.episodeNo == null || e.episodeNo <= no) return;
            if (!next || e.episodeNo < next.episodeNo) next = e;
        });
    }
    var owned = false;
    if (next && !next.isFree && localStorage.getItem('token')) {
        var me = await seriesApi('GET', '/series/' + sid + '/me');
        owned = me.ok && ((me.data.ownedWorkIds || []).indexOf(next.workId) !== -1 || me.data.isAuthor);
    }
    return { series: r.data.series, next: next, canReadNext: !!next && (next.isFree || owned), lang: lang };
}

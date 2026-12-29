/**
 * AuctLect Platform - Navbar JavaScript (Pattern C)
 *
 * Dynamically generates navbar and footer HTML.
 * Each page only needs:
 *   <div id="navbar-container"></div>  (where navbar goes)
 *   <div id="footer-container"></div>  (where footer goes)
 *   <script src="[PATH]js/navbar.js"></script>
 *
 * Global functions:
 *   getCurrentLanguage() - returns current language code
 *   getL(obj) - returns value for current language from multilingual object
 *   toggleUserDropdown(e) - toggle user dropdown open/close
 *   handleLogout() - logout with confirmation
 *   loadUserInfo() - load and display user info
 *   updateNavText() - update all navbar/footer multilingual text
 *   renderNavbar(options) - generate navbar HTML
 *   renderFooter(options) - generate footer HTML
 *   detectPathPrefix() - auto-detect path prefix from URL
 */

// ========== Multilingual text (Navbar, 9 languages) ==========
var navText = {
    browse: {
        en: 'Browse', ja: '作品を探す', zh: '浏览',
        es: 'Explorar', fr: 'Parcourir', de: 'Durchsuchen',
        ko: '둘러보기', ar: 'تصفح', pt: 'Explorar', it: 'Esplora'
    },
    library: {
        en: 'Library', ja: 'ライブラリ', zh: '书库',
        es: 'Biblioteca', fr: 'Biblioth\u00e8que', de: 'Bibliothek',
        ko: '라이브러리', ar: 'المكتبة', pt: 'Biblioteca', it: 'Libreria'
    },
    dashboard: {
        en: 'Dashboard', ja: 'ダッシュボード', zh: '控制台',
        es: 'Panel', fr: 'Tableau de bord', de: 'Dashboard',
        ko: '대시보드', ar: 'لوحة التحكم', pt: 'Painel', it: 'Pannello'
    },
    tools: {
        en: 'Tools', ja: 'ツール', zh: '工具',
        es: 'Herramientas', fr: 'Outils', de: 'Werkzeuge',
        ko: '도구', ar: 'أدوات', pt: 'Ferramentas', it: 'Strumenti'
    },
    uploadWork: {
        en: 'Upload Work', ja: '作品アップロード', zh: '上传作品',
        es: 'Subir obra', fr: 'T\u00e9l\u00e9charger', de: 'Werk hochladen',
        ko: '작품 업로드', ar: 'رفع عمل', pt: 'Enviar obra', it: 'Carica opera'
    },
    mySeries: {
        en: 'My Series', ja: '連載の管理', zh: '连载管理', 'zh-TW': '連載管理',
        es: 'Mis series', fr: 'Mes séries', de: 'Meine Serien',
        ko: '연재 관리', ar: 'سلاسلي', pt: 'Minhas séries', it: 'Le mie serie'
    },
    textEditor: {
        en: 'Text Editor', ja: 'テキストエディター', zh: '文本编辑器',
        es: 'Editor de texto', fr: 'Éditeur de texte', de: 'Text-Editor',
        ko: '텍스트 편집기', ar: 'محرر النصوص', pt: 'Editor de texto', it: 'Editor di testo'
    },
    translationTools: {
        en: 'Translation Tools', ja: '翻訳ツール', zh: '翻译工具',
        es: 'Herramientas de traducci\u00f3n', fr: 'Outils de traduction', de: '\u00dcbersetzungstools',
        ko: '번역 도구', ar: 'أدوات الترجمة', pt: 'Ferramentas de tradu\u00e7\u00e3o', it: 'Strumenti di traduzione'
    },
    mangaTranslator: {
        en: 'Manga Translator', ja: 'マンガ翻訳', zh: '漫画翻译',
        es: 'Traductor de Manga', fr: 'Traducteur de Manga', de: 'Manga-\u00dcbersetzer',
        ko: '만화 번역기', ar: 'مترجم المانجا', pt: 'Tradutor de Mang\u00e1', it: 'Traduttore Manga'
    },
    mangaEditor: {
        en: 'Manga Editor', ja: 'マンガエディター', zh: '漫画编辑器',
        es: 'Editor de Manga', fr: '\u00c9diteur de Manga', de: 'Manga-Editor',
        ko: '만화 편집기', ar: 'محرر المانجا', pt: 'Editor de Mang\u00e1', it: 'Editor Manga'
    },
    novelTranslator: {
        en: 'Novel Translator', ja: '小説翻訳', zh: '小说翻译',
        es: 'Traductor de Novela', fr: 'Traducteur de Roman', de: 'Roman-\u00dcbersetzer',
        ko: '소설 번역기', ar: 'مترجم الروايات', pt: 'Tradutor de Romance', it: 'Traduttore Romanzi'
    },
    aiEditor: {
        en: 'AI Editor', ja: 'AIエディター', zh: 'AI編輯器',
        es: 'Editor IA', fr: 'Éditeur IA', de: 'KI-Editor',
        ko: 'AI 편집기', ar: 'محرر الذكاء الاصطناعي',
        pt: 'Editor IA', it: 'Editor IA'
    },
    translationStatus: {
        en: 'Translation Status', ja: '翻訳状況', zh: '翻译状态',
        es: 'Estado de traducci\u00f3n', fr: 'Statut de traduction', de: '\u00dcbersetzungsstatus',
        ko: '번역 상태', ar: 'حالة الترجمة', pt: 'Status da tradu\u00e7\u00e3o', it: 'Stato traduzione'
    },
    findTranslators: {
        en: 'Find Translators', ja: '翻訳者を探す', zh: '寻找翻译',
        es: 'Buscar traductores', fr: 'Trouver des traducteurs', de: '\u00dcbersetzer finden',
        ko: '번역가 찾기', ar: 'البحث عن مترجمين', pt: 'Encontrar tradutores', it: 'Trova traduttori'
    },
    findEditors: {
        en: 'Find Editors', ja: '編集者を探す', zh: '寻找编辑',
        es: 'Buscar editores', fr: 'Trouver des \u00e9diteurs', de: 'Editoren finden',
        ko: '편집자 찾기', ar: 'البحث عن محررين', pt: 'Encontrar editores', it: 'Trova redattori'
    },
    messages: {
        en: 'Messages', ja: 'メッセージ', zh: '消息',
        es: 'Mensajes', fr: 'Messages', de: 'Nachrichten',
        ko: '메시지', ar: 'الرسائل', pt: 'Mensagens', it: 'Messaggi'
    },
    support: {
        en: 'Support', ja: 'サポート', zh: '支持',
        es: 'Soporte', fr: 'Support', de: 'Support',
        ko: '지원', ar: 'الدعم', pt: 'Suporte', it: 'Supporto'
    },
    startWriting: {
        en: 'Your first book', ja: 'はじめて本を書く人へ', zh: '第一次写书', 'zh-TW': '第一次寫書',
        es: 'Tu primer libro', fr: 'Votre premier livre', de: 'Ihr erstes Buch',
        ko: '처음 책을 쓰는 분께', ar: 'لمن يكتب كتابه الأول', pt: 'Seu primeiro livro', it: 'Il tuo primo libro'
    },
    faq: {
        en: 'FAQ', ja: 'よくある質問', zh: '常见问题',
        es: 'Preguntas frecuentes', fr: 'FAQ', de: 'FAQ',
        ko: '자주 묻는 질문', ar: 'الأسئلة الشائعة', pt: 'Perguntas frequentes', it: 'FAQ'
    },
    troubleshooting: {
        en: 'Troubleshooting', ja: 'トラブルシューティング', zh: '故障排除',
        es: 'Soluci\u00f3n de problemas', fr: 'D\u00e9pannage', de: 'Fehlerbehebung',
        ko: '문제 해결', ar: 'استكشاف الأخطاء', pt: 'Solu\u00e7\u00e3o de problemas', it: 'Risoluzione problemi'
    },
    contact: {
        en: 'Contact', ja: 'お問い合わせ', zh: '联系我们',
        es: 'Contacto', fr: 'Contact', de: 'Kontakt',
        ko: '문의', ar: 'اتصل بنا', pt: 'Contato', it: 'Contatti'
    },
    signIn: {
        en: 'Sign In', ja: 'ログイン', zh: '登录',
        es: 'Iniciar sesi\u00f3n', fr: 'Se connecter', de: 'Anmelden',
        ko: '로그인', ar: 'تسجيل الدخول', pt: 'Entrar', it: 'Accedi'
    },
    getStarted: {
        en: 'Get Started', ja: '始める', zh: '开始',
        es: 'Comenzar', fr: 'Commencer', de: 'Loslegen',
        ko: '시작하기', ar: 'ابدأ', pt: 'Come\u00e7ar', it: 'Inizia'
    },
    profile: {
        en: 'Profile', ja: 'プロフィール', zh: '个人资料',
        es: 'Perfil', fr: 'Profil', de: 'Profil',
        ko: '프로필', ar: 'الملف الشخصي', pt: 'Perfil', it: 'Profilo'
    },
    myWorks: {
        en: 'My Works', ja: 'マイ作品', zh: '我的作品',
        es: 'Mis obras', fr: 'Mes \u0153uvres', de: 'Meine Werke',
        ko: '내 작품', ar: 'أعمالي', pt: 'Minhas obras', it: 'Le mie opere'
    },
    accountSettings: {
        en: 'Account Settings', ja: 'アカウント設定', zh: '账户设置',
        es: 'Configuraci\u00f3n de cuenta', fr: 'Param\u00e8tres du compte', de: 'Kontoeinstellungen',
        ko: '계정 설정', ar: 'إعدادات الحساب', pt: 'Configura\u00e7\u00f5es da conta', it: 'Impostazioni account'
    },
    logout: {
        en: 'Log Out', ja: 'ログアウト', zh: '退出登录',
        es: 'Cerrar sesi\u00f3n', fr: 'D\u00e9connexion', de: 'Abmelden',
        ko: '로그아웃', ar: 'تسجيل الخروج', pt: 'Sair', it: 'Esci'
    },
    registerTranslator: {
        en: 'Register as Translator', ja: '翻訳者登録', zh: '注册为翻译',
        es: 'Registrarse como traductor', fr: 'Devenir traducteur', de: 'Als Übersetzer registrieren',
        ko: '번역가 등록', ar: 'التسجيل كمترجم', pt: 'Registrar-se como tradutor', it: 'Registrati come traduttore'
    },
    registerEditor: {
        en: 'Register as Editor', ja: '編集者登録', zh: '注册为编辑',
        es: 'Registrarse como editor', fr: 'Devenir éditeur', de: 'Als Lektor registrieren',
        ko: '편집자 등록', ar: 'التسجيل كمحرر', pt: 'Registrar-se como editor', it: 'Registrati come editor'
    },
    logOutConfirm: {
        en: 'Are you sure you want to log out?', ja: 'ログアウトしますか？', zh: '确定要退出登录吗？',
        es: '\u00bfEst\u00e1s seguro de que quieres cerrar sesi\u00f3n?', fr: '\u00cates-vous s\u00fbr de vouloir vous d\u00e9connecter?', de: 'Sind Sie sicher, dass Sie sich abmelden m\u00f6chten?',
        ko: '로그아웃 하시겠습니까?', ar: 'هل أنت متأكد أنك تريد تسجيل الخروج؟', pt: 'Tem certeza que deseja sair?', it: 'Sei sicuro di voler uscire?'
    },
    help: {
        en: 'Help', ja: 'ヘルプ', zh: '帮助',
        es: 'Ayuda', fr: 'Aide', de: 'Hilfe',
        ko: '도움말', ar: 'مساعدة', pt: 'Ajuda', it: 'Aiuto'
    },
    terms: {
        en: 'Terms', ja: '利用規約', zh: '条款',
        es: 'T\u00e9rminos', fr: 'Conditions', de: 'Nutzungsbedingungen',
        ko: '이용약관', ar: 'الشروط', pt: 'Termos', it: 'Termini'
    },
    privacy: {
        en: 'Privacy', ja: 'プライバシー', zh: '隐私',
        es: 'Privacidad', fr: 'Confidentialit\u00e9', de: 'Datenschutz',
        ko: '개인정보', ar: 'الخصوصية', pt: 'Privacidade', it: 'Privacy'
    },
    allRights: {
        en: 'All rights reserved.', ja: '全著作権所有。', zh: '保留所有权利。',
        es: 'Todos los derechos reservados.', fr: 'Tous droits r\u00e9serv\u00e9s.', de: 'Alle Rechte vorbehalten.',
        ko: '모든 권리 보유.', ar: 'جميع الحقوق محفوظة.', pt: 'Todos os direitos reservados.', it: 'Tutti i diritti riservati.'
    }
};

// ========== Language options ==========
var _langOptions = [
    { value: 'en', label: '\ud83c\uddec\ud83c\udde7 EN' },
    { value: 'ja', label: '\ud83c\uddef\ud83c\uddf5 \u65e5\u672c\u8a9e' },
    { value: 'zh', label: '\ud83c\udde8\ud83c\uddf3 \u7b80\u4f53\u4e2d\u6587' },
    { value: 'zh-TW', label: '\ud83c\uddf9\ud83c\uddfc \u7e41\u9ad4\u4e2d\u6587' },
    { value: 'es', label: '\ud83c\uddea\ud83c\uddf8 ES' },
    { value: 'fr', label: '\ud83c\uddeb\ud83c\uddf7 FR' },
    { value: 'de', label: '\ud83c\udde9\ud83c\uddea DE' },
    { value: 'ko', label: '\ud83c\uddf0\ud83c\uddf7 \ud55c\uad6d\uc5b4' },
    { value: 'ar', label: '\ud83c\uddf8\ud83c\udde6 \u0639\u0631\u0628\u064a' },
    { value: 'pt', label: '\ud83c\udde7\ud83c\uddf7 PT' },
    { value: 'it', label: '🇮🇹 IT' }
];

// ========== Core functions ==========

function getCurrentLanguage() {
    // Check i18n engine first, then localStorage
    if (typeof i18n !== 'undefined' && i18n.getCurrentLanguage) {
        return i18n.getCurrentLanguage();
    }
    return localStorage.getItem('preferredLanguage') || 'en';
}
var getCurrentLang = getCurrentLanguage;

// サーバーが返す「目印（code）」を、いまの言語の文にする。
// 制裁の対象国からの購入・注文・受取口座の登録を断るときの文（一覧は backend/config/sanctions.js）。
// 目印が無い・知らない目印のときは、サーバーの文（英語）をそのまま返す
var API_ERROR_TEXT = {
    // AIが主に書いた作品の公開数の上限（backend/config/publishLimits.js）。{max}{days}{date} はサーバーの応答から入る
    AI_PUBLISH_LIMIT: {
        en: "Works written mainly by AI (“AI-Generated” or “Fully AI-Generated”) are limited to {max} per {days} days. You can publish the next one from {date}. Works you wrote yourself are not limited.",
        ja: "AIが主に書いた作品（「AI生成」「完全AI生成」）は、{days}日間に{max}作品まで公開できます。次に公開できるのは {date} からです。ご自身で書いた作品に上限はありません。",
        zh: "主要由AI撰写的作品（“AI生成”“完全AI生成”）每{days}天最多可发布{max}部。下一部可于 {date} 起发布。您亲自撰写的作品不受此限制。",
        "zh-TW": "主要由AI撰寫的作品（「AI生成」「完全AI生成」）每{days}天最多可發布{max}部。下一部可於 {date} 起發布。您親自撰寫的作品不受此限制。",
        es: "Las obras escritas principalmente por IA («Generado por IA» o «Totalmente generado por IA») están limitadas a {max} cada {days} días. Podrá publicar la siguiente a partir del {date}. Las obras que usted mismo escribe no tienen límite.",
        fr: "Les œuvres écrites principalement par l’IA (« Généré par IA » ou « Entièrement généré par IA ») sont limitées à {max} par période de {days} jours. Vous pourrez publier la suivante à partir du {date}. Les œuvres que vous écrivez vous-même ne sont pas limitées.",
        de: "Werke, die überwiegend von KI geschrieben wurden („KI-generiert“ oder „Vollständig KI-generiert“), sind auf {max} pro {days} Tage begrenzt. Das nächste können Sie ab dem {date} veröffentlichen. Für selbst geschriebene Werke gibt es keine Begrenzung.",
        ko: "AI가 주로 작성한 작품(‘AI 생성’, ‘완전 AI 생성’)은 {days}일 동안 {max}편까지 공개할 수 있습니다. 다음 작품은 {date}부터 공개할 수 있습니다. 직접 쓰신 작품에는 제한이 없습니다.",
        ar: "الأعمال التي كتبها الذكاء الاصطناعي بشكل أساسي («مولد بالذكاء الاصطناعي» أو «مولد بالكامل بالذكاء الاصطناعي») محدودة بـ {max} أعمال كل {days} يومًا. يمكنك نشر العمل التالي ابتداءً من {date}. لا يوجد حد للأعمال التي تكتبها بنفسك.",
        pt: "As obras escritas principalmente por IA («Gerado por IA» ou «Totalmente gerado por IA») estão limitadas a {max} a cada {days} dias. Poderá publicar a próxima a partir de {date}. As obras que você mesmo escreve não têm limite.",
        it: "Le opere scritte principalmente dall’IA («Generato da IA» o «Completamente generato da IA») sono limitate a {max} ogni {days} giorni. Potrai pubblicare la prossima a partire dal {date}. Le opere che scrivi tu non hanno limiti."
    },
    REGION_NOT_SUPPORTED: {
        en: 'This service is not available in your country or region.',
        ja: 'お住まいの国・地域では、このサービスをご利用いただけません。',
        zh: '您所在的国家或地区无法使用此服务。',
        es: 'Este servicio no está disponible en su país o región.',
        fr: 'Ce service n’est pas disponible dans votre pays ou région.',
        de: 'Dieser Dienst ist in Ihrem Land oder Ihrer Region nicht verfügbar.',
        ko: '거주하시는 국가 또는 지역에서는 이 서비스를 이용하실 수 없습니다.',
        ar: 'هذه الخدمة غير متاحة في بلدك أو منطقتك.',
        pt: 'Este serviço não está disponível no seu país ou região.',
        it: 'Questo servizio non è disponibile nel tuo paese o nella tua regione.'
    },
    PAYOUT_REGION_NOT_SUPPORTED: {
        en: 'We cannot send payouts to bank accounts in this country or region.',
        ja: 'この国・地域の銀行口座には、お支払いを送ることができません。',
        zh: '我们无法向该国家或地区的银行账户付款。',
        es: 'No podemos enviar pagos a cuentas bancarias de este país o región.',
        fr: 'Nous ne pouvons pas effectuer de versements sur des comptes bancaires de ce pays ou de cette région.',
        de: 'Auszahlungen auf Bankkonten in diesem Land oder dieser Region sind nicht möglich.',
        ko: '이 국가 또는 지역의 은행 계좌로는 지급할 수 없습니다.',
        ar: 'لا يمكننا إرسال المدفوعات إلى حسابات مصرفية في هذا البلد أو هذه المنطقة.',
        pt: 'Não podemos enviar pagamentos para contas bancárias neste país ou região.',
        it: 'Non possiamo inviare pagamenti a conti bancari in questo paese o regione.'
    },

    // ↓ よく出るエラー（ログイン・登録・公開・購入・AIツール）。目印はサーバーが付ける:
    //   各ルートが直接付けるものと、backend/config/errorCodes.js の表が英語の文から付けるもの。
    //   文を足すときは11言語とも揃えること
    AUTH_REQUIRED: {
        en: "Please sign in to continue.",
        ja: "続けるには、ログインしてください。",
        zh: "请先登录后再继续。",
        "zh-TW": "請先登入後再繼續。",
        es: "Inicie sesión para continuar.",
        fr: "Veuillez vous connecter pour continuer.",
        de: "Bitte melden Sie sich an, um fortzufahren.",
        ko: "계속하려면 로그인해 주세요.",
        ar: "يرجى تسجيل الدخول للمتابعة.",
        pt: "Faça login para continuar.",
        it: "Accedi per continuare."
    },
    SESSION_EXPIRED: {
        en: "Your session has expired. Please sign in again.",
        ja: "ログインの有効期限が切れました。もう一度ログインしてください。",
        zh: "登录已过期，请重新登录。",
        "zh-TW": "登入已過期，請重新登入。",
        es: "Su sesión ha caducado. Inicie sesión de nuevo.",
        fr: "Votre session a expiré. Veuillez vous reconnecter.",
        de: "Ihre Sitzung ist abgelaufen. Bitte melden Sie sich erneut an.",
        ko: "로그인이 만료되었습니다. 다시 로그인해 주세요.",
        ar: "انتهت صلاحية جلستك. يرجى تسجيل الدخول مرة أخرى.",
        pt: "Sua sessão expirou. Faça login novamente.",
        it: "La sessione è scaduta. Accedi di nuovo."
    },
    ACCOUNT_INACTIVE: {
        en: "This account is no longer active.",
        ja: "このアカウントは、現在ご利用いただけません。",
        zh: "此账户目前无法使用。",
        "zh-TW": "此帳戶目前無法使用。",
        es: "Esta cuenta ya no está activa.",
        fr: "Ce compte n’est plus actif.",
        de: "Dieses Konto ist nicht mehr aktiv.",
        ko: "이 계정은 현재 사용할 수 없습니다.",
        ar: "هذا الحساب لم يعد نشطًا.",
        pt: "Esta conta não está mais ativa.",
        it: "Questo account non è più attivo."
    },
    FORBIDDEN: {
        en: "You do not have permission to do this.",
        ja: "この操作を行う権限がありません。",
        zh: "您没有执行此操作的权限。",
        "zh-TW": "您沒有執行此操作的權限。",
        es: "No tiene permiso para realizar esta acción.",
        fr: "Vous n’avez pas l’autorisation d’effectuer cette action.",
        de: "Sie haben keine Berechtigung für diese Aktion.",
        ko: "이 작업을 수행할 권한이 없습니다.",
        ar: "ليس لديك إذن للقيام بهذا الإجراء.",
        pt: "Você não tem permissão para fazer isso.",
        it: "Non hai l’autorizzazione per eseguire questa operazione."
    },
    INVALID_CREDENTIALS: {
        en: "The email address or password is incorrect.",
        ja: "メールアドレスまたはパスワードが正しくありません。",
        zh: "邮箱地址或密码不正确。",
        "zh-TW": "電子郵件地址或密碼不正確。",
        es: "El correo electrónico o la contraseña no son correctos.",
        fr: "L’adresse e-mail ou le mot de passe est incorrect.",
        de: "Die E-Mail-Adresse oder das Passwort ist nicht korrekt.",
        ko: "이메일 주소 또는 비밀번호가 올바르지 않습니다.",
        ar: "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
        pt: "O e-mail ou a senha está incorreto.",
        it: "L’indirizzo e-mail o la password non sono corretti."
    },
    EMAIL_TAKEN: {
        en: "An account with this email address already exists. Please sign in instead.",
        ja: "このメールアドレスは、すでに登録されています。ログインしてください。",
        zh: "该邮箱地址已注册，请直接登录。",
        "zh-TW": "此電子郵件地址已註冊，請直接登入。",
        es: "Ya existe una cuenta con este correo electrónico. Inicie sesión.",
        fr: "Un compte existe déjà avec cette adresse e-mail. Veuillez vous connecter.",
        de: "Mit dieser E-Mail-Adresse besteht bereits ein Konto. Bitte melden Sie sich an.",
        ko: "이 이메일 주소는 이미 가입되어 있습니다. 로그인해 주세요.",
        ar: "يوجد حساب بهذا البريد الإلكتروني بالفعل. يرجى تسجيل الدخول.",
        pt: "Já existe uma conta com este e-mail. Faça login.",
        it: "Esiste già un account con questo indirizzo e-mail. Accedi."
    },
    PASSWORD_TOO_WEAK: {
        en: "Password must be at least 8 characters and include an uppercase letter, a lowercase letter and a number.",
        ja: "パスワードは8文字以上で、大文字・小文字・数字をそれぞれ1つ以上入れてください。",
        zh: "密码至少需要8个字符，并包含大写字母、小写字母和数字各至少一个。",
        "zh-TW": "密碼至少需要8個字元，並包含大寫字母、小寫字母和數字各至少一個。",
        es: "La contraseña debe tener al menos 8 caracteres e incluir una mayúscula, una minúscula y un número.",
        fr: "Le mot de passe doit comporter au moins 8 caractères, dont une majuscule, une minuscule et un chiffre.",
        de: "Das Passwort muss mindestens 8 Zeichen lang sein und einen Großbuchstaben, einen Kleinbuchstaben und eine Zahl enthalten.",
        ko: "비밀번호는 8자 이상이어야 하며 대문자, 소문자, 숫자를 각각 하나 이상 포함해야 합니다.",
        ar: "يجب أن تتكون كلمة المرور من 8 أحرف على الأقل وأن تتضمن حرفًا كبيرًا وحرفًا صغيرًا ورقمًا.",
        pt: "A senha deve ter pelo menos 8 caracteres e incluir uma letra maiúscula, uma minúscula e um número.",
        it: "La password deve contenere almeno 8 caratteri, con una lettera maiuscola, una minuscola e un numero."
    },
    INVALID_LINK: {
        en: "This link is invalid or has expired. Please request a new one.",
        ja: "このリンクは無効か、有効期限が切れています。もう一度お申し込みください。",
        zh: "此链接无效或已过期，请重新申请。",
        "zh-TW": "此連結無效或已過期，請重新申請。",
        es: "Este enlace no es válido o ha caducado. Solicite uno nuevo.",
        fr: "Ce lien est invalide ou a expiré. Veuillez en demander un nouveau.",
        de: "Dieser Link ist ungültig oder abgelaufen. Bitte fordern Sie einen neuen an.",
        ko: "이 링크는 유효하지 않거나 만료되었습니다. 다시 요청해 주세요.",
        ar: "هذا الرابط غير صالح أو انتهت صلاحيته. يرجى طلب رابط جديد.",
        pt: "Este link é inválido ou expirou. Solicite um novo.",
        it: "Questo link non è valido o è scaduto. Richiedine uno nuovo."
    },
    WRONG_CURRENT_PASSWORD: {
        en: "The current password is incorrect.",
        ja: "現在のパスワードが正しくありません。",
        zh: "当前密码不正确。",
        "zh-TW": "目前的密碼不正確。",
        es: "La contraseña actual no es correcta.",
        fr: "Le mot de passe actuel est incorrect.",
        de: "Das aktuelle Passwort ist nicht korrekt.",
        ko: "현재 비밀번호가 올바르지 않습니다.",
        ar: "كلمة المرور الحالية غير صحيحة.",
        pt: "A senha atual está incorreta.",
        it: "La password attuale non è corretta."
    },
    USER_NOT_FOUND: {
        en: "This user could not be found.",
        ja: "この利用者が見つかりません。",
        zh: "找不到该用户。",
        "zh-TW": "找不到該使用者。",
        es: "No se encontró a este usuario.",
        fr: "Cet utilisateur est introuvable.",
        de: "Dieser Nutzer wurde nicht gefunden.",
        ko: "해당 사용자를 찾을 수 없습니다.",
        ar: "تعذر العثور على هذا المستخدم.",
        pt: "Este usuário não foi encontrado.",
        it: "Impossibile trovare questo utente."
    },
    RATE_LIMITED: {
        en: "Too many attempts. Please wait a while and try again.",
        ja: "操作の回数が多すぎます。しばらく待ってから、もう一度お試しください。",
        zh: "操作过于频繁，请稍后再试。",
        "zh-TW": "操作過於頻繁，請稍後再試。",
        es: "Demasiados intentos. Espere un momento y vuelva a intentarlo.",
        fr: "Trop de tentatives. Veuillez patienter un moment avant de réessayer.",
        de: "Zu viele Versuche. Bitte warten Sie einen Moment und versuchen Sie es erneut.",
        ko: "시도 횟수가 너무 많습니다. 잠시 후 다시 시도해 주세요.",
        ar: "محاولات كثيرة جدًا. يرجى الانتظار قليلًا ثم المحاولة مرة أخرى.",
        pt: "Muitas tentativas. Aguarde um pouco e tente novamente.",
        it: "Troppi tentativi. Attendi qualche minuto e riprova."
    },
    SERVER_ERROR: {
        en: "Something went wrong on our side. Please try again in a little while.",
        ja: "サーバー側で問題が起きました。しばらくしてから、もう一度お試しください。",
        zh: "服务器出现问题，请稍后再试。",
        "zh-TW": "伺服器發生問題，請稍後再試。",
        es: "Se produjo un problema en nuestro servidor. Vuelva a intentarlo en unos minutos.",
        fr: "Un problème est survenu de notre côté. Veuillez réessayer dans quelques instants.",
        de: "Auf unserer Seite ist ein Fehler aufgetreten. Bitte versuchen Sie es in Kürze erneut.",
        ko: "서버에 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.",
        ar: "حدثت مشكلة من جهتنا. يرجى المحاولة مرة أخرى بعد قليل.",
        pt: "Ocorreu um problema do nosso lado. Tente novamente em instantes.",
        it: "Si è verificato un problema dal nostro lato. Riprova tra poco."
    },
    WORK_NOT_FOUND: {
        en: "This work could not be found. It may have been removed.",
        ja: "この作品が見つかりません。削除された可能性があります。",
        zh: "找不到该作品，可能已被删除。",
        "zh-TW": "找不到該作品，可能已被刪除。",
        es: "No se encontró esta obra. Es posible que se haya eliminado.",
        fr: "Cette œuvre est introuvable. Elle a peut-être été supprimée.",
        de: "Dieses Werk wurde nicht gefunden. Möglicherweise wurde es entfernt.",
        ko: "이 작품을 찾을 수 없습니다. 삭제되었을 수 있습니다.",
        ar: "تعذر العثور على هذا العمل. ربما تمت إزالته.",
        pt: "Esta obra não foi encontrada. Ela pode ter sido removida.",
        it: "Impossibile trovare quest’opera. Potrebbe essere stata rimossa."
    },
    NOT_YOUR_WORK: {
        en: "Only the author of this work can do this.",
        ja: "この操作は、作品の著者だけが行えます。",
        zh: "只有该作品的作者才能执行此操作。",
        "zh-TW": "只有該作品的作者才能執行此操作。",
        es: "Solo el autor de esta obra puede hacer esto.",
        fr: "Seul l’auteur de cette œuvre peut effectuer cette action.",
        de: "Nur der Autor dieses Werks kann dies tun.",
        ko: "이 작업은 작품의 저자만 할 수 있습니다.",
        ar: "لا يمكن إلا لمؤلف هذا العمل القيام بذلك.",
        pt: "Somente o autor desta obra pode fazer isso.",
        it: "Solo l’autore di quest’opera può eseguire questa operazione."
    },
    PURCHASE_REQUIRED: {
        en: "You need to buy this work to read it.",
        ja: "この作品を読むには、購入が必要です。",
        zh: "阅读此作品需要先购买。",
        "zh-TW": "閱讀此作品需要先購買。",
        es: "Debe comprar esta obra para leerla.",
        fr: "Vous devez acheter cette œuvre pour la lire.",
        de: "Sie müssen dieses Werk kaufen, um es zu lesen.",
        ko: "이 작품을 읽으려면 구매가 필요합니다.",
        ar: "يجب شراء هذا العمل لقراءته.",
        pt: "É preciso comprar esta obra para lê-la.",
        it: "Devi acquistare quest’opera per leggerla."
    },
    HAS_COLLABORATORS: {
        en: "This work has a translator or editor, so it cannot be deleted right away. Please contact us through the contact form.",
        ja: "この作品には翻訳者または編集者が参加しているため、すぐには削除できません。お問い合わせフォームからご連絡ください。",
        zh: "此作品有译者或编辑参与，无法立即删除。请通过联系表单与我们联系。",
        "zh-TW": "此作品有譯者或編輯參與，無法立即刪除。請透過聯絡表單與我們聯絡。",
        es: "Esta obra tiene un traductor o un editor, por lo que no se puede eliminar de inmediato. Contáctenos mediante el formulario de contacto.",
        fr: "Cette œuvre a un traducteur ou un éditeur et ne peut donc pas être supprimée immédiatement. Veuillez nous contacter via le formulaire de contact.",
        de: "An diesem Werk ist ein Übersetzer oder Lektor beteiligt, daher kann es nicht sofort gelöscht werden. Bitte wenden Sie sich über das Kontaktformular an uns.",
        ko: "이 작품에는 번역가 또는 편집자가 참여하고 있어 바로 삭제할 수 없습니다. 문의 양식으로 연락해 주세요.",
        ar: "يشارك في هذا العمل مترجم أو محرر، لذلك لا يمكن حذفه فورًا. يرجى التواصل معنا عبر نموذج الاتصال.",
        pt: "Esta obra tem um tradutor ou editor e, por isso, não pode ser excluída imediatamente. Entre em contato pelo formulário de contato.",
        it: "Quest’opera ha un traduttore o un editor, quindi non può essere eliminata subito. Contattaci tramite il modulo di contatto."
    },
    NO_FILE: {
        en: "No file was selected.",
        ja: "ファイルが選ばれていません。",
        zh: "未选择文件。",
        "zh-TW": "未選擇檔案。",
        es: "No se seleccionó ningún archivo.",
        fr: "Aucun fichier n’a été sélectionné.",
        de: "Es wurde keine Datei ausgewählt.",
        ko: "파일이 선택되지 않았습니다.",
        ar: "لم يتم اختيار أي ملف.",
        pt: "Nenhum arquivo foi selecionado.",
        it: "Nessun file selezionato."
    },
    TOO_LARGE: {
        en: "The file is too large.",
        ja: "ファイルが大きすぎます。",
        zh: "文件过大。",
        "zh-TW": "檔案過大。",
        es: "El archivo es demasiado grande.",
        fr: "Le fichier est trop volumineux.",
        de: "Die Datei ist zu groß.",
        ko: "파일이 너무 큽니다.",
        ar: "الملف كبير جدًا.",
        pt: "O arquivo é grande demais.",
        it: "Il file è troppo grande."
    },
    BAD_TYPE: {
        en: "This file type is not supported. Please use a JPG, PNG or WebP image.",
        ja: "この種類のファイルは使えません。JPG・PNG・WebPの画像をお使いください。",
        zh: "不支持此文件类型，请使用JPG、PNG或WebP图片。",
        "zh-TW": "不支援此檔案類型，請使用JPG、PNG或WebP圖片。",
        es: "Este tipo de archivo no es compatible. Use una imagen JPG, PNG o WebP.",
        fr: "Ce type de fichier n’est pas pris en charge. Utilisez une image JPG, PNG ou WebP.",
        de: "Dieser Dateityp wird nicht unterstützt. Bitte verwenden Sie ein JPG-, PNG- oder WebP-Bild.",
        ko: "지원하지 않는 파일 형식입니다. JPG, PNG 또는 WebP 이미지를 사용해 주세요.",
        ar: "نوع الملف هذا غير مدعوم. يرجى استخدام صورة بصيغة JPG أو PNG أو WebP.",
        pt: "Este tipo de arquivo não é compatível. Use uma imagem JPG, PNG ou WebP.",
        it: "Questo tipo di file non è supportato. Usa un’immagine JPG, PNG o WebP."
    },
    ORDER_NOT_FOUND: {
        en: "This order could not be found.",
        ja: "この注文が見つかりません。",
        zh: "找不到该订单。",
        "zh-TW": "找不到該訂單。",
        es: "No se encontró este pedido.",
        fr: "Cette commande est introuvable.",
        de: "Diese Bestellung wurde nicht gefunden.",
        ko: "해당 주문을 찾을 수 없습니다.",
        ar: "تعذر العثور على هذا الطلب.",
        pt: "Este pedido não foi encontrado.",
        it: "Impossibile trovare questo ordine."
    },
    NOT_PAID: {
        en: "Payment for this order has not been completed.",
        ja: "この注文のお支払いが、まだ完了していません。",
        zh: "此订单尚未完成付款。",
        "zh-TW": "此訂單尚未完成付款。",
        es: "El pago de este pedido no se ha completado.",
        fr: "Le paiement de cette commande n’a pas été finalisé.",
        de: "Die Zahlung für diese Bestellung wurde noch nicht abgeschlossen.",
        ko: "이 주문의 결제가 아직 완료되지 않았습니다.",
        ar: "لم يكتمل الدفع لهذا الطلب.",
        pt: "O pagamento deste pedido não foi concluído.",
        it: "Il pagamento di questo ordine non è stato completato."
    },
    TEXT_REQUIRED: {
        en: "Please enter some text.",
        ja: "文章を入力してください。",
        zh: "请输入文本。",
        "zh-TW": "請輸入文字。",
        es: "Introduzca un texto.",
        fr: "Veuillez saisir un texte.",
        de: "Bitte geben Sie einen Text ein.",
        ko: "텍스트를 입력해 주세요.",
        ar: "يرجى إدخال نص.",
        pt: "Digite um texto.",
        it: "Inserisci un testo."
    },
    SAMPLE_LIMIT: {
        en: "You have reached today’s limit for free comparisons. Please try again tomorrow.",
        ja: "本日の無料の比較は上限に達しました。明日もう一度お試しください。",
        zh: "今日的免费比较次数已达上限，请明天再试。",
        "zh-TW": "今日的免費比較次數已達上限，請明天再試。",
        es: "Ha alcanzado el límite diario de comparaciones gratuitas. Vuelva a intentarlo mañana.",
        fr: "Vous avez atteint la limite quotidienne de comparaisons gratuites. Veuillez réessayer demain.",
        de: "Sie haben das Tageslimit für kostenlose Vergleiche erreicht. Bitte versuchen Sie es morgen erneut.",
        ko: "오늘의 무료 비교 횟수 한도에 도달했습니다. 내일 다시 시도해 주세요.",
        ar: "لقد بلغت الحد اليومي للمقارنات المجانية. يرجى المحاولة مرة أخرى غدًا.",
        pt: "Você atingiu o limite diário de comparações gratuitas. Tente novamente amanhã.",
        it: "Hai raggiunto il limite giornaliero di confronti gratuiti. Riprova domani."
    },
    // 連載と予約公開（backend/services/seriesService.js・routes/series.js）
    SCHEDULE_PAST: {
        en: "The publish date and time must be in the future.",
        ja: "公開日時は、いまより後の日時にしてください。",
        zh: "发布时间必须晚于现在。",
        "zh-TW": "發布時間必須晚於現在。",
        es: "La fecha y hora de publicación deben ser futuras.",
        fr: "La date et l’heure de publication doivent être à venir.",
        de: "Der Veröffentlichungszeitpunkt muss in der Zukunft liegen.",
        ko: "공개 일시는 지금보다 나중이어야 합니다.",
        ar: "يجب أن يكون تاريخ ووقت النشر في المستقبل.",
        pt: "A data e a hora de publicação devem estar no futuro.",
        it: "La data e l’ora di pubblicazione devono essere future."
    },
    SCHEDULE_TOO_FAR: {
        en: "You can schedule up to one year ahead.",
        ja: "予約できるのは1年先までです。",
        zh: "最多可预约到一年以后。",
        "zh-TW": "最多可預約到一年以後。",
        es: "Puedes programar con un año de antelación como máximo.",
        fr: "Vous pouvez programmer jusqu’à un an à l’avance.",
        de: "Sie können höchstens ein Jahr im Voraus planen.",
        ko: "예약은 1년 뒤까지만 가능합니다.",
        ar: "يمكنك الجدولة حتى سنة واحدة مقدمًا.",
        pt: "É possível agendar com até um ano de antecedência.",
        it: "Puoi programmare al massimo con un anno di anticipo."
    },
    SCHEDULE_INVALID: {
        en: "The publish date and time could not be read. Please choose it again.",
        ja: "公開日時を読み取れませんでした。もう一度選んでください。",
        zh: "无法读取发布时间。请重新选择。",
        "zh-TW": "無法讀取發布時間。請重新選擇。",
        es: "No se pudo leer la fecha de publicación. Elígela de nuevo.",
        fr: "La date de publication n’a pas pu être lue. Veuillez la choisir à nouveau.",
        de: "Der Veröffentlichungszeitpunkt konnte nicht gelesen werden. Bitte wählen Sie ihn erneut.",
        ko: "공개 일시를 읽지 못했습니다. 다시 선택해 주세요.",
        ar: "تعذّرت قراءة تاريخ النشر. يرجى اختياره من جديد.",
        pt: "Não foi possível ler a data de publicação. Escolha novamente.",
        it: "Impossibile leggere la data di pubblicazione. Sceglila di nuovo."
    },
    SERIES_NOT_FOUND: {
        en: "This series could not be found.",
        ja: "この連載は見つかりませんでした。",
        zh: "找不到这部连载。",
        "zh-TW": "找不到這部連載。",
        es: "No se encontró esta serie.",
        fr: "Cette série est introuvable.",
        de: "Diese Serie wurde nicht gefunden.",
        ko: "이 연재를 찾을 수 없습니다.",
        ar: "تعذّر العثور على هذه السلسلة.",
        pt: "Esta série não foi encontrada.",
        it: "Serie non trovata."
    },
    SERIES_TITLE_REQUIRED: {
        en: "Please enter a title for the series.",
        ja: "連載の題名を入力してください。",
        zh: "请输入连载标题。",
        "zh-TW": "請輸入連載標題。",
        es: "Escribe un título para la serie.",
        fr: "Veuillez saisir un titre pour la série.",
        de: "Bitte geben Sie einen Titel für die Serie ein.",
        ko: "연재 제목을 입력해 주세요.",
        ar: "يرجى إدخال عنوان للسلسلة.",
        pt: "Digite um título para a série.",
        it: "Inserisci un titolo per la serie."
    },
    SERIES_LIMIT: {
        en: "You have reached the maximum of {limit} series.",
        ja: "連載は{limit}件まで作れます。上限に達しています。",
        zh: "连载最多可创建{limit}部，已达上限。",
        "zh-TW": "連載最多可建立{limit}部，已達上限。",
        es: "Has alcanzado el máximo de {limit} series.",
        fr: "Vous avez atteint le maximum de {limit} séries.",
        de: "Sie haben die Höchstzahl von {limit} Serien erreicht.",
        ko: "연재는 {limit}개까지 만들 수 있습니다. 상한에 도달했습니다.",
        ar: "لقد بلغت الحد الأقصى وهو {limit} سلسلة.",
        pt: "Você atingiu o máximo de {limit} séries.",
        it: "Hai raggiunto il massimo di {limit} serie."
    }
};
function apiErrorText(data) {
    if (!data) return '';
    var t = data.code && API_ERROR_TEXT[data.code];
    if (!t) return data.error || '';
    var lang = (typeof getCurrentLanguage === 'function') ? getCurrentLanguage() : 'en';
    var text = t[lang] || (lang === 'zh-TW' && t.zh) || t.en;
    // 文の中の {max} {days} {date} を、サーバーの応答の値に置き換える
    return text.replace(/\{(\w+)\}/g, function (m, key) {
        var k = key === 'date' ? 'nextDate' : key;
        return (data[k] !== undefined && data[k] !== null) ? String(data[k]) : m;
    });
}

// サーバーの応答（JSON）を読むところで、目印の付いたエラーの文をいまの言語に差し替える。
// 各ページは alert(data.error) のように英語の文をそのまま出しているので、ここ1か所で直す
// （ページごとに直すと約60ページ・200か所になる）。目印が無い応答・成功の応答には触らない。
// 元の英語の文は data.errorOriginal に残す
(function () {
    if (typeof Response === 'undefined' || Response.prototype.__apiErrorTextPatched) return;
    var originalJson = Response.prototype.json;
    Response.prototype.json = function () {
        var resp = this;
        return originalJson.call(this).then(function (data) {
            try {
                if (!resp.ok && data && typeof data === 'object' && typeof data.code === 'string'
                    && API_ERROR_TEXT[data.code] && typeof data.error === 'string') {
                    var text = apiErrorText(data);
                    if (text) {
                        data.errorOriginal = data.error;
                        data.error = text;
                        // 「data.message || data.error」と出すページがある（Googleでログイン）
                        if (typeof data.message === 'string') data.message = text;
                    }
                }
            } catch (e) { /* 差し替えられないだけ。応答はそのまま返す */ }
            return data;
        });
    };
    Response.prototype.__apiErrorTextPatched = true;
})();

function getL(obj) {
    if (!obj) return '';
    var lang = getCurrentLanguage();
    if (obj[lang]) return obj[lang];
    // 各ページに直接書かれた文言（uiText）には 'zh-TW' の項が無いものが多い。
    // 英語に落ちる前に簡体字を試す。字体は違っても中国語の読者には通じる
    if (lang === 'zh-TW' && obj.zh) return obj.zh;
    return obj.en || '';
}

// ========== Work price formatting (multi-currency) ==========

function formatWorkPrice(price, currency) {
    var symbols = { USD: '$', JPY: '¥', EUR: '€', GBP: '£', KRW: '₩', CNY: '¥', BRL: 'R$', SAR: '﷼' };
    var zeroDecimal = ['JPY', 'KRW'];
    var cur = (currency || 'USD').toUpperCase();
    var symbol = symbols[cur] || (cur + ' ');
    var n = Number(price) || 0;
    return symbol + (zeroDecimal.indexOf(cur) >= 0 ? Math.round(n).toLocaleString() : n.toFixed(2));
}

// ========== AI disclosure badge (multi-language, shared) ==========
// 本文と表紙のAI利用をそれぞれ表示（例: 本文: 部分的AI / 表紙: AI生成）

// ===== AI利用の開示バッジ =====
// 1本の帯に「本文: AI生成 / 表紙: 部分的AI」と書くと横に長く、表紙の絵を隠す。
// 用途ごとに色を分けた小さな札にすれば、細くしても何のことか見て分かる。
// 色だけに意味を持たせず、札に必ず語（本文/表紙/翻訳）を入れる
// （色が見分けにくい人にも伝わるようにするため）。
var AI_BADGE_COLORS = {
    text: '#C0392B',        // 本文 — 赤
    cover: '#2C5F8A',       // 表紙 — 青
    translation: '#8A6D00'  // 翻訳 — 黄（白文字が読める濃さにしてある）
};

var AI_BADGE_AREAS = {
    text: { en: 'Text', ja: '本文', zh: '正文', es: 'Texto', fr: 'Texte', de: 'Text', ko: '본문', ar: 'النص', pt: 'Texto', it: 'Testo' },
    cover: { en: 'Cover', ja: '表紙', zh: '封面', es: 'Portada', fr: 'Couverture', de: 'Cover', ko: '표지', ar: 'الغلاف', pt: 'Capa', it: 'Copertina' },
    translation: { en: 'Translation', ja: '翻訳', zh: '翻译', es: 'Traducción', fr: 'Traduction', de: 'Übersetzung', ko: '번역', ar: 'الترجمة', pt: 'Tradução', it: 'Traduzione' }
};

var AI_BADGE_LEVELS = {
    full: {
        short: { en: 'AI', ja: 'AI', zh: 'AI', es: 'IA', fr: 'IA', de: 'KI', ko: 'AI', ar: 'ذكاء', pt: 'IA', it: 'IA' },
        long: { en: 'AI-generated', ja: 'AI生成', zh: 'AI生成', es: 'generado por IA', fr: 'généré par IA', de: 'KI-generiert', ko: 'AI 생성', ar: 'مولد بالذكاء الاصطناعي', pt: 'gerado por IA', it: 'generato da IA' }
    },
    // AI校正＝自分で書き、AIで誤字や表現を直した（本文だけにある区分）
    proof: {
        short: { en: 'AI-proofread', ja: 'AI校正', zh: 'AI校对', 'zh-TW': 'AI校對', es: 'corr. IA', fr: 'corr. IA', de: 'KI-Korrektur', ko: 'AI 교정', ar: 'تدقيق آلي', pt: 'rev. IA', it: 'corr. IA' },
        long: { en: 'AI-proofread', ja: 'AI校正', zh: 'AI校对', 'zh-TW': 'AI校對', es: 'corregido con IA', fr: 'corrigé par IA', de: 'KI-Korrektorat', ko: 'AI 교정', ar: 'مدقَّق بالذكاء الاصطناعي', pt: 'revisado por IA', it: 'corretto con IA' }
    },
    part: {
        short: { en: 'part-AI', ja: '一部AI', zh: '部分AI', es: 'IA parcial', fr: 'IA partielle', de: 'teils KI', ko: '일부 AI', ar: 'جزئي', pt: 'IA parcial', it: 'IA parziale' },
        long: { en: 'partly AI', ja: '部分的AI', zh: '部分AI', es: 'parcialmente IA', fr: 'partiellement IA', de: 'teilweise KI', ko: '부분적 AI', ar: 'ذكاء اصطناعي جزئي', pt: 'parcialmente IA', it: 'parzialmente IA' }
    }
};

/** 用途ごとの札を作る。AIを使っていない用途は札を出さない */
function getAiBadges(textUsage, coverUsage, translationUsage) {
    var level = function (u) {
        if (u === 'generated' || u === 'full_ai') return 'full';
        if (u === 'assisted') return 'part';
        if (u === 'proofread') return 'proof';
        return null;   // 'none' / 'na' / 未設定 は表示しない
    };
    var badges = [];
    [['text', textUsage], ['cover', coverUsage], ['translation', translationUsage]].forEach(function (pair) {
        var key = pair[0];
        var lv = level(pair[1]);
        if (!lv) return;
        var area = getL(AI_BADGE_AREAS[key]);
        badges.push({
            key: key,
            color: AI_BADGE_COLORS[key],
            short: area + ' ' + getL(AI_BADGE_LEVELS[lv].short),
            full: area + ': ' + getL(AI_BADGE_LEVELS[lv].long)
        });
    });
    return badges;
}

function _escAttr(s) {
    return String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/**
 * 表紙の下に重ねる開示バッジのHTML。該当が無ければ空文字。
 * 呼び出し側の表紙要素は position:relative であること。
 */
function aiBadgesHtml(textUsage, coverUsage, translationUsage) {
    var badges = getAiBadges(textUsage, coverUsage, translationUsage);
    if (!badges.length) return '';
    var chips = badges.map(function (b) {
        return '<span title="' + _escAttr(b.full) + '" style="padding:1px 6px; border-radius:4px;'
            + ' font-size:0.65rem; font-weight:700; line-height:1.6; white-space:nowrap;'
            + ' background:' + b.color + '; color:#fff; box-shadow:0 1px 2px rgba(0,0,0,0.3);">'
            + _escAttr(b.short) + '</span>';
    }).join('');
    return '<div style="position:absolute; bottom:6px; left:4px; right:4px; display:flex;'
        + ' gap:3px; justify-content:center; flex-wrap:wrap; pointer-events:none;">' + chips + '</div>';
}

window.getAiBadges = getAiBadges;
window.aiBadgesHtml = aiBadgesHtml;

function getAiBadgeLabel(textUsage, coverUsage) {
    var levelLabel = function(u) {
        if (u === 'generated' || u === 'full_ai') {
            return getL({ en: 'AI-generated', ja: 'AI生成', zh: 'AI生成', es: 'generado por IA', fr: 'généré par IA', de: 'KI-generiert', ko: 'AI 생성', ar: 'مولد بالذكاء الاصطناعي', pt: 'gerado por IA', it: 'generato da IA' });
        }
        if (u === 'proofread') return getL(AI_BADGE_LEVELS.proof.long);
        if (u === 'assisted') {
            return getL({ en: 'partly AI', ja: '部分的AI', zh: '部分AI', es: 'parcialmente IA', fr: 'partiellement IA', de: 'teilweise KI', ko: '부분적 AI', ar: 'ذكاء اصطناعي جزئي', pt: 'parcialmente IA', it: 'parzialmente IA' });
        }
        return null;
    };
    var t = levelLabel(textUsage);
    var c = (coverUsage === 'na') ? null : levelLabel(coverUsage);
    var parts = [];
    if (t) {
        parts.push(getL({ en: 'Text', ja: '本文', zh: '正文', es: 'Texto', fr: 'Texte', de: 'Text', ko: '본문', ar: 'النص', pt: 'Texto', it: 'Testo' }) + ': ' + t);
    }
    if (c) {
        parts.push(getL({ en: 'Cover', ja: '表紙', zh: '封面', es: 'Portada', fr: 'Couverture', de: 'Cover', ko: '표지', ar: 'الغلاف', pt: 'Capa', it: 'Copertina' }) + ': ' + c);
    }
    return parts.length ? parts.join(' / ') : null;
}

// ========== Price formatting (multi-currency) ==========

// 通貨記号付きで価格を整形（JPY/KRWは小数なし）。作品価格の表示用。
// NOTE: 名前は formatWorkPrice にすること — ウィザード各ページ（ai-editor等）が
// ローカルに formatPrice を定義しており、navbar.js は後から読み込まれるため
// 同名のグローバル関数を定義するとページ側の関数を上書きして通貨表示が壊れる
function formatWorkPrice(price, currency) {
    var cur = (currency || 'USD').toUpperCase();
    var SYMBOLS = { USD: '$', JPY: '¥', EUR: '€', GBP: '£', KRW: '₩', CNY: '¥', BRL: 'R$', SAR: 'SAR ' };
    var ZERO_DECIMAL = ['JPY', 'KRW'];
    var n = parseFloat(price) || 0;
    var sym = SYMBOLS[cur] || (cur + ' ');
    return sym + (ZERO_DECIMAL.indexOf(cur) !== -1 ? Math.round(n).toLocaleString() : n.toFixed(2));
}

// ========== 読者の通貨での目安表示 ==========
// 作品は1つの通貨でしか値段を持てない（$3.00 の英語版など）。
// 別の通貨圏の読者には「自分だといくら払うのか」が分からないので、
// 「$3.00（約 £2.30）」と目安を添える。請求はあくまで $3.00 のまま。
//
// 訪問者の国はサーバー（Cloudflareのヘッダー）しか知らないので /api/geo に聞く。
// レートもサーバーから受け取る（画面側に3つ目の為替表を作らないため）

var _geoData = null;
var _geoPromise = null;

function loadViewerGeo() {
    if (_geoPromise) return _geoPromise;
    // 同じ人に何度も聞かない。国が変わるのは移動したときだけなのでタブの間だけ覚える
    try {
        var cached = sessionStorage.getItem('viewerGeo');
        if (cached) { _geoData = JSON.parse(cached); _geoPromise = Promise.resolve(_geoData); return _geoPromise; }
    } catch (e) { /* プライベートモード等。聞き直すだけなので問題ない */ }

    _geoPromise = fetch((window.API_ORIGIN || '') + '/api/geo')
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
            _geoData = d;
            try { sessionStorage.setItem('viewerGeo', JSON.stringify(d)); } catch (e) {}
            return d;
        })
        .catch(function () {
            // 一度の失敗を覚えたままにしない。覚えてしまうと、読み込み中の一瞬の失敗で
            // そのページを開いている間ずっと目安が出なくなる（値段そのものは出ている）
            _geoPromise = null;
            return null;
        });
    return _geoPromise;
}

/**
 * 作品の値段を読者の通貨に換算した目安。
 * 同じ通貨のとき・国が分からないとき・レートが無いときは空文字（何も足さない）
 */
function approxWorkPrice(price, currency) {
    var g = _geoData;
    var n = parseFloat(price) || 0;
    if (!g || !g.currency || !g.rates || n <= 0) return '';
    var from = String(currency || 'USD').toUpperCase();
    var to = String(g.currency).toUpperCase();
    if (from === to) return '';                       // 同じ通貨なら目安は要らない
    var f = g.rates[from], t = g.rates[to];
    if (!f || !t || !f.rate) return '';
    var converted = n / f.rate * t.rate;              // レートは円建てなので、円を経由して換算する
    var digits = t.decimals === 0 ? 0 : 2;
    var shown = digits === 0 ? Math.round(converted).toLocaleString() : converted.toFixed(2);
    return (t.symbol || (to + ' ')) + shown;
}

var _approxText = {
    about: { en: 'about', ja: '約', zh: '约', 'zh-TW': '約', es: 'aprox.', fr: 'env.', de: 'ca.',
             ko: '약', ar: 'نحو', pt: 'aprox.', it: 'circa' },
    note: { en: 'Estimate only. You will be charged {c}.', ja: '目安の金額です。実際のお支払いは {c} です。',
            zh: '仅为估算。实际扣款为 {c}。', 'zh-TW': '僅為估算。實際扣款為 {c}。',
            es: 'Solo es una estimación. El cobro se hace en {c}.',
            fr: 'Estimation seulement. Le paiement est effectué en {c}.',
            de: 'Nur eine Schätzung. Abgerechnet wird in {c}.',
            ko: '대략적인 금액입니다. 실제 결제는 {c}로 이루어집니다.',
            ar: 'مبلغ تقريبي. سيتم الخصم بعملة {c}.',
            pt: 'Apenas uma estimativa. A cobrança é feita em {c}.',
            it: 'Solo una stima. L\'addebito avviene in {c}.' }
};

/**
 * 画面上の目安表示を埋める。
 * ページ側は値段の隣に <span class="price-approx" data-price="3.00" data-currency="USD"></span>
 * を置いておくだけでよい（レートが来る前に描画されても、後からここが埋める）
 */
function fillApproxPrices(root) {
    var scope = root || document;
    loadViewerGeo().then(function () {
        var spans = scope.querySelectorAll('.price-approx[data-price]');
        Array.prototype.forEach.call(spans, function (el) {
            var cur = el.getAttribute('data-currency') || 'USD';
            var txt = approxWorkPrice(el.getAttribute('data-price'), cur);
            if (!txt) { el.textContent = ''; el.removeAttribute('title'); return; }
            el.textContent = '（' + getL(_approxText.about) + ' ' + txt + '）';
            el.title = getL(_approxText.note).replace('{c}', String(cur).toUpperCase());
        });
    });
}

// 言語を切り替えたら「約」の字も切り替える
document.addEventListener('languageChanged', function () { fillApproxPrices(); });

// ========== Path prefix auto-detection ==========

function detectPathPrefix() {
    var path = window.location.pathname.replace(/\\/g, '/').toLowerCase();
    // Subdirectories under pages/ need '../'
    if (/\/pages\/(support|admin|feedback|translators|editors|dev)\//.test(path)) {
        return '../';
    }
    // Direct children of pages/
    if (/\/pages\//.test(path)) {
        return '';
    }
    // Root level (index.html etc.)
    return 'pages/';
}

// ========== Active page auto-detection ==========

function _detectActivePage() {
    var path = window.location.pathname.replace(/\\/g, '/').toLowerCase();
    var file = path.split('/').pop().replace('.html', '') || 'index';

    // Map filenames to activePage keys
    var map = {
        'browse': 'browse',
        'library': 'library',
        'dashboard': 'dashboard',
        'my-works': 'my-works',
        'upload': 'upload',
        'manga-translator': 'manga-translator',
        'manga-editor': 'manga-editor',
        'novel-translator': 'novel-translator',
        'ai-editor': 'ai-editor',
        'translation-status': 'translation-status',
        'messages': 'messages',
        'faq': 'faq',
        'start-writing': 'start-writing',
        'troubleshoot': 'troubleshoot',
        'contact': 'contact',
        'tickets': 'tickets',
        'index': 'index'
    };

    // Check for subdirectory-based pages
    if (/\/translators\//.test(path)) return 'translators';
    if (/\/editors\//.test(path)) return 'editors';
    if (/\/support\//.test(path)) {
        return map[file] || 'support';
    }
    if (/\/admin\//.test(path)) return 'admin';
    if (/\/feedback\//.test(path)) return 'feedback';

    return map[file] || file;
}

// ========== Build language selector HTML ==========

function _buildLangOptions() {
    var html = '';
    for (var i = 0; i < _langOptions.length; i++) {
        html += '<option value="' + _langOptions[i].value + '">' + _langOptions[i].label + '</option>';
    }
    return html;
}

// ========== renderNavbar ==========

function renderNavbar(options) {
    options = options || {};
    var prefix = options.pathPrefix != null ? options.pathPrefix : detectPathPrefix();
    var activePage = options.activePage || _detectActivePage();

    // Determine the base prefix for links going to pages/ directory
    // prefix '' = we are in pages/, prefix '../' = we are in pages/sub/, prefix 'pages/' = we are at root
    var pagesPrefix = prefix; // links to sibling pages
    var indexLink = prefix === 'pages/' ? 'index.html' : (prefix + '../index.html');
    // For items in pages/ directory
    var p = function(file) { return prefix + file; };
    // For index.html link
    if (prefix === 'pages/') {
        // We are at root, pages are in pages/
        p = function(file) { return 'pages/' + file; };
        indexLink = 'index.html';
    } else if (prefix === '../') {
        // We are in pages/sub/, sibling pages need ../
        p = function(file) { return '../' + file; };
        indexLink = '../../index.html';
    } else {
        // We are in pages/, prefix is ''
        p = function(file) { return file; };
        indexLink = '../index.html';
    }

    var langOpts = _buildLangOptions();

    // Helper: active class
    function ac(page) {
        return activePage === page ? ' active' : '';
    }

    // Tools dropdown items that determine if Tools is active
    var toolsPages = ['upload', 'manga-translator', 'manga-editor', 'novel-translator', 'ai-editor', 'translation-status', 'translators', 'editors'];
    var toolsActive = toolsPages.indexOf(activePage) !== -1;

    // Support dropdown items
    var supportPages = ['help', 'start-writing', 'faq', 'troubleshoot', 'support', 'contact', 'tickets'];
    var supportActive = supportPages.indexOf(activePage) !== -1;

    var html = '';

    // Overlay
    html += '<div class="navbar-overlay d-xl-none" id="navbarOverlay"></div>';

    // Nav start
    html += '<nav class="navbar navbar-expand-xl navbar-custom sticky-top">';
    html += '<div class="container">';

    // Brand
    html += '<a class="navbar-brand" href="' + indexLink + '">';
    html += '<i class="fas fa-book-open"></i> AuctLect';
    html += '</a>';

    // Mobile language selector
    html += '<div class="navbar-lang-selector d-xl-none">';
    html += '<select class="language-selector" id="languageSelectorMobile">';
    html += langOpts;
    html += '</select>';
    html += '</div>';

    // User dropdown (auth-only)
    html += '<div class="user-dropdown auth-only" id="userDropdown">';
    html += '<button type="button" class="user-dropdown-toggle" id="userDropdownBtn" onclick="toggleUserDropdown(event)">';
    html += '<span class="nav-avatar" id="navAvatar"><i class="fas fa-user-circle"></i></span>';
    html += '<span class="user-name d-none d-xl-inline" id="userName">User</span>';
    html += '<i class="fas fa-chevron-down user-chevron d-none d-xl-inline"></i>';
    html += '</button>';
    html += '<div class="user-menu" id="userMenu">';
    html += '<div class="user-menu-header">';
    html += '<div class="user-avatar" id="navAvatarLarge"><i class="fas fa-user-circle"></i></div>';
    html += '<div class="user-info">';
    html += '<div class="user-display-name" id="userDisplayName">User</div>';
    html += '<div class="user-email" id="userEmail">user@example.com</div>';
    html += '</div></div>';
    html += '<div class="user-menu-divider"></div>';
    html += '<a href="' + p('dashboard.html') + '" class="user-menu-item">';
    html += '<i class="fas fa-th-large"></i> <span id="menuDashboard">Dashboard</span></a>';
    html += '<a href="' + p('profile.html') + '" class="user-menu-item">';
    html += '<i class="fas fa-user-circle"></i> <span id="menuProfile">Profile</span></a>';
    html += '<a href="' + p('account-settings.html') + '" class="user-menu-item">';
    html += '<i class="fas fa-cog"></i> <span id="menuAccountSettings">Account Settings</span></a>';
    // 翻訳者・編集者としての活動開始（誰でも登録できる。ディレクトリに公開プロフィールが載る）
    html += '<div class="user-menu-divider"></div>';
    html += '<a href="' + p('translators/register.html') + '" class="user-menu-item">';
    html += '<i class="fas fa-language"></i> <span id="menuRegisterTranslator">Register as Translator</span></a>';
    html += '<a href="' + p('editors/register.html') + '" class="user-menu-item">';
    html += '<i class="fas fa-pen-nib"></i> <span id="menuRegisterEditor">Register as Editor</span></a>';
    html += '<div class="user-menu-divider"></div>';
    html += '<button class="user-menu-item logout-btn" onclick="handleLogout()">';
    html += '<i class="fas fa-sign-out-alt"></i> <span id="menuLogout">Log Out</span></button>';
    html += '</div></div>';

    // Mobile: 常時表示のメッセージアイコン（ハンバーガーを開かなくても未読が分かる）
    html += '<a class="msg-icon-mobile position-relative" href="' + p('messages.html') + '" id="navMsgIconMobile" style="padding: 0.35rem 0.55rem; margin-right: 0.25rem; color: var(--color-text, #2D2A26); text-decoration: none;">';
    html += '<i class="fas fa-envelope" style="font-size: 1.25rem;"></i>';
    html += '<span class="msg-badge" id="msgBadgeMobileTop" style="display:none;"></span>';
    html += '</a>';

    // Hamburger
    html += '<button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav">';
    html += '<span class="navbar-toggler-icon"></span>';
    html += '</button>';

    // Collapse start
    html += '<div class="collapse navbar-collapse" id="navbarNav">';

    // ===== PC Navigation =====
    html += '<ul class="navbar-nav me-auto d-none d-xl-flex">';

    // Browse
    html += '<li class="nav-item">';
    html += '<a class="nav-link' + ac('browse') + '" href="' + p('browse.html') + '">';
    html += '<i class="fas fa-compass me-1"></i> <span id="navBrowsePC">' + getL(navText.browse) + '</span></a></li>';

    // Library (auth)
    html += '<li class="nav-item auth-only">';
    html += '<a class="nav-link' + ac('library') + '" href="' + p('library.html') + '">';
    html += '<i class="fas fa-book-reader me-1"></i> <span id="navLibraryPC">' + getL(navText.library) + '</span></a></li>';

    // Dashboard (auth)
    html += '<li class="nav-item auth-only">';
    html += '<a class="nav-link' + ac('dashboard') + '" href="' + p('dashboard.html') + '">';
    html += '<i class="fas fa-th-large me-1"></i> <span id="navDashboardPC">' + getL(navText.dashboard) + '</span></a></li>';

    // My Works (auth)
    html += '<li class="nav-item auth-only">';
    html += '<a class="nav-link' + ac('my-works') + '" href="' + p('my-works.html') + '">';
    html += '<i class="fas fa-pen-fancy me-1"></i> <span id="navMyWorksPC">' + getL(navText.myWorks) + '</span></a></li>';

    // Tools dropdown (auth)
    html += '<li class="nav-item dropdown auth-only">';
    html += '<a class="nav-link dropdown-toggle' + (toolsActive ? ' active' : '') + '" href="#" role="button" data-bs-toggle="dropdown">';
    html += '<i class="fas fa-toolbox me-1"></i> <span id="navToolsPC">' + getL(navText.tools) + '</span></a>';
    html += '<ul class="dropdown-menu">';
    html += '<li><a class="dropdown-item" href="' + p('upload.html') + '"><i class="fas fa-upload me-2"></i><span id="navUploadPC">' + getL(navText.uploadWork) + '</span></a></li>';
    html += '<li><a class="dropdown-item" href="' + p('my-series.html') + '"><i class="fas fa-layer-group me-2"></i><span id="navMySeriesPC">' + getL(navText.mySeries) + '</span></a></li>';
    html += '<li><hr class="dropdown-divider"></li>';
    html += '<li><a class="dropdown-item" href="' + p('editor.html') + '"><i class="fas fa-pen me-2"></i><span id="navTextEditorPC">' + getL(navText.textEditor) + '</span></a></li>';
    html += '<li><a class="dropdown-item" href="' + p('manga-translator.html') + '"><i class="fas fa-image me-2"></i><span id="navMangaTranslatorPC">' + getL(navText.mangaTranslator) + '</span></a></li>';
    html += '<li><a class="dropdown-item" href="' + p('manga-editor.html') + '"><i class="fas fa-edit me-2"></i><span id="navMangaEditorPC">' + getL(navText.mangaEditor) + '</span></a></li>';
    html += '<li><a class="dropdown-item" href="' + p('novel-translator.html') + '"><i class="fas fa-book me-2"></i><span id="navNovelTranslatorPC">' + getL(navText.novelTranslator) + '</span></a></li>';
    html += '<li><a class="dropdown-item" href="' + p('ai-editor.html') + '"><i class="fas fa-spell-check me-2"></i><span id="navAiEditorPC">' + getL(navText.aiEditor) + '</span></a></li>';
    html += '<li><a class="dropdown-item" href="' + p('translation-status.html') + '"><i class="fas fa-tasks me-2"></i><span id="navTranslationStatusPC">' + getL(navText.translationStatus) + '</span></a></li>';
    html += '<li><a class="dropdown-item" href="' + p('translators/index.html') + '"><i class="fas fa-users me-2"></i><span id="navFindTranslatorsPC">' + getL(navText.findTranslators) + '</span></a></li>';
    html += '<li><a class="dropdown-item" href="' + p('editors/index.html') + '"><i class="fas fa-pen-fancy me-2"></i><span id="navFindEditorsPC">' + getL(navText.findEditors) + '</span></a></li>';
    html += '</ul></li>';

    // Support dropdown
    html += '<li class="nav-item dropdown">';
    html += '<a class="nav-link dropdown-toggle' + (supportActive ? ' active' : '') + '" href="#" role="button" data-bs-toggle="dropdown">';
    html += '<i class="fas fa-headset me-1"></i> <span id="navSupportPC">' + getL(navText.support) + '</span></a>';
    html += '<ul class="dropdown-menu">';
    html += '<li><a class="dropdown-item" href="' + p('start-writing.html') + '"><i class="fas fa-feather me-2"></i><span id="navStartWritingPC">' + getL(navText.startWriting) + '</span></a></li>';
    html += '<li><a class="dropdown-item" href="' + p('support/help.html') + '"><i class="fas fa-life-ring me-2"></i><span id="navHelpPC">' + getL(navText.help) + '</span></a></li>';
    html += '</ul></li>';

    // Messages (auth) with unread badge
    html += '<li class="nav-item auth-only">';
    html += '<a class="nav-link' + ac('messages') + ' position-relative" href="' + p('messages.html') + '">';
    html += '<i class="fas fa-envelope me-1"></i> <span id="navMessagesPC">' + getL(navText.messages) + '</span>';
    html += '<span class="msg-badge" id="msgBadgePC" style="display:none;"></span>';
    html += '</a></li>';

    html += '</ul>';

    // ===== Mobile Navigation =====
    html += '<ul class="navbar-nav d-xl-none">';

    // Browse
    html += '<li class="nav-item">';
    html += '<a class="nav-link' + ac('browse') + '" href="' + p('browse.html') + '">';
    html += '<i class="fas fa-compass me-2"></i><span id="navBrowseMobile">' + getL(navText.browse) + '</span></a></li>';

    // Library (auth)
    html += '<li class="nav-item auth-only">';
    html += '<a class="nav-link' + ac('library') + '" href="' + p('library.html') + '">';
    html += '<i class="fas fa-book-reader me-2"></i><span id="navLibraryMobile">' + getL(navText.library) + '</span></a></li>';

    html += '<li class="auth-only"><hr class="dropdown-divider"></li>';

    // Dashboard (auth)
    html += '<li class="nav-item auth-only">';
    html += '<a class="nav-link' + ac('dashboard') + '" href="' + p('dashboard.html') + '">';
    html += '<i class="fas fa-th-large me-2"></i><span id="navDashboardMobile">' + getL(navText.dashboard) + '</span></a></li>';

    // My Works (auth)
    html += '<li class="nav-item auth-only">';
    html += '<a class="nav-link' + ac('my-works') + '" href="' + p('my-works.html') + '">';
    html += '<i class="fas fa-pen-fancy me-2"></i><span id="navMyWorksMobile">' + getL(navText.myWorks) + '</span></a></li>';

    // Tools collapsible (auth)
    html += '<li class="nav-item auth-only">';
    html += '<a class="nav-link" data-bs-toggle="collapse" href="#translationToolsMenu" role="button">';
    html += '<i class="fas fa-toolbox me-2"></i> <span id="navToolsMobile">' + getL(navText.tools) + '</span>';
    html += '<i class="fas fa-chevron-down ms-auto small"></i></a>';
    html += '<div class="collapse ps-4" id="translationToolsMenu">';
    html += '<a class="nav-link" href="' + p('upload.html') + '"><i class="fas fa-upload me-2"></i> <span id="navUploadMobile">' + getL(navText.uploadWork) + '</span></a>';
    html += '<a class="nav-link" href="' + p('my-series.html') + '"><i class="fas fa-layer-group me-2"></i> <span id="navMySeriesMobile">' + getL(navText.mySeries) + '</span></a>';
    html += '<hr class="dropdown-divider my-1">';
    html += '<a class="nav-link" href="' + p('editor.html') + '"><i class="fas fa-pen me-2"></i><span id="navTextEditorMobile">' + getL(navText.textEditor) + '</span></a>';
    html += '<a class="nav-link" href="' + p('manga-translator.html') + '"><i class="fas fa-image me-2"></i><span id="navMangaTranslatorMobile">' + getL(navText.mangaTranslator) + '</span></a>';
    html += '<a class="nav-link" href="' + p('manga-editor.html') + '"><i class="fas fa-edit me-2"></i><span id="navMangaEditorMobile">' + getL(navText.mangaEditor) + '</span></a>';
    html += '<a class="nav-link" href="' + p('novel-translator.html') + '"><i class="fas fa-book me-2"></i> <span id="navNovelTranslatorMobile">' + getL(navText.novelTranslator) + '</span></a>';
    html += '<a class="nav-link" href="' + p('ai-editor.html') + '"><i class="fas fa-spell-check me-2"></i> <span id="navAiEditorMobile">' + getL(navText.aiEditor) + '</span></a>';
    html += '<a class="nav-link" href="' + p('translation-status.html') + '"><i class="fas fa-tasks me-2"></i><span id="navTranslationStatusMobile">' + getL(navText.translationStatus) + '</span></a>';
    html += '<a class="nav-link" href="' + p('translators/index.html') + '"><i class="fas fa-users me-2"></i><span id="navFindTranslatorsMobile">' + getL(navText.findTranslators) + '</span></a>';
    html += '<a class="nav-link" href="' + p('editors/index.html') + '"><i class="fas fa-pen-fancy me-2"></i> <span id="navFindEditorsMobile">' + getL(navText.findEditors) + '</span></a>';
    html += '</div></li>';

    html += '<li><hr class="dropdown-divider"></li>';

    // Support (mobile - flat links)
    html += '<li class="nav-item">';
    html += '<a class="nav-link' + ac('start-writing') + '" href="' + p('start-writing.html') + '">';
    html += '<i class="fas fa-feather me-2"></i><span id="navStartWritingMobile">' + getL(navText.startWriting) + '</span></a></li>';
    html += '<li class="nav-item">';
    html += '<a class="nav-link' + ac('help') + '" href="' + p('support/help.html') + '">';
    html += '<i class="fas fa-life-ring me-2"></i><span id="navHelpMobile">' + getL(navText.help) + '</span></a></li>';

    html += '<li><hr class="dropdown-divider"></li>';

    // Guest: Sign In / Get Started
    html += '<li class="nav-item guest-only">';
    html += '<a class="nav-link" href="' + p('login.html') + '">';
    html += '<i class="fas fa-sign-in-alt me-2"></i><span id="navSignInMobile">' + getL(navText.signIn) + '</span></a></li>';

    html += '<li class="nav-item guest-only">';
    html += '<a class="nav-link" href="' + p('register.html') + '">';
    html += '<i class="fas fa-user-plus me-2"></i><span id="navGetStartedMobile">' + getL(navText.getStarted) + '</span></a></li>';

    html += '<li><hr class="dropdown-divider"></li>';

    // Messages (auth, mobile) with unread badge
    html += '<li class="nav-item auth-only">';
    html += '<a class="nav-link' + ac('messages') + ' position-relative" href="' + p('messages.html') + '">';
    html += '<i class="fas fa-envelope me-2"></i> <span id="navMessagesMobile">' + getL(navText.messages) + '</span>';
    html += '<span class="msg-badge" id="msgBadgeMobile" style="display:none;"></span>';
    html += '</a></li>';

    html += '</ul>';

    // ===== Right side (PC) =====
    html += '<div class="d-none d-xl-flex align-items-center gap-3">';

    // Language selector PC
    html += '<select class="language-selector" id="languageSelector">';
    html += langOpts;
    html += '</select>';

    // Guest buttons (PC)
    html += '<div class="navbar-buttons-guest guest-only d-none d-xl-flex">';
    html += '<a href="' + p('login.html') + '" class="btn btn-soft-custom">';
    html += '<span id="navSignInPC">' + getL(navText.signIn) + '</span></a>';
    html += '<a href="' + p('register.html') + '" class="btn btn-primary-custom">';
    html += '<span id="navGetStartedPC">' + getL(navText.getStarted) + '</span></a>';
    html += '</div>';

    html += '</div>';

    // Close collapse, container, nav
    html += '</div></div></nav>';

    // Insert into container - use outerHTML to replace the div itself
    // so that <nav sticky-top> is a direct child of <body>
    var container = document.getElementById('navbar-container');
    if (container) {
        container.outerHTML = html;
    }
    return html;
}

// ========== renderFooter ==========

function renderFooter(options) {
    options = options || {};
    var prefix = options.pathPrefix != null ? options.pathPrefix : detectPathPrefix();

    // Build the link prefix for pages
    var p;
    if (prefix === 'pages/') {
        p = function(file) { return 'pages/' + file; };
    } else if (prefix === '../') {
        p = function(file) { return '../' + file; };
    } else {
        p = function(file) { return file; };
    }

    var html = '<footer class="footer-custom">';
    html += '<div class="container">';
    html += '<div class="d-flex flex-wrap justify-content-between align-items-center">';
    html += '<p class="small mb-0" id="footerCopyright">&copy; 2025 AuctLect. ' + getL(navText.allRights) + '</p>';
    html += '<div class="d-flex gap-3">';
    html += '<a href="' + p('support/help.html') + '" class="text-secondary" id="footerHelp">' + getL(navText.help) + '</a>';
    html += '<a href="' + p('terms.html') + '" class="text-secondary" id="footerTerms">' + getL(navText.terms) + '</a>';
    html += '<a href="' + p('privacy.html') + '" class="text-secondary" id="footerPrivacy">' + getL(navText.privacy) + '</a>';
    html += '</div></div></div></footer>';

    var container = document.getElementById('footer-container');
    if (container) {
        container.outerHTML = html;
    }
    return html;
}

// ========== updateNavText ==========

function updateNavText() {
    // User dropdown menu items
    var menuDashboard = document.getElementById('menuDashboard');
    var menuAccountSettings = document.getElementById('menuAccountSettings');
    var menuLogout = document.getElementById('menuLogout');
    if (menuDashboard) menuDashboard.textContent = getL(navText.dashboard);
    if (menuAccountSettings) menuAccountSettings.textContent = getL(navText.accountSettings);
    if (menuLogout) menuLogout.textContent = getL(navText.logout);
    var menuRegTr = document.getElementById('menuRegisterTranslator');
    var menuRegEd = document.getElementById('menuRegisterEditor');
    if (menuRegTr) menuRegTr.textContent = getL(navText.registerTranslator);
    if (menuRegEd) menuRegEd.textContent = getL(navText.registerEditor);

    // All nav elements (PC + Mobile)
    var els = {
        navBrowsePC: navText.browse,
        navLibraryPC: navText.library,
        navDashboardPC: navText.dashboard,
        navToolsPC: navText.tools,
        navUploadPC: navText.uploadWork,
        navMySeriesPC: navText.mySeries,
        navTextEditorPC: navText.textEditor,
        navMangaTranslatorPC: navText.mangaTranslator,
        navMangaEditorPC: navText.mangaEditor,
        navNovelTranslatorPC: navText.novelTranslator,
        navAiEditorPC: navText.aiEditor,
        navTranslationStatusPC: navText.translationStatus,
        navFindTranslatorsPC: navText.findTranslators,
        navFindEditorsPC: navText.findEditors,
        navSupportPC: navText.support,
        navFaqPC: navText.faq,
        navHelpPC: navText.help,
        navStartWritingPC: navText.startWriting,
        navMessagesPC: navText.messages,
        navSignInPC: navText.signIn,
        navGetStartedPC: navText.getStarted,
        navBrowseMobile: navText.browse,
        navLibraryMobile: navText.library,
        navDashboardMobile: navText.dashboard,
        navToolsMobile: navText.tools,
        navUploadMobile: navText.uploadWork,
        navMySeriesMobile: navText.mySeries,
        navTextEditorMobile: navText.textEditor,
        navMangaTranslatorMobile: navText.mangaTranslator,
        navMangaEditorMobile: navText.mangaEditor,
        navNovelTranslatorMobile: navText.novelTranslator,
        navAiEditorMobile: navText.aiEditor,
        navTranslationStatusMobile: navText.translationStatus,
        navFindTranslatorsMobile: navText.findTranslators,
        navFindEditorsMobile: navText.findEditors,
        navFaqMobile: navText.faq,
        navHelpMobile: navText.help,
        navStartWritingMobile: navText.startWriting,
        navMessagesMobile: navText.messages,
        navSignInMobile: navText.signIn,
        navGetStartedMobile: navText.getStarted
    };
    Object.keys(els).forEach(function(id) {
        var el = document.getElementById(id);
        if (el) el.textContent = getL(els[id]);
    });

    // Footer elements
    var footerHelp = document.getElementById('footerHelp');
    var footerTerms = document.getElementById('footerTerms');
    var footerPrivacy = document.getElementById('footerPrivacy');
    var footerCopyright = document.getElementById('footerCopyright');
    if (footerHelp) footerHelp.textContent = getL(navText.help);
    if (footerTerms) footerTerms.textContent = getL(navText.terms);
    if (footerPrivacy) footerPrivacy.textContent = getL(navText.privacy);
    if (footerCopyright) footerCopyright.innerHTML = '&copy; 2025 AuctLect. ' + getL(navText.allRights);

    // Legacy support: update elements from old Pattern C pages that still have inline navbar HTML
    var menuProfile = document.getElementById('menuProfile');
    var menuMyWorks = document.getElementById('menuMyWorks');
    if (menuProfile) menuProfile.textContent = getL(navText.profile);
    if (menuMyWorks) menuMyWorks.textContent = getL(navText.myWorks);

    // Legacy: old id patterns some pages may still use
    var legacyEls = {
        navTranslationToolsPC: navText.translationTools,
        navTranslationToolsMobile: navText.translationTools,
        navContactPC: navText.contact,
        navContactMobile: navText.contact
    };
    Object.keys(legacyEls).forEach(function(id) {
        var el = document.getElementById(id);
        if (el) el.textContent = getL(legacyEls[id]);
    });
}

// ========== User dropdown ==========

function toggleUserDropdown(e) {
    e.preventDefault();
    e.stopPropagation();
    var dropdown = document.getElementById('userDropdown');
    var dropdownMenu = document.getElementById('userMenu');
    if (dropdown) dropdown.classList.toggle('open');
    if (dropdownMenu) dropdownMenu.classList.toggle('show');
}

function handleLogout() {
    if (confirm(getL(navText.logOutConfirm))) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        var prefix = detectPathPrefix();
        window.location.href = prefix === 'pages/' ? 'index.html' : (prefix + '../index.html');
    }
}

function loadUserInfo() {
    var userStr = localStorage.getItem('user');
    var token = localStorage.getItem('token');
    var isLoggedIn = !!(userStr && token);

    if (isLoggedIn) {
        try {
            var user = JSON.parse(userStr);
            var displayName = user.display_name || user.firstName || user.email || 'User';
            var userNameEl = document.getElementById('userName');
            var userDisplayNameEl = document.getElementById('userDisplayName');
            var userEmailEl = document.getElementById('userEmail');
            if (userNameEl) userNameEl.textContent = displayName;
            if (userDisplayNameEl) userDisplayNameEl.textContent = displayName;
            if (userEmailEl) userEmailEl.textContent = user.email || '';
            // プロフィール写真。ログインの応答には入っていないので、無ければ一度だけ取りに行って覚える。
            // /api/auth/ を使うのは、期限切れのトークンでも「ログインし直して」の案内を出さないため
            // （/api/auth/ は fetch の期限切れ通知の対象外。ここで出すと、どのページを開いても出てしまう）
            if (user.avatarUrl !== undefined) {
                showNavAvatar(user.avatarUrl);
            } else {
                fetch((window.API_ORIGIN || '') + '/api/auth/profile', { headers: { 'Authorization': 'Bearer ' + token } })
                    .then(function(r) { return r.ok ? r.json() : null; })
                    .then(function(d) { if (d && d.user) setUserAvatar(d.user.profileImage || null); })
                    .catch(function() {});
            }
            document.body.classList.add('logged-in');
        } catch (e) {
            document.body.classList.remove('logged-in');
        }
    } else {
        document.body.classList.remove('logged-in');
    }
}

// ========== プロフィール写真（ナビバーのアイコン） ==========
// 写真のURLはログイン中の user オブジェクト（localStorage）に avatarUrl として持つ。
// 保存はプロフィール画面とアカウント設定の両方から uploadProfilePhoto() で行う。
var AVATAR_MESSAGES = {
    saved: { en: 'Photo saved.', ja: '写真を保存しました。', zh: '照片已保存。', es: 'Foto guardada.', fr: 'Photo enregistrée.',
             de: 'Foto gespeichert.', ko: '사진을 저장했습니다.', ar: 'تم حفظ الصورة.', pt: 'Foto salva.', it: 'Foto salvata.' },
    removed: { en: 'Photo removed.', ja: '写真を外しました。', zh: '已移除照片。', es: 'Foto eliminada.', fr: 'Photo supprimée.',
               de: 'Foto entfernt.', ko: '사진을 삭제했습니다.', ar: 'تمت إزالة الصورة.', pt: 'Foto removida.', it: 'Foto rimossa.' },
    removeLabel: { en: 'Remove photo', ja: '写真を外す', zh: '移除照片', es: 'Quitar foto', fr: 'Retirer la photo',
                   de: 'Foto entfernen', ko: '사진 삭제', ar: 'إزالة الصورة', pt: 'Remover foto', it: 'Rimuovi foto' },
    BAD_TYPE: { en: 'This image could not be read. Please choose a JPG or PNG photo.',
                ja: 'この画像は読み込めませんでした。JPG か PNG の写真を選んでください。',
                zh: '无法读取此图片。请选择 JPG 或 PNG 格式的照片。',
                es: 'No se pudo leer esta imagen. Elige una foto JPG o PNG.',
                fr: 'Impossible de lire cette image. Choisissez une photo JPG ou PNG.',
                de: 'Dieses Bild konnte nicht gelesen werden. Bitte wählen Sie ein JPG- oder PNG-Foto.',
                ko: '이 이미지를 읽을 수 없습니다. JPG 또는 PNG 사진을 선택해 주세요.',
                ar: 'تعذّرت قراءة هذه الصورة. يُرجى اختيار صورة بصيغة JPG أو PNG.',
                pt: 'Não foi possível ler esta imagem. Escolha uma foto JPG ou PNG.',
                it: 'Impossibile leggere questa immagine. Scegli una foto JPG o PNG.' },
    TOO_LARGE: { en: 'This photo is too large.', ja: '写真が大きすぎます。', zh: '照片太大。', es: 'La foto es demasiado grande.',
                 fr: 'Cette photo est trop volumineuse.', de: 'Das Foto ist zu groß.', ko: '사진이 너무 큽니다.',
                 ar: 'الصورة كبيرة جدًا.', pt: 'A foto é grande demais.', it: 'La foto è troppo grande.' },
    SAVE_FAILED: { en: 'The photo could not be saved. Please try again.', ja: '写真を保存できませんでした。もう一度お試しください。',
                   zh: '无法保存照片，请重试。', es: 'No se pudo guardar la foto. Inténtalo de nuevo.',
                   fr: 'La photo n’a pas pu être enregistrée. Veuillez réessayer.',
                   de: 'Das Foto konnte nicht gespeichert werden. Bitte versuchen Sie es erneut.',
                   ko: '사진을 저장하지 못했습니다. 다시 시도해 주세요.', ar: 'تعذّر حفظ الصورة. يُرجى المحاولة مرة أخرى.',
                   pt: 'Não foi possível salvar a foto. Tente novamente.', it: 'Impossibile salvare la foto. Riprova.' }
};

// 写真として表示してよいURLか（自分のサーバーの avatars/ だけ。それ以外は img にも入れない）
function isAvatarUrl(url) {
    return typeof url === 'string' && /^\/uploads\/avatars\/[A-Za-z0-9._-]+$/.test(url);
}

function showNavAvatar(url) {
    [['navAvatar', 'nav-avatar-img'], ['navAvatarLarge', 'nav-avatar-img nav-avatar-img-lg']].forEach(function(pair) {
        var el = document.getElementById(pair[0]);
        if (!el) return;
        el.textContent = '';
        if (isAvatarUrl(url)) {
            var img = document.createElement('img');
            img.src = (window.API_ORIGIN || '') + url;
            img.alt = '';
            img.className = pair[1];
            el.appendChild(img);
        } else {
            var icon = document.createElement('i');
            icon.className = 'fas fa-user-circle';
            el.appendChild(icon);
        }
    });
}

// 保存・削除のあとに呼ぶ。覚えている user を書き換え、ナビバーのアイコンもその場で替える
function setUserAvatar(url) {
    try {
        var u = JSON.parse(localStorage.getItem('user') || 'null');
        if (u) { u.avatarUrl = url || null; localStorage.setItem('user', JSON.stringify(u)); }
    } catch (e) {}
    showNavAvatar(url || null);
}

function avatarError(code) {
    var e = new Error(getL(AVATAR_MESSAGES[code] || AVATAR_MESSAGES.SAVE_FAILED));
    e.code = code;
    return e;
}

// 写真を長い辺 512px の JPEG に縮めてから保存する。スマホの大きな写真もそのまま使え、
// 撮影場所などの付帯情報も描き直しで落ちる。iPhone の HEIC など、ブラウザが開けない形式は BAD_TYPE
function uploadProfilePhoto(file) {
    return new Promise(function(resolve, reject) {
        if (!file || !/^image\//.test(file.type)) return reject(avatarError('BAD_TYPE'));
        var reader = new FileReader();
        reader.onerror = function() { reject(avatarError('BAD_TYPE')); };
        reader.onload = function() {
            var img = new Image();
            img.onerror = function() { reject(avatarError('BAD_TYPE')); };
            img.onload = function() {
                var scale = Math.min(1, 512 / Math.max(img.width, img.height));
                var canvas = document.createElement('canvas');
                canvas.width = Math.max(1, Math.round(img.width * scale));
                canvas.height = Math.max(1, Math.round(img.height * scale));
                var ctx = canvas.getContext('2d');
                ctx.fillStyle = '#ffffff';   // 透過PNGの透明部分が黒くならないように
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                canvas.toBlob(function(blob) {
                    if (!blob) return reject(avatarError('BAD_TYPE'));
                    var form = new FormData();
                    form.append('avatar', blob, 'avatar.jpg');
                    fetch((window.API_ORIGIN || '') + '/api/users/avatar', {
                        method: 'POST',
                        headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') },
                        body: form
                    }).then(function(r) {
                        return r.json().catch(function() { return {}; }).then(function(d) {
                            if (!r.ok || !isAvatarUrl(d.avatar_url)) throw avatarError(d.code || 'SAVE_FAILED');
                            setUserAvatar(d.avatar_url);
                            resolve(d.avatar_url);
                        });
                    }).catch(function(e) { reject(e && e.code ? e : avatarError('SAVE_FAILED')); });
                }, 'image/jpeg', 0.85);
            };
            img.src = reader.result;
        };
        reader.readAsDataURL(file);
    });
}

function removeProfilePhoto() {
    return fetch((window.API_ORIGIN || '') + '/api/users/avatar', {
        method: 'DELETE',
        headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') }
    }).then(function(r) {
        if (!r.ok) throw avatarError('SAVE_FAILED');
        setUserAvatar(null);
    });
}
window.uploadProfilePhoto = uploadProfilePhoto;
window.removeProfilePhoto = removeProfilePhoto;
window.AVATAR_MESSAGES = AVATAR_MESSAGES;

// ========== ログインの有効期限切れ ==========
// トークンの有効期限は7日。切れたあとの画面は「作品の読み込みに失敗しました:
// Token expired」のように理由の分からない表示になり、利用者は何をすればよいか
// 分からなかった。
//
// fetchを1か所で包んでいるのは、24ページが個別に401を扱う必要があり、
// 書き写すと必ず抜けが出るため（実際、扱っていたのは7ページだけだった）。
var SESSION_RETURN_KEY = 'returnAfterLogin';

var LOGIN_PAGES_RE = /\/(login|magic-login|register|register-author|register-editor|reset-password)\.html/;

/**
 * ログインが要る操作でログイン画面へ送るときに使う。いまのページを覚えておき、ログイン後に戻す
 * （login.html・magic-login.html が returnAfterLogin を読む）。
 * 各ページで location.href = 'login.html' と書くと、ログイン後はダッシュボードに出てしまう。
 */
function goToLogin() {
    try {
        if (!LOGIN_PAGES_RE.test(window.location.pathname)) {
            localStorage.setItem(SESSION_RETURN_KEY, window.location.href);
        }
    } catch (e) {}
    var prefix = detectPathPrefix();
    window.location.href = (prefix === 'pages/' ? 'pages/' : prefix) + 'login.html';
}

/**
 * 覚えておいた「元のページ」を返す（無ければ null）。このサイトの中のアドレスだけ。ログイン・登録のページは返さない。
 * take = true なら、読んだあと消す（登録の完了・確認メールのページが使う）。
 * candidate を渡すと、それを先に確かめる（確認メールのリンクの &next= ）。
 */
function returnAfterLoginUrl(take, candidate) {
    var stored = null;
    try {
        stored = localStorage.getItem(SESSION_RETURN_KEY);
        if (take) localStorage.removeItem(SESSION_RETURN_KEY);
    } catch (e) {}
    var list = [candidate, stored];
    for (var i = 0; i < list.length; i++) {
        try {
            if (!list[i]) continue;
            var u = new URL(list[i], window.location.origin);
            if (u.origin !== window.location.origin) continue;
            if (LOGIN_PAGES_RE.test(u.pathname) || /\/verify-email\.html/.test(u.pathname)) continue;
            return u.href;
        } catch (e2) {}
    }
    return null;
}

function handleSessionExpired() {
    var msg = {
        en: 'Your session has expired. Please log in again — you will come back to this page.',
        ja: 'ログインの有効期限が切れました。もう一度ログインしてください。ログイン後、このページに戻ります。',
        zh: '登录已过期。请重新登录，登录后将返回本页。',
        es: 'Tu sesión ha expirado. Vuelve a iniciar sesión; regresarás a esta página.',
        fr: 'Votre session a expiré. Reconnectez-vous : vous reviendrez sur cette page.',
        de: 'Ihre Sitzung ist abgelaufen. Bitte melden Sie sich erneut an — Sie kehren zu dieser Seite zurück.',
        ko: '로그인이 만료되었습니다. 다시 로그인해 주세요. 로그인 후 이 페이지로 돌아옵니다.',
        ar: 'انتهت صلاحية جلستك. يرجى تسجيل الدخول مرة أخرى — ستعود إلى هذه الصفحة.',
        pt: 'Sua sessão expirou. Faça login novamente — você voltará a esta página.',
        it: 'La tua sessione è scaduta. Accedi di nuovo: tornerai a questa pagina.'
    };
    try {
        // ログイン・登録の画面自身を戻り先にすると、ログイン後にまたそこへ戻って堂々巡りになる
        if (!/\/(login|magic-login|register|register-author|register-editor|reset-password)\.html/.test(window.location.pathname)) {
            localStorage.setItem(SESSION_RETURN_KEY, window.location.href);
        }
        localStorage.removeItem('token');
        localStorage.removeItem('user');
    } catch (e) {}
    alert(getL(msg));
    var prefix = detectPathPrefix();
    window.location.href = (prefix === 'pages/' ? 'pages/' : prefix) + 'login.html';
}

(function wrapFetchForSessionExpiry(global) {
    if (!global.fetch || global.__sessionExpiryWrapped) return;
    global.__sessionExpiryWrapped = true;

    // ログイン・登録などは401が「合言葉が違う」の意味なので対象外
    var AUTH_ENDPOINTS = /\/api\/auth\//;
    var original = global.fetch.bind(global);
    var handled = false;

    global.fetch = function (input, init) {
        return original(input, init).then(function (resp) {
            try {
                if (handled || resp.status !== 401) return resp;
                var url = typeof input === 'string' ? input : ((input && input.url) || '');
                if (url.indexOf('/api/') === -1 || AUTH_ENDPOINTS.test(url)) return resp;
                // ログイン済みのつもりだった人にだけ知らせる
                if (!localStorage.getItem('token')) return resp;
                handled = true;
                handleSessionExpired();
            } catch (e) { /* 通知に失敗しても本来の応答は返す */ }
            return resp;
        });
    };
})(window);

// ========== 言語を選ぶ欄の文字方向 ==========
// 「原作の言語」「翻訳先」などの選択欄は、選ばれている言語そのものの文字で表示される
// （アラビア語なら العربية）。アラビア語を選んだときはその読み方向に合わせて右寄せにする。
// 対象は data-lang-select が付いた <select>。ジャンルやAI開示のように画面の言語で
// 書かれた選択欄は対象外（そちらは画面の言語に従うのが正しい）。
function applyLangSelectDir(el) {
    if (!el) return;
    if (el.value === 'ar') el.setAttribute('dir', 'rtl');
    else el.removeAttribute('dir');
}

function initLangSelectDir(root) {
    var scope = root || document;
    scope.querySelectorAll('select[data-lang-select]').forEach(function(el) {
        applyLangSelectDir(el);
        if (el.dataset.langDirBound) return;   // 二重登録を防ぐ
        el.dataset.langDirBound = '1';
        el.addEventListener('change', function() { applyLangSelectDir(el); });
    });
}
window.applyLangSelectDir = applyLangSelectDir;
window.initLangSelectDir = initLangSelectDir;

// ========== DOMContentLoaded: Auto-initialization ==========
document.addEventListener('DOMContentLoaded', function() {

    initLangSelectDir();

    // 1. Render navbar if container exists
    var navContainer = document.getElementById('navbar-container');
    if (navContainer) {
        // Check for data attributes for options
        var opts = {};
        if (navContainer.dataset.activePage) {
            opts.activePage = navContainer.dataset.activePage;
        }
        if (navContainer.dataset.pathPrefix !== undefined) {
            opts.pathPrefix = navContainer.dataset.pathPrefix;
        }
        renderNavbar(opts);
    }

    // 2. Render footer if container exists
    var footerContainer = document.getElementById('footer-container');
    if (footerContainer) {
        var footerOpts = {};
        if (footerContainer.dataset.pathPrefix !== undefined) {
            footerOpts.pathPrefix = footerContainer.dataset.pathPrefix;
        }
        renderFooter(footerOpts);
    }

    // 3. Initialize language selectors
    var desktopSelector = document.getElementById('languageSelector');
    var mobileSelector = document.getElementById('languageSelectorMobile');

    if (desktopSelector && mobileSelector) {
        var savedLang = localStorage.getItem('preferredLanguage') || 'en';
        desktopSelector.value = savedLang;
        mobileSelector.value = savedLang;

        mobileSelector.addEventListener('change', function() {
            desktopSelector.value = this.value;
            localStorage.setItem('preferredLanguage', this.value);
            if (typeof i18n !== 'undefined' && i18n.setLanguage) i18n.setLanguage(this.value);
            if (typeof changeLanguage === 'function') changeLanguage(this.value);
            updateNavText();
        });

        desktopSelector.addEventListener('change', function() {
            mobileSelector.value = this.value;
            localStorage.setItem('preferredLanguage', this.value);
            if (typeof i18n !== 'undefined' && i18n.setLanguage) i18n.setLanguage(this.value);
            if (typeof changeLanguage === 'function') changeLanguage(this.value);
            updateNavText();
        });
    } else if (desktopSelector) {
        var savedLang2 = localStorage.getItem('preferredLanguage') || 'en';
        desktopSelector.value = savedLang2;
    }

    // 4. Update text
    updateNavText();
    setTimeout(updateNavText, 100);

    // 4.5. Sync i18n engine with current language
    var currentLang = localStorage.getItem('preferredLanguage') || 'en';
    if (typeof i18n !== 'undefined' && i18n.setLanguage) {
        i18n.setLanguage(currentLang);
    }

    // 5. Load user info
    loadUserInfo();

    // 6. Close user dropdown when clicking outside
    document.addEventListener('click', function(e) {
        if (!e.target.closest('.user-dropdown')) {
            var dropdown = document.getElementById('userDropdown');
            var dropdownMenu = document.getElementById('userMenu');
            if (dropdown) dropdown.classList.remove('open');
            if (dropdownMenu) dropdownMenu.classList.remove('show');
        }
    });

    // 7. Mobile navbar collapse/overlay handling
    var navbarCollapse = document.getElementById('navbarNav');
    var navbarOverlay = document.getElementById('navbarOverlay');

    if (navbarCollapse) {
        navbarCollapse.addEventListener('show.bs.collapse', function() {
            if (navbarOverlay) navbarOverlay.classList.add('show');
        });
        navbarCollapse.addEventListener('hide.bs.collapse', function() {
            if (navbarOverlay) navbarOverlay.classList.remove('show');
        });
    }

    if (navbarOverlay) {
        navbarOverlay.addEventListener('click', function() {
            var bsCollapse = bootstrap.Collapse.getInstance(navbarCollapse);
            if (bsCollapse) bsCollapse.hide();
        });
    }

    // 8. Listen for language change events
    document.addEventListener('languageChanged', function() {
        updateNavText();
    });

    // 8.5. Register with i18n engine for reliable language sync
    if (typeof i18n !== 'undefined' && i18n.onLanguageChange) {
        i18n.onLanguageChange(function() {
            updateNavText();
        });
    }

    // 9. Initialize unread message badge
    updateMessageBadge();

    // 10. Delayed navbar text update (ensures i18n has finished loading)
    setTimeout(function() {
        updateNavText();
    }, 500);

    // 11. Record the visit (来訪の記録)
    trackPageView();
});

// ========== Visit tracking (来訪の記録) ==========
/*
 * ページを開くたびに1回、裏で /api/analytics/track/pageview に知らせる。
 * 投稿ごとの目印（?utm_source=x&utm_campaign=...）と参照元も一緒に送る。
 * 最初の来訪（ファーストタッチ）は localStorage に取っておき、登録時に
 * getAcquisition() で渡す → users.acquisition_* に残る。
 * 管理画面・file://・デモモード・Global Privacy Control 有効時は送らない。
 */
var AL_SESSION_KEY = 'al_sid';
var AL_FIRST_TOUCH_KEY = 'al_first_touch';
var AL_UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'];

function _alSessionId() {
    try {
        var sid = sessionStorage.getItem(AL_SESSION_KEY);
        if (!sid) {
            sid = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
            sessionStorage.setItem(AL_SESSION_KEY, sid);
        }
        return sid;
    } catch (e) { return null; }
}

function _alReadUtm() {
    var q = new URLSearchParams(location.search);
    var out = null;
    AL_UTM_KEYS.forEach(function(k) {
        var v = q.get(k);
        if (v) { out = out || {}; out[k] = v.slice(0, 100); }
    });
    return out;
}

function _alExternalReferrer() {
    var r = document.referrer;
    if (!r) return null;
    try {
        if (new URL(r).hostname === location.hostname) return null;
        return r.slice(0, 500);
    } catch (e) { return null; }
}

/** 最初の来訪を覚える。目印付きの記録は、目印無しの記録より優先する */
function _alRememberFirstTouch(utm, referrer) {
    try {
        var raw = localStorage.getItem(AL_FIRST_TOUCH_KEY);
        var prev = raw ? JSON.parse(raw) : null;
        if (prev && (prev.source || !utm)) return;
        localStorage.setItem(AL_FIRST_TOUCH_KEY, JSON.stringify({
            source: utm ? utm.utm_source || null : null,
            medium: utm ? utm.utm_medium || null : null,
            campaign: utm ? utm.utm_campaign || null : null,
            content: utm ? utm.utm_content || null : null,
            referrer: referrer,
            landing: (location.pathname + location.search).slice(0, 500),
            at: new Date().toISOString()
        }));
    } catch (e) {}
}

/** 登録フォームが呼ぶ。最初の来訪の記録（無ければ null） */
function getAcquisition() {
    try {
        var raw = localStorage.getItem(AL_FIRST_TOUCH_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
}
window.getAcquisition = getAcquisition;

function _alPageType() {
    var f = (location.pathname.split('/').pop() || 'index.html').replace(/\.html?$/, '');
    return f || 'index';
}

function trackPageView() {
    if (location.protocol === 'file:' || window.DEMO_MODE) return;
    if (/\/admin\//.test(location.pathname)) return;
    if (navigator.globalPrivacyControl) return;

    var utm = _alReadUtm();
    var referrer = _alExternalReferrer();
    _alRememberFirstTouch(utm, referrer);

    var payload = {
        page_path: location.pathname,
        page_type: _alPageType(),
        referrer: referrer,
        session_id: _alSessionId(),
        lang: getCurrentLanguage()
    };
    if (utm) AL_UTM_KEYS.forEach(function(k) { payload[k] = utm[k] || null; });

    var headers = { 'Content-Type': 'application/json' };
    var token = localStorage.getItem('token');
    if (token) headers['Authorization'] = 'Bearer ' + token;
    try {
        fetch((window.API_ORIGIN || '') + '/api/analytics/track/pageview', {
            method: 'POST', headers: headers, body: JSON.stringify(payload), keepalive: true
        }).catch(function() {});
    } catch (e) {}
}
window.trackPageView = trackPageView;

// ========== Message Badge ==========

/**
 * 未読メッセージ数をバッジに表示
 * localStorageから未読数を取得、またはAPIから取得
 */
function updateMessageBadge() {
    var token = localStorage.getItem('token');
    var apply = function(count) {
        var badges = document.querySelectorAll('.msg-badge');
        for (var i = 0; i < badges.length; i++) {
            if (count > 0) {
                badges[i].textContent = count > 99 ? '99+' : count;
                badges[i].style.display = 'inline-flex';
            } else {
                badges[i].style.display = 'none';
            }
        }
    };
    if (!token) { apply(0); return; }
    // 実APIの未読数を表示: 通知 + DM の合算
    var headers = { 'Authorization': 'Bearer ' + token };
    var getCount = function(url) {
        return fetch((window.API_ORIGIN || '') + url, { headers: headers })
            .then(function(r) { return r.ok ? r.json() : null; })
            .then(function(data) {
                if (!data) return 0;
                var c = data.count;
                if (c == null) c = data.unread_count;
                if (c == null) c = data.unreadCount;
                if (c == null && data.data) c = data.data.count;
                return parseInt(c, 10) || 0;
            })
            .catch(function() { return 0; });
    };
    Promise.all([
        getCount('/api/notifications/unread-count'),
        getCount('/api/messages/unread-count')
    ]).then(function(counts) { apply(counts[0] + counts[1]); });
}

// Expose globally so pages can trigger updates
window.updateMessageBadge = updateMessageBadge;

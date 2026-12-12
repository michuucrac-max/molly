(()=> {
  const locales = ["en-GB", "es-419", "ja-JP", "zh-CN", "it-IT"];
  const entries = {
  "Social": [
    "Social",
    "Social",
    "ソーシャル",
    "社交",
    "Social"
  ],
  "Explorar": [
    "Explore",
    "Explorar",
    "探す",
    "探索",
    "Esplora"
  ],
  "Inicio": [
    "Home",
    "Inicio",
    "ホーム",
    "首页",
    "Home"
  ],
  "Economía": [
    "Economy",
    "Economía",
    "経済",
    "经济",
    "Economia"
  ],
  "Perfil": [
    "Profile",
    "Perfil",
    "プロフィール",
    "个人资料",
    "Profilo"
  ],
  "Servidores": [
    "Servers",
    "Servidores",
    "サーバー",
    "服务器",
    "Server"
  ],
  "Molly Servers": [
    "Molly Servers",
    "Molly Servers",
    "Molly Servers",
    "Molly Servers",
    "Molly Servers"
  ],
  "Fanarts": [
    "Fanart",
    "Fanarts",
    "ファンアート",
    "同人作品",
    "Fanart"
  ],
  "Ayuda": [
    "Help",
    "Ayuda",
    "ヘルプ",
    "帮助",
    "Aiuto"
  ],
  "Documentación": [
    "Documentation",
    "Documentación",
    "ドキュメント",
    "文档",
    "Documentazione"
  ],
  "Privacidad": [
    "Privacy",
    "Privacidad",
    "プライバシー",
    "隐私",
    "Privacy"
  ],
  "Términos y condiciones": [
    "Terms and conditions",
    "Términos y condiciones",
    "利用規約",
    "服务条款",
    "Termini e condizioni"
  ],
  "Conectar Discord": [
    "Connect Discord",
    "Conectar Discord",
    "Discordに接続",
    "连接 Discord",
    "Collega Discord"
  ],
  "Iniciar sesión": [
    "Log in",
    "Iniciar sesión",
    "ログイン",
    "登录",
    "Accedi"
  ],
  "Cerrar sesión": [
    "Log out",
    "Cerrar sesión",
    "ログアウト",
    "退出登录",
    "Esci"
  ],
  "Buscar": [
    "Search",
    "Buscar",
    "検索",
    "搜索",
    "Cerca"
  ],
  "Mi cuenta": [
    "My account",
    "Mi cuenta",
    "マイアカウント",
    "我的账户",
    "Il mio account"
  ],
  "Preferencias": [
    "Preferences",
    "Preferencias",
    "設定",
    "偏好设置",
    "Preferenze"
  ],
  "Volver al inicio": [
    "Back to home",
    "Volver al inicio",
    "ホームに戻る",
    "返回首页",
    "Torna alla home"
  ],
  "Personalizá tu página": [
    "Customise your page",
    "Personalizá tu página",
    "ページをカスタマイズ",
    "自定义你的页面",
    "Personalizza la tua pagina"
  ],
  "TU PERFIL · APARIENCIA": [
    "YOUR PROFILE · APPEARANCE",
    "TU PERFIL · APARIENCIA",
    "プロフィール · 外観",
    "个人资料 · 外观",
    "IL TUO PROFILO · ASPETTO"
  ],
  "Idioma": [
    "Language",
    "Idioma",
    "言語",
    "语言",
    "Lingua"
  ],
  "Idioma de la web": [
    "Website language",
    "Idioma de la web",
    "ウェブサイトの言語",
    "网站语言",
    "Lingua del sito"
  ],
  "Elegí el idioma de la experiencia web de Molly.": [
    "Choose the language for Molly's web experience.",
    "Elegí el idioma de la experiencia web de Molly.",
    "Mollyのウェブ言語を選択してください。",
    "选择 Molly 网站体验的语言。",
    "Scegli la lingua dell'esperienza web di Molly."
  ],
  "Guardar personalización": [
    "Save customisation",
    "Guardar personalización",
    "カスタマイズを保存",
    "保存自定义设置",
    "Salva personalizzazione"
  ],
  "Organización": [
    "Layout",
    "Organización",
    "レイアウト",
    "布局",
    "Organizzazione"
  ],
  "Definí cómo se distribuye el contenido.": [
    "Choose how content is arranged.",
    "Definí cómo se distribuye el contenido.",
    "コンテンツの配置を選択します。",
    "选择内容的排列方式。",
    "Scegli come organizzare i contenuti."
  ],
  "Tamaño y distribución": [
    "Size and layout",
    "Tamaño y distribución",
    "サイズとレイアウト",
    "大小与布局",
    "Dimensioni e layout"
  ],
  "Equilibrado": [
    "Balanced",
    "Equilibrado",
    "バランス",
    "均衡",
    "Bilanciato"
  ],
  "Pequeño": [
    "Small",
    "Pequeño",
    "小",
    "小",
    "Piccolo"
  ],
  "Grande": [
    "Large",
    "Grande",
    "大",
    "大",
    "Grande"
  ],
  "Centrado": [
    "Centred",
    "Centrado",
    "中央",
    "居中",
    "Centrato"
  ],
  "Compacto": [
    "Compact",
    "Compacto",
    "コンパクト",
    "紧凑",
    "Compatto"
  ],
  "Amplio": [
    "Wide",
    "Amplio",
    "ワイド",
    "宽屏",
    "Ampio"
  ],
  "Estilo visual global": [
    "Global visual style",
    "Estilo visual global",
    "全体のビジュアルスタイル",
    "全局视觉风格",
    "Stile visivo globale"
  ],
  "Colores y ambiente": [
    "Colours and atmosphere",
    "Colores y ambiente",
    "色と雰囲気",
    "颜色与氛围",
    "Colori e atmosfera"
  ],
  "Tema de la página": [
    "Page theme",
    "Tema de la página",
    "ページテーマ",
    "页面主题",
    "Tema della pagina"
  ],
  "Oscuro": [
    "Dark",
    "Oscuro",
    "ダーク",
    "深色",
    "Scuro"
  ],
  "Claro": [
    "Light",
    "Claro",
    "ライト",
    "浅色",
    "Chiaro"
  ],
  "Color principal": [
    "Accent colour",
    "Color principal",
    "アクセントカラー",
    "主题色",
    "Colore principale"
  ],
  "Fondo de la web": [
    "Website background",
    "Fondo de la web",
    "ウェブサイトの背景",
    "网站背景",
    "Sfondo del sito"
  ],
  "Fondo de temporada": [
    "Seasonal background",
    "Fondo de temporada",
    "季節の背景",
    "季节背景",
    "Sfondo stagionale"
  ],
  "Color sólido": [
    "Solid colour",
    "Color sólido",
    "単色",
    "纯色",
    "Colore uniforme"
  ],
  "Estilo de partículas": [
    "Particle style",
    "Estilo de partículas",
    "パーティクルのスタイル",
    "粒子效果",
    "Stile delle particelle"
  ],
  "Movimiento y animaciones": [
    "Motion and animations",
    "Movimiento y animaciones",
    "動きとアニメーション",
    "动态与动画",
    "Movimento e animazioni"
  ],
  "Animaciones de la página": [
    "Page animations",
    "Animaciones de la página",
    "ページアニメーション",
    "页面动画",
    "Animazioni della pagina"
  ],
  "Sonido": [
    "Sound",
    "Sonido",
    "サウンド",
    "声音",
    "Audio"
  ],
  "Sonidos de botones": [
    "Button sounds",
    "Sonidos de botones",
    "ボタン音",
    "按钮音效",
    "Suoni dei pulsanti"
  ],
  "Sonidos de teclado": [
    "Keyboard sounds",
    "Sonidos de teclado",
    "キーボード音",
    "键盘音效",
    "Suoni della tastiera"
  ],
  "Música instrumental ambiental": [
    "Ambient instrumental music",
    "Música instrumental ambiental",
    "環境音楽",
    "环境器乐音乐",
    "Musica strumentale ambientale"
  ],
  "Vista previa": [
    "Preview",
    "Vista previa",
    "プレビュー",
    "预览",
    "Anteprima"
  ],
  "Mis servidores": [
    "My servers",
    "Mis servidores",
    "管理するサーバー",
    "我的服务器",
    "I miei server"
  ],
  "Servidores donde podés administrar a Molly o invitarla.": [
    "Servers where you can manage Molly or invite her.",
    "Servidores donde podés administrar a Molly o invitarla.",
    "Mollyを管理または招待できるサーバーです。",
    "你可以管理 Molly 或邀请 Molly 加入的服务器。",
    "Server in cui puoi gestire Molly o invitarla."
  ],
  "Sincronizar Discord": [
    "Synchronise Discord",
    "Sincronizar Discord",
    "Discordと同期",
    "同步 Discord",
    "Sincronizza Discord"
  ],
  "Cargando servidores…": [
    "Loading servers…",
    "Cargando servidores…",
    "サーバーを読み込み中…",
    "正在加载服务器…",
    "Caricamento server…"
  ],
  "Elegí un servidor": [
    "Choose a server",
    "Elegí un servidor",
    "サーバーを選択",
    "选择服务器",
    "Scegli un server"
  ],
  "Comunidad": [
    "Community",
    "Comunidad",
    "コミュニティ",
    "社区",
    "Community"
  ],
  "Seguridad": [
    "Security",
    "Seguridad",
    "セキュリティ",
    "安全",
    "Sicurezza"
  ],
  "Herramientas": [
    "Tools",
    "Herramientas",
    "ツール",
    "工具",
    "Strumenti"
  ],
  "Tickets y soporte": [
    "Tickets and support",
    "Tickets y soporte",
    "チケットとサポート",
    "工单与支持",
    "Ticket e assistenza"
  ],
  "Servidor y visibilidad": [
    "Server and visibility",
    "Servidor y visibilidad",
    "サーバーと公開設定",
    "服务器与展示",
    "Server e visibilità"
  ],
  "Miembros": [
    "Members",
    "Miembros",
    "メンバー",
    "成员",
    "Membri"
  ],
  "Abrir": [
    "Open",
    "Abrir",
    "開く",
    "打开",
    "Apri"
  ],
  "Invitar": [
    "Invite",
    "Invitar",
    "招待",
    "邀请",
    "Invita"
  ],
  "Volver": [
    "Back",
    "Volver",
    "戻る",
    "返回",
    "Indietro"
  ],
  "Guardar cambios": [
    "Save changes",
    "Guardar cambios",
    "変更を保存",
    "保存更改",
    "Salva modifiche"
  ],
  "Cancelar": [
    "Cancel",
    "Cancelar",
    "キャンセル",
    "取消",
    "Annulla"
  ],
  "Sobre Molly": [
    "About Molly",
    "Sobre Molly",
    "Mollyについて",
    "关于 Molly",
    "Informazioni su Molly"
  ],
  "Características": [
    "Features",
    "Características",
    "機能",
    "功能",
    "Funzionalità"
  ],
  "Comandos": [
    "Commands",
    "Comandos",
    "コマンド",
    "命令",
    "Comandi"
  ],
  "Equipo": [
    "Team",
    "Equipo",
    "チーム",
    "团队",
    "Team"
  ],
  "Invitar a Molly": [
    "Invite Molly",
    "Invitar a Molly",
    "Mollyを招待",
    "邀请 Molly",
    "Invita Molly"
  ],
  "Tu comunidad, a tu manera": [
    "Your community, your way",
    "Tu comunidad, a tu manera",
    "あなたのコミュニティを、あなたらしく",
    "打造属于你的社区",
    "La tua community, a modo tuo"
  ],
  "Panel de Molly": [
    "Molly dashboard",
    "Panel de Molly",
    "Mollyダッシュボード",
    "Molly 控制面板",
    "Dashboard di Molly"
  ],
  "Tu servidor, tus reglas.": [
    "Your server, your rules.",
    "Tu servidor, tus reglas.",
    "あなたのサーバー、あなたのルール。",
    "你的服务器，你的规则。",
    "Il tuo server, le tue regole."
  ],
  "Elegí un servidor y abrí la herramienta que quieras configurar. Los cambios se aplican al bot.": [
    "Choose a server and open the tool you want to configure. Changes are applied to the bot.",
    "Elegí un servidor y abrí la herramienta que quieras configurar. Los cambios se aplican al bot.",
    "サーバーを選び、設定したいツールを開いてください。変更はボットに反映されます。",
    "选择服务器并打开要配置的工具。更改将应用到机器人。",
    "Scegli un server e apri lo strumento da configurare. Le modifiche vengono applicate al bot."
  ],
  "Conectá Discord para administrar los servidores en los que tenés permisos.": [
    "Connect Discord to manage the servers where you have permission.",
    "Conectá Discord para administrar los servidores en los que tenés permisos.",
    "Discordに接続して、管理権限のあるサーバーを管理してください。",
    "连接 Discord 以管理你有权限的服务器。",
    "Collega Discord per gestire i server per cui hai i permessi."
  ],
  "Continuar con Discord": [
    "Continue with Discord",
    "Continuar con Discord",
    "Discordで続行",
    "使用 Discord 继续",
    "Continua con Discord"
  ],
  "Sin servidores disponibles": [
    "No servers available",
    "Sin servidores disponibles",
    "利用可能なサーバーはありません",
    "没有可用服务器",
    "Nessun server disponibile"
  ],
  "No se encontraron servidores.": [
    "No servers were found.",
    "No se encontraron servidores.",
    "サーバーが見つかりません。",
    "没有找到服务器。",
    "Non sono stati trovati server."
  ],
  "Selecciona un servidor": [
    "Select a server",
    "Selecciona un servidor",
    "サーバーを選択",
    "选择服务器",
    "Seleziona un server"
  ],
  "Administrar": [
    "Manage",
    "Administrar",
    "管理",
    "管理",
    "Gestisci"
  ],
  "Cargando…": [
    "Loading…",
    "Cargando…",
    "読み込み中…",
    "正在加载…",
    "Caricamento…"
  ],
  "Cargando perfil…": [
    "Loading profile…",
    "Cargando perfil…",
    "プロフィールを読み込み中…",
    "正在加载个人资料…",
    "Caricamento profilo…"
  ],
  "No se pudo cargar la información.": [
    "The information could not be loaded.",
    "No se pudo cargar la información.",
    "情報を読み込めませんでした。",
    "无法加载信息。",
    "Impossibile caricare le informazioni."
  ],
  "No se pudo guardar.": [
    "Could not save.",
    "No se pudo guardar.",
    "保存できませんでした。",
    "无法保存。",
    "Impossibile salvare."
  ],
  "Cambios guardados.": [
    "Changes saved.",
    "Cambios guardados.",
    "変更を保存しました。",
    "更改已保存。",
    "Modifiche salvate."
  ],
  "Guardar": [
    "Save",
    "Guardar",
    "保存",
    "保存",
    "Salva"
  ],
  "Editar": [
    "Edit",
    "Editar",
    "編集",
    "编辑",
    "Modifica"
  ],
  "Eliminar": [
    "Delete",
    "Eliminar",
    "削除",
    "删除",
    "Elimina"
  ],
  "Crear": [
    "Create",
    "Crear",
    "作成",
    "创建",
    "Crea"
  ],
  "Publicar": [
    "Publish",
    "Publicar",
    "公開",
    "发布",
    "Pubblica"
  ],
  "Buscar servidores": [
    "Search servers",
    "Buscar servidores",
    "サーバーを検索",
    "搜索服务器",
    "Cerca server"
  ],
  "Descripción": [
    "Description",
    "Descripción",
    "説明",
    "描述",
    "Descrizione"
  ],
  "Categoría": [
    "Category",
    "Categoría",
    "カテゴリー",
    "类别",
    "Categoria"
  ],
  "Etiquetas": [
    "Tags",
    "Etiquetas",
    "タグ",
    "标签",
    "Tag"
  ],
  "Invitación": [
    "Invite link",
    "Invitación",
    "招待リンク",
    "邀请链接",
    "Link di invito"
  ],
  "Sitio web": [
    "Website",
    "Sitio web",
    "ウェブサイト",
    "网站",
    "Sito web"
  ],
  "Seguidores": [
    "Followers",
    "Seguidores",
    "フォロワー",
    "关注者",
    "Follower"
  ],
  "Seguidos": [
    "Following",
    "Seguidos",
    "フォロー中",
    "正在关注",
    "Seguiti"
  ],
  "Publicaciones": [
    "Posts",
    "Publicaciones",
    "投稿",
    "帖子",
    "Post"
  ],
  "Biografía": [
    "Biography",
    "Biografía",
    "自己紹介",
    "简介",
    "Biografia"
  ],
  "Estado": [
    "Status",
    "Estado",
    "ステータス",
    "状态",
    "Stato"
  ],
  "Editar perfil": [
    "Edit profile",
    "Editar perfil",
    "プロフィールを編集",
    "编辑个人资料",
    "Modifica profilo"
  ],
  "Seguir": [
    "Follow",
    "Seguir",
    "フォロー",
    "关注",
    "Segui"
  ],
  "Dejar de seguir": [
    "Unfollow",
    "Dejar de seguir",
    "フォロー解除",
    "取消关注",
    "Non seguire più"
  ],
  "Ver perfil": [
    "View profile",
    "Ver perfil",
    "プロフィールを見る",
    "查看个人资料",
    "Visualizza profilo"
  ],
  "Interacciones": [
    "Interactions",
    "Interacciones",
    "インタラクション",
    "互动",
    "Interazioni"
  ],
  "Actividad": [
    "Activity",
    "Actividad",
    "アクティビティ",
    "活动",
    "Attività"
  ],
  "Nivel": [
    "Level",
    "Nivel",
    "レベル",
    "等级",
    "Livello"
  ],
  "Experiencia": [
    "Experience",
    "Experiencia",
    "経験値",
    "经验",
    "Esperienza"
  ],
  "Logros": [
    "Achievements",
    "Logros",
    "実績",
    "成就",
    "Obiettivi"
  ],
  "Inventario": [
    "Inventory",
    "Inventario",
    "インベントリ",
    "库存",
    "Inventario"
  ],
  "Monedas": [
    "Coins",
    "Monedas",
    "コイン",
    "金币",
    "Monete"
  ],
  "Sin publicaciones todavía.": [
    "No posts yet.",
    "Sin publicaciones todavía.",
    "まだ投稿はありません。",
    "还没有帖子。",
    "Nessun post per ora."
  ],
  "No hay resultados.": [
    "No results.",
    "No hay resultados.",
    "結果はありません。",
    "没有结果。",
    "Nessun risultato."
  ],
  "Cargar más": [
    "Load more",
    "Cargar más",
    "さらに読み込む",
    "加载更多",
    "Carica altro"
  ],
  "Ver más": [
    "See more",
    "Ver más",
    "もっと見る",
    "查看更多",
    "Mostra altro"
  ],
  "Cerrar": [
    "Close",
    "Cerrar",
    "閉じる",
    "关闭",
    "Chiudi"
  ],
  "Aceptar": [
    "Accept",
    "Aceptar",
    "承認",
    "接受",
    "Accetta"
  ],
  "Rechazar": [
    "Reject",
    "Rechazar",
    "拒否",
    "拒绝",
    "Rifiuta"
  ],
  "Sí": [
    "Yes",
    "Sí",
    "はい",
    "是",
    "Sì"
  ],
  "No": [
    "No",
    "No",
    "いいえ",
    "否",
    "No"
  ],
  "Público": [
    "Public",
    "Público",
    "公開",
    "公开",
    "Pubblico"
  ],
  "Privado": [
    "Private",
    "Privado",
    "非公開",
    "私密",
    "Privato"
  ],
  "Todos": [
    "All",
    "Todos",
    "すべて",
    "全部",
    "Tutti"
  ],
  "Seleccionar archivo": [
    "Choose file",
    "Seleccionar archivo",
    "ファイルを選択",
    "选择文件",
    "Seleziona file"
  ],
  "Arrastrá archivos aquí o hacé clic para seleccionarlos.": [
    "Drag files here or click to choose them.",
    "Arrastrá archivos aquí o hacé clic para seleccionarlos.",
    "ここにファイルをドラッグするか、クリックして選択してください。",
    "将文件拖到此处或点击选择。",
    "Trascina qui i file o fai clic per selezionarli."
  ],
  "Imagen, GIF o vídeo": [
    "Image, GIF or video",
    "Imagen, GIF o vídeo",
    "画像、GIF、動画",
    "图片、GIF 或视频",
    "Immagine, GIF o video"
  ],
  "Los cambios se guardan en tu cuenta y se aplican en las páginas de Molly cuando inicies sesión.": [
    "Changes are saved to your account and applied across Molly pages when you sign in.",
    "Los cambios se guardan en tu cuenta y se aplican en las páginas de Molly cuando inicies sesión.",
    "変更はアカウントに保存され、ログイン時にMollyの各ページへ適用されます。",
    "更改会保存到你的账户，并在登录后应用到 Molly 的页面。",
    "Le modifiche vengono salvate nel tuo account e applicate alle pagine di Molly quando accedi."
  ],
  "Modo de optimización": [
    "Optimisation mode",
    "Modo de optimización",
    "最適化モード",
    "优化模式",
    "Modalità di ottimizzazione"
  ],
  "Reduce partículas, fondos animados y efectos para ahorrar recursos.": [
    "Reduces particles, animated backgrounds and effects to save resources.",
    "Reduce partículas, fondos animados y efectos para ahorrar recursos.",
    "パーティクル、アニメーション背景、エフェクトを減らしてリソースを節約します。",
    "减少粒子、动态背景和特效以节省资源。",
    "Riduce particelle, sfondi animati ed effetti per risparmiare risorse."
  ],
  "Mensajes animados de Molly": [
    "Molly's animated messages",
    "Mensajes animados de Molly",
    "Mollyのアニメーションメッセージ",
    "Molly 动态消息",
    "Messaggi animati di Molly"
  ],
  "Mostrar mensajes que recorren la pantalla.": [
    "Show messages that move across the screen.",
    "Mostrar mensajes que recorren la pantalla.",
    "画面を横切るメッセージを表示します。",
    "显示横穿屏幕的消息。",
    "Mostra i messaggi che scorrono sullo schermo."
  ],
  "Estilo especial desbloqueado": [
    "Special style unlocked",
    "Estilo especial desbloqueado",
    "特別なスタイルを解除しました",
    "已解锁特殊样式",
    "Stile speciale sbloccato"
  ],
  "Ya podés usar la distribución, el fondo ilustrado y las partículas RGB.": [
    "You can now use the layout, illustrated background and RGB particles.",
    "Ya podés usar la distribución, el fondo ilustrado y las partículas RGB.",
    "レイアウト、イラスト背景、RGBパーティクルを利用できます。",
    "现在可以使用布局、插画背景和 RGB 粒子。",
    "Ora puoi usare il layout, lo sfondo illustrato e le particelle RGB."
  ],
  "Galería de la comunidad": [
    "Community gallery",
    "Galería de la comunidad",
    "コミュニティギャラリー",
    "社区画廊",
    "Galleria della community"
  ],
  "Compartí tus ilustraciones y descubrí los fanarts destacados de Molly.": [
    "Share your illustrations and discover Molly's featured fan art.",
    "Compartí tus ilustraciones y descubrí los fanarts destacados de Molly.",
    "イラストを共有して、Mollyの注目ファンアートを見つけましょう。",
    "分享你的插画并发现 Molly 精选同人作品。",
    "Condividi le tue illustrazioni e scopri le fan art in evidenza di Molly."
  ],
  "Abrir fanarts": [
    "Open fan art",
    "Abrir fanarts",
    "ファンアートを開く",
    "打开同人作品",
    "Apri fan art"
  ],
  "Documentación funcional · guía de usuario y administración": [
    "Product documentation · user and admin guide",
    "Documentación funcional · guía de usuario y administración",
    "製品ドキュメント · ユーザー・管理者ガイド",
    "产品文档 · 用户与管理员指南",
    "Documentazione del prodotto · guida utente e amministratore"
  ],
  "Todo Molly, explicado paso a paso.": [
    "Molly, explained step by step.",
    "Todo Molly, explicado paso a paso.",
    "Mollyをステップごとに解説します。",
    "一步步了解 Molly。",
    "Molly, spiegata passo dopo passo."
  ],
  "Índice de contenidos": [
    "Contents",
    "Índice de contenidos",
    "目次",
    "目录",
    "Indice dei contenuti"
  ],
  "Primeros pasos": [
    "Getting started",
    "Primeros pasos",
    "はじめに",
    "入门指南",
    "Per iniziare"
  ],
  "Catálogo de comandos": [
    "Command catalogue",
    "Catálogo de comandos",
    "コマンド一覧",
    "命令目录",
    "Catalogo dei comandi"
  ],
  "Recorrido del dashboard": [
    "Dashboard overview",
    "Recorrido del dashboard",
    "ダッシュボードの概要",
    "控制面板概览",
    "Panoramica della dashboard"
  ],
  "Permisos e intents": [
    "Permissions and intents",
    "Permisos e intents",
    "権限とインテント",
    "权限与意图",
    "Permessi e intent"
  ],
  "Diagnóstico": [
    "Troubleshooting",
    "Diagnóstico",
    "トラブルシューティング",
    "故障排除",
    "Risoluzione dei problemi"
  ],
  "Galería": [
    "Gallery",
    "Galería",
    "ギャラリー",
    "画廊",
    "Galleria"
  ],
  "Privacidad y datos": [
    "Privacy and data",
    "Privacidad y datos",
    "プライバシーとデータ",
    "隐私与数据",
    "Privacy e dati"
  ],
  "Términos": [
    "Terms",
    "Términos",
    "利用規約",
    "条款",
    "Termini"
  ],
  "No hay servidores para mostrar.": [
    "There are no servers to display.",
    "No hay servidores para mostrar.",
    "表示するサーバーはありません。",
    "没有可显示的服务器。",
    "Non ci sono server da mostrare."
  ],
  "Aún no hay servidores registrados.": [
    "No servers have been listed yet.",
    "Aún no hay servidores registrados.",
    "まだ登録されたサーバーはありません。",
    "尚未登记任何服务器。",
    "Non ci sono ancora server registrati."
  ],
  "No se pudo completar la solicitud.": [
    "The request could not be completed.",
    "No se pudo completar la solicitud.",
    "リクエストを完了できませんでした。",
    "无法完成请求。",
    "Impossibile completare la richiesta."
  ],
  "La sesión ha caducado. Inicia sesión de nuevo.": [
    "Your session has expired. Please sign in again.",
    "La sesión ha caducado. Inicia sesión de nuevo.",
    "セッションの有効期限が切れました。もう一度ログインしてください。",
    "会话已过期，请重新登录。",
    "La sessione è scaduta. Accedi di nuovo."
  ],
  "Selecciona una opción": [
    "Choose an option",
    "Selecciona una opción",
    "オプションを選択",
    "选择一个选项",
    "Seleziona un'opzione"
  ],
  "Selecciona un canal": [
    "Select a channel",
    "Selecciona un canal",
    "チャンネルを選択",
    "选择频道",
    "Seleziona un canale"
  ],
  "Selecciona un rol": [
    "Select a role",
    "Selecciona un rol",
    "ロールを選択",
    "选择身份组",
    "Seleziona un ruolo"
  ],
  "Nombre": [
    "Name",
    "Nombre",
    "名前",
    "名称",
    "Nome"
  ],
  "Fecha": [
    "Date",
    "Fecha",
    "日付",
    "日期",
    "Data"
  ],
  "Hora": [
    "Time",
    "Hora",
    "時刻",
    "时间",
    "Ora"
  ],
  "Estado del servidor": [
    "Server status",
    "Estado del servidor",
    "サーバーの状態",
    "服务器状态",
    "Stato del server"
  ],
  "Mi perfil": [
    "My profile",
    "Mi perfil",
    "マイプロフィール",
    "我的个人资料",
    "Il mio profilo"
  ],
  "Tu perfil": [
    "Your profile",
    "Tu perfil",
    "あなたのプロフィール",
    "你的个人资料",
    "Il tuo profilo"
  ],
  "Perfil público": [
    "Public profile",
    "Perfil público",
    "公開プロフィール",
    "公开个人资料",
    "Profilo pubblico"
  ],
  "Personalizar perfil": [
    "Customise profile",
    "Personalizar perfil",
    "プロフィールをカスタマイズ",
    "自定义个人资料",
    "Personalizza profilo"
  ],
  "No hay actividad reciente.": [
    "No recent activity.",
    "No hay actividad reciente.",
    "最近のアクティビティはありません。",
    "没有近期活动。",
    "Nessuna attività recente."
  ],
  "No hay interacciones registradas.": [
    "No interactions have been recorded.",
    "No hay interacciones registradas.",
    "インタラクションは記録されていません。",
    "尚无互动记录。",
    "Nessuna interazione registrata."
  ],
  "No hay datos disponibles.": [
    "No data available.",
    "No hay datos disponibles.",
    "利用可能なデータはありません。",
    "没有可用数据。",
    "Nessun dato disponibile."
  ],
  "Aplicar": [
    "Apply",
    "Aplicar",
    "適用",
    "应用",
    "Applica"
  ],
  "Guardar y continuar": [
    "Save and continue",
    "Guardar y continuar",
    "保存して続行",
    "保存并继续",
    "Salva e continua"
  ],
  "Configuración": [
    "Settings",
    "Configuración",
    "設定",
    "设置",
    "Impostazioni"
  ],
  "Apariencia": [
    "Appearance",
    "Apariencia",
    "外観",
    "外观",
    "Aspetto"
  ],
  "Notificaciones": [
    "Notifications",
    "Notificaciones",
    "通知",
    "通知",
    "Notifiche"
  ],
  "General": [
    "General",
    "General",
    "一般",
    "常规",
    "Generale"
  ],
  "Comunidad y mensajes": [
    "Community and messages",
    "Comunidad y mensajes",
    "コミュニティとメッセージ",
    "社区与消息",
    "Community e messaggi"
  ],
  "Seguridad y moderación": [
    "Security and moderation",
    "Seguridad y moderación",
    "セキュリティとモデレーション",
    "安全与管理",
    "Sicurezza e moderazione"
  ],
  "XP y rangos": [
    "XP and ranks",
    "XP y rangos",
    "XPとランク",
    "经验与等级",
    "XP e classifiche"
  ],
  "Tickets": [
    "Tickets",
    "Tickets",
    "チケット",
    "工单",
    "Ticket"
  ],
  "Economía global": [
    "Global economy",
    "Economía global",
    "グローバル経済",
    "全局经济",
    "Economia globale"
  ],
  "Herramientas del servidor": [
    "Server tools",
    "Herramientas del servidor",
    "サーバーツール",
    "服务器工具",
    "Strumenti del server"
  ],
  "Inicio y configuración": [
    "Home and settings",
    "Inicio y configuración",
    "ホームと設定",
    "主页与设置",
    "Home e impostazioni"
  ],
  "Centro de control": [
    "Control centre",
    "Centro de control",
    "コントロールセンター",
    "控制中心",
    "Centro di controllo"
  ],
  "Panel de administración": [
    "Administration dashboard",
    "Panel de administración",
    "管理ダッシュボード",
    "管理控制面板",
    "Dashboard amministrativo"
  ],
  "Panel principal": [
    "Main dashboard",
    "Panel principal",
    "メインダッシュボード",
    "主控制面板",
    "Dashboard principale"
  ],
  "Bienvenida": [
    "Welcome",
    "Bienvenida",
    "ようこそ",
    "欢迎",
    "Benvenuto"
  ],
  "Despedida": [
    "Goodbye",
    "Despedida",
    "お別れ",
    "告别",
    "Addio"
  ],
  "Boosts": [
    "Boosts",
    "Boosts",
    "ブースト",
    "助力",
    "Boost"
  ],
  "Moderación": [
    "Moderation",
    "Moderación",
    "モデレーション",
    "管理",
    "Moderazione"
  ],
  "Experiencia y niveles": [
    "Experience and levels",
    "Experiencia y niveles",
    "経験値とレベル",
    "经验与等级",
    "Esperienza e livelli"
  ],
  "Registro": [
    "Registration",
    "Registro",
    "登録",
    "注册",
    "Registrazione"
  ],
  "Visibilidad": [
    "Visibility",
    "Visibilidad",
    "公開設定",
    "可见性",
    "Visibilità"
  ],
  "Invitaciones": [
    "Invites",
    "Invitaciones",
    "招待",
    "邀请",
    "Inviti"
  ],
  "Registros": [
    "Logs",
    "Registros",
    "ログ",
    "日志",
    "Registri"
  ],
  "Formularios": [
    "Forms",
    "Formularios",
    "フォーム",
    "表单",
    "Moduli"
  ],
  "Respuestas": [
    "Responses",
    "Respuestas",
    "回答",
    "回复",
    "Risposte"
  ],
  "Solicitudes": [
    "Applications",
    "Solicitudes",
    "申請",
    "申请",
    "Richieste"
  ],
  "Servidor": [
    "Server",
    "Servidor",
    "サーバー",
    "服务器",
    "Server"
  ],
  "Mi servidor": [
    "My server",
    "Mi servidor",
    "マイサーバー",
    "我的服务器",
    "Il mio server"
  ],
  "Nombre del servidor": [
    "Server name",
    "Nombre del servidor",
    "サーバー名",
    "服务器名称",
    "Nome del server"
  ],
  "Información del servidor": [
    "Server information",
    "Información del servidor",
    "サーバー情報",
    "服务器信息",
    "Informazioni sul server"
  ],
  "Editar información": [
    "Edit information",
    "Editar información",
    "情報を編集",
    "编辑信息",
    "Modifica informazioni"
  ],
  "Descartar cambios": [
    "Discard changes",
    "Descartar cambios",
    "変更を破棄",
    "放弃更改",
    "Annulla modifiche"
  ],
  "Sin cambios pendientes": [
    "No pending changes",
    "Sin cambios pendientes",
    "保留中の変更はありません",
    "没有待处理的更改",
    "Nessuna modifica in sospeso"
  ],
  "Estado del servicio": [
    "Service status",
    "Estado del servicio",
    "サービスの状態",
    "服务状态",
    "Stato del servizio"
  ],
  "En línea": [
    "Online",
    "En línea",
    "オンライン",
    "在线",
    "Online"
  ],
  "Desconectado": [
    "Offline",
    "Desconectado",
    "オフライン",
    "离线",
    "Offline"
  ],
  "Conectado": [
    "Connected",
    "Conectado",
    "接続済み",
    "已连接",
    "Connesso"
  ],
  "Desconectar": [
    "Disconnect",
    "Desconectar",
    "切断",
    "断开连接",
    "Disconnetti"
  ],
  "Conectar": [
    "Connect",
    "Conectar",
    "接続",
    "连接",
    "Connetti"
  ],
  "Recargar": [
    "Reload",
    "Recargar",
    "再読み込み",
    "重新加载",
    "Ricarica"
  ],
  "Actualizar": [
    "Refresh",
    "Actualizar",
    "更新",
    "刷新",
    "Aggiorna"
  ],
  "Sincronizar": [
    "Synchronise",
    "Sincronizar",
    "同期",
    "同步",
    "Sincronizza"
  ],
  "Administrar servidor": [
    "Manage server",
    "Administrar servidor",
    "サーバーを管理",
    "管理服务器",
    "Gestisci server"
  ],
  "Abrir dashboard": [
    "Open dashboard",
    "Abrir dashboard",
    "ダッシュボードを開く",
    "打开控制面板",
    "Apri dashboard"
  ],
  "Selecciona un servidor para continuar.": [
    "Select a server to continue.",
    "Selecciona un servidor para continuar.",
    "続行するサーバーを選択してください。",
    "选择服务器以继续。",
    "Seleziona un server per continuare."
  ],
  "No tienes permisos para administrar este servidor.": [
    "You do not have permission to manage this server.",
    "No tienes permisos para administrar este servidor.",
    "このサーバーを管理する権限がありません。",
    "你没有管理此服务器的权限。",
    "Non hai i permessi per gestire questo server."
  ],
  "Este servidor todavía no está registrado.": [
    "This server has not been listed yet.",
    "Este servidor todavía no está registrado.",
    "このサーバーはまだ登録されていません。",
    "此服务器尚未登记。",
    "Questo server non è ancora registrato."
  ],
  "Servidor registrado correctamente.": [
    "Server listed successfully.",
    "Servidor registrado correctamente.",
    "サーバーを登録しました。",
    "服务器登记成功。",
    "Server registrato correttamente."
  ],
  "Explorar servidores": [
    "Explore servers",
    "Explorar servidores",
    "サーバーを探す",
    "浏览服务器",
    "Esplora server"
  ],
  "Descubrir comunidades": [
    "Discover communities",
    "Descubrir comunidades",
    "コミュニティを見つける",
    "发现社区",
    "Scopri community"
  ],
  "Sin resultados": [
    "No results",
    "Sin resultados",
    "結果なし",
    "没有结果",
    "Nessun risultato"
  ],
  "Prueba con otra búsqueda.": [
    "Try another search.",
    "Prueba con otra búsqueda.",
    "別の検索をお試しください。",
    "请尝试其他搜索。",
    "Prova un'altra ricerca."
  ],
  "Cargando contenido…": [
    "Loading content…",
    "Cargando contenido…",
    "コンテンツを読み込み中…",
    "正在加载内容…",
    "Caricamento contenuti…"
  ],
  "Algo salió mal. Inténtalo de nuevo.": [
    "Something went wrong. Please try again.",
    "Algo salió mal. Inténtalo de nuevo.",
    "問題が発生しました。もう一度お試しください。",
    "出了点问题，请重试。",
    "Qualcosa è andato storto. Riprova."
  ],
  "Se produjo un error al cargar los datos.": [
    "An error occurred while loading the data.",
    "Se produjo un error al cargar los datos.",
    "データの読み込み中にエラーが発生しました。",
    "加载数据时发生错误。",
    "Si è verificato un errore durante il caricamento dei dati."
  ],
  "Se produjo un error al guardar los cambios.": [
    "An error occurred while saving the changes.",
    "Se produjo un error al guardar los cambios.",
    "変更の保存中にエラーが発生しました。",
    "保存更改时发生错误。",
    "Si è verificato un errore durante il salvataggio delle modifiche."
  ],
  "¿Estás seguro?": [
    "Are you sure?",
    "¿Estás seguro?",
    "よろしいですか？",
    "确定吗？",
    "Sei sicuro?"
  ],
  "Esta acción no se puede deshacer.": [
    "This action cannot be undone.",
    "Esta acción no se puede deshacer.",
    "この操作は取り消せません。",
    "此操作无法撤销。",
    "Questa azione non può essere annullata."
  ],
  "Confirmar": [
    "Confirm",
    "Confirmar",
    "確認",
    "确认",
    "Conferma"
  ],
  "Continuar": [
    "Continue",
    "Continuar",
    "続行",
    "继续",
    "Continua"
  ],
  "Guardar perfil": [
    "Save profile",
    "Guardar perfil",
    "プロフィールを保存",
    "保存个人资料",
    "Salva profilo"
  ],
  "Personalizar": [
    "Customise",
    "Personalizar",
    "カスタマイズ",
    "自定义",
    "Personalizza"
  ],
  "Personalización": [
    "Customisation",
    "Personalización",
    "カスタマイズ",
    "自定义",
    "Personalizzazione"
  ],
  "Preferencias de cuenta": [
    "Account preferences",
    "Preferencias de cuenta",
    "アカウント設定",
    "账户偏好设置",
    "Preferenze account"
  ],
  "Preferencias del sitio": [
    "Site preferences",
    "Preferencias del sitio",
    "サイト設定",
    "网站偏好设置",
    "Preferenze del sito"
  ],
  "Idioma de la página": [
    "Page language",
    "Idioma de la página",
    "ページの言語",
    "页面语言",
    "Lingua della pagina"
  ],
  "Selecciona tu idioma preferido.": [
    "Choose your preferred language.",
    "Selecciona tu idioma preferido.",
    "希望する言語を選択してください。",
    "选择你偏好的语言。",
    "Scegli la lingua preferita."
  ],
  "English (United Kingdom)": [
    "English (United Kingdom)",
    "English (United Kingdom)",
    "英語（英国）",
    "英语（英国）",
    "Inglese (Regno Unito)"
  ],
  "Español (Latinoamérica)": [
    "Spanish (Latin America)",
    "Español (Latinoamérica)",
    "スペイン語（ラテンアメリカ）",
    "西班牙语（拉丁美洲）",
    "Spagnolo (America Latina)"
  ],
  "日本語": [
    "Japanese",
    "日本語",
    "日本語",
    "日语",
    "Giapponese"
  ],
  "简体中文": [
    "Simplified Chinese",
    "简体中文",
    "簡体字中国語",
    "简体中文",
    "Cinese semplificato"
  ],
  "Italiano": [
    "Italian",
    "Italiano",
    "イタリア語",
    "意大利语",
    "Italiano"
  ],
  "Idioma guardado correctamente.": [
    "Language saved successfully.",
    "Idioma guardado correctamente.",
    "言語を保存しました。",
    "语言已成功保存。",
    "Lingua salvata correttamente."
  ],
  "Las preferencias se guardaron correctamente.": [
    "Preferences saved successfully.",
    "Las preferencias se guardaron correctamente.",
    "設定を保存しました。",
    "偏好设置已成功保存。",
    "Preferenze salvate correttamente."
  ],
  "Tu cuenta": [
    "Your account",
    "Tu cuenta",
    "あなたのアカウント",
    "你的账户",
    "Il tuo account"
  ],
  "Tu perfil público": [
    "Your public profile",
    "Tu perfil público",
    "公開プロフィール",
    "你的公开个人资料",
    "Il tuo profilo pubblico"
  ],
  "Usuarios": [
    "Users",
    "Usuarios",
    "ユーザー",
    "用户",
    "Utenti"
  ],
  "Miembros en línea": [
    "Online members",
    "Miembros en línea",
    "オンラインメンバー",
    "在线成员",
    "Membri online"
  ],
  "Actividad reciente": [
    "Recent activity",
    "Actividad reciente",
    "最近のアクティビティ",
    "近期活动",
    "Attività recente"
  ],
  "Estadísticas": [
    "Statistics",
    "Estadísticas",
    "統計",
    "统计",
    "Statistiche"
  ],
  "Total de miembros": [
    "Total members",
    "Total de miembros",
    "メンバー総数",
    "成员总数",
    "Membri totali"
  ],
  "Total de servidores": [
    "Total servers",
    "Total de servidores",
    "サーバー総数",
    "服务器总数",
    "Server totali"
  ],
  "Ver detalles": [
    "View details",
    "Ver detalles",
    "詳細を見る",
    "查看详情",
    "Visualizza dettagli"
  ],
  "Leer más": [
    "Read more",
    "Leer más",
    "続きを読む",
    "阅读更多",
    "Leggi di più"
  ],
  "Mostrar menos": [
    "Show less",
    "Mostrar menos",
    "表示を減らす",
    "收起",
    "Mostra meno"
  ],
  "Copiar enlace": [
    "Copy link",
    "Copiar enlace",
    "リンクをコピー",
    "复制链接",
    "Copia link"
  ],
  "Enlace copiado.": [
    "Link copied.",
    "Enlace copiado.",
    "リンクをコピーしました。",
    "链接已复制。",
    "Link copiato."
  ],
  "Compartir": [
    "Share",
    "Compartir",
    "共有",
    "分享",
    "Condividi"
  ],
  "Compartir perfil": [
    "Share profile",
    "Compartir perfil",
    "プロフィールを共有",
    "分享个人资料",
    "Condividi profilo"
  ],
  "Reportar": [
    "Report",
    "Reportar",
    "報告",
    "举报",
    "Segnala"
  ],
  "Bloquear": [
    "Block",
    "Bloquear",
    "ブロック",
    "屏蔽",
    "Blocca"
  ],
  "Desbloquear": [
    "Unblock",
    "Desbloquear",
    "ブロック解除",
    "取消屏蔽",
    "Sblocca"
  ],
  "Enviar": [
    "Send",
    "Enviar",
    "送信",
    "发送",
    "Invia"
  ],
  "Enviar mensaje": [
    "Send message",
    "Enviar mensaje",
    "メッセージを送信",
    "发送消息",
    "Invia messaggio"
  ],
  "Escribe un mensaje…": [
    "Write a message…",
    "Escribe un mensaje…",
    "メッセージを入力…",
    "输入消息…",
    "Scrivi un messaggio…"
  ],
  "Escribe aquí…": [
    "Write here…",
    "Escribe aquí…",
    "ここに入力…",
    "在此输入…",
    "Scrivi qui…"
  ],
  "Selecciona una imagen.": [
    "Choose an image.",
    "Selecciona una imagen.",
    "画像を選択してください。",
    "选择图片。",
    "Seleziona un'immagine."
  ],
  "Eliminar publicación": [
    "Delete post",
    "Eliminar publicación",
    "投稿を削除",
    "删除帖子",
    "Elimina post"
  ],
  "Editar publicación": [
    "Edit post",
    "Editar publicación",
    "投稿を編集",
    "编辑帖子",
    "Modifica post"
  ],
  "Publicar actualización": [
    "Publish update",
    "Publicar actualización",
    "更新を投稿",
    "发布动态",
    "Pubblica aggiornamento"
  ],
  "Tu biografía": [
    "Your biography",
    "Tu biografía",
    "自己紹介",
    "你的简介",
    "La tua biografia"
  ],
  "Escribe una breve descripción sobre ti.": [
    "Write a short description about yourself.",
    "Escribe una breve descripción sobre ti.",
    "自己紹介を簡単に入力してください。",
    "写一段简短的自我介绍。",
    "Scrivi una breve descrizione di te."
  ],
  "Avatar": [
    "Avatar",
    "Avatar",
    "アバター",
    "头像",
    "Avatar"
  ],
  "Banner": [
    "Banner",
    "Banner",
    "バナー",
    "横幅",
    "Banner"
  ],
  "Fondo": [
    "Background",
    "Fondo",
    "背景",
    "背景",
    "Sfondo"
  ],
  "Guardar imagen": [
    "Save image",
    "Guardar imagen",
    "画像を保存",
    "保存图片",
    "Salva immagine"
  ],
  "Subir imagen": [
    "Upload image",
    "Subir imagen",
    "画像をアップロード",
    "上传图片",
    "Carica immagine"
  ],
  "Arrastra aquí tu archivo": [
    "Drag your file here",
    "Arrastra aquí tu archivo",
    "ここにファイルをドラッグ",
    "将文件拖到这里",
    "Trascina qui il file"
  ],
  "Formatos admitidos": [
    "Supported formats",
    "Formatos admitidos",
    "対応形式",
    "支持的格式",
    "Formati supportati"
  ],
  "Tamaño máximo": [
    "Maximum size",
    "Tamaño máximo",
    "最大サイズ",
    "最大大小",
    "Dimensione massima"
  ],
  "Perfil actualizado.": [
    "Profile updated.",
    "Perfil actualizado.",
    "プロフィールを更新しました。",
    "个人资料已更新。",
    "Profilo aggiornato."
  ],
  "Publicación eliminada.": [
    "Post deleted.",
    "Publicación eliminada.",
    "投稿を削除しました。",
    "帖子已删除。",
    "Post eliminato."
  ],
  "Publicación guardada.": [
    "Post saved.",
    "Publicación guardada.",
    "投稿を保存しました。",
    "帖子已保存。",
    "Post salvato."
  ],
  "Configuración guardada.": [
    "Settings saved.",
    "Configuración guardada.",
    "設定を保存しました。",
    "设置已保存。",
    "Impostazioni salvate."
  ],
  "Sin actividad reciente.": [
    "No recent activity.",
    "Sin actividad reciente.",
    "最近のアクティビティはありません。",
    "没有近期活动。",
    "Nessuna attività recente."
  ],
  "Sin miembros para mostrar.": [
    "No members to display.",
    "Sin miembros para mostrar.",
    "表示するメンバーはいません。",
    "没有可显示的成员。",
    "Nessun membro da mostrare."
  ],
  "Sin datos disponibles.": [
    "No data available.",
    "Sin datos disponibles.",
    "利用可能なデータはありません。",
    "没有可用数据。",
    "Nessun dato disponibile."
  ],
  "Saldo": [
    "Balance",
    "Saldo",
    "残高",
    "余额",
    "Saldo"
  ],
  "Tienda": [
    "Shop",
    "Tienda",
    "ショップ",
    "商店",
    "Negozio"
  ],
  "Comprar": [
    "Buy",
    "Comprar",
    "購入",
    "购买",
    "Acquista"
  ],
  "Vender": [
    "Sell",
    "Vender",
    "売却",
    "出售",
    "Vendi"
  ],
  "Recompensa diaria": [
    "Daily reward",
    "Recompensa diaria",
    "デイリー報酬",
    "每日奖励",
    "Ricompensa giornaliera"
  ],
  "Clasificación": [
    "Leaderboard",
    "Clasificación",
    "ランキング",
    "排行榜",
    "Classifica"
  ],
  "Crear ticket": [
    "Create ticket",
    "Crear ticket",
    "チケットを作成",
    "创建工单",
    "Crea ticket"
  ],
  "Mis tickets": [
    "My tickets",
    "Mis tickets",
    "マイチケット",
    "我的工单",
    "I miei ticket"
  ],
  "Abierto": [
    "Open",
    "Abierto",
    "開いている",
    "打开",
    "Aperto"
  ],
  "Cerrado": [
    "Closed",
    "Cerrado",
    "閉じた",
    "已关闭",
    "Chiuso"
  ],
  "En revisión": [
    "Under review",
    "En revisión",
    "審査中",
    "审核中",
    "In revisione"
  ],
  "Enviar solicitud": [
    "Submit application",
    "Enviar solicitud",
    "申請を送信",
    "提交申请",
    "Invia richiesta"
  ],
  "Aplicaciones": [
    "Applications",
    "Aplicaciones",
    "申請",
    "申请",
    "Candidature"
  ],
  "Enviar respuesta": [
    "Send response",
    "Enviar respuesta",
    "返信を送信",
    "发送回复",
    "Invia risposta"
  ],
  "Documentación y ayuda": [
    "Documentation and help",
    "Documentación y ayuda",
    "ドキュメントとヘルプ",
    "文档与帮助",
    "Documentazione e assistenza"
  ],
  "Política de privacidad": [
    "Privacy policy",
    "Política de privacidad",
    "プライバシーポリシー",
    "隐私政策",
    "Informativa sulla privacy"
  ],
  "Términos del servicio": [
    "Terms of service",
    "Términos del servicio",
    "利用規約",
    "服务条款",
    "Termini di servizio"
  ],
  "Leer documentación": [
    "Read documentation",
    "Leer documentación",
    "ドキュメントを読む",
    "阅读文档",
    "Leggi la documentazione"
  ],
  "Centro de ayuda": [
    "Help centre",
    "Centro de ayuda",
    "ヘルプセンター",
    "帮助中心",
    "Centro assistenza"
  ],
  "Explora todas las funciones de Molly.": [
    "Explore all Molly features.",
    "Explora todas las funciones de Molly.",
    "Mollyのすべての機能を確認しましょう。",
    "探索 Molly 的所有功能。",
    "Esplora tutte le funzionalità di Molly."
  ],
  "Descubre las herramientas disponibles para tu servidor.": [
    "Discover the tools available for your server.",
    "Descubre las herramientas disponibles para tu servidor.",
    "サーバーで利用できるツールを確認しましょう。",
    "发现服务器可用的工具。",
    "Scopri gli strumenti disponibili per il tuo server."
  ],
  "Seguridad avanzada": [
    "Advanced security",
    "Seguridad avanzada",
    "高度なセキュリティ",
    "高级安全",
    "Sicurezza avanzata"
  ],
  "Protección automática": [
    "Automatic protection",
    "Protección automática",
    "自動保護",
    "自动防护",
    "Protezione automatica"
  ],
  "Registros y expedientes": [
    "Logs and cases",
    "Registros y expedientes",
    "ログとケース",
    "日志与记录",
    "Registri e casi"
  ],
  "Contadores": [
    "Counters",
    "Contadores",
    "カウンター",
    "计数器",
    "Contatori"
  ],
  "Autorreacciones": [
    "Auto-reactions",
    "Autorreacciones",
    "自動リアクション",
    "自动回应",
    "Reazioni automatiche"
  ],
  "Formularios de solicitud": [
    "Application forms",
    "Formularios de solicitud",
    "申請フォーム",
    "申请表",
    "Moduli di candidatura"
  ],
  "Roles por reacción": [
    "Reaction roles",
    "Roles por reacción",
    "リアクションロール",
    "反应身份组",
    "Ruoli tramite reazioni"
  ],
  "Configuración del servidor": [
    "Server settings",
    "Configuración del servidor",
    "サーバー設定",
    "服务器设置",
    "Impostazioni server"
  ],
  "Sin configurar": [
    "Not configured",
    "Sin configurar",
    "未設定",
    "未配置",
    "Non configurato"
  ],
  "Activado": [
    "Enabled",
    "Activado",
    "有効",
    "已启用",
    "Attivato"
  ],
  "Desactivado": [
    "Disabled",
    "Desactivado",
    "無効",
    "已停用",
    "Disattivato"
  ],
  "Añadir": [
    "Add",
    "Añadir",
    "追加",
    "添加",
    "Aggiungi"
  ],
  "Quitar": [
    "Remove",
    "Quitar",
    "削除",
    "移除",
    "Rimuovi"
  ],
  "Revisar": [
    "Review",
    "Revisar",
    "確認",
    "审核",
    "Rivedi"
  ]
};

  const dictionaries = Object.fromEntries(locales.map((locale,index)=>[locale,Object.fromEntries(Object.entries(entries).map(([source,values])=>[source,values[index]]))]));
  const languageStorageKey = "molly_web_language_v1";
  const skipSelector = "script,style,textarea,code,pre,[data-no-translate],[data-user-content],[data-custom-content],[contenteditable='true'],.user-content,.profile-bio,.user-bio,.server-description,.custom-embed-content";
  let activeLocale = "en-GB";
  let dictionary = dictionaries[activeLocale] || {};

  function translateValue(value, exactOnly=false) {
    if (typeof value !== "string" || !value.trim()) return value;
    const source = value.trim();
    if (dictionary[source] && dictionary[source] !== source) return value.replace(source,dictionary[source]);
    if (exactOnly) return value;
    let result = value;
    const keys = Object.keys(dictionary).filter(key=>key.length>2 && dictionary[key] && dictionary[key]!==key).sort((a,b)=>b.length-a.length);
    for (const key of keys) result = result.split(key).join(dictionary[key]);
    return result;
  }

  function shouldSkip(element) {
    return Boolean(element?.closest?.(skipSelector));
  }

  function applyText(node) {
    if (!node || node.nodeType !== Node.TEXT_NODE || shouldSkip(node.parentElement)) return;
    const next = translateValue(node.nodeValue || "");
    if (next !== node.nodeValue) node.nodeValue = next;
  }

  function applyAttributes(element) {
    if (!element || element.nodeType !== Node.ELEMENT_NODE || shouldSkip(element)) return;
    for (const attribute of ["placeholder","title","aria-label","alt","value"]) {
      const current = element.getAttribute?.(attribute);
      if (current) {
        const next = translateValue(current,true);
        if (next !== current) element.setAttribute(attribute,next);
      }
    }
  }

  function walk(root) {
    if (!root) return;
    if (root.nodeType === Node.TEXT_NODE) { applyText(root); return; }
    if (root.nodeType !== Node.ELEMENT_NODE && root !== document) return;
    if (root.nodeType === Node.ELEMENT_NODE && shouldSkip(root)) return;
    const walker = document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{
      acceptNode(node) {
        if (shouldSkip(node.parentElement)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const nodes=[];
    while(walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(applyText);
    if (root.querySelectorAll) {
      root.querySelectorAll("*").forEach(applyAttributes);
      applyAttributes(root);
    }
  }

  async function resolveLocale() {
    let locale = "en-GB";
    try {
      const stored = localStorage.getItem(languageStorageKey);
      if (locales.includes(stored)) locale = stored;
    } catch {}
    try {
      const response = await fetch("/api/preferences",{credentials:"same-origin",cache:"no-store"});
      if (response.ok) {
        const preferences = await response.json();
        if (locales.includes(preferences.language)) locale = preferences.language;
      }
    } catch {}
    return locale;
  }

  async function start() {
    activeLocale = await resolveLocale();
    dictionary = dictionaries[activeLocale] || dictionaries["en-GB"];
    document.documentElement.lang = activeLocale;
    document.documentElement.dataset.language = activeLocale;
    window.MollyI18n = {
      get language(){ return activeLocale; },
      translate(value){ return translateValue(String(value ?? "")); },
      refresh(root=document.body){ walk(root); }
    };
    walk(document.body);
    const observer = new MutationObserver(records => {
      for (const record of records) {
        if (record.type === "childList") {
          for (const node of record.addedNodes) walk(node);
        } else if (record.type === "characterData") {
          applyText(record.target);
        } else if (record.type === "attributes") {
          applyAttributes(record.target);
        }
      }
    });
    observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:["placeholder","title","aria-label","alt","value"]});
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",start,{once:true});
  else start();
})();
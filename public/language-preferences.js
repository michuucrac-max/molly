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

  Object.assign(entries, {"Una compañera para tu servidor":["A companion for your server","Una compañera para tu servidor","あなたのサーバーのパートナー","陪伴你的服务器","Una compagna per il tuo server"],"Conocé Molly: una bot de Discord que reúne herramientas de administración, organización y entretenimiento para que tu comunidad tenga todo lo que necesita en un mismo lugar.":["Meet Molly: a Discord bot bringing together administration, organisation and entertainment tools so your community has everything it needs in one place.","Conocé Molly: una bot de Discord que reúne herramientas de administración, organización y entretenimiento para que tu comunidad tenga todo lo que necesita en un mismo lugar.","Mollyは、管理、整理、エンターテインメントのツールをひとつにまとめ、コミュニティに必要な機能を提供するDiscordボットです。","认识 Molly：一款整合管理、组织和娱乐工具的 Discord 机器人，让你的社区在一个地方拥有所需功能。","Scopri Molly: un bot Discord che riunisce strumenti di gestione, organizzazione e intrattenimento per offrire alla tua community tutto ciò di cui ha bisogno."],"✨ Hecha con cariño":["✨ Made with care","✨ Hecha con cariño","✨ 心を込めて制作","✨ 用心打造","✨ Realizzata con cura"],"Un conjunto de herramientas para ayudarte a administrar tu servidor y crear un espacio más organizado, activo y divertido.":["A set of tools to help you manage your server and create a more organised, active and enjoyable space.","Un conjunto de herramientas para ayudarte a administrar tu servidor y crear un espacio más organizado, activo y divertido.","サーバーを管理し、より整理され、活発で楽しい場所を作るためのツールです。","一套帮助你管理服务器并打造更有序、更活跃、更有趣空间的工具。","Un insieme di strumenti per gestire il tuo server e creare uno spazio più organizzato, attivo e divertente."],"Moderación y seguridad":["Moderation and security","Moderación y seguridad","モデレーションとセキュリティ","管理与安全","Moderazione e sicurezza"],"Herramientas de administración, moderación y compatibilidad con los eventos de AutoMod de Discord.":["Administration and moderation tools, with support for Discord AutoMod events.","Herramientas de administración, moderación y compatibilidad con los eventos de AutoMod de Discord.","管理・モデレーションツールとDiscord AutoModイベントへの対応。","管理和审核工具，并兼容 Discord AutoMod 事件。","Strumenti di amministrazione e moderazione, compatibili con gli eventi AutoMod di Discord."],"Organizá consultas y solicitudes mediante un sistema de soporte con interacciones.":["Organise enquiries and requests through an interactive support system.","Organizá consultas y solicitudes mediante un sistema de soporte con interacciones.","インタラクティブなサポートシステムで問い合わせや申請を整理できます。","通过交互式支持系统整理咨询和请求。","Organizza domande e richieste tramite un sistema di assistenza interattivo."],"Economía y trabajos":["Economy and jobs","Economía y trabajos","経済と仕事","经济与工作","Economia e lavori"],"Una experiencia de economía con saldo, trabajos y opciones para participar.":["An economy experience with balances, jobs and ways to take part.","Una experiencia de economía con saldo, trabajos y opciones para participar.","残高や仕事、参加できるアクティビティを備えた経済システムです。","包含余额、工作和参与活动选项的经济系统。","Un sistema economico con saldo, lavori e varie attività."],"Perfiles sociales, experiencia y herramientas que acompañan la actividad de los miembros.":["Social profiles, experience and tools that support member activity.","Perfiles sociales, experiencia y herramientas que acompañan la actividad de los miembros.","メンバーの活動を支えるソーシャルプロフィール、経験値、各種ツール。","社交资料、经验值和辅助成员活动的工具。","Profili social, esperienza e strumenti per accompagnare l'attività dei membri."],"Un panel de configuración con controles para que el equipo administre las funciones disponibles.":["A settings dashboard with controls for your team to manage the available features.","Un panel de configuración con controles para que el equipo administre las funciones disponibles.","チームが利用可能な機能を管理できる設定ダッシュボードです。","提供设置控制面板，方便团队管理可用功能。","Un pannello di configurazione con controlli per gestire le funzioni disponibili."],"Configurá herramientas de comunidad, mensajes y utilidades desde los sistemas disponibles.":["Configure community tools, messages and utilities using the available systems.","Configurá herramientas de comunidad, mensajes y utilidades desde los sistemas disponibles.","利用可能なシステムからコミュニティツール、メッセージ、ユーティリティを設定できます。","通过可用系统配置社区工具、消息和实用功能。","Configura strumenti community, messaggi e utilità tramite i sistemi disponibili."],"Un poquito sobre mí":["A little about me","Un poquito sobre mí","私について","关于我","Qualcosa su di me"],"Más que una bot, una compañera.":["More than a bot, a companion.","Más que una bot, una compañera.","単なるボットではなく、パートナーです。","不只是机器人，更是伙伴。","Più di un bot, una compagna."],"Molly está pensada para reunir funciones útiles en una experiencia sencilla y agradable. Queremos que configurar tu servidor sea más cómodo y que tengas herramientas para acompañar a tu comunidad en el día a día.":["Molly brings useful features together in a simple, pleasant experience. We want server setup to feel easier and give you tools to support your community every day.","Molly está pensada para reunir funciones útiles en una experiencia sencilla y agradable. Queremos que configurar tu servidor sea más cómodo y que tengas herramientas para acompañar a tu comunidad en el día a día.","Mollyは便利な機能をシンプルで使いやすい体験にまとめます。サーバー設定を簡単にし、日々のコミュニティ運営を支えるツールを提供します。","Molly 将实用功能整合到简单友好的体验中。我们希望服务器配置更轻松，并提供日常管理社区所需的工具。","Molly riunisce funzioni utili in un'esperienza semplice e piacevole. Vogliamo semplificare la configurazione del server e offrire strumenti per accompagnare la community ogni giorno."],"Herramientas para administración y comunidad.":["Tools for administration and community.","Herramientas para administración y comunidad.","管理とコミュニティのためのツール。","用于管理和社区的工具。","Strumenti per amministrazione e community."],"Todavía no hay fanarts destacados":["There is no featured fan art yet","Todavía no hay fanarts destacados","注目のファンアートはまだありません","暂时还没有精选同人作品","Non ci sono ancora fan art in evidenza"],"Compartí tu arte en el muro de Molly.":["Share your art on Molly's wall.","Compartí tu arte en el muro de Molly.","Mollyのウォールで作品を共有しましょう。","在 Molly 的墙上分享你的作品。","Condividi la tua arte sulla bacheca di Molly."],"Conocé el estado en tiempo real, el alcance y algunas de las herramientas de Molly.":["View Molly's real-time status, reach and some of its tools.","Conocé el estado en tiempo real, el alcance y algunas de las herramientas de Molly.","Mollyのリアルタイム状態、規模、ツールを確認できます。","查看 Molly 的实时状态、覆盖范围和部分工具。","Scopri lo stato in tempo reale, la diffusione e alcuni strumenti di Molly."],"Tiempo en línea":["Uptime","Tiempo en línea","稼働時間","在线时长","Tempo di attività"],"Preparando recomendación…":["Preparing a recommendation…","Preparando recomendación…","おすすめを準備中…","正在准备推荐…","Preparazione di un consiglio…"],"Las personas detrás del proyecto":["The people behind the project","Las personas detrás del proyecto","プロジェクトを支えるメンバー","项目背后的人们","Le persone dietro al progetto"],"Conocé al equipo":["Meet the team","Conocé al equipo","チーム紹介","认识团队","Conosci il team"],"Gracias por estar acá":["Thanks for being here","Gracias por estar acá","ここにいてくれてありがとう","感谢你的到来","Grazie per essere qui"],"Desbloqueaste nuevas opciones para personalizar tu página.":["You have unlocked new options to customise your page.","Desbloqueaste nuevas opciones para personalizar tu página.","ページをカスタマイズする新しいオプションが解除されました。","你已解锁新的页面自定义选项。","Hai sbloccato nuove opzioni per personalizzare la tua pagina."],"Abrir personalización especial":["Open special customisation","Abrir personalización especial","特別なカスタマイズを開く","打开特殊自定义","Apri la personalizzazione speciale"],"Molly. Hecha con dedicación.":["Molly. Made with dedication.","Molly. Hecha con dedicación.","Molly。心を込めて。","Molly。用心打造。","Molly. Realizzata con dedizione."],"Información personal":["Personal information","Información personal","個人情報","个人信息","Informazioni personali"],"Nombre y presentación del perfil.":["Name and profile introduction.","Nombre y presentación del perfil.","プロフィール名と紹介。","名称和个人资料介绍。","Nome e presentazione del profilo."],"Avatar personalizado (imagen, GIF o vídeo)":["Custom avatar (image, GIF or video)","Avatar personalizado (imagen, GIF o vídeo)","カスタムアバター（画像、GIF、動画）","自定义头像（图片、GIF 或视频）","Avatar personalizzato (immagine, GIF o video)"],"Imágenes y apariencia":["Images and appearance","Imágenes y apariencia","画像と外観","图片与外观","Immagini e aspetto"],"Configurá la portada y el fondo de tu página.":["Configure your page banner and background.","Configurá la portada y el fondo de tu página.","ページのバナーと背景を設定します。","配置页面横幅和背景。","Configura il banner e lo sfondo della pagina."],"Banner (imagen, GIF o vídeo)":["Banner (image, GIF or video)","Banner (imagen, GIF o vídeo)","バナー（画像、GIF、動画）","横幅（图片、GIF 或视频）","Banner (immagine, GIF o video)"],"Fondo de la página":["Page background","Fondo de la página","ページ背景","页面背景","Sfondo della pagina"],"Dejá ver el fondo de tu página detrás de la información, estadísticas y secciones del perfil.":["Show your page background behind profile information, statistics and sections.","Dejá ver el fondo de tu página detrás de la información, estadísticas y secciones del perfil.","プロフィール情報、統計、各セクションの背後にページ背景を表示します。","在个人资料信息、统计数据和各部分后方显示页面背景。","Mostra lo sfondo della pagina dietro alle informazioni, alle statistiche e alle sezioni del profilo."],"El banner aparece en la cabecera. El fondo cubre toda la página. Podés activar o desactivar la transparencia cuando quieras.":["The banner appears in the header. The background covers the entire page. You can turn transparency on or off at any time.","El banner aparece en la cabecera. El fondo cubre toda la página. Podés activar o desactivar la transparencia cuando quieras.","バナーはヘッダーに表示され、背景はページ全体を覆います。透明化はいつでも切り替えられます。","横幅显示在页眉中，背景覆盖整个页面。你可以随时开启或关闭透明效果。","Il banner appare nell'intestazione. Lo sfondo copre l'intera pagina. Puoi attivare o disattivare la trasparenza in qualsiasi momento."],"Tu próxima aventura comienza aquí":["Your next adventure starts here","Tu próxima aventura comienza aquí","次の冒険はここから","你的下一场冒险从这里开始","La tua prossima avventura inizia qui"],"¡Estos son tus resultados!":["Here are your results!","¡Estos son tus resultados!","結果はこちらです！","这是你的结果！","Ecco i tuoi risultati!"],"Guardar selección":["Save selection","Guardar selección","選択を保存","保存选择","Salva selezione"],"Tu colección está llena":["Your collection is full","Tu colección está llena","コレクションがいっぱいです","你的收藏已满","La tua collezione è piena"],"Elige qué espacios deseas reemplazar.":["Choose which slots you want to replace.","Elige qué espacios deseas reemplazar.","置き換えるスロットを選択してください。","选择要替换的栏位。","Scegli quali spazi desideri sostituire."],"Tu colección":["Your collection","Tu colección","コレクション","你的收藏","La tua collezione"],"Todavía no tienes una raza activa.":["You do not have an active race yet.","Todavía no tienes una raza activa.","まだ有効な種族がありません。","你还没有启用种族。","Non hai ancora una razza attiva."],"Hasta 5 imágenes · 3 MB en total":["Up to 5 images · 3 MB total","Hasta 5 imágenes · 3 MB en total","画像5枚まで・合計3MB","最多 5 张图片 · 总计 3 MB","Fino a 5 immagini · 3 MB in totale"],"Información general y actividad de tu comunidad.":["General information and activity for your community.","Información general y actividad de tu comunidad.","コミュニティの基本情報とアクティビティ。","社区的基本信息和活动。","Informazioni generali e attività della tua community."],"Rol más alto: —":["Highest role: —","Rol más alto: —","最上位ロール：—","最高身份组：—","Ruolo più alto: —"],"📊 Estadísticas del servidor":["📊 Server statistics","📊 Estadísticas del servidor","📊 サーバー統計","📊 服务器统计","📊 Statistiche del server"],"Tipo de gráfica":["Chart type","Tipo de gráfica","グラフの種類","图表类型","Tipo di grafico"],"Elegí un servidor":["Choose a server","Elegí un servidor","サーバーを選択","选择服务器","Scegli un server"],"🛡️ Seguridad y moderación":["🛡️ Security and moderation","🛡️ Seguridad y moderación","🛡️ セキュリティとモデレーション","🛡️ 安全与管理","🛡️ Sicurezza e moderazione"],"Centro de seguridad y moderación":["Security and moderation centre","Centro de seguridad y moderación","セキュリティとモデレーションセンター","安全与管理中心","Centro sicurezza e moderazione"],"AutoMod, protección anti-raid, filtros y registros de moderación.":["AutoMod, anti-raid protection, filters and moderation logs.","AutoMod, protección anti-raid, filtros y registros de moderación.","AutoMod、アンチレイド保護、フィルター、モデレーションログ。","AutoMod、反突袭防护、过滤器和管理日志。","AutoMod, protezione anti-raid, filtri e registri di moderazione."],"Verificación CAPTCHA":["CAPTCHA verification","Verificación CAPTCHA","CAPTCHA認証","CAPTCHA 验证","Verifica CAPTCHA"],"Roles automáticos por actividad":["Automatic roles by activity","Roles automáticos por actividad","アクティビティに応じた自動ロール","按活动分配自动身份组","Ruoli automatici in base all'attività"],"Detectar mayúsculas excesivas":["Detect excessive capitalisation","Detectar mayúsculas excesivas","過剰な大文字を検出","检测过多大写字母","Rileva l'uso eccessivo di maiuscole"],"Máximo de menciones (1–20)":["Maximum mentions (1–20)","Máximo de menciones (1–20)","最大メンション数（1～20）","最大提及次数（1–20）","Numero massimo di menzioni (1–20)"],"Protección anti-raid":["Anti-raid protection","Protección anti-raid","アンチレイド保護","反突袭防护","Protezione anti-raid"],"Protección contra acciones masivas":["Protection against mass actions","Protección contra acciones masivas","大量操作の保護","防止批量操作","Protezione contro le azioni massive"],"Registros de moderación":["Moderation logs","Registros de moderación","モデレーションログ","管理日志","Registri di moderazione"],"Conectá Discord para administrar los servidores en los que tenés permisos.":["Connect Discord to manage the servers where you have permission.","Conectá Discord para administrar los servidores en los que tenés permisos.","Discordに接続して、管理権限のあるサーバーを管理してください。","连接 Discord 以管理你有权限的服务器。","Collega Discord per gestire i server per cui hai i permessi."],"Servidores donde Molly está instalada y tenés permisos para administrarla.":["Servers where Molly is installed and you have permission to manage it.","Servidores donde Molly está instalada y tenés permisos para administrarla.","Mollyがインストールされ、管理権限のあるサーバーです。","Molly 已安装且你有权限管理的服务器。","Server in cui Molly è installata e che hai il permesso di gestire."],"Sincronización pendiente":["Synchronisation pending","Sincronización pendiente","同期保留中","等待同步","Sincronizzazione in sospeso"],"Los datos se recopilan desde la activación del sistema.":["Data has been collected since the system was enabled.","Los datos se recopilan desde la activación del sistema.","データはシステム有効化後に収集されます。","数据从系统启用后开始收集。","I dati vengono raccolti dall'attivazione del sistema."],"Explorá comunidades que usan Molly y entrá con el botón":["Explore communities using Molly and join with the button","Explorá comunidades que usan Molly y entrá con el botón","Mollyを利用するコミュニティを探してボタンから参加しましょう","探索使用 Molly 的社区并通过按钮加入","Esplora le community che usano Molly ed entra con il pulsante"],"Un lugar para cada interés.":["A place for every interest.","Un lugar para cada interés.","あらゆる興味に合う場所。","每种兴趣都有一个去处。","Un posto per ogni interesse."],"＋ Añadir mi servidor":["＋ Add my server","＋ Añadir mi servidor","＋ 自分のサーバーを追加","＋ 添加我的服务器","＋ Aggiungi il mio server"],"Añadir un servidor a Molly Servers":["Add a server to Molly Servers","Añadir un servidor a Molly Servers","Molly Serversにサーバーを追加","将服务器添加到 Molly Servers","Aggiungi un server a Molly Servers"],"Iniciá sesión con Discord y elegí un servidor que administres y donde Molly ya esté instalada. También podés seguir gestionándolo desde el dashboard.":["Sign in with Discord and choose a server you manage where Molly is already installed. You can continue managing it from the dashboard.","Iniciá sesión con Discord y elegí un servidor que administres y donde Molly ya esté instalada. También podés seguir gestionándolo desde el dashboard.","Discordにログインし、管理権限がありMollyがインストール済みのサーバーを選択してください。ダッシュボードから引き続き管理できます。","使用 Discord 登录，选择你管理且已安装 Molly 的服务器。之后仍可通过控制面板继续管理。","Accedi con Discord e scegli un server che amministri e in cui Molly sia già installata. Puoi continuare a gestirlo dalla dashboard."],"Todas las categorías":["All categories","Todas las categorías","すべてのカテゴリー","所有类别","Tutte le categorie"],"Educación":["Education","Educación","教育","教育","Istruzione"],"Tecnología":["Technology","Tecnología","テクノロジー","技术","Tecnologia"],"Portugués":["Portuguese","Portugués","ポルトガル語","葡萄牙语","Portoghese"],"Más nuevos":["Newest","Más nuevos","新着順","最新","Più recenti"],"Más miembros":["Most members","Más miembros","メンバー数順","成员最多","Più membri"],"Todavía no hay servidores registrados que coincidan con tu búsqueda.":["No listed servers match your search yet.","Todavía no hay servidores registrados que coincidan con tu búsqueda.","検索条件に一致する登録済みサーバーはまだありません。","目前没有符合搜索条件的已登记服务器。","Non ci sono ancora server registrati che corrispondono alla tua ricerca."],"Esta política explica qué información puede tratar Molly cuando utilizás el bot de Discord, el sitio web, el dashboard, los perfiles, Molly Servers y Radio Molly; para qué se utiliza y qué controles tenés.":["This policy explains what information Molly may process when you use the Discord bot, website, dashboard, profiles, Molly Servers and Radio Molly, why it is used and what controls are available to you.","Esta política explica qué información puede tratar Molly cuando utilizás el bot de Discord, el sitio web, el dashboard, los perfiles, Molly Servers y Radio Molly; para qué se utiliza y qué controles tenés.","このポリシーでは、Discordボット、ウェブサイト、ダッシュボード、プロフィール、Molly Servers、Radio Mollyの利用時にMollyが処理する可能性のある情報、その利用目的、利用者が行使できる管理方法について説明します。","本政策说明你使用 Discord 机器人、网站、控制面板、个人资料、Molly Servers 和 Radio Molly 时，Molly 可能处理哪些信息、用途以及你可使用的控制方式。","Questa informativa spiega quali informazioni Molly può trattare quando utilizzi il bot Discord, il sito web, la dashboard, i profili, Molly Servers e Radio Molly, perché vengono usate e quali controlli hai a disposizione."],"Molly procesa la información necesaria para ofrecer las funciones que elegís utilizar. No solicita tu contraseña de Discord ni vende tus datos personales.":["Molly processes the information needed to provide the features you choose to use. It does not ask for your Discord password or sell your personal data.","Molly procesa la información necesaria para ofrecer las funciones que elegís utilizar. No solicita tu contraseña de Discord ni vende tus datos personales.","Mollyは、選択した機能を提供するために必要な情報を処理します。Discordのパスワードを要求したり、個人データを販売したりすることはありません。","Molly 仅处理提供你选择使用的功能所需的信息。不会索取你的 Discord 密码，也不会出售你的个人数据。","Molly tratta le informazioni necessarie per fornire le funzioni che scegli di utilizzare. Non chiede la password Discord e non vende i tuoi dati personali."],"1. Quién opera el servicio":["1. Who operates the service","1. Quién opera el servicio","1. サービスの運営者","1. 服务运营方","1. Chi gestisce il servizio"],"3. Para qué se utiliza la información":["3. How the information is used","3. Para qué se utiliza la información","3. 情報の利用目的","3. 信息用途","3. Come vengono utilizzate le informazioni"],"2. Cuentas, autenticación y permisos":["2. Accounts, authentication and permissions","2. Cuentas, autenticación y permisos","2. アカウント、認証、権限","2. 账户、身份验证和权限","2. Account, autenticazione e permessi"],"4. Contenido y administración de comunidades":["4. Content and community management","4. Contenido y administración de comunidades","4. コンテンツとコミュニティ管理","4. 内容与社区管理","4. Contenuti e gestione delle community"],"10. Disponibilidad, cambios y suspensión":["10. Availability, changes and suspension","10. Disponibilidad, cambios y suspensión","10. 利用可能性、変更、停止","10. 可用性、更改与暂停","10. Disponibilità, modifiche e sospensione"],"Estas condiciones regulan el acceso y uso del bot Molly, su sitio web, el dashboard, Molly Servers y las herramientas relacionadas (en conjunto, el “Servicio”). Al utilizar el Servicio, aceptás estas condiciones. Si no estás de acuerdo, dejá de utilizarlo.":["These terms govern access to and use of the Molly bot, its website, dashboard, Molly Servers and related tools (collectively, the “Service”). By using the Service, you agree to these terms. If you do not agree, stop using it.","Estas condiciones regulan el acceso y uso del bot Molly, su sitio web, el dashboard, Molly Servers y las herramientas relacionadas (en conjunto, el “Servicio”). Al utilizar el Servicio, aceptás estas condiciones. Si no estás de acuerdo, dejá de utilizarlo.","本規約は、Mollyボット、ウェブサイト、ダッシュボード、Molly Servers、および関連ツール（総称して「本サービス」）へのアクセスと利用を規定します。本サービスを利用することで、本規約に同意したものとみなされます。同意できない場合は利用を中止してください。","本条款适用于 Molly 机器人、网站、控制面板、Molly Servers 及相关工具（统称“服务”）的访问和使用。使用本服务即表示你同意这些条款。如不同意，请停止使用。","Questi termini regolano l'accesso e l'utilizzo del bot Molly, del sito web, della dashboard, di Molly Servers e degli strumenti correlati (collettivamente, il “Servizio”). Utilizzando il Servizio, accetti questi termini. Se non sei d'accordo, interrompine l'utilizzo."],"2. Cookies, almacenamiento y preferencias":["2. Cookies, storage and preferences","2. Cookies, almacenamiento y preferencias","2. Cookie、保存、設定","2. Cookie、存储与偏好","2. Cookie, archiviazione e preferenze"],"Seguridad avanzada":["Advanced security","Seguridad avanzada","高度なセキュリティ","高级安全","Sicurezza avanzata"]} );

  Object.assign(entries, {
  "🏆 Economía global": [
    "🏆 Global economy",
    "🏆 Economía global",
    "🏆 グローバル経済",
    "🏆 全局经济",
    "🏆 Economia globale"
  ],
  "↪ Cerrar sesión": [
    "↪ Log out",
    "↪ Cerrar sesión",
    "↪ ログアウト",
    "↪ 退出登录",
    "↪ Esci"
  ],
  "✨ Mitty ahora es Molly. ¡Seguimos mejorando!": [
    "✨ Mitty is now Molly. We keep improving!",
    "✨ Mitty ahora es Molly. ¡Seguimos mejorando!",
    "✨ MittyはMollyになりました。これからも改善を続けます！",
    "✨ Mitty 现已更名为 Molly。我们会持续改进！",
    "✨ Mitty ora è Molly. Continuiamo a migliorare!"
  ],
  "Información general y actividad de tu comunidad.": [
    "General information and activity for your community.",
    "Información general y actividad de tu comunidad.",
    "コミュニティの基本情報とアクティビティ。",
    "社区的基本信息和活动。",
    "Informazioni generali e attività della tua community."
  ],
  "📊 Estadísticas del servidor": [
    "📊 Server statistics",
    "📊 Estadísticas del servidor",
    "📊 サーバー統計",
    "📊 服务器统计",
    "📊 Statistiche del server"
  ],
  "Tipo de gráfica": [
    "Chart type",
    "Tipo de gráfica",
    "グラフの種類",
    "图表类型",
    "Tipo di grafico"
  ],
  "AutoMod, anti-raid y moderación": [
    "AutoMod, anti-raid and moderation",
    "AutoMod, anti-raid y moderación",
    "AutoMod、アンチレイド、モデレーション",
    "AutoMod、反突袭和管理",
    "AutoMod, anti-raid e moderazione"
  ],
  "Solicitudes y atención a miembros": [
    "Member applications and support",
    "Solicitudes y atención a miembros",
    "メンバー申請とサポート",
    "成员申请与支持",
    "Richieste e assistenza ai membri"
  ],
  "También podés": [
    "You can also",
    "También podés",
    "こちらも利用できます",
    "你还可以",
    "Puoi anche"
  ],
  "Diseñá cuestionarios y elegí respuestas por DM o desde la web.": [
    "Create forms and choose whether replies are sent by DM or through the website.",
    "Diseñá cuestionarios y elegí respuestas por DM o desde la web.",
    "フォームを作成し、DMまたはウェブから回答できるようにします。",
    "创建表单，并选择通过私信或网站接收回复。",
    "Crea moduli e scegli se ricevere le risposte tramite DM o dal sito."
  ],
  "Recibí plantillas de otras comunidades y publica anuncios personalizados.": [
    "Receive templates from other communities and publish custom announcements.",
    "Recibí plantillas de otras comunidades y publica anuncios personalizados.",
    "他のコミュニティからテンプレートを受け取り、カスタム告知を公開できます。",
    "接收其他社区的模板并发布自定义公告。",
    "Ricevi modelli da altre community e pubblica annunci personalizzati."
  ],
  "Creá y publicá formularios directamente desde este panel. También podés administrarlos con /apply en Discord.": [
    "Create and publish forms directly from this panel. You can also manage them with /apply on Discord.",
    "Creá y publicá formularios directamente desde este panel. También podés administrarlos con /apply en Discord.",
    "このパネルから直接フォームを作成・公開できます。Discordの/applyでも管理できます。",
    "直接从此面板创建和发布表单。也可以在 Discord 中使用 /apply 管理。",
    "Crea e pubblica moduli direttamente da questo pannello. Puoi anche gestirli con /apply su Discord."
  ],
  "Elige entre código, operación matemática o desafío con botones.": [
    "Choose between a code, a maths challenge or a button challenge.",
    "Elige entre código, operación matemática o desafío con botones.",
    "コード、計算問題、ボタンチャレンジから選択できます。",
    "可选择代码、数学题或按钮挑战。",
    "Scegli tra codice, sfida matematica o sfida con pulsanti."
  ],
  "Configura el canal trampa, la acción automática y el historial eliminado.": [
    "Configure the honeypot channel, automatic action and message history deletion.",
    "Configura el canal trampa, la acción automática y el historial eliminado.",
    "Honeypotチャンネル、自動アクション、削除する履歴を設定します。",
    "配置陷阱频道、自动操作和删除的消息历史。",
    "Configura il canale honeypot, l'azione automatica e la cronologia da eliminare."
  ],
  "Las sanciones manuales se encuentran en el centro privado de seguridad y moderación de Discord.": [
    "Manual moderation actions are available in Discord's private security and moderation centre.",
    "Las sanciones manuales se encuentran en el centro privado de seguridad y moderación de Discord.",
    "手動モデレーション操作はDiscordのプライベートなセキュリティ・モデレーションセンターにあります。",
    "手动管理操作位于 Discord 的私人安全与管理中心。",
    "Le azioni manuali di moderazione si trovano nel centro sicurezza e moderazione privato di Discord."
  ],
  "Configura el panel, las categorías, los roles de soporte y los mensajes de atención.": [
    "Configure the panel, categories, support roles and support messages.",
    "Configura el panel, las categorías, los roles de soporte y los mensajes de atención.",
    "パネル、カテゴリー、サポートロール、サポートメッセージを設定します。",
    "配置面板、类别、支持身份组和支持消息。",
    "Configura il pannello, le categorie, i ruoli di supporto e i messaggi di assistenza."
  ],
  "🛡️ Centro de seguridad y moderación": [
    "🛡️ Security and moderation centre",
    "🛡️ Centro de seguridad y moderación",
    "🛡️ セキュリティとモデレーションセンター",
    "🛡️ 安全与管理中心",
    "🛡️ Centro sicurezza e moderazione"
  ],
  "Configura la protección automática, anti-raid y el canal de registros. Las sanciones y acciones manuales se gestionan desde el mismo centro en el dashboard de Discord.": [
    "Configure automatic protection, anti-raid and the log channel. Manual actions and sanctions are managed from the same centre in the Discord dashboard.",
    "Configura la protección automática, anti-raid y el canal de registros. Las sanciones y acciones manuales se gestionan desde el mismo centro en el dashboard de Discord.",
    "自動保護、アンチレイド、ログチャンネルを設定します。手動操作と制裁はDiscordダッシュボードの同じセンターで管理します。",
    "配置自动防护、反突袭和日志频道。手动操作与处罚可在 Discord 控制面板的同一中心管理。",
    "Configura la protezione automatica, anti-raid e il canale dei registri. Le azioni manuali e le sanzioni si gestiscono dallo stesso centro nella dashboard Discord."
  ],
  "Compartí publicaciones, conversá, descubrí personas, seguí perfiles y mantenete al día con todo lo que pasa en Molly.": [
    "Share posts, chat, discover people, follow profiles and keep up with everything happening on Molly.",
    "Compartí publicaciones, conversá, descubrí personas, seguí perfiles y mantenete al día con todo lo que pasa en Molly.",
    "投稿を共有し、会話し、新しい人を見つけ、プロフィールをフォローして、Mollyの最新情報をチェックしましょう。",
    "分享帖子、聊天、发现新朋友、关注个人资料，并了解 Molly 上的最新动态。",
    "Condividi post, conversa, scopri persone, segui profili e resta aggiornato su tutto ciò che accade su Molly."
  ],
  "iniciá sesión con Discord .": [
    "sign in with Discord.",
    "iniciá sesión con Discord .",
    "Discordでログインしてください。",
    "请使用 Discord 登录。",
    "accedi con Discord."
  ],
  "💬 Conversación": [
    "💬 Chat",
    "💬 Conversación",
    "💬 会話",
    "💬 对话",
    "💬 Conversazione"
  ],
  "⚙️ Herramientas de administración": [
    "⚙️ Administration tools",
    "⚙️ Herramientas de administración",
    "⚙️ 管理ツール",
    "⚙️ 管理工具",
    "⚙️ Strumenti di amministrazione"
  ],
  "🛡️ Centro de moderación": [
    "🛡️ Moderation centre",
    "🛡️ Centro de moderación",
    "🛡️ モデレーションセンター",
    "🛡️ 管理中心",
    "🛡️ Centro di moderazione"
  ],
  "⚖️ Moderación avanzada de Social": [
    "⚖️ Advanced Social moderation",
    "⚖️ Moderación avanzada de Social",
    "⚖️ Socialの高度なモデレーション",
    "⚖️ Social 高级管理",
    "⚖️ Moderazione avanzata di Social"
  ],
  "♡ Novedades de las personas que seguís": [
    "♡ Updates from people you follow",
    "♡ Novedades de las personas que seguís",
    "♡ フォロー中の人の最新情報",
    "♡ 关注对象的动态",
    "♡ Aggiornamenti delle persone che segui"
  ],
  "Encontrá perfiles nuevos y ampliá tu círculo en Molly.": [
    "Discover new profiles and expand your circle on Molly.",
    "Encontrá perfiles nuevos y ampliá tu círculo en Molly.",
    "新しいプロフィールを見つけて、Mollyで交流の輪を広げましょう。",
    "发现新个人资料，并在 Molly 扩大你的社交圈。",
    "Scopri nuovi profili e amplia la tua cerchia su Molly."
  ],
  "Pulsa el botón para cargar tus seguidos.": [
    "Select the button to load the people you follow.",
    "Pulsa el botón para cargar tus seguidos.",
    "ボタンを押してフォロー中の人を読み込みます。",
    "点击按钮加载你关注的人。",
    "Premi il pulsante per caricare le persone che segui."
  ],
  "Consultá por próximas actualizaciones.": [
    "Check for upcoming updates.",
    "Consultá por próximas actualizaciones.",
    "今後の更新を確認してください。",
    "查看即将发布的更新。",
    "Controlla i prossimi aggiornamenti."
  ],
  "Compartí sugerencias e ideas.": [
    "Share suggestions and ideas.",
    "Compartí sugerencias e ideas.",
    "提案やアイデアを共有しましょう。",
    "分享建议和想法。",
    "Condividi suggerimenti e idee."
  ],
  "Pedí ayuda con la web o el bot.": [
    "Get help with the website or the bot.",
    "Pedí ayuda con la web o el bot.",
    "ウェブサイトやボットについてサポートを受けましょう。",
    "获取网站或机器人的帮助。",
    "Chiedi assistenza per il sito o il bot."
  ],
  "Las publicaciones públicas pueden ser vistas por cualquier visitante. Para participar necesitás iniciar sesión con Discord.": [
    "Public posts can be viewed by any visitor. You must sign in with Discord to take part.",
    "Las publicaciones públicas pueden ser vistas por cualquier visitante. Para participar necesitás iniciar sesión con Discord.",
    "公開投稿はすべての訪問者が閲覧できます。参加するにはDiscordでログインしてください。",
    "任何访客都可以查看公开帖子。参与互动需要使用 Discord 登录。",
    "I post pubblici possono essere visualizzati da chiunque. Per partecipare devi accedere con Discord."
  ],
  "Contanos por qué debería revisarlo el equipo.": [
    "Tell us why the team should review it.",
    "Contanos por qué debería revisarlo el equipo.",
    "チームが確認すべき理由を教えてください。",
    "告诉我们团队为什么应该审核它。",
    "Spiegaci perché il team dovrebbe esaminarlo."
  ],
  "Cambiá tu información, imágenes y la apariencia de las tarjetas.": [
    "Change your information, images and card appearance.",
    "Cambiá tu información, imágenes y la apariencia de las tarjetas.",
    "情報、画像、カードの外観を変更できます。",
    "更改你的信息、图片和卡片外观。",
    "Modifica le tue informazioni, le immagini e l'aspetto delle schede."
  ],
  "El avatar admite imágenes, GIF y vídeos MP4 o WebM. Para volver a tu foto de Discord, dejá el campo vacío.": [
    "Your avatar can be an image, GIF or MP4/WebM video. Leave the field blank to use your Discord profile picture again.",
    "El avatar admite imágenes, GIF y vídeos MP4 o WebM. Para volver a tu foto de Discord, dejá el campo vacío.",
    "アバターには画像、GIF、MP4またはWebM動画を使用できます。Discordのプロフィール画像に戻すには、欄を空白にしてください。",
    "头像支持图片、GIF 或 MP4/WebM 视频。留空即可恢复使用 Discord 头像。",
    "L'avatar può essere un'immagine, GIF o video MP4/WebM. Lascia il campo vuoto per tornare alla foto del profilo Discord."
  ],
  "Ver clasificación global ↗": [
    "View global leaderboard ↗",
    "Ver clasificación global ↗",
    "グローバルランキングを見る ↗",
    "查看全球排行榜 ↗",
    "Visualizza classifica globale ↗"
  ],
  "MOLLY · COLECCIÓN PERSONAL": [
    "MOLLY · PERSONAL COLLECTION",
    "MOLLY · COLECCIÓN PERSONAL",
    "MOLLY · 個人コレクション",
    "MOLLY · 个人收藏",
    "MOLLY · COLLEZIONE PERSONALE"
  ],
  "Cargando estadísticas…": [
    "Loading statistics…",
    "Cargando estadísticas…",
    "統計を読み込み中…",
    "正在加载统计数据…",
    "Caricamento statistiche…"
  ],
  "🌐 Páginas más visitadas": [
    "🌐 Most visited pages",
    "🌐 Páginas más visitadas",
    "🌐 最も閲覧されたページ",
    "🌐 访问量最高的页面",
    "🌐 Pagine più visitate"
  ],
  "Las visitas web se empiezan a contabilizar desde que se instala esta actualización. No se guardan direcciones IP.": [
    "Website visits are counted from the time this update is installed. IP addresses are not stored.",
    "Las visitas web se empiezan a contabilizar desde que se instala esta actualización. No se guardan direcciones IP.",
    "ウェブ訪問数はこの更新のインストール後から集計されます。IPアドレスは保存されません。",
    "网站访问量从安装此更新后开始统计。不会保存 IP 地址。",
    "Le visite web vengono conteggiate dall'installazione di questo aggiornamento. Gli indirizzi IP non vengono salvati."
  ],
  "DESCUBRÍ TU PRÓXIMA COMUNIDAD": [
    "DISCOVER YOUR NEXT COMMUNITY",
    "DESCUBRÍ TU PRÓXIMA COMUNIDAD",
    "次のコミュニティを見つけよう",
    "发现你的下一个社区",
    "SCOPRI LA TUA PROSSIMA COMMUNITY"
  ],
  "Explorá comunidades que usan Molly y entrá con el botón": [
    "Explore communities using Molly and join with the button",
    "Explorá comunidades que usan Molly y entrá con el botón",
    "Mollyを利用するコミュニティを探してボタンから参加しましょう",
    "探索使用 Molly 的社区并通过按钮加入",
    "Esplora le community che usano Molly ed entra con il pulsante"
  ],
  "Unirse . Los administradores pueden registrar su servidor, publicar una invitación y destacarlo con un bump.": [
    "Join. Administrators can list their server, publish an invite and feature it with a bump.",
    "Unirse . Los administradores pueden registrar su servidor, publicar una invitación y destacarlo con un bump.",
    "参加する。管理者はサーバーを登録し、招待リンクを掲載してbumpで目立たせることができます。",
    "加入。管理员可以登记服务器、发布邀请链接并通过 bump 提升展示。",
    "Unisciti. Gli amministratori possono registrare il server, pubblicare un invito e metterlo in evidenza con un bump."
  ],
  "＋ Añadir mi servidor": [
    "＋ Add my server",
    "＋ Añadir mi servidor",
    "＋ 自分のサーバーを追加",
    "＋ 添加我的服务器",
    "＋ Aggiungi il mio server"
  ],
  "Añadir un servidor a Molly Servers": [
    "Add a server to Molly Servers",
    "Añadir un servidor a Molly Servers",
    "Molly Serversにサーバーを追加",
    "将服务器添加到 Molly Servers",
    "Aggiungi un server a Molly Servers"
  ],
  "Iniciá sesión con Discord y elegí un servidor que administres y donde Molly ya esté instalada. También podés seguir gestionándolo desde el dashboard.": [
    "Sign in with Discord and choose a server you manage where Molly is already installed. You can continue managing it from the dashboard.",
    "Iniciá sesión con Discord y elegí un servidor que administres y donde Molly ya esté instalada. También podés seguir gestionándolo desde el dashboard.",
    "Discordにログインし、管理権限がありMollyがインストール済みのサーバーを選択してください。ダッシュボードから引き続き管理できます。",
    "使用 Discord 登录，选择你管理且已安装 Molly 的服务器。之后仍可通过控制面板继续管理。",
    "Accedi con Discord e scegli un server che amministri e in cui Molly sia già installata. Puoi continuare a gestirlo dalla dashboard."
  ],
  "ECONOMÍA COMPARTIDA": [
    "SHARED ECONOMY",
    "ECONOMÍA COMPARTIDA",
    "共有経済",
    "共享经济",
    "ECONOMIA CONDIVISA"
  ],
  "Una sola cartera por usuario. Tu saldo y tus objetos te acompañan en todos los servidores donde esté Molly.": [
    "One wallet per user. Your balance and items follow you across every server where Molly is present.",
    "Una sola cartera por usuario. Tu saldo y tus objetos te acompañan en todos los servidores donde esté Molly.",
    "ユーザーごとに1つのウォレットを使用します。残高やアイテムはMollyがいるすべてのサーバーで共有されます。",
    "每位用户只有一个钱包。你的余额和物品会在 Molly 所在的所有服务器间共享。",
    "Un solo portafoglio per utente. Il saldo e gli oggetti ti seguono in tutti i server in cui è presente Molly."
  ],
  "Clasificación global": [
    "Global leaderboard",
    "Clasificación global",
    "グローバルランキング",
    "全球排行榜",
    "Classifica globale"
  ],
  "Descubrí nuevas comunidades y encontrá un lugar para cada interés.": [
    "Discover new communities and find a place for every interest.",
    "Descubrí nuevas comunidades y encontrá un lugar para cada interés.",
    "新しいコミュニティを見つけて、興味に合う場所を探しましょう。",
    "发现新的社区，为每种兴趣找到合适的地方。",
    "Scopri nuove community e trova un posto per ogni interesse."
  ],
  "Una bot para tu comunidad.": [
    "A bot for your community.",
    "Una bot para tu comunidad.",
    "あなたのコミュニティのためのボット。",
    "为你的社区打造的机器人。",
    "Un bot per la tua community."
  ],
  "Conocé todas las funciones de Molly.": [
    "Discover all Molly features.",
    "Conocé todas las funciones de Molly.",
    "Mollyのすべての機能を確認しましょう。",
    "了解 Molly 的全部功能。",
    "Scopri tutte le funzionalità di Molly."
  ],
  "Ver más información": [
    "View more information",
    "Ver más información",
    "詳細を見る",
    "查看更多信息",
    "Visualizza altre informazioni"
  ],
  "Listo, entendí": [
    "Got it",
    "Listo, entendí",
    "了解しました",
    "知道了",
    "Ho capito"
  ],
  "Entendido": [
    "Got it",
    "Entendido",
    "了解",
    "知道了",
    "Capito"
  ],
  "Este aviso es informativo: «Entendido» solo lo cierra. Para conocer qué datos se utilizan, consulta los documentos oficiales.": [
    "This notice is for information only: “Got it” simply closes it. To learn what data is used, read the official documents.",
    "Este aviso es informativo: «Entendido» solo lo cierra. Para conocer qué datos se utilizan, consulta los documentos oficiales.",
    "この通知は情報提供のみを目的としています。「了解」を押すと閉じます。使用されるデータについては公式文書をご確認ください。",
    "此提示仅供参考：“知道了”只会关闭提示。有关数据使用情况，请参阅官方文件。",
    "Questo avviso è solo informativo: “Capito” lo chiude soltanto. Per sapere quali dati vengono utilizzati, consulta i documenti ufficiali."
  ],
  "Molly utiliza cookies técnicas para mantener tu sesión e iniciar sesión con Discord. También guarda preferencias de apariencia y avisos en el almacenamiento local del navegador.": [
    "Molly uses technical cookies to maintain your session and sign in with Discord. It also stores appearance preferences and notices in your browser's local storage.",
    "Molly utiliza cookies técnicas para mantener tu sesión e iniciar sesión con Discord. También guarda preferencias de apariencia y avisos en el almacenamiento local del navegador.",
    "Mollyはセッションの維持とDiscordログインに技術Cookieを使用します。また、外観設定や通知をブラウザーのローカルストレージに保存します。",
    "Molly 使用技术 Cookie 维持会话并通过 Discord 登录。它还会在浏览器本地存储中保存外观偏好和通知状态。",
    "Molly utilizza cookie tecnici per mantenere la sessione e accedere con Discord. Salva anche le preferenze di aspetto e gli avvisi nella memoria locale del browser."
  ],
  "Esta sección de Molly utiliza cookies técnicas para mantener tu sesión e iniciar sesión con Discord. También puede guardar preferencias de apariencia y el estado de este aviso en el almacenamiento local del navegador.": [
    "This section of Molly uses technical cookies to maintain your session and sign in with Discord. It may also store appearance preferences and this notice's state in your browser's local storage.",
    "Esta sección de Molly utiliza cookies técnicas para mantener tu sesión e iniciar sesión con Discord. También puede guardar preferencias de apariencia y el estado de este aviso en el almacenamiento local del navegador.",
    "Mollyのこのセクションでは、セッションの維持とDiscordログインに技術Cookieを使用します。外観設定やこの通知の状態をブラウザーのローカルストレージに保存する場合があります。",
    "Molly 的此部分使用技术 Cookie 维持会话并通过 Discord 登录。也可能在浏览器本地存储中保存外观偏好和此提示的状态。",
    "Questa sezione di Molly utilizza cookie tecnici per mantenere la sessione e accedere con Discord. Può anche salvare le preferenze di aspetto e lo stato di questo avviso nella memoria locale del browser."
  ],
  "Términos de servicio": [
    "Terms of service",
    "Términos de servicio",
    "利用規約",
    "服务条款",
    "Termini di servizio"
  ],
  "Política de cookies": [
    "Cookie policy",
    "Política de cookies",
    "Cookieポリシー",
    "Cookie 政策",
    "Informativa sui cookie"
  ],
  "Política de privacidad": [
    "Privacy policy",
    "Política de privacidad",
    "プライバシーポリシー",
    "隐私政策",
    "Informativa sulla privacy"
  ],
  "Tu comunidad, a tu manera": [
    "Your community, your way",
    "Tu comunidad, a tu manera",
    "あなたのコミュニティを、あなたらしく",
    "打造属于你的社区",
    "La tua community, a modo tuo"
  ],
  "Panel de administración": [
    "Administration dashboard",
    "Panel de administración",
    "管理ダッシュボード",
    "管理控制面板",
    "Dashboard amministrativo"
  ],
  "Acceso al dashboard": [
    "Dashboard access",
    "Acceso al dashboard",
    "ダッシュボードへのアクセス",
    "控制面板入口",
    "Accesso alla dashboard"
  ],
  "Ver todo": [
    "View all",
    "Ver todo",
    "すべて表示",
    "查看全部",
    "Visualizza tutto"
  ],
  "Editar": [
    "Edit",
    "Editar",
    "編集",
    "编辑",
    "Modifica"
  ],
  "Más información": [
    "More information",
    "Más información",
    "詳細情報",
    "更多信息",
    "Maggiori informazioni"
  ],
  "Volver a Molly": [
    "Back to Molly",
    "Volver a Molly",
    "Mollyに戻る",
    "返回 Molly",
    "Torna a Molly"
  ],
  "No hay datos para mostrar todavía.": [
    "There is no data to display yet.",
    "No hay datos para mostrar todavía.",
    "表示するデータはまだありません。",
    "暂时没有可显示的数据。",
    "Non ci sono ancora dati da mostrare."
  ]
});

  Object.assign(entries, {
  "Después vas a poder entrar a cada categoría sin tener todas las opciones mezcladas.": [
    "You can then open each category without all the options being mixed together.",
    "Después vas a poder entrar a cada categoría sin tener todas las opciones mezcladas.",
    "その後、すべてのオプションが混ざらないように、各カテゴリーを個別に開けます。",
    "之后，你可以分别打开各个类别，避免所有选项混在一起。",
    "In seguito potrai aprire ogni categoria senza avere tutte le opzioni mescolate."
  ],
  "Palabras o frases bloqueadas (una por línea)": [
    "Blocked words or phrases (one per line)",
    "Palabras o frases bloqueadas (una por línea)",
    "ブロックする単語またはフレーズ（1行に1つ）",
    "屏蔽的单词或短语（每行一个）",
    "Parole o frasi bloccate (una per riga)"
  ],
  "Dominios permitidos para enlaces (uno por línea)": [
    "Allowed link domains (one per line)",
    "Dominios permitidos para enlaces (uno por línea)",
    "リンクを許可するドメイン（1行に1つ）",
    "允许的链接域名（每行一个）",
    "Domini consentiti per i link (uno per riga)"
  ],
  "Antigüedad máxima considerada reciente (1–168 horas)": [
    "Maximum account age considered recent (1–168 hours)",
    "Antigüedad máxima considerada reciente (1–168 horas)",
    "新しいアカウントとみなす最大経過時間（1～168時間）",
    "视为新账号的最长时间（1–168 小时）",
    "Età massima dell'account considerata recente (1–168 ore)"
  ],
  "Duración del timeout (1–60 minutos; solo si eliges timeout)": [
    "Timeout duration (1–60 minutes; only when timeout is selected)",
    "Duración del timeout (1–60 minutos; solo si eliges timeout)",
    "タイムアウト期間（1～60分、timeout選択時のみ）",
    "超时时长（1–60 分钟；仅在选择 timeout 时）",
    "Durata del timeout (1–60 minuti; solo se viene selezionato timeout)"
  ],
  "Acción para cuentas recientes durante una raid": [
    "Action for recent accounts during a raid",
    "Acción para cuentas recientes durante una raid",
    "レイド中の新しいアカウントへの対応",
    "突袭期间对新账号的操作",
    "Azione per gli account recenti durante un raid"
  ],
  "La respuesta se aplica únicamente cuando la detección anti-raid está activa, se alcanza el umbral de entradas y la cuenta es más reciente que el límite configurado. La opción predeterminada es solo alertar. Timeout, expulsión y baneo requieren permisos y jerarquía suficientes; Molly excluye de estas sanciones a la persona propietaria y a miembros con permisos de administración.": [
    "This response is applied only when anti-raid detection is enabled, the join threshold is reached and the account is newer than the configured limit. The default is alert only. Timeouts, kicks and bans require sufficient permissions and role hierarchy. Molly excludes the server owner and members with administrative permissions from these sanctions.",
    "La respuesta se aplica únicamente cuando la detección anti-raid está activa, se alcanza el umbral de entradas y la cuenta es más reciente que el límite configurado. La opción predeterminada es solo alertar. Timeout, expulsión y baneo requieren permisos y jerarquía suficientes; Molly excluye de estas sanciones a la persona propietaria y a miembros con permisos de administración.",
    "この対応は、アンチレイド検出が有効で、参加数のしきい値に達し、アカウントが設定した期間より新しい場合にのみ適用されます。既定では警告のみです。タイムアウト、キック、BANには十分な権限とロール階層が必要です。Mollyはサーバー所有者と管理権限を持つメンバーを対象外にします。",
    "仅当启用反突袭检测、达到加入阈值且账号创建时间早于设定限制时，才会执行此响应。默认仅提醒。超时、踢出和封禁需要足够权限及身份组层级。Molly 会排除服务器所有者和具有管理权限的成员。",
    "Questa risposta viene applicata solo quando il rilevamento anti-raid è attivo, viene raggiunta la soglia di ingressi e l'account è più recente del limite configurato. L'impostazione predefinita è solo avviso. Timeout, espulsioni e ban richiedono permessi e gerarchia adeguati. Molly esclude il proprietario del server e i membri con permessi amministrativi."
  ],
  "La opción de baneo automático es de alto impacto. Solo se activa si la auditoría de Discord identifica al responsable y Molly tiene permisos y jerarquía suficientes. Por defecto solo se generan alertas.": [
    "Automatic bans have a significant impact. They are only applied if Discord's audit log identifies the responsible person and Molly has sufficient permissions and role hierarchy. Alerts only are enabled by default.",
    "La opción de baneo automático es de alto impacto. Solo se activa si la auditoría de Discord identifica al responsable y Molly tiene permisos y jerarquía suficientes. Por defecto solo se generan alertas.",
    "自動BANは影響の大きい操作です。Discordの監査ログで責任者を特定でき、Mollyに十分な権限とロール階層がある場合にのみ実行されます。既定では警告のみです。",
    "自动封禁影响重大。只有 Discord 审计日志识别出责任人且 Molly 拥有足够权限和身份组层级时才会执行。默认仅发送提醒。",
    "I ban automatici hanno un impatto significativo. Vengono applicati solo se il registro di controllo di Discord identifica il responsabile e Molly dispone di permessi e gerarchia sufficienti. Per impostazione predefinita vengono inviati solo avvisi."
  ],
  "Acción para bots sin insignia verificada": [
    "Action for bots without a verified badge",
    "Acción para bots sin insignia verificada",
    "認証バッジのないボットへの対応",
    "没有验证徽章的机器人操作",
    "Azione per i bot senza badge verificato"
  ],
  "Expulsar si no está permitido": [
    "Kick if not allowed",
    "Expulsar si no está permitido",
    "許可されていない場合はキック",
    "未经许可则踢出",
    "Espelli se non autorizzato"
  ],
  "Política para bots nuevos fuera de la lista permitida": [
    "Policy for new bots outside the allowlist",
    "Política para bots nuevos fuera de la lista permitida",
    "許可リストにない新しいボットのポリシー",
    "允许列表之外的新机器人策略",
    "Politica per i nuovi bot non inclusi nella lista consentita"
  ],
  "IDs de bots permitidos (uno por línea)": [
    "Allowed bot IDs (one per line)",
    "IDs de bots permitidos (uno por línea)",
    "許可するボットID（1行に1つ）",
    "允许的机器人 ID（每行一个）",
    "ID dei bot consentiti (uno per riga)"
  ],
  "Protección contra spam de bots externos": [
    "Protection against external bot spam",
    "Protección contra spam de bots externos",
    "外部ボットのスパム対策",
    "外部机器人垃圾信息防护",
    "Protezione contro lo spam dei bot esterni"
  ],
  "Molly vigila las cuentas bot externas aunque estén verificadas. Al confirmar una ráfaga, elimina sus mensajes recientes y aplica la acción elegida. Los bots legítimos deben añadirse a la lista permitida.": [
    "Molly monitors external bot accounts, including verified bots. When a burst is confirmed, it removes their recent messages and applies the selected action. Legitimate bots should be added to the allowlist.",
    "Molly vigila las cuentas bot externas aunque estén verificadas. Al confirmar una ráfaga, elimina sus mensajes recientes y aplica la acción elegida. Los bots legítimos deben añadirse a la lista permitida.",
    "Mollyは認証済みの外部ボットも監視します。連投が確認されると最近のメッセージを削除し、選択した対応を適用します。正規のボットは許可リストに追加してください。",
    "Molly 会监控外部机器人账号，包括已验证的机器人。确认刷屏后，会删除其近期消息并执行所选操作。合法机器人应加入允许列表。",
    "Molly monitora gli account bot esterni, anche se verificati. Quando viene confermata una raffica, elimina i messaggi recenti e applica l'azione scelta. I bot legittimi vanno aggiunti alla lista consentita."
  ],
  "Activar detección de spam de bots externos": [
    "Enable external bot spam detection",
    "Activar detección de spam de bots externos",
    "外部ボットのスパム検出を有効にする",
    "启用外部机器人垃圾信息检测",
    "Attiva il rilevamento dello spam dei bot esterni"
  ],
  "Ventana de detección (3–60 segundos)": [
    "Detection window (3–60 seconds)",
    "Ventana de detección (3–60 segundos)",
    "検出時間（3～60秒）",
    "检测时间窗口（3–60 秒）",
    "Finestra di rilevamento (3–60 secondi)"
  ],
  "Días de historial que se eliminan al banear (0–7)": [
    "Message history days to delete when banning (0–7)",
    "Días de historial que se eliminan al banear (0–7)",
    "BAN時に削除するメッセージ履歴の日数（0～7）",
    "封禁时删除的消息历史天数（0–7）",
    "Giorni di cronologia dei messaggi da eliminare in caso di ban (0–7)"
  ],
  "Acción contra el bot que hace spam": [
    "Action against the spamming bot",
    "Acción contra el bot que hace spam",
    "スパムを行うボットへの対応",
    "针对刷屏机器人的操作",
    "Azione contro il bot che invia spam"
  ],
  "Acción contra quien añadió el bot": [
    "Action against the person who added the bot",
    "Acción contra quien añadió el bot",
    "ボットを追加した人への対応",
    "针对添加该机器人的成员的操作",
    "Azione contro chi ha aggiunto il bot"
  ],
  "Duración del timeout al responsable (1–40320 min)": [
    "Timeout duration for the responsible person (1–40,320 min)",
    "Duración del timeout al responsable (1–40320 min)",
    "責任者のタイムアウト期間（1～40,320分）",
    "责任人的超时时长（1–40,320 分钟）",
    "Durata del timeout per il responsabile (1–40.320 min)"
  ],
  "Discord permite identificar quién añadió una aplicación mediante el registro de auditoría, pero no garantiza quién la controla. La sanción a esa persona queda en modo alerta por defecto; timeout o baneo requieren activación explícita.": [
    "Discord's audit log can identify who added an application, but it cannot guarantee who controls it. The default action against that person is an alert; timeouts or bans require explicit activation.",
    "Discord permite identificar quién añadió una aplicación mediante el registro de auditoría, pero no garantiza quién la controla. La sanción a esa persona queda en modo alerta por defecto; timeout o baneo requieren activación explícita.",
    "Discordの監査ログではアプリを追加した人を特定できますが、その人が実際に操作しているとは限りません。その人への既定の対応は警告のみです。タイムアウトやBANは明示的な有効化が必要です。",
    "Discord 审计日志可以识别添加应用的人，但不能保证此人实际控制该应用。默认仅向此人发出提醒；超时或封禁需要明确启用。",
    "Il registro di controllo di Discord può identificare chi ha aggiunto un'applicazione, ma non garantisce chi la controlli. L'azione predefinita verso quella persona è un avviso; timeout o ban richiedono l'attivazione esplicita."
  ],
  "Los expedientes automáticos y manuales comparten este canal de registros.": [
    "Automatic and manual cases share this log channel.",
    "Los expedientes automáticos y manuales comparten este canal de registros.",
    "自動ケースと手動ケースはこのログチャンネルを共有します。",
    "自动和手动记录共用此日志频道。",
    "I casi automatici e manuali condividono questo canale di registrazione."
  ],
  "Guardar configuración": [
    "Save configuration",
    "Guardar configuración",
    "設定を保存",
    "保存配置",
    "Salva configurazione"
  ],
  "Configura el desafío y los roles que Molly administrará cuando una persona se verifique.": [
    "Configure the challenge and the roles Molly will manage when a member verifies.",
    "Configura el desafío y los roles que Molly administrará cuando una persona se verifique.",
    "メンバーが認証を完了した際にMollyが管理するチャレンジとロールを設定します。",
    "配置验证挑战，以及成员完成验证后由 Molly 管理的身份组。",
    "Configura la verifica e i ruoli che Molly gestirà quando una persona completa la verifica."
  ],
  "Activar verificación CAPTCHA": [
    "Enable CAPTCHA verification",
    "Activar verificación CAPTCHA",
    "CAPTCHA認証を有効にする",
    "启用 CAPTCHA 验证",
    "Attiva la verifica CAPTCHA"
  ],
  "Canal de verificación (ID)": [
    "Verification channel (ID)",
    "Canal de verificación (ID)",
    "認証チャンネル（ID）",
    "验证频道（ID）",
    "Canale di verifica (ID)"
  ],
  "Método CAPTCHA": [
    "CAPTCHA method",
    "Método CAPTCHA",
    "CAPTCHA方式",
    "CAPTCHA 方法",
    "Metodo CAPTCHA"
  ],
  "Duración del rol temporal (1–43200 minutos)": [
    "Temporary role duration (1–43,200 minutes)",
    "Duración del rol temporal (1–43200 minutos)",
    "一時ロールの期間（1～43,200分）",
    "临时身份组时长（1–43,200 分钟）",
    "Durata del ruolo temporaneo (1–43.200 minuti)"
  ],
  "Los métodos web abren una página compartida de Molly y requieren iniciar sesión con Discord. Podés elegir una espera de seguridad o una secuencia de botones. El tiempo y las respuestas se validan en el servidor; los métodos tradicionales siguen funcionando dentro de Discord.": [
    "Web methods open a shared Molly page and require signing in with Discord. You can choose a security wait or a button sequence. The duration and responses are validated on the server; traditional methods continue to work within Discord.",
    "Los métodos web abren una página compartida de Molly y requieren iniciar sesión con Discord. Podés elegir una espera de seguridad o una secuencia de botones. El tiempo y las respuestas se validan en el servidor; los métodos tradicionales siguen funcionando dentro de Discord.",
    "ウェブ方式ではMollyの共通ページを開き、Discordへのログインが必要です。セキュリティ待機またはボタンシーケンスを選択できます。時間と回答はサーバー側で検証され、従来の方式もDiscord内で引き続き利用できます。",
    "网页验证方式会打开 Molly 的共享页面，并要求使用 Discord 登录。你可以选择安全等待或按钮序列。时长和回答会在服务器端验证；传统方式仍可在 Discord 内使用。",
    "I metodi web aprono una pagina Molly condivisa e richiedono l'accesso con Discord. Puoi scegliere un'attesa di sicurezza o una sequenza di pulsanti. Durata e risposte vengono validate sul server; i metodi tradizionali continuano a funzionare su Discord."
  ],
  "Configura el canal señuelo. Los mensajes enviados allí por miembros sin permisos de moderación se procesarán automáticamente.": [
    "Configure the honeypot channel. Messages posted there by members without moderation permissions will be processed automatically.",
    "Configura el canal señuelo. Los mensajes enviados allí por miembros sin permisos de moderación se procesarán automáticamente.",
    "Honeypotチャンネルを設定します。モデレーション権限のないメンバーが投稿したメッセージは自動的に処理されます。",
    "配置陷阱频道。没有管理权限的成员在此发布的消息会被自动处理。",
    "Configura il canale honeypot. I messaggi inviati lì dai membri senza permessi di moderazione verranno elaborati automaticamente."
  ],
  "Acción al detectar un mensaje": [
    "Action when a message is detected",
    "Acción al detectar un mensaje",
    "メッセージ検出時の対応",
    "检测到消息时的操作",
    "Azione al rilevamento di un messaggio"
  ],
  "Historial eliminado al banear (0–7 días)": [
    "Message history deleted when banning (0–7 days)",
    "Historial eliminado al banear (0–7 días)",
    "BAN時に削除するメッセージ履歴（0～7日）",
    "封禁时删除的消息历史（0–7 天）",
    "Cronologia eliminata in caso di ban (0–7 giorni)"
  ],
  "El canal seleccionado queda reservado como señuelo. Si elegís banear, Molly eliminará el historial indicado además de aplicar el baneo. Los administradores y moderadores quedan exentos.": [
    "The selected channel is reserved as a honeypot. If you choose to ban, Molly will also delete the specified message history. Administrators and moderators are exempt.",
    "El canal seleccionado queda reservado como señuelo. Si elegís banear, Molly eliminará el historial indicado además de aplicar el baneo. Los administradores y moderadores quedan exentos.",
    "選択したチャンネルはHoneypot専用になります。BANを選択した場合、Mollyは指定されたメッセージ履歴も削除します。管理者とモデレーターは対象外です。",
    "所选频道将作为陷阱频道保留。如果选择封禁，Molly 还会删除指定的消息历史。管理员和版主不受影响。",
    "Il canale selezionato è riservato come honeypot. Se scegli il ban, Molly eliminerà anche la cronologia dei messaggi indicata. Amministratori e moderatori sono esclusi."
  ],
  "Cuenta los mensajes de cada miembro y realiza una transición de roles cuando alcance el objetivo configurado.": [
    "Count each member's messages and change their roles when they reach the configured target.",
    "Cuenta los mensajes de cada miembro y realiza una transición de roles cuando alcance el objetivo configurado.",
    "各メンバーのメッセージを数え、設定した目標に達するとロールを変更します。",
    "统计每位成员的消息数量，并在达到设定目标时变更其身份组。",
    "Conta i messaggi di ogni membro e cambia i suoi ruoli quando raggiunge l'obiettivo configurato."
  ],
  "La regla se aplica cuando el miembro tiene el rol inicial indicado. Si lo dejas vacío, Molly contará mensajes de cualquier miembro. El conteo es independiente del sistema de XP.": [
    "The rule applies when a member has the specified starting role. If left blank, Molly will count messages from any member. This counter is separate from the XP system.",
    "La regla se aplica cuando el miembro tiene el rol inicial indicado. Si lo dejas vacío, Molly contará mensajes de cualquier miembro. El conteo es independiente del sistema de XP.",
    "このルールは、メンバーが指定された初期ロールを持っている場合に適用されます。空欄の場合、Mollyはすべてのメンバーのメッセージを数えます。このカウントはXPシステムとは別です。",
    "成员拥有指定的初始身份组时，此规则才会生效。留空则 Molly 会统计所有成员的消息。此计数独立于 XP 系统。",
    "La regola si applica quando il membro ha il ruolo iniziale indicato. Se lasci il campo vuoto, Molly conterà i messaggi di qualsiasi membro. Il conteggio è indipendente dal sistema XP."
  ],
  "Rol que se asignará (ID)": [
    "Role to assign (ID)",
    "Rol que se asignará (ID)",
    "付与するロール（ID）",
    "要分配的身份组（ID）",
    "Ruolo da assegnare (ID)"
  ],
  "Rol que se quitará (ID, opcional)": [
    "Role to remove (ID, optional)",
    "Rol que se quitará (ID, opcional)",
    "削除するロール（ID、任意）",
    "要移除的身份组（ID，可选）",
    "Ruolo da rimuovere (ID, facoltativo)"
  ],
  "Los mensajes se cuentan mientras el miembro conserve el rol inicial. Al completar el objetivo, Molly asigna el nuevo rol y retira el anterior si se configuró. Cada regla se ejecuta una sola vez por miembro.": [
    "Messages are counted while the member keeps the starting role. When the target is reached, Molly assigns the new role and removes the previous one if configured. Each rule runs only once per member.",
    "Los mensajes se cuentan mientras el miembro conserve el rol inicial. Al completar el objetivo, Molly asigna el nuevo rol y retira el anterior si se configuró. Cada regla se ejecuta una sola vez por miembro.",
    "メンバーが初期ロールを保持している間、メッセージがカウントされます。目標に達すると、Mollyは新しいロールを付与し、設定されている場合は以前のロールを削除します。各ルールはメンバーごとに1回だけ実行されます。",
    "成员保留初始身份组期间，消息会被计数。达到目标后，Molly 会分配新身份组，并在已配置时移除旧身份组。每位成员的每条规则只执行一次。",
    "I messaggi vengono conteggiati finché il membro conserva il ruolo iniziale. Al raggiungimento dell'obiettivo, Molly assegna il nuovo ruolo e rimuove il precedente, se configurato. Ogni regola viene eseguita una sola volta per membro."
  ],
  "🪙 Economía global": [
    "🪙 Global economy",
    "🪙 Economía global",
    "🪙 グローバル経済",
    "🪙 全局经济",
    "🪙 Economia globale"
  ],
  "📊 Información de Discord y Molly": [
    "📊 Discord and Molly information",
    "📊 Información de Discord y Molly",
    "📊 DiscordとMollyの情報",
    "📊 Discord 与 Molly 信息",
    "📊 Informazioni su Discord e Molly"
  ],
  "Tus seguidores recibirán un mensaje privado de Molly. Máximo 3 publicaciones por hora.": [
    "Your followers will receive a private message from Molly. Maximum 3 posts per hour.",
    "Tus seguidores recibirán un mensaje privado de Molly. Máximo 3 publicaciones por hora.",
    "フォロワーにはMollyからプライベートメッセージが届きます。投稿は1時間に最大3回です。",
    "你的关注者会收到 Molly 的私信。每小时最多发布 3 条。",
    "I tuoi follower riceveranno un messaggio privato da Molly. Massimo 3 post all'ora."
  ],
  "📖 Catálogo de razas": [
    "📖 Race catalogue",
    "📖 Catálogo de razas",
    "📖 種族カタログ",
    "📖 种族目录",
    "📖 Catalogo delle razze"
  ],
  "Cargando clasificación…": [
    "Loading leaderboard…",
    "Cargando clasificación…",
    "ランキングを読み込み中…",
    "正在加载排行榜…",
    "Caricamento classifica…"
  ],
  "*Suma aproximada de miembros de los servidores donde Molly está presente; una misma persona puede contarse en más de un servidor.": [
    "*Approximate total of members across servers where Molly is present; the same person may be counted in more than one server.",
    "*Suma aproximada de miembros de los servidores donde Molly está presente; una misma persona puede contarse en más de un servidor.",
    "*Mollyが参加しているサーバーのメンバー数の概算です。同じ人が複数のサーバーで重複して数えられる場合があります。",
    "*Molly 所在服务器的成员数估算总和；同一用户可能在多个服务器中重复计数。",
    "*Somma approssimativa dei membri dei server in cui è presente Molly; la stessa persona può essere conteggiata in più server."
  ]
});

  Object.assign(entries, {
  "Código privado": [
    "Private code",
    "Código privado",
    "プライベートコード",
    "私密代码",
    "Codice privato"
  ],
  "Operación matemática": [
    "Math challenge",
    "Operación matemática",
    "計算チャレンジ",
    "数学挑战",
    "Sfida matematica"
  ],
  "Diseñá, guardá y publicá mensajes personalizados.": [
    "Design, save and publish custom messages.",
    "Diseñá, guardá y publicá mensajes personalizados.",
    "カスタムメッセージをデザイン、保存、公開できます。",
    "设计、保存并发布自定义消息。",
    "Progetta, salva e pubblica messaggi personalizzati."
  ],
  "Elegí canales, emojis y qué tipos de mensajes activan las reacciones.": [
    "Choose channels, emojis and the types of messages that trigger reactions.",
    "Elegí canales, emojis y qué tipos de mensajes activan las reacciones.",
    "チャンネル、絵文字、リアクションを起動するメッセージの種類を選択します。",
    "选择频道、表情以及触发回应的消息类型。",
    "Scegli canali, emoji e i tipi di messaggi che attivano le reazioni."
  ],
  "Destacá tu servidor.": [
    "Feature your server.",
    "Destacá tu servidor.",
    "サーバーを注目表示にします。",
    "推荐展示你的服务器。",
    "Metti in evidenza il tuo server."
  ],
  "Editá los datos que aparecen en la ventana emergente.": [
    "Edit the details shown in the pop-up.",
    "Editá los datos que aparecen en la ventana emergente.",
    "ポップアップに表示される情報を編集します。",
    "编辑弹出窗口中显示的信息。",
    "Modifica i dati mostrati nella finestra a comparsa."
  ],
  "← Volver a categorías": [
    "← Back to categories",
    "← Volver a categorías",
    "← カテゴリーに戻る",
    "← 返回类别",
    "← Torna alle categorie"
  ],
  "Guardá plantillas para reutilizarlas en bienvenida, despedida, boosts y tickets.": [
    "Save templates to reuse them for welcome, goodbye, boosts and tickets.",
    "Guardá plantillas para reutilizarlas en bienvenida, despedida, boosts y tickets.",
    "テンプレートを保存して、ウェルカム、退出、ブースト、チケットで再利用できます。",
    "保存模板，以便在欢迎、告别、Boost 和工单中重复使用。",
    "Salva modelli da riutilizzare per benvenuti, saluti, boost e ticket."
  ],
  "Usá estas variables en el título o la descripción. Molly las reemplaza cuando envía el mensaje.": [
    "Use these variables in the title or description. Molly replaces them when the message is sent.",
    "Usá estas variables en el título o la descripción. Molly las reemplaza cuando envía el mensaje.",
    "タイトルまたは説明でこれらの変数を使用できます。メッセージ送信時にMollyが置き換えます。",
    "可在标题或描述中使用这些变量。Molly 会在发送消息时替换它们。",
    "Usa queste variabili nel titolo o nella descrizione. Molly le sostituisce quando invia il messaggio."
  ],
  "Tu descripción aparecerá acá.": [
    "Your description will appear here.",
    "Tu descripción aparecerá acá.",
    "説明がここに表示されます。",
    "你的描述会显示在这里。",
    "La tua descrizione apparirà qui."
  ],
  "Diseñá hasta cinco botones y elegí qué ocurre cuando alguien los presiona.": [
    "Design up to five buttons and choose what happens when someone presses them.",
    "Diseñá hasta cinco botones y elegí qué ocurre cuando alguien los presiona.",
    "最大5つのボタンをデザインし、押されたときの動作を選択します。",
    "最多可设计五个按钮，并选择有人点击时的操作。",
    "Progetta fino a cinque pulsanti e scegli cosa accade quando qualcuno li preme."
  ],
  "Texto del botón": [
    "Button text",
    "Texto del botón",
    "ボタンのテキスト",
    "按钮文字",
    "Testo del pulsante"
  ],
  "Éxito · verde": [
    "Success · green",
    "Éxito · verde",
    "成功 · 緑",
    "成功 · 绿色",
    "Successo · verde"
  ],
  "Abrir página web": [
    "Open website",
    "Abrir página web",
    "ウェブサイトを開く",
    "打开网站",
    "Apri sito web"
  ],
  "Elegí un embed guardado": [
    "Choose a saved embed",
    "Elegí un embed guardado",
    "保存済みの埋め込みを選択",
    "选择已保存的嵌入内容",
    "Scegli un embed salvato"
  ],
  "Mantené pulsado o usa Ctrl para seleccionar varios.": [
    "Hold the mouse button or use Ctrl to select multiple items.",
    "Mantené pulsado o usa Ctrl para seleccionar varios.",
    "長押しするか、Ctrlキーを使って複数選択します。",
    "按住鼠标或使用 Ctrl 选择多个项目。",
    "Tieni premuto o usa Ctrl per selezionare più elementi."
  ],
  "Mensaje que enviará el botón": [
    "Message sent by the button",
    "Mensaje que enviará el botón",
    "ボタンが送信するメッセージ",
    "按钮发送的消息",
    "Messaggio inviato dal pulsante"
  ],
  "＋ Agregar botón": [
    "＋ Add button",
    "＋ Agregar botón",
    "＋ ボタンを追加",
    "＋ 添加按钮",
    "＋ Aggiungi pulsante"
  ],
  "Diseñá un cuestionario para tu comunidad. Las respuestas se guardan junto a las postulaciones de Discord.": [
    "Create a form for your community. Responses are saved alongside Discord applications.",
    "Diseñá un cuestionario para tu comunidad. Las respuestas se guardan junto a las postulaciones de Discord.",
    "コミュニティ用のフォームを作成します。回答はDiscordの応募と一緒に保存されます。",
    "为你的社区创建表单。回答会与 Discord 申请一起保存。",
    "Crea un modulo per la tua community. Le risposte vengono salvate insieme alle candidature Discord."
  ],
  "Título del formulario": [
    "Form title",
    "Título del formulario",
    "フォームのタイトル",
    "表单标题",
    "Titolo del modulo"
  ],
  "Cómo podrán responder": [
    "How people can respond",
    "Cómo podrán responder",
    "回答方法",
    "回答方式",
    "Come potranno rispondere"
  ],
  "Cada pregunta admite respuestas largas. Podés agregar hasta 40.": [
    "Each question supports long answers. You can add up to 40 questions.",
    "Cada pregunta admite respuestas largas. Podés agregar hasta 40.",
    "各質問には長文で回答できます。最大40問まで追加できます。",
    "每个问题都支持长文本回答。最多可添加 40 个问题。",
    "Ogni domanda consente risposte lunghe. Puoi aggiungerne fino a 40."
  ],
  "Tus preguntas aparecerán aquí.": [
    "Your questions will appear here.",
    "Tus preguntas aparecerán aquí.",
    "質問はここに表示されます。",
    "你的问题会显示在这里。",
    "Le tue domande appariranno qui."
  ],
  "En Discord, Molly enviará cada pregunta por mensaje privado. En la web, las personas completarán una página independiente con progreso y confirmación de envío.": [
    "On Discord, Molly sends each question by direct message. On the website, people complete a separate page with progress tracking and submission confirmation.",
    "En Discord, Molly enviará cada pregunta por mensaje privado. En la web, las personas completarán una página independiente con progreso y confirmación de envío.",
    "Discordでは、Mollyが各質問をDMで送信します。ウェブでは、進行状況と送信確認が表示される専用ページに回答します。",
    "在 Discord 中，Molly 会通过私信发送每个问题。在网站上，用户会填写独立页面，并看到进度和提交确认。",
    "Su Discord, Molly invierà ogni domanda tramite messaggio diretto. Sul web, le persone compileranno una pagina separata con avanzamento e conferma dell'invio."
  ],
  "Elegí qué evento querés personalizar. Todos admiten plantillas del constructor de embeds.": [
    "Choose which event to customise. All events support templates from the embed builder.",
    "Elegí qué evento querés personalizar. Todos admiten plantillas del constructor de embeds.",
    "カスタマイズするイベントを選択します。すべてのイベントで埋め込みビルダーのテンプレートを使用できます。",
    "选择要自定义的事件。所有事件都支持嵌入编辑器模板。",
    "Scegli quale evento personalizzare. Tutti supportano i modelli del creatore di embed."
  ],
  "Saludo público o privado al entrar.": [
    "Public or private welcome when a member joins.",
    "Saludo público o privado al entrar.",
    "メンバー参加時の公開または非公開のウェルカムメッセージ。",
    "成员加入时发送公开或私密欢迎消息。",
    "Benvenuto pubblico o privato quando un membro entra."
  ],
  "Define en qué canales reacciona Molly y qué mensajes reconoce. Las imágenes se detectan aunque el mensaje también tenga texto.": [
    "Choose which channels Molly reacts in and which messages it recognises. Images are detected even when the message also contains text.",
    "Define en qué canales reacciona Molly y qué mensajes reconoce. Las imágenes se detectan aunque el mensaje también tenga texto.",
    "Mollyがリアクションするチャンネルと認識するメッセージを設定します。メッセージにテキストが含まれていても画像を検出します。",
    "设置 Molly 在哪些频道回应以及识别哪些消息。即使消息同时包含文字，也会检测图片。",
    "Definisci in quali canali Molly reagisce e quali messaggi riconosce. Le immagini vengono rilevate anche quando il messaggio contiene testo."
  ],
  "Canales donde se aplicarán las reacciones": [
    "Channels where reactions will be applied",
    "Canales donde se aplicarán las reacciones",
    "リアクションを適用するチャンネル",
    "应用回应的频道",
    "Canali in cui verranno applicate le reazioni"
  ],
  "Solo mensajes con imágenes": [
    "Images only",
    "Solo mensajes con imágenes",
    "画像付きメッセージのみ",
    "仅包含图片的消息",
    "Solo messaggi con immagini"
  ],
  "Emoji de reacción": [
    "Reaction emoji",
    "Emoji de reacción",
    "リアクション絵文字",
    "回应表情",
    "Emoji di reazione"
  ],
  "Configura el canal donde se reciben las plantillas y el mensaje automático que Molly publicará cuando una comunidad solicite una alianza.": [
    "Configure the channel where templates are received and the automatic message Molly will post when a community requests an alliance.",
    "Configura el canal donde se reciben las plantillas y el mensaje automático que Molly publicará cuando una comunidad solicite una alianza.",
    "テンプレートを受け取るチャンネルと、コミュニティが提携を申請した際にMollyが投稿する自動メッセージを設定します。",
    "配置接收模板的频道，以及社区申请联盟时 Molly 自动发布的消息。",
    "Configura il canale in cui ricevere i modelli e il messaggio automatico che Molly pubblicherà quando una community richiede un'alleanza."
  ],
  "Activar recepción automática de alianzas": [
    "Enable automatic alliance intake",
    "Activar recepción automática de alianzas",
    "提携申請の自動受付を有効にする",
    "启用联盟申请自动接收",
    "Attiva la ricezione automatica delle alleanze"
  ],
  "Canal donde se enviarán las plantillas": [
    "Channel where templates will be sent",
    "Canal donde se enviarán las plantillas",
    "テンプレートの送信先チャンネル",
    "模板发送频道",
    "Canale in cui verranno inviati i modelli"
  ],
  "Canal donde Molly publicará el anuncio": [
    "Channel where Molly will publish the announcement",
    "Canal donde Molly publicará el anuncio",
    "Mollyが告知を投稿するチャンネル",
    "Molly 发布公告的频道",
    "Canale in cui Molly pubblicherà l'annuncio"
  ],
  "Usar el canal de recepción": [
    "Use the intake channel",
    "Usar el canal de recepción",
    "受付チャンネルを使用",
    "使用接收频道",
    "Usa il canale di ricezione"
  ],
  "Plantilla que deben enviar los usuarios en el canal de recepción:": [
    "Template users must submit in the intake channel:",
    "Plantilla que deben enviar los usuarios en el canal de recepción:",
    "受付チャンネルでユーザーが送信するテンプレート：",
    "用户必须在接收频道提交的模板：",
    "Modello che gli utenti devono inviare nel canale di ricezione:"
  ],
  "Invitación: https://discord.gg/...": [
    "Invite: https://discord.gg/...",
    "Invitación: https://discord.gg/...",
    "招待リンク：https://discord.gg/...",
    "邀请链接：https://discord.gg/...",
    "Invito: https://discord.gg/..."
  ],
  "Descripción: Una breve presentación": [
    "Description: A short introduction",
    "Descripción: Una breve presentación",
    "説明：簡単な紹介",
    "描述：简短介绍",
    "Descrizione: una breve presentazione"
  ],
  "Categoría: Gaming": [
    "Category: Gaming",
    "Categoría: Gaming",
    "カテゴリー：Gaming",
    "类别：Gaming",
    "Categoria: Gaming"
  ],
  "Idioma: Español": [
    "Language: Spanish",
    "Idioma: Español",
    "言語：スペイン語",
    "语言：西班牙语",
    "Lingua: spagnolo"
  ],
  "Mensaje que se publicará": [
    "Message to publish",
    "Mensaje que se publicará",
    "投稿するメッセージ",
    "要发布的消息",
    "Messaggio da pubblicare"
  ],
  "Personalizá el mensaje con variables que Molly reemplaza automáticamente.": [
    "Customise the message with variables that Molly replaces automatically.",
    "Personalizá el mensaje con variables que Molly reemplaza automáticamente.",
    "Mollyが自動的に置き換える変数を使ってメッセージをカスタマイズします。",
    "使用 Molly 自动替换的变量自定义消息。",
    "Personalizza il messaggio con variabili che Molly sostituisce automaticamente."
  ],
  "Podés usarlos en mensajes, títulos y descripciones de embeds.": [
    "You can use them in messages, titles and embed descriptions.",
    "Podés usarlos en mensajes, títulos y descripciones de embeds.",
    "メッセージ、タイトル、埋め込みの説明で使用できます。",
    "你可以在消息、标题和嵌入描述中使用它们。",
    "Puoi usarle nei messaggi, nei titoli e nelle descrizioni degli embed."
  ],
  "Pública y privada": [
    "Public and private",
    "Pública y privada",
    "公開と非公開",
    "公开和私密",
    "Pubblica e privata"
  ],
  "Título del embed (opcional)": [
    "Embed title (optional)",
    "Título del embed (opcional)",
    "埋め込みタイトル（任意）",
    "嵌入标题（可选）",
    "Titolo dell'embed (facoltativo)"
  ],
  "Descripción del embed (opcional)": [
    "Embed description (optional)",
    "Descripción del embed (opcional)",
    "埋め込み説明（任意）",
    "嵌入描述（可选）",
    "Descrizione dell'embed (facoltativa)"
  ],
  "Configurá el panel y elegí qué solicitudes puede abrir la comunidad.": [
    "Configure the panel and choose which requests the community can open.",
    "Configurá el panel y elegí qué solicitudes puede abrir la comunidad.",
    "パネルを設定し、コミュニティが作成できるリクエストを選択します。",
    "配置面板并选择社区成员可以创建哪些请求。",
    "Configura il pannello e scegli quali richieste può aprire la community."
  ],
  "Categoría de tickets (ID)": [
    "Ticket category (ID)",
    "Categoría de tickets (ID)",
    "チケットカテゴリー（ID）",
    "工单类别（ID）",
    "Categoria ticket (ID)"
  ],
  "El bump desde la web y Discord comparte un enfriamiento de 2 horas. El contador público de bumps no se muestra.": [
    "Bumping from the website and Discord shares a 2-hour cooldown. The public bump counter is not shown.",
    "El bump desde la web y Discord comparte un enfriamiento de 2 horas. El contador público de bumps no se muestra.",
    "ウェブサイトとDiscordからのbumpは2時間のクールダウンを共有します。公開bumpカウンターは表示されません。",
    "网站和 Discord 的 bump 共用 2 小时冷却时间。不会显示公开 bump 计数器。",
    "Il bump dal sito web e da Discord condivide un tempo di attesa di 2 ore. Il contatore pubblico dei bump non viene mostrato."
  ],
  "Primero registrá este servidor en Molly Servers para poder destacarlo.": [
    "List this server on Molly Servers before featuring it.",
    "Primero registrá este servidor en Molly Servers para poder destacarlo.",
    "注目表示するには、まずMolly Serversにこのサーバーを登録してください。",
    "要推荐展示此服务器，请先在 Molly Servers 登记。",
    "Registra prima questo server su Molly Servers per poterlo mettere in evidenza."
  ],
  "Recordatorio automático": [
    "Automatic reminder",
    "Recordatorio automático",
    "自動リマインダー",
    "自动提醒",
    "Promemoria automatico"
  ],
  "Configura el aviso que Molly enviará cuando vuelva a estar disponible el bump.": [
    "Configure the notice Molly will send when bumping becomes available again.",
    "Configura el aviso que Molly enviará cuando vuelva a estar disponible el bump.",
    "bumpが再び利用可能になったときにMollyが送信する通知を設定します。",
    "配置 bump 再次可用时 Molly 发送的提醒。",
    "Configura l'avviso che Molly invierà quando il bump sarà nuovamente disponibile."
  ],
  "Molly detecta la confirmación del bot que indiques y envía el recordatorio en el mismo canal. Podés usar Molly u otro bot compatible.": [
    "Molly detects the confirmation from the bot you specify and sends the reminder in the same channel. You can use Molly or another compatible bot.",
    "Molly detecta la confirmación del bot que indiques y envía el recordatorio en el mismo canal. Podés usar Molly u otro bot compatible.",
    "Mollyは指定したボットからの確認を検出し、同じチャンネルにリマインダーを送信します。Mollyまたは互換性のある別のボットを使用できます。",
    "Molly 会检测你指定的机器人发出的确认，并在同一频道发送提醒。你可以使用 Molly 或其他兼容机器人。",
    "Molly rileva la conferma del bot indicato e invia il promemoria nello stesso canale. Puoi usare Molly o un altro bot compatibile."
  ],
  "Activar recordatorio automático": [
    "Enable automatic reminder",
    "Activar recordatorio automático",
    "自動リマインダーを有効にする",
    "启用自动提醒",
    "Attiva promemoria automatico"
  ],
  "Minutos hasta el próximo recordatorio": [
    "Minutes until the next reminder",
    "Minutos hasta el próximo recordatorio",
    "次のリマインダーまでの分数",
    "距离下次提醒的分钟数",
    "Minuti fino al prossimo promemoria"
  ],
  "Editá la información básica que se mostrará en la ventana emergente del directorio.": [
    "Edit the basic information shown in the directory pop-up.",
    "Editá la información básica que se mostrará en la ventana emergente del directorio.",
    "ディレクトリのポップアップに表示される基本情報を編集します。",
    "编辑目录弹出窗口中显示的基本信息。",
    "Modifica le informazioni di base mostrate nella finestra del catalogo."
  ],
  "Invitación de Discord": [
    "Discord invite",
    "Invitación de Discord",
    "Discord招待リンク",
    "Discord 邀请链接",
    "Invito Discord"
  ],
  "Vista previa de portada: imagen, GIF o vídeo": [
    "Banner preview: image, GIF or video",
    "Vista previa de portada: imagen, GIF o vídeo",
    "バナープレビュー：画像、GIF、動画",
    "横幅预览：图片、GIF 或视频",
    "Anteprima banner: immagine, GIF o video"
  ],
  "Etiquetas (coma separadas, máximo 5)": [
    "Tags (comma-separated, up to 5)",
    "Etiquetas (coma separadas, máximo 5)",
    "タグ（カンマ区切り、最大5つ）",
    "标签（逗号分隔，最多 5 个）",
    "Tag (separati da virgole, massimo 5)"
  ],
  "Idioma (código)": [
    "Language (code)",
    "Idioma (código)",
    "言語（コード）",
    "语言（代码）",
    "Lingua (codice)"
  ],
  "Información": ["Information","Información","情報","信息","Informazioni"],
  "Novedades": ["News","Novedades","お知らせ","最新消息","Novità"],
  "Mi espacio": ["My space","Mi espacio","マイスペース","我的空间","Il mio spazio"],
  "Mi perfil": ["My profile","Mi perfil","マイプロフィール","我的资料","Il mio profilo"],
  "Mi dashboard": ["My dashboard","Mi dashboard","マイダッシュボード","我的控制面板","La mia dashboard"],
  "Donaciones": ["Donations","Donaciones","寄付","捐赠","Donazioni"],
  "Equipo": ["Team","Equipo","チーム","团队","Team"],
  "Iniciar sesión con Discord": ["Log in with Discord","Iniciar sesión con Discord","Discordでログイン","使用 Discord 登录","Accedi con Discord"],
  "Personalizar página": ["Customise page","Personalizar página","ページをカスタマイズ","自定义页面","Personalizza pagina"],
  "Conectar": ["Connect","Conectar","接続","连接","Collega"],
  "Desconectar": ["Disconnect","Desconectar","切断","断开连接","Disconnetti"],
  "Guardar cambios": ["Save changes","Guardar cambios","変更を保存","保存更改","Salva modifiche"],
  "Cancelar": ["Cancel","Cancelar","キャンセル","取消","Annulla"],
  "Guardar": ["Save","Guardar","保存","保存","Salva"],
  "Editar": ["Edit","Editar","編集","编辑","Modifica"],
  "Eliminar": ["Delete","Eliminar","削除","删除","Elimina"],
  "Quitar": ["Remove","Quitar","削除","移除","Rimuovi"],
  "Añadir": ["Add","Añadir","追加","添加","Aggiungi"],
  "Crear": ["Create","Crear","作成","创建","Crea"],
  "Publicar": ["Publish","Publicar","公開","发布","Pubblica"],
  "Enviar": ["Send","Enviar","送信","发送","Invia"],
  "Volver": ["Back","Volver","戻る","返回","Indietro"],
  "Continuar": ["Continue","Continuar","続行","继续","Continua"],
  "Cargando...": ["Loading...","Cargando...","読み込み中...","正在加载...","Caricamento..."],
  "No disponible": ["Unavailable","No disponible","利用不可","不可用","Non disponibile"],
  "Configuración": ["Settings","Configuración","設定","设置","Impostazioni"],
  "Resumen": ["Overview","Resumen","概要","概览","Riepilogo"],
  "Comunidad": ["Community","Comunidad","コミュニティ","社区","Community"],
  "Seguridad": ["Security","Seguridad","セキュリティ","安全","Sicurezza"],
  "Moderación": ["Moderation","Moderación","モデレーション","管理","Moderazione"],
  "Automatizaciones": ["Automations","Automatizaciones","自動化","自动化","Automazioni"],
  "Bienvenida": ["Welcome","Bienvenida","ようこそ","欢迎","Benvenuto"],
  "Despedida": ["Goodbye","Despedida","お別れ","告别","Congedo"],
  "Tickets": ["Tickets","Tickets","チケット","工单","Ticket"],
  "Formularios": ["Forms","Formularios","フォーム","表单","Moduli"],
  "Embeds": ["Embeds","Embeds","埋め込み","嵌入消息","Embed"],
  "Economía global": ["Global economy","Economía global","グローバル経済","全球经济","Economia globale"],
  "Perfil del servidor": ["Server profile","Perfil del servidor","サーバープロフィール","服务器资料","Profilo del server"],
  "Actualizar perfil": ["Update profile","Actualizar perfil","プロフィールを更新","更新资料","Aggiorna profilo"],
  "Buscar servidores": ["Search servers","Buscar servidores","サーバーを検索","搜索服务器","Cerca server"],
  "Vista previa": ["Preview","Vista previa","プレビュー","预览","Anteprima"],
  "Estado": ["Status","Estado","状態","状态","Stato"],
  "Activo": ["Active","Activo","有効","启用","Attivo"],
  "Inactivo": ["Inactive","Inactivo","無効","停用","Inattivo"],
  "Acciones": ["Actions","Acciones","操作","操作","Azioni"],
  "Nombre": ["Name","Nombre","名前","名称","Nome"],
  "Descripción": ["Description","Descripción","説明","描述","Descrizione"],
  "Canal": ["Channel","Canal","チャンネル","频道","Canale"],
  "Rol": ["Role","Rol","ロール","角色","Ruolo"],
  "Mensaje": ["Message","Mensaje","メッセージ","消息","Messaggio"],
  "Tu espacio, a tu manera.": ["Your space, your way.","Tu espacio, a tu manera.","あなたらしいスペース。","打造属于你的空间。","Il tuo spazio, a modo tuo."],
  "Botón de ejemplo": ["Example button","Botón de ejemplo","サンプルボタン","示例按钮","Pulsante di esempio"],
  "Molly — Un mundo mejor para tu comunidad": ["Molly — A better world for your community","Molly — Un mundo mejor para tu comunidad","Molly — コミュニティにより良い世界を","Molly — 为你的社区创造更美好的世界","Molly — Un mondo migliore per la tua community"],
  "Molly · Dashboard": ["Molly · Dashboard","Molly · Dashboard","Molly · ダッシュボード","Molly · 控制面板","Molly · Dashboard"],
  "Molly · Personalizar página": ["Molly · Customise page","Molly · Personalizar página","Molly · ページ設定","Molly · 自定义页面","Molly · Personalizza pagina"],
  "Molly Servers — Directorio de comunidades": ["Molly Servers — Community directory","Molly Servers — Directorio de comunidades","Molly Servers — コミュニティ一覧","Molly Servers — 社区目录","Molly Servers — Elenco community"],
  "Social · Molly": ["Social · Molly","Social · Molly","ソーシャル · Molly","社交 · Molly","Social · Molly"],
  "Perfil · Molly": ["Profile · Molly","Perfil · Molly","プロフィール · Molly","个人资料 · Molly","Profilo · Molly"],
  "Molly · Política de privacidad y cookies": ["Molly · Privacy and cookie policy","Molly · Política de privacidad y cookies","Molly · プライバシーとCookieポリシー","Molly · 隐私与 Cookie 政策","Molly · Informativa sulla privacy e cookie"],
  "Molly · Términos y condiciones": ["Molly · Terms and conditions","Molly · Términos y condiciones","Molly · 利用規約","Molly · 条款与条件","Molly · Termini e condizioni"],
  "Manual completo de Molly": ["Molly — Complete guide","Manual completo de Molly","Molly — 完全ガイド","Molly — 完整指南","Molly — Guida completa"],
  "Molly Bots — Directorio de bots": ["Molly Bots — Bot directory","Molly Bots — Directorio de bots","Molly Bots — ボット一覧","Molly Bots — 机器人目录","Molly Bots — Elenco bot"],
  "Economía global · Molly": ["Global economy · Molly","Economía global · Molly","グローバル経済 · Molly","全球经济 · Molly","Economia globale · Molly"],
  "Molly · Fanarts": ["Molly · Fanart","Molly · Fanarts","Molly · ファンアート","Molly · 同人作品","Molly · Fanart"],
  "Radio Molly · estaciones instrumentales": ["Radio Molly · Instrumental stations","Radio Molly · estaciones instrumentales","Radio Molly · インストゥルメンタル局","Radio Molly · 纯音乐电台","Radio Molly · Stazioni strumentali"],
  "Molly · Cuestionario": ["Molly · Questionnaire","Molly · Cuestionario","Molly · アンケート","Molly · 问卷","Molly · Questionario"],
  "Verificación · Molly": ["Verification · Molly","Verificación · Molly","認証 · Molly","验证 · Molly","Verifica · Molly"],
  "Donaciones · Molly": ["Donations · Molly","Donaciones · Molly","寄付 · Molly","捐赠 · Molly","Donazioni · Molly"],
  "Abrir el editor de la ficha pública": ["Open the public listing editor","Abrir el editor de la ficha pública","公開リストの編集画面を開く","打开公开资料编辑器","Apri l'editor della scheda pubblica"],
  "La ficha está administrada por otra cuenta": ["This listing is managed by another account","La ficha está administrada por otra cuenta","このリストは別のアカウントで管理されています","此资料由另一个账户管理","Questa scheda è gestita da un altro account"],
  "Añadir imágenes": ["Add images","Añadir imágenes","画像を追加","添加图片","Aggiungi immagini"],
  "Términos de servicio": ["Terms of service","Términos de servicio","利用規約","服务条款","Termini di servizio"],
  "Privacidad y cookies": ["Privacy and cookies","Privacidad y cookies","プライバシーとCookie","隐私与 Cookie","Privacy e cookie"],
  "Donaciones": ["Donations","Donaciones","寄付","捐赠","Donazioni"],
  "Dashboard": ["Dashboard","Dashboard","ダッシュボード","控制面板","Dashboard"],
  "Directorio de comunidades": ["Community directory","Directorio de comunidades","コミュニティ一覧","社区目录","Elenco community"],
  "Política de privacidad y cookies": ["Privacy and cookie policy","Política de privacidad y cookies","プライバシーとCookieポリシー","隐私与 Cookie 政策","Informativa sulla privacy e cookie"],
  "Cuestionario": ["Questionnaire","Cuestionario","アンケート","问卷","Questionario"],
  "Verificación": ["Verification","Verificación","認証","验证","Verifica"],
  "Estaciones instrumentales": ["Instrumental stations","Estaciones instrumentales","インストゥルメンタル局","纯音乐电台","Stazioni strumentali"],
  "Buscar por nombre, descripción o etiqueta…": ["Search by name, description or tag…","Buscar por nombre, descripción o etiqueta…","名前、説明、タグで検索…","按名称、描述或标签搜索…","Cerca per nome, descrizione o tag…"],
  "¿Qué te gustaría compartir con la comunidad hoy?": ["What would you like to share with the community today?","¿Qué te gustaría compartir con la comunidad hoy?","今日はコミュニティと何を共有したいですか？","今天你想与社区分享什么？","Cosa vorresti condividere oggi con la community?"],
  "Escribí un comentario…": ["Write a comment…","Escribí un comentario…","コメントを書く…","写评论…","Scrivi un commento…"],
  "Motivo de la denuncia": ["Report reason","Motivo de la denuncia","通報理由","举报原因","Motivo della segnalazione"],
  "Contenido de la novedad": ["News content","Contenido de la novedad","お知らせの内容","公告内容","Contenuto della novità"],
  "ID de usuario de Discord": ["Discord user ID","ID de usuario de Discord","DiscordユーザーID","Discord 用户 ID","ID utente Discord"],
  "ID de canal": ["Channel ID","ID de canal","チャンネルID","频道 ID","ID canale"],
  "ID de rol": ["Role ID","ID de rol","ロールID","角色 ID","ID ruolo"],
  "ID de bot autorizado": ["Authorised bot ID","ID de bot autorizado","許可されたボットID","授权机器人 ID","ID bot autorizzato"],
  "ID del canal privado de moderación": ["Private moderation channel ID","ID del canal privado de moderación","モデレーション専用チャンネルID","私密管理频道 ID","ID del canale privato di moderazione"],
  "ID del canal de texto": ["Text channel ID","ID del canal de texto","テキストチャンネルID","文本频道 ID","ID del canale testuale"],
  "ID del rol verificado": ["Verified role ID","ID del rol verificado","認証済みロールID","已验证角色 ID","ID del ruolo verificato"],
  "Palabra o frase": ["Word or phrase","Palabra o frase","単語またはフレーズ","单词或短语","Parola o frase"],
  "Ej.: canal: #bienvenidas": ["E.g. channel: #welcome","Ej.: canal: #bienvenidas","例：チャンネル: #welcome","例如：频道: #welcome","Es.: canale: #benvenuto"],
  "Buscar comando, módulo o palabra clave…": ["Search command, module or keyword…","Buscar comando, módulo o palabra clave…","コマンド、モジュール、キーワードを検索…","搜索命令、模块或关键词…","Cerca comando, modulo o parola chiave…"],
  "Inicio": ["Home","Inicio","ホーム","首页","Home"],
  "Términos": ["Terms","Términos","規約","条款","Termini"],
  "Guardar configuración": ["Save settings","Guardar configuración","設定を保存","保存设置","Salva impostazioni"],
  "Guardar selección": ["Save selection","Guardar selección","選択を保存","保存选择","Salva selezione"],
  "Enviar para revisión": ["Submit for review","Enviar para revisión","審査に送信","提交审核","Invia per la revisione"],
  "Comenzar verificación": ["Start verification","Comenzar verificación","認証を開始","开始验证","Avvia verifica"],
  "Completar verificación": ["Complete verification","Completar verificación","認証を完了","完成验证","Completa verifica"],
  "← Volver a categorías": ["← Back to categories","← Volver a categorías","← カテゴリーに戻る","← 返回分类","← Torna alle categorie"],
  "＋ Agregar botón": ["＋ Add button","＋ Agregar botón","＋ ボタンを追加","＋ 添加按钮","＋ Aggiungi pulsante"],
  "Añadir regla": ["Add rule","Añadir regla","ルールを追加","添加规则","Aggiungi regola"],
  "Botón de ejemplo": ["Example button","Botón de ejemplo","サンプルボタン","示例按钮","Pulsante di esempio"],
  "Guardar personalización": ["Save customisation","Guardar personalización","カスタマイズを保存","保存自定义设置","Salva personalizzazione"],
  "📖 Catálogo": ["📖 Catalogue","📖 Catálogo","📖 カタログ","📖 目录","📖 Catalogo"],
  "👋 Bienvenidas": ["👋 Welcome messages","👋 Bienvenidas","👋 ウェルカムメッセージ","👋 欢迎消息","👋 Messaggi di benvenuto"],
  "🎟️ Tickets y soporte Solicitudes y atención a miembros.": ["🎟️ Tickets and support Requests and member assistance.","🎟️ Tickets y soporte Solicitudes y atención a miembros.","🎟️ チケットとサポート メンバーからの依頼と対応。","🎟️ 工单与支持 成员请求和协助。","🎟️ Ticket e supporto Richieste e assistenza ai membri."],
  "📝 Creador de formularios Diseñá cuestionarios y elegí respuestas por DM o desde la web.": ["📝 Form builder Create forms and choose whether replies are sent by DM or through the website.","📝 Creador de formularios Diseñá cuestionarios y elegí respuestas por DM o desde la web.","📝 フォーム作成 質問フォームを作成し、DMまたはウェブで回答を受け取ります。","📝 表单创建器 创建问卷并选择通过私信或网站接收回复。","📝 Creatore di moduli Crea questionari e scegli se ricevere risposte via DM o dal sito."],
  "🤝 Sistema de alianzas Recibí plantillas de otras comunidades y publica anuncios personalizados.": ["🤝 Alliance system Receive templates from other communities and publish customised announcements.","🤝 Sistema de alianzas Recibí plantillas de otras comunidades y publica anuncios personalizados.","🤝 提携システム 他のコミュニティからテンプレートを受け取り、カスタム告知を公開します。","🤝 联盟系统 接收其他社区的模板并发布自定义公告。","🤝 Sistema di alleanze Ricevi modelli da altre community e pubblica annunci personalizzati."],
  "🛡️ Centro de seguridad y moderación AutoMod, protección anti-raid, filtros y registros de moderación.": ["🛡️ Security and moderation centre AutoMod, anti-raid protection, filters and moderation logs.","🛡️ Centro de seguridad y moderación AutoMod, protección anti-raid, filtros y registros de moderación.","🛡️ セキュリティとモデレーションセンター AutoMod、raid対策、フィルター、モデレーションログ。","🛡️ 安全与管理中心 AutoMod、防突袭保护、过滤器和管理日志。","🛡️ Centro sicurezza e moderazione AutoMod, protezione anti-raid, filtri e registri di moderazione."],
  "🔐 Verificación CAPTCHA Elige entre código, operación matemática o desafío con botones.": ["🔐 CAPTCHA verification Choose between a code, a maths question or a button challenge.","🔐 Verificación CAPTCHA Elige entre código, operación matemática o desafío con botones.","🔐 CAPTCHA認証 コード、計算問題、ボタンチャレンジから選択できます。","🔐 CAPTCHA 验证 可选择验证码、数学题或按钮挑战。","🔐 Verifica CAPTCHA Scegli tra codice, operazione matematica o sfida con pulsanti."],
  "🍯 Honeypot Configura el canal trampa, la acción automática y el historial eliminado.": ["🍯 Honeypot Configure the trap channel, automatic action and deletion log.","🍯 Honeypot Configura el canal trampa, la acción automática y el historial eliminado.","🍯 ハニーポット トラップチャンネル、自動アクション、削除履歴を設定します。","🍯 蜜罐 配置陷阱频道、自动操作和删除记录。","🍯 Honeypot Configura il canale trappola, l'azione automatica e la cronologia delle eliminazioni."],
  "🎖️ Roles automáticos por actividad Asigna o cambia roles al alcanzar objetivos de mensajes.": ["🎖️ Automatic activity roles Assign or change roles when message targets are reached.","🎖️ Roles automáticos por actividad Asigna o cambia roles al alcanzar objetivos de mensajes.","🎖️ アクティビティ自動ロール メッセージ目標の達成時にロールを付与または変更します。","🎖️ 活跃度自动角色 达到消息目标时分配或更改角色。","🎖️ Ruoli automatici per attività Assegna o modifica i ruoli al raggiungimento degli obiettivi di messaggi."],
  "🎟️ Sistema de tickets Configura el panel, las categorías, los roles de soporte y los mensajes de atención.": ["🎟️ Ticket system Configure the panel, categories, support roles and support messages.","🎟️ Sistema de tickets Configura el panel, las categorías, los roles de soporte y los mensajes de atención.","🎟️ チケットシステム パネル、カテゴリー、サポートロール、対応メッセージを設定します。","🎟️ 工单系统 配置面板、类别、支持角色和服务消息。","🎟️ Sistema ticket Configura il pannello, le categorie, i ruoli di supporto e i messaggi di assistenza."],
  "🧩 Constructor de embeds Diseñá, guardá y publicá mensajes personalizados.": ["🧩 Embed builder Create, save and publish custom messages.","🧩 Constructor de embeds Diseñá, guardá y publicá mensajes personalizados.","🧩 埋め込み作成ツール カスタムメッセージを作成、保存、公開します。","🧩 嵌入消息创建器 创建、保存并发布自定义消息。","🧩 Creatore di embed Crea, salva e pubblica messaggi personalizzati."],
  "✨ Autorreacciones Elegí canales, emojis y qué tipos de mensajes activan las reacciones.": ["✨ Auto-reactions Choose channels, emojis and which message types trigger reactions.","✨ Autorreacciones Elegí canales, emojis y qué tipos de mensajes activan las reacciones.","✨ 自動リアクション チャンネル、絵文字、リアクションを起動するメッセージの種類を選択します。","✨ 自动回应 选择频道、表情符号以及触发回应的消息类型。","✨ Reazioni automatiche Scegli canali, emoji e tipi di messaggi che attivano le reazioni."],
  "🚀 Molly Servers Destacá tu servidor.": ["🚀 Molly Servers Feature your server.","🚀 Molly Servers Destacá tu servidor.","🚀 Molly Servers サーバーを紹介しましょう。","🚀 Molly Servers 展示你的服务器。","🚀 Molly Servers Metti in evidenza il tuo server."],
  "🌐 Ficha del servidor Editá los datos que aparecen en la ventana emergente.": ["🌐 Server listing Edit the details shown in the pop-up.","🌐 Ficha del servidor Editá los datos que aparecen en la ventana emergente.","🌐 サーバー情報 ポップアップに表示される情報を編集します。","🌐 服务器资料 编辑弹出窗口中显示的信息。","🌐 Scheda del server Modifica i dettagli mostrati nella finestra pop-up."],
  "🛡️ Seguridad AutoMod, anti-raid y moderación": ["🛡️ Security AutoMod, anti-raid and moderation","🛡️ Seguridad AutoMod, anti-raid y moderación","🛡️ セキュリティ AutoMod、raid対策、モデレーション","🛡️ 安全 AutoMod、防突袭和管理","🛡️ Sicurezza AutoMod, anti-raid e moderazione"],
  "⚙️ Herramientas de administración": ["⚙️ Administration tools","⚙️ Herramientas de administración","⚙️ 管理ツール","⚙️ 管理工具","⚙️ Strumenti di amministrazione"],
  "＋ Añadir mi servidor": ["＋ Add my server","＋ Añadir mi servidor","＋ サーバーを追加","＋ 添加我的服务器","＋ Aggiungi il mio server"],
});


  Object.assign(entries, {"♡ Molly":["♡ Molly","♡ Molly","♡ Molly","♡ Molly","♡ Molly"],"🌐 Molly Servers":["🌐 Molly Servers","🌐 Molly Servers","🌐 Molly Servers","🌐 Molly Servers","🌐 Molly Servers"],"🤖 Molly Bots":["🤖 Molly Bots","🤖 Molly Bots","🤖 Molly Bots","🤖 Molly Bots","🤖 Molly Bots"],"🔒 Privacidad":["🔒 Privacy","🔒 Privacidad","🔒 プライバシー","🔒 隐私","🔒 Privacy"],"📄 Términos":["📄 Terms","📄 Términos","📄 利用規約","📄 条款","📄 Termini"],"✨ Novedades":["✨ News","✨ Novedades","✨ お知らせ","✨ 公告","✨ Novità"],"Tu comunidad.":["Your community.","Tu comunidad.","あなたのコミュニティ。","你的社区。","La tua community."],"Tu mundo.":["Your world.","Tu mundo.","あなたの世界。","你的世界。","Il tuo mondo."],"Apoyar a Molly ♡":["Support Molly ♡","Apoyar a Molly ♡","Mollyを応援する ♡","支持 Molly ♡","Sostieni Molly ♡"],"Descubrir funciones":["Discover features","Descubrir funciones","機能を見る","探索功能","Scopri le funzioni"],"♡ Creada para hacer que cada comunidad se sienta especial.":["♡ Made to make every community feel special.","♡ Creada para hacer que cada comunidad se sienta especial.","♡ すべてのコミュニティを特別にするために。","♡ 让每个社区都与众不同。","♡ Creata per rendere speciale ogni community."],"♫ Escuchar Radio Molly":["♫ Listen to Radio Molly","♫ Escuchar Radio Molly","♫ Radio Mollyを聴く","♫ 收听 Radio Molly","♫ Ascolta Radio Molly"],"🌸 Siempre creciendo":["🌸 Always growing","🌸 Siempre creciendo","🌸 成長し続ける","🌸 持续成长","🌸 In continua crescita"],"✨ Hecha con cariño":["✨ Made with care","✨ Hecha con cariño","✨ 心を込めて制作","✨ 用心打造","✨ Realizzata con cura"],"Lo que Molly puede hacer":["What Molly can do","Lo que Molly puede hacer","Mollyにできること","Molly 可以做什么","Cosa può fare Molly"],"Todo para tu comunidad":["Everything for your community","Todo para tu comunidad","コミュニティに必要なすべて","为你的社区提供一切","Tutto per la tua community"],"🛡️":["🛡️","🛡️","🛡️","🛡️","🛡️"],"Slash Commands":["Slash Commands","Comandos Slash","スラッシュコマンド","斜杠命令","Comandi Slash"],"AutoMod compatible":["AutoMod compatible","Compatible con AutoMod","AutoMod対応","兼容 AutoMod","Compatibile con AutoMod"],"🎟️":["🎟️","🎟️","🎟️","🎟️","🎟️"],"Sistema de tickets":["Ticket system","Sistema de tickets","チケットシステム","工单系统","Sistema ticket"],"💜":["💜","💜","💜","💜","💜"],"🌷":["🌷","🌷","🌷","🌷","🌷"],"Perfiles y experiencia":["Profiles and experience","Perfiles y experiencia","プロフィールと経験値","个人资料与经验","Profili ed esperienza"],"⚙️":["⚙️","⚙️","⚙️","⚙️","⚙️"],"Dashboard interactivo":["Interactive dashboard","Dashboard interactivo","インタラクティブダッシュボード","交互式控制面板","Dashboard interattiva"],"📨":["📨","📨","📨","📨","📨"],"Interacciones y paneles para configurar funciones.":["Interactions and panels for configuring features.","Interacciones y paneles para configurar funciones.","機能を設定するためのインタラクションとパネル。","用于配置功能的交互与面板。","Interazioni e pannelli per configurare le funzioni."],"Mejoras continuas y nuevas ideas en desarrollo.":["Continuous improvements and new ideas in development.","Mejoras continuas y nuevas ideas en desarrollo.","継続的な改善と新機能の開発。","持续改进并开发新点子。","Miglioramenti continui e nuove idee in sviluppo."],"Arte de la comunidad":["Community artwork","Arte de la comunidad","コミュニティのアート","社区作品","Arte della community"],"Fanart destacado":["Featured fan art","Fanart destacado","注目のファンアート","精选同人作品","Fan art in evidenza"],"La obra mejor valorada por la comunidad de Molly.":["The highest-rated work by the Molly community.","La obra mejor valorada por la comunidad de Molly.","Mollyコミュニティで最も高く評価された作品。","Molly 社区评分最高的作品。","L'opera più apprezzata dalla community di Molly."],"Ver muro de fanarts ↗":["View fan art wall ↗","Ver muro de fanarts ↗","ファンアート一覧を見る ↗","查看同人作品墙 ↗","Visualizza la bacheca fan art ↗"],"Todo en orden":["All systems go","Todo en orden","すべて正常","一切正常","Tutto in ordine"],"Estado del servicio":["Service status","Estado del servicio","サービス状態","服务状态","Stato del servizio"],"Comprobando estado…":["Checking status…","Comprobando estado…","状態を確認中…","正在检查状态…","Verifica dello stato…"],"Conectando con el servicio":["Connecting to the service","Conectando con el servicio","サービスに接続中","正在连接服务","Connessione al servizio"],"Molly está en línea":["Molly is online","Molly está en línea","Mollyはオンラインです","Molly 已上线","Molly è online"],"Molly está iniciando":["Molly is starting","Molly está iniciando","Mollyを起動中です","Molly 正在启动","Molly si sta avviando"],"Discord y la base de datos están conectados.":["Discord and the database are connected.","Discord y la base de datos están conectados.","Discordとデータベースに接続しています。","Discord 和数据库均已连接。","Discord e il database sono connessi."],"Alguno de los servicios todavía no está listo.":["One or more services are not ready yet.","Alguno de los servicios todavía no está listo.","一部のサービスはまだ準備できていません。","部分服务尚未就绪。","Uno o più servizi non sono ancora pronti."],"Estado no disponible":["Status unavailable","Estado no disponible","状態を取得できません","状态不可用","Stato non disponibile"],"No se pudo consultar el servicio.":["The service could not be checked.","No se pudo consultar el servicio.","サービスの状態を確認できませんでした。","无法查询服务状态。","Impossibile controllare il servizio."],"Latencia":["Latency","Latencia","レイテンシ","延迟","Latenza"],"Usuarios asistidos*":["Members reached*","Usuarios asistidos*","利用メンバー数*","服务用户数*","Utenti raggiunti*"],"↻ Actualizar estado":["↻ Refresh status","↻ Actualizar estado","↻ 状態を更新","↻ 刷新状态","↻ Aggiorna stato"],"*Suma aproximada de miembros de los servidores donde Molly está presente; una misma persona puede contarse en más de un servidor.":["*Approximate total of members across servers where Molly is present; the same person may be counted on more than one server.","*Suma aproximada de miembros de los servidores donde Molly está presente; una misma persona puede contarse en más de un servidor.","*Mollyが参加しているサーバーのメンバー数の概算です。同じ人が複数のサーバーで重複して数えられる場合があります。","*这是 Molly 所在服务器成员数的估算总和；同一用户可能在多个服务器中重复计算。","*Somma approssimativa dei membri dei server in cui è presente Molly; la stessa persona può essere conteggiata in più server."],"Comandos disponibles":["Available commands","Comandos disponibles","利用可能なコマンド","可用命令","Comandi disponibili"],"comandos destacados":["featured commands","comandos destacados","注目のコマンド","精选命令","comandi in evidenza"],"Cargando comandos…":["Loading commands…","Cargando comandos…","コマンドを読み込み中…","正在加载命令…","Caricamento comandi…"],"Comando destacado":["Featured command","Comando destacado","おすすめコマンド","精选命令","Comando in evidenza"],"Una herramienta elegida al azar":["A randomly selected tool","Una herramienta elegida al azar","ランダムに選ばれたツール","随机选出的工具","Uno strumento scelto a caso"],"Preparando recomendación…":["Preparing a recommendation…","Preparando recomendación…","おすすめを準備中…","正在准备推荐…","Preparazione di un consiglio…"],"↻ Otro comando":["↻ Another command","↻ Otro comando","↻ 別のコマンド","↻ 另一个命令","↻ Un altro comando"],"Herramienta de Molly.":["A Molly tool.","Herramienta de Molly.","Mollyのツールです。","Molly 工具。","Uno strumento di Molly."],"Descubrí esta herramienta de Molly.":["Discover this Molly tool.","Descubrí esta herramienta de Molly.","Mollyのこのツールを見てみましょう。","来看看 Molly 的这个工具。","Scopri questo strumento di Molly."],"Las personas detrás del proyecto":["The people behind the project","Las personas detrás del proyecto","プロジェクトを支える人々","项目背后的人们","Le persone dietro al progetto"],"Conocé al equipo":["Meet the team","Conocé al equipo","チーム紹介","认识团队","Conosci il team"],"Un reconocimiento especial a quienes ayudan a construir y mejorar Molly.":["A special thank you to everyone who helps build and improve Molly.","Un reconocimiento especial a quienes ayudan a construir y mejorar Molly.","Mollyの開発と改善に協力してくれる皆さんに特別な感謝を。","特别感谢所有帮助构建和改进 Molly 的人。","Un ringraziamento speciale a chi aiuta a creare e migliorare Molly."],"Cargando equipo…":["Loading team…","Cargando equipo…","チームを読み込み中…","正在加载团队…","Caricamento del team…"],"No se pudo cargar el equipo por el momento.":["The team could not be loaded at the moment.","No se pudo cargar el equipo por el momento.","現在チームを読み込めませんでした。","暂时无法加载团队。","Impossibile caricare il team al momento."],"Desarrollador de Molly":["Molly developer","Desarrollador de Molly","Molly開発者","Molly 开发者","Sviluppatore Molly"],"☑️ Verificado":["☑️ Verified","☑️ Verificado","☑️ 認証済み","☑️ 已验证","☑️ Verificato"],"🛠️ Desarrollador":["🛠️ Developer","🛠️ Desarrollador","🛠️ 開発者","🛠️ 开发者","🛠️ Sviluppatore"],"🛡️ Seguridad":["🛡️ Security","🛡️ Seguridad","🛡️ セキュリティ","🛡️ 安全","🛡️ Sicurezza"],"🌸 Trabajador de Molly":["🌸 Molly team member","🌸 Trabajador de Molly","🌸 Mollyチームメンバー","🌸 Molly 团队成员","🌸 Membro del team Molly"],"☑️ Verificado · 🛠️ Desarrollador · 🛡️ Seguridad · 🌸 Trabajador de Molly — insignias oficiales del equipo de Molly.":["☑️ Verified · 🛠️ Developer · 🛡️ Security · 🌸 Molly team member — official Molly team badges.","☑️ Verificado · 🛠️ Desarrollador · 🛡️ Seguridad · 🌸 Trabajador de Molly — insignias oficiales del equipo de Molly.","☑️ 認証済み · 🛠️ 開発者 · 🛡️ セキュリティ · 🌸 Mollyチームメンバー — Molly公式チームバッジ。","☑️ 已验证 · 🛠️ 开发者 · 🛡️ 安全 · 🌸 Molly 团队成员 — Molly 官方团队徽章。","☑️ Verificato · 🛠️ Sviluppatore · 🛡️ Sicurezza · 🌸 Membro del team Molly — badge ufficiali del team Molly."],"Gracias por estar acá":["Thanks for being here","Gracias por estar acá","ここにいてくれてありがとう","感谢你的到来","Grazie per essere qui"],"Hagamos crecer tu comunidad":["Let's grow your community","Hagamos crecer tu comunidad","コミュニティを一緒に成長させましょう","一起壮大你的社区","Facciamo crescere la tua community"],"juntos.":["together.","juntos.","一緒に。","一起。","insieme."],"Molly sigue evolucionando. Gracias a todas las personas que forman parte de este proyecto y ayudan a hacerlo posible.":["Molly keeps evolving. Thank you to everyone who is part of this project and helps make it possible.","Molly sigue evolucionando. Gracias a todas las personas que forman parte de este proyecto y ayudan a hacerlo posible.","Mollyは進化を続けています。このプロジェクトに参加し、実現を支えてくださる皆さんに感謝します。","Molly 持续进化。感谢所有参与并帮助实现这个项目的人。","Molly continua a evolversi. Grazie a tutte le persone che fanno parte di questo progetto e contribuiscono a renderlo possibile."],"Volver al inicio ↑":["Back to top ↑","Volver al inicio ↑","トップに戻る ↑","返回顶部 ↑","Torna all'inizio ↑"],"Un detalle especial":["A special touch","Un detalle especial","特別なひと工夫","特别的小惊喜","Un dettaglio speciale"],"Tu estilo, a tu manera":["Your style, your way","Tu estilo, a tu manera","あなたらしいスタイル","打造你的专属风格","Il tuo stile, a modo tuo"],"Abrir personalización especial ↗":["Open special customisation ↗","Abrir personalización especial ↗","特別なカスタマイズを開く ↗","打开特别自定义 ↗","Apri la personalizzazione speciale ↗"],"· Un mundo mejor para tu comunidad.":["· A better world for your community.","· Un mundo mejor para tu comunidad.","· あなたのコミュニティにより良い世界を。","· 为你的社区创造更美好的世界。","· Un mondo migliore per la tua community."],"Cookies":["Cookies","Cookies","Cookie","Cookie","Cookie"],"📌 Novedades":["📌 News","📌 Novedades","📌 お知らせ","📌 公告","📌 Novità"],"Aviso de cookies y almacenamiento":["Cookie and storage notice","Aviso de cookies y almacenamiento","Cookieとストレージに関するお知らせ","Cookie 与存储提示","Avviso su cookie e archiviazione"],"Molly utiliza cookies técnicas para mantener tu sesión e iniciar sesión con Discord. También guarda preferencias de apariencia y avisos en el almacenamiento local del navegador.":["Molly uses essential cookies to maintain your session and sign in with Discord. It also stores appearance preferences and notices in your browser's local storage.","Molly utiliza cookies técnicas para mantener tu sesión e iniciar sesión con Discord. También guarda preferencias de apariencia y avisos en el almacenamiento local del navegador.","Mollyはセッションの維持とDiscordログインに必要なCookieを使用します。また、外観設定や通知をブラウザーのローカルストレージに保存します。","Molly 使用必要的 Cookie 来维持会话并通过 Discord 登录。外观偏好和通知也会保存在浏览器本地存储中。","Molly utilizza cookie tecnici per mantenere la sessione e accedere con Discord. Salva inoltre le preferenze di aspetto e gli avvisi nella memoria locale del browser."],"Este aviso es informativo: «Entendido» solo lo cierra. Para conocer qué datos se utilizan, consulta los documentos oficiales.":["This notice is informational: selecting 'Understood' only closes it. See the official documents to learn what data is used.","Este aviso es informativo: «Entendido» solo lo cierra. Para conocer qué datos se utilizan, consulta los documentos oficiales.","この通知は情報提供のみを目的としています。「了解」を選択すると閉じます。使用されるデータについては公式文書をご確認ください。","此提示仅供参考；点击“知道了”只会关闭提示。有关数据使用情况，请参阅官方文件。","Questo avviso è informativo: selezionando «Capito» viene solo chiuso. Consulta i documenti ufficiali per sapere quali dati vengono utilizzati."],"Entendido":["Understood","Entendido","了解","知道了","Capito"],"Política de cookies":["Cookie policy","Política de cookies","Cookieポリシー","Cookie 政策","Informativa sui cookie"],"Política de privacidad":["Privacy policy","Política de privacidad","プライバシーポリシー","隐私政策","Informativa sulla privacy"],"Foto de perfil de Molly":["Molly profile picture","Foto de perfil de Molly","Mollyのプロフィール画像","Molly 头像","Immagine del profilo di Molly"],"Por ":["By ","Por ","投稿者：","作者：","Di "]," likes":[" likes"," likes"," 件のいいね"," 个赞"," mi piace"]});


  Object.assign(entries, {"Abre la guía interactiva y explica las funciones de Molly.":["Opens the interactive guide and explains Molly's features.","Abre la guía interactiva y explica las funciones de Molly.","インタラクティブガイドを開き、Mollyの機能を説明します。","打开交互式指南并介绍 Molly 的功能。","Apre la guida interattiva e spiega le funzioni di Molly."],"Abre el panel privado con botones y formularios para administrar el servidor.":["Opens the private dashboard with buttons and forms to manage the server.","Abre el panel privado con botones y formularios para administrar el servidor.","ボタンやフォームを使ってサーバーを管理できる非公開ダッシュボードを開きます。","打开包含按钮和表单的私人控制面板，以管理服务器。","Apre la dashboard privata con pulsanti e moduli per gestire il server."],"Muestra la latencia de Molly y su conexión con Discord.":["Shows Molly's latency and its connection to Discord.","Muestra la latencia de Molly y su conexión con Discord.","MollyのレイテンシとDiscordへの接続状態を表示します。","显示 Molly 的延迟以及与 Discord 的连接状态。","Mostra la latenza di Molly e la connessione a Discord."],"Genera un enlace para invitar a Molly a un servidor.":["Creates an invite link for adding Molly to a server.","Genera un enlace para invitar a Molly a un servidor.","サーバーにMollyを招待するリンクを作成します。","生成邀请 Molly 加入服务器的链接。","Crea un link per invitare Molly in un server."],"Consulta el perfil, actividad e información pública de una persona.":["Shows a person's profile, activity and public information.","Consulta el perfil, actividad e información pública de una persona.","ユーザーのプロフィール、アクティビティ、公開情報を表示します。","查看某人的个人资料、活动和公开信息。","Consulta il profilo, l'attività e le informazioni pubbliche di una persona."],"Personaliza tu perfil con imágenes GIF y vídeos MP4, WebM o MOV mediante enlaces HTTPS.":["Customises your profile with GIF images and MP4, WebM or MOV videos using HTTPS links.","Personaliza tu perfil con imágenes GIF y vídeos MP4, WebM o MOV mediante enlaces HTTPS.","HTTPSリンクを使ってGIF画像やMP4、WebM、MOV動画でプロフィールをカスタマイズします。","通过 HTTPS 链接使用 GIF 图片以及 MP4、WebM 或 MOV 视频自定义个人资料。","Personalizza il tuo profilo con immagini GIF e video MP4, WebM o MOV tramite link HTTPS."],"Muestra la clasificación de experiencia del servidor.":["Shows the server's experience leaderboard.","Muestra la clasificación de experiencia del servidor.","サーバーの経験値ランキングを表示します。","显示服务器经验排行榜。","Mostra la classifica dell'esperienza del server."],"Consulta información y estadísticas generales del servidor.":["Shows general server information and statistics.","Consulta información y estadísticas generales del servidor.","サーバーの基本情報と統計を表示します。","查看服务器的一般信息和统计数据。","Consulta informazioni e statistiche generali del server."],"Añade este servidor al directorio público de Molly Servers.":["Lists this server in the public Molly Servers directory.","Añade este servidor al directorio público de Molly Servers.","このサーバーをMolly Serversの公開ディレクトリに追加します。","将此服务器添加到 Molly Servers 公共目录。","Aggiunge questo server alla directory pubblica di Molly Servers."],"Destaca el servidor en Molly Servers cuando esté disponible.":["Features the server on Molly Servers when the bump is available.","Destaca el servidor en Molly Servers cuando esté disponible.","bumpが利用可能なときにMolly Serversでサーバーを目立たせます。","在 bump 可用时于 Molly Servers 中推荐该服务器。","Mette in evidenza il server su Molly Servers quando il bump è disponibile."],"Consulta cuándo llegará el próximo recordatorio de bump.":["Checks when the next bump reminder is due.","Consulta cuándo llegará el próximo recordatorio de bump.","次のbumpリマインダーの予定時刻を確認します。","查看下一次 bump 提醒的时间。","Controlla quando arriverà il prossimo promemoria di bump."],"Guarda imágenes, GIF, vídeos y documentos adjuntos y devuelve un enlace público de Discord.":["Stores images, GIFs, videos and attached documents, then returns a public Discord link.","Guarda imágenes, GIF, vídeos y documentos adjuntos y devuelve un enlace público de Discord.","画像、GIF、動画、添付ドキュメントを保存し、Discordの公開リンクを返します。","保存图片、GIF、视频和附件文档，并返回 Discord 公共链接。","Salva immagini, GIF, video e documenti allegati e restituisce un link pubblico Discord."]," min":[" min"," min"," 分"," 分钟"," min"]," h":[" h"," h"," 時間"," 小时"," h"]," d":[" d"," d"," 日"," 天"," g"]});

  const dictionaries = Object.fromEntries(locales.map((locale,index)=>[locale,Object.fromEntries(Object.entries(entries).map(([source,values])=>[source,values[index]]))]));
  for(let index=1;index<locales.length;index++){
    const locale=locales[index],reverse=Object.create(null),ambiguous=new Set();
    for(const values of Object.values(entries)){
      const source=values[0],translated=values[index];
      if(!source||!translated||source===translated)continue;
      if(Object.prototype.hasOwnProperty.call(reverse,source)&&reverse[source]!==translated)ambiguous.add(source);
      else reverse[source]=translated;
    }
    for(const source of ambiguous)delete reverse[source];
    Object.assign(dictionaries[locale],reverse);
  }
  const languageStorageKey = "molly_web_language_v1";
  const skipSelector = "script,style,textarea,code,pre,[data-no-translate],[data-user-content],[data-custom-content],[contenteditable='true'],.user-content,.profile-bio,.user-bio,.server-description,.custom-embed-content,.post-content,.post-body,.message-content,.user-generated,.user-text,.comment-content,.chat-message,.feed-content,.fanart-description,.server-card-description";
  let activeLocale = "en-GB";
  let dictionary = dictionaries[activeLocale] || {};
  let translationKeys = Object.keys(dictionary).filter(key=>key.length>2 && dictionary[key] && dictionary[key]!==key).sort((a,b)=>b.length-a.length);

  function translateValue(value, exactOnly=false) {
    if (typeof value !== "string" || !value.trim()) return value;
    const source = value.trim();
    if (dictionary[source] && dictionary[source] !== source) return value.replace(source,dictionary[source]);
    if (exactOnly) return value;
    let result = value;
    const keys = translationKeys;
    for (const key of keys) result = result.split(key).join(dictionary[key]);
    return result;
  }

  function shouldSkip(element) {
    return Boolean(element?.closest?.(skipSelector));
  }

  function shouldSkipAttributes(element) {
    if (!element?.closest) return false;
    const blocked = element.closest(skipSelector);
    return Boolean(blocked && blocked.tagName !== "TEXTAREA");
  }

  function applyText(node) {
    if (!node || node.nodeType !== Node.TEXT_NODE || shouldSkip(node.parentElement)) return;
    const next = translateValue(node.nodeValue || "");
    if (next !== node.nodeValue) node.nodeValue = next;
  }

  function applyAttributes(element) {
    if (!element || element.nodeType !== Node.ELEMENT_NODE || shouldSkipAttributes(element)) return;
    for (const attribute of ["title","aria-label","alt","content"]) {
      const current = element.getAttribute(attribute);
      if (current) {
        const next = translateValue(current,false);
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
    translationKeys = Object.keys(dictionary).filter(key=>key.length>2 && dictionary[key] && dictionary[key]!==key).sort((a,b)=>b.length-a.length);
    document.documentElement.lang = activeLocale;
    document.documentElement.dataset.language = activeLocale;
    window.MollyI18n = {
      get language(){ return activeLocale; },
      translate(value){ return translateValue(String(value ?? "")); },
      refresh(root=document.body){ walk(root); }
    };
    walk(document.head);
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
    observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:["title","aria-label","alt","content"]});
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",start,{once:true});
  else start();
})();
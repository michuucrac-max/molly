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


  Object.assign(entries, {"♡ MOLLY":["♡ MOLLY","♡ MOLLY","♡ MOLLY","♡ MOLLY","♡ MOLLY"],"🏠":["🏠","🏠","🏠","🏠","🏠"],"📜":["📜","📜","📜","📜","📜"],"Panel de Molly 🌷":["Molly Dashboard 🌷","Panel de Molly 🌷","Mollyダッシュボード 🌷","Molly 控制面板 🌷","Dashboard Molly 🌷"],"MOLLY CONTROL CENTER":["MOLLY CONTROL CENTRE","MOLLY CONTROL CENTER","MOLLYコントロールセンター","MOLLY 控制中心","CENTRO DI CONTROLLO MOLLY"],"↻ Sincronizar Discord":["↻ Sync Discord","↻ Sincronizar Discord","↻ Discordと同期","↻ 同步 Discord","↻ Sincronizza Discord"],"RESUMEN DEL SERVIDOR":["SERVER OVERVIEW","RESUMEN DEL SERVIDOR","サーバー概要","服务器概览","PANORAMICA DEL SERVER"],"↶ Cambiar servidor":["↶ Change server","↶ Cambiar servidor","↶ サーバーを変更","↶ 更改服务器","↶ Cambia server"],"Nivel 0 · 0/100 XP":["Level 0 · 0/100 XP","Nivel 0 · 0/100 XP","レベル 0 · 0/100 XP","等级 0 · 0/100 XP","Livello 0 · 0/100 XP"],"Canales":["Channels","Canales","チャンネル","频道","Canali"],"Roles":["Roles","Roles","ロール","身份组","Ruoli"],"Dato":["Metric","Dato","指標","指标","Dato"],"Mensajes":["Messages","Mensajes","メッセージ","消息","Messaggi"],"Nuevos miembros":["New members","Nuevos miembros","新規メンバー","新成员","Nuovi membri"],"Miembros que salieron":["Members who left","Miembros que salieron","退出したメンバー","离开成员","Membri usciti"],"Bumps":["Bumps","Bumps","Bump","Bump","Bump"],"Barras":["Bars","Barras","棒グラフ","柱状图","Barre"],"Líneas":["Lines","Líneas","折れ線","折线图","Linee"],"Dona · resumen":["Doughnut · summary","Dona · resumen","ドーナツ · 概要","圆环图 · 概览","Ciambella · riepilogo"],"Bienvenidas, despedidas, boosts y formularios":["Welcome, goodbye, boosts and forms","Bienvenidas, despedidas, boosts y formularios","歓迎、退出、ブースト、フォーム","欢迎、告别、Boost 和表单","Benvenuti, saluti, boost e moduli"],"Embeds, autorreacciones y apariencia":["Embeds, auto-reactions and appearance","Embeds, autorreacciones y apariencia","埋め込み、自動リアクション、外観","嵌入消息、自动回应和外观","Embed, reazioni automatiche e aspetto"],"Registro, bump, ficha y recordatorios":["Listing, bump, profile and reminders","Registro, bump, ficha y recordatorios","登録、bump、掲載情報、リマインダー","登记、bump、资料和提醒","Elenco, bump, scheda e promemoria"],"explorar Molly Servers":["explore Molly Servers","explorar Molly Servers","Molly Serversを探す","探索 Molly Servers","esplora Molly Servers"],", descubrir bots en":[", discover bots in",", descubrir bots en",", Molly Botsでボットを探す",", 在 Molly Bots 中发现机器人",", scopri i bot su"],"o visitar el":["or visit the","o visitar el","または次をご覧ください：","或访问","o visita il"],"muro de fanarts":["fan art wall","muro de fanarts","ファンアートウォール","同人作品墙","bacheca fan art"],"BIENVENIDO/A":["WELCOME","BIENVENIDO/A","ようこそ","欢迎","BENVENUTO/A"],"← Volver al servidor":["← Back to server","← Volver al servidor","← サーバーに戻る","← 返回服务器","← Torna al server"],"🌷 Comunidad":["🌷 Community","🌷 Comunidad","🌷 コミュニティ","🌷 社区","🌷 Community"],"Mensajes de comunidad":["Community messages","Mensajes de comunidad","コミュニティメッセージ","社区消息","Messaggi della community"],"Bienvenidas, despedidas, boosts y registros.":["Welcome, goodbye, boosts and logs.","Bienvenidas, despedidas, boosts y registros.","歓迎、退出、ブースト、ログ。","欢迎、告别、Boost 和日志。","Benvenuti, saluti, boost e registri."],"Creador de formularios":["Form builder","Creador de formularios","フォーム作成","表单创建器","Creatore di moduli"],"Sistema de alianzas":["Alliance system","Sistema de alianzas","提携システム","联盟系统","Sistema di alleanze"],"Honeypot":["Honeypot","Honeypot","ハニーポット","蜜罐","Honeypot"],"Asigna o cambia roles al alcanzar objetivos de mensajes.":["Assigns or changes roles when message targets are reached.","Asigna o cambia roles al alcanzar objetivos de mensajes.","メッセージ目標の達成時にロールを付与または変更します。","达到消息目标时分配或更改身份组。","Assegna o modifica i ruoli al raggiungimento degli obiettivi di messaggi."],"🎟️ Tickets y soporte":["🎟️ Tickets and support","🎟️ Tickets y soporte","🎟️ チケットとサポート","🎟️ 工单与支持","🎟️ Ticket e supporto"],"← Volver a seguridad":["← Back to security","← Volver a seguridad","← セキュリティに戻る","← 返回安全设置","← Torna alla sicurezza"],"AutoMod y anti-raid comienzan desactivados. Se recomienda probar primero en modo de alerta y revisar los expedientes.":["AutoMod and anti-raid are disabled by default. We recommend testing in alert-only mode first and reviewing the logs.","AutoMod y anti-raid comienzan desactivados. Se recomienda probar primero en modo de alerta y revisar los expedientes.","AutoModとアンチレイドは初期状態で無効です。まずは警告モードでテストし、記録を確認することをおすすめします。","AutoMod 和反突袭默认关闭。建议先使用仅提醒模式进行测试并检查记录。","AutoMod e anti-raid sono disattivati per impostazione predefinita. Si consiglia di provare prima la modalità di solo avviso e controllare i registri."],"AutoMod":["AutoMod","AutoMod","AutoMod","AutoMod","AutoMod"],"Activar AutoMod":["Enable AutoMod","Activar AutoMod","AutoModを有効化","启用 AutoMod","Attiva AutoMod"],"Bloquear invitaciones":["Block invites","Bloquear invitaciones","招待リンクをブロック","屏蔽邀请链接","Blocca gli inviti"],"Bloquear enlaces no permitidos":["Block unapproved links","Bloquear enlaces no permitidos","許可されていないリンクをブロック","屏蔽未获准的链接","Blocca i link non consentiti"],"Limitar menciones masivas":["Limit mass mentions","Limitar menciones masivas","大量メンションを制限","限制大量提及","Limita le menzioni di massa"],"Detectar spam y flood":["Detect spam and flooding","Detectar spam y flood","スパムと連投を検出","检测垃圾消息和刷屏","Rileva spam e flood"],"Mensajes para detectar spam (3–15)":["Messages to detect spam (3–15)","Mensajes para detectar spam (3–15)","スパム検出用メッセージ数（3～15）","检测垃圾消息所需条数（3–15）","Messaggi per rilevare lo spam (3–15)"],"Ventana de spam (3–30 segundos)":["Spam window (3–30 seconds)","Ventana de spam (3–30 segundos)","スパム判定時間（3～30秒）","垃圾消息检测窗口（3–30 秒）","Intervallo spam (3–30 secondi)"],"Timeout tras 3 infracciones (1–60 min)":["Timeout after 3 violations (1–60 min)","Timeout tras 3 infracciones (1–60 min)","3回違反後のタイムアウト（1～60分）","违规 3 次后的超时（1–60 分钟）","Timeout dopo 3 violazioni (1–60 min)"],"Canales exentos (IDs separados por coma)":["Exempt channels (comma-separated IDs)","Canales exentos (IDs separados por coma)","除外チャンネル（IDをカンマ区切り）","豁免频道（ID 用逗号分隔）","Canali esclusi (ID separati da virgole)"],"Roles exentos (IDs separados por coma)":["Exempt roles (comma-separated IDs)","Roles exentos (IDs separados por coma)","除外ロール（IDをカンマ区切り）","豁免身份组（ID 用逗号分隔）","Ruoli esclusi (ID separati da virgole)"],"Activar anti-raid":["Enable anti-raid","Activar anti-raid","アンチレイドを有効化","启用反突袭","Attiva anti-raid"],"Entradas para activar alerta (3–30)":["Joins required to trigger an alert (3–30)","Entradas para activar alerta (3–30)","警告を起動する参加数（3～30）","触发警报的加入人数（3–30）","Ingressi per attivare l'avviso (3–30)"],"Ventana de entradas (5–60 segundos)":["Join window (5–60 seconds)","Ventana de entradas (5–60 segundos)","参加判定時間（5～60秒）","加入检测窗口（5–60 秒）","Intervallo di ingressi (5–60 secondi)"],"Solo registrar alerta":["Log alert only","Solo registrar alerta","警告を記録するのみ","仅记录警报","Registra solo l'avviso"],"Aplicar timeout":["Apply timeout","Aplicar timeout","タイムアウトを適用","应用超时","Applica timeout"],"Expulsar cuentas recientes":["Kick recent accounts","Expulsar cuentas recientes","新しいアカウントをキック","踢出近期注册的账号","Espelli gli account recenti"],"Banear cuentas recientes":["Ban recent accounts","Banear cuentas recientes","新しいアカウントをBAN","封禁近期注册的账号","Banna gli account recenti"],"Detectar olas de baneos":["Detect ban waves","Detectar olas de baneos","BANの急増を検出","检测封禁激增","Rileva ondate di ban"],"Detectar olas de desbaneos":["Detect unban waves","Detectar olas de desbaneos","BAN解除の急増を検出","检测解封激增","Rileva ondate di revoche dei ban"],"Umbral de baneos (3–30)":["Ban threshold (3–30)","Umbral de baneos (3–30)","BANのしきい値（3～30）","封禁阈值（3–30）","Soglia dei ban (3–30)"],"Ventana de baneos (5–120 s)":["Ban window (5–120 s)","Ventana de baneos (5–120 s)","BAN判定時間（5～120秒）","封禁检测窗口（5–120 秒）","Intervallo ban (5–120 s)"],"Umbral de desbaneos (3–30)":["Unban threshold (3–30)","Umbral de desbaneos (3–30)","BAN解除のしきい値（3～30）","解封阈值（3–30）","Soglia revoche ban (3–30)"],"Ventana de desbaneos (5–120 s)":["Unban window (5–120 s)","Ventana de desbaneos (5–120 s)","BAN解除判定時間（5～120秒）","解封检测窗口（5–120 秒）","Intervallo revoche ban (5–120 s)"],"Respuesta ante ola de baneos":["Response to a ban wave","Respuesta ante ola de baneos","BAN急増時の対応","封禁激增时的响应","Risposta a un'ondata di ban"],"Solo alertar":["Alert only","Solo alertar","警告のみ","仅提醒","Solo avviso"],"Banear al responsable detectado":["Ban the detected responsible user","Banear al responsable detectado","検出された実行者をBAN","封禁检测到的责任人","Banna il responsabile rilevato"],"Respuesta ante ola de desbaneos":["Response to an unban wave","Respuesta ante ola de desbaneos","BAN解除急増時の対応","解封激增时的响应","Risposta a un'ondata di revoche dei ban"],"Bots no verificados":["Unverified bots","Bots no verificados","未認証ボット","未验证机器人","Bot non verificati"],"Avisar y registrar":["Notify and log","Avisar y registrar","通知して記録","通知并记录","Avvisa e registra"],"Solo alertar y registrar":["Alert and log only","Solo alertar y registrar","警告と記録のみ","仅提醒并记录","Solo avviso e registrazione"],"Expulsar bot no autorizado":["Kick unauthorised bot","Expulsar bot no autorizado","未許可ボットをキック","踢出未经授权的机器人","Espelli il bot non autorizzato"],"Banear bot no autorizado":["Ban unauthorised bot","Banear bot no autorizado","未許可ボットをBAN","封禁未经授权的机器人","Banna il bot non autorizzato"],"Mensajes para confirmar spam (3–20)":["Messages to confirm spam (3–20)","Mensajes para confirmar spam (3–20)","スパム確認用メッセージ数（3～20）","确认垃圾消息所需条数（3–20）","Messaggi per confermare lo spam (3–20)"],"Solo limpiar y alertar":["Clean up and alert only","Solo limpiar y alertar","削除して警告するのみ","仅清理并提醒","Pulisci e avvisa soltanto"],"Limpiar y expulsar bot":["Clean up and kick bot","Limpiar y expulsar bot","削除してボットをキック","清理并踢出机器人","Pulisci ed espelli il bot"],"Limpiar y banear bot":["Clean up and ban bot","Limpiar y banear bot","削除してボットをBAN","清理并封禁机器人","Pulisci e banna il bot"],"Identificar y alertar (recomendado)":["Identify and alert (recommended)","Identificar y alertar (recomendado)","特定して警告（推奨）","识别并提醒（推荐）","Identifica e avvisa (consigliato)"],"Banear al responsable identificado":["Ban the identified responsible user","Banear al responsable identificado","特定された実行者をBAN","封禁已识别的责任人","Banna il responsabile identificato"],"Canal de registros (ID de canal de texto)":["Log channel (text channel ID)","Canal de registros (ID de canal de texto)","ログチャンネル（テキストチャンネルID）","日志频道（文本频道 ID）","Canale dei registri (ID canale testuale)"],"Actualizar datos":["Refresh data","Actualizar datos","データを更新","刷新数据","Aggiorna dati"],"Expedientes recientes":["Recent cases","Expedientes recientes","最近のケース","近期记录","Casi recenti"],"Cargando expedientes…":["Loading cases…","Cargando expedientes…","ケースを読み込み中…","正在加载记录…","Caricamento casi…"],"🔐 Verificación CAPTCHA":["🔐 CAPTCHA verification","🔐 Verificación CAPTCHA","🔐 CAPTCHA認証","🔐 CAPTCHA 验证","🔐 Verifica CAPTCHA"],"Rol al verificar (ID)":["Role on verification (ID)","Rol al verificar (ID)","認証時のロール（ID）","验证后身份组（ID）","Ruolo dopo la verifica (ID)"],"Seleccionar con botones en Discord":["Select using buttons in Discord","Seleccionar con botones en Discord","Discordのボタンで選択","在 Discord 中通过按钮选择","Seleziona con i pulsanti su Discord"],"Web · Esperar unos segundos":["Web · Wait a few seconds","Web · Esperar unos segundos","Web · 数秒待機","Web · 等待几秒","Web · Attendi qualche secondo"],"Web · Secuencia de botones":["Web · Button sequence","Web · Secuencia de botones","Web · ボタンの順番","Web · 按钮序列","Web · Sequenza di pulsanti"],"Espera web (5–60 segundos)":["Web wait (5–60 seconds)","Espera web (5–60 segundos)","Web待機時間（5～60秒）","网页等待时间（5–60 秒）","Attesa web (5–60 secondi)"],"Vigencia (60–1800 segundos)":["Validity (60–1800 seconds)","Vigencia (60–1800 segundos)","有効期間（60～1800秒）","有效期（60–1800 秒）","Validità (60–1800 secondi)"],"Intentos permitidos (1–10)":["Allowed attempts (1–10)","Intentos permitidos (1–10)","許可される試行回数（1～10）","允许尝试次数（1–10）","Tentativi consentiti (1–10)"],"Rol temporal al entrar (ID, opcional)":["Temporary role on joining (ID, optional)","Rol temporal al entrar (ID, opcional)","参加時の一時ロール（ID、任意）","加入时临时身份组（ID，可选）","Ruolo temporaneo all'ingresso (ID, facoltativo)"],"Rol final al terminar el tiempo (ID, opcional)":["Final role when the timer expires (ID, optional)","Rol final al terminar el tiempo (ID, opcional)","時間終了時の最終ロール（ID、任意）","计时结束后的最终身份组（ID，可选）","Ruolo finale allo scadere del tempo (ID, facoltativo)"],"Rol que se quita al verificar (ID, opcional)":["Role to remove upon verification (ID, optional)","Rol que se quita al verificar (ID, opcional)","認証時に削除するロール（ID、任意）","验证后移除的身份组（ID，可选）","Ruolo da rimuovere dopo la verifica (ID, facoltativo)"],"Publicar panel en Discord":["Publish panel in Discord","Publicar panel en Discord","Discordにパネルを公開","在 Discord 中发布面板","Pubblica il pannello su Discord"],"← Volver a Seguridad":["← Back to security","← Volver a Seguridad","← セキュリティに戻る","← 返回安全设置","← Torna alla sicurezza"],"Canal trampa":["Trap channel","Canal trampa","トラップチャンネル","陷阱频道","Canale trappola"],"Selecciona un canal de texto":["Select a text channel","Selecciona un canal de texto","テキストチャンネルを選択","选择文本频道","Seleziona un canale testuale"],"Banear al miembro":["Ban member","Banear al miembro","メンバーをBAN","封禁成员","Banna il membro"],"Solo eliminar el mensaje":["Delete the message only","Solo eliminar el mensaje","メッセージのみ削除","仅删除消息","Elimina solo il messaggio"],"Guardar Honeypot":["Save honeypot","Guardar Honeypot","ハニーポットを保存","保存蜜罐设置","Salva Honeypot"],"🎖️ Roles por actividad":["🎖️ Activity roles","🎖️ Roles por actividad","🎖️ アクティビティロール","🎖️ 活跃度身份组","🎖️ Ruoli per attività"],"Rol inicial requerido (ID, opcional)":["Required starting role (ID, optional)","Rol inicial requerido (ID, opcional)","必要な初期ロール（ID、任意）","所需初始身份组（ID，可选）","Ruolo iniziale richiesto (ID, facoltativo)"],"Mensajes necesarios":["Required messages","Mensajes necesarios","必要なメッセージ数","所需消息数","Messaggi richiesti"],"Guardar regla":["Save rule","Guardar regla","ルールを保存","保存规则","Salva regola"],"Desactivar regla":["Disable rule","Desactivar regla","ルールを無効化","停用规则","Disattiva regola"],"🧰 Herramientas":["🧰 Tools","🧰 Herramientas","🧰 ツール","🧰 工具","🧰 Strumenti"],"Constructor de embeds":["Embed builder","Constructor de embeds","埋め込み作成ツール","嵌入消息创建器","Creatore di embed"],"Apariencia y animaciones":["Appearance and animations","Apariencia y animaciones","外観とアニメーション","外观与动画","Aspetto e animazioni"],"Colores, temas, efectos y animaciones de botones.":["Colours, themes, effects and button animations.","Colores, temas, efectos y animaciones de botones.","色、テーマ、エフェクト、ボタンアニメーション。","颜色、主题、效果和按钮动画。","Colori, temi, effetti e animazioni dei pulsanti."],"⚙️ Servidor":["⚙️ Server","⚙️ Servidor","⚙️ サーバー","⚙️ 服务器","⚙️ Server"],"Ficha del servidor":["Server listing","Ficha del servidor","サーバー掲載情報","服务器资料","Scheda del server"],"Nombre de la plantilla":["Template name","Nombre de la plantilla","テンプレート名","模板名称","Nome del modello"],"Color":["Colour","Color","色","颜色","Colore"],"Título":["Title","Título","タイトル","标题","Titolo"],"Ver placeholders disponibles":["View available placeholders","Ver placeholders disponibles","使用可能なプレースホルダーを表示","查看可用占位符","Visualizza i placeholder disponibili"],"· variables para personalizar el embed":["· variables to customise the embed","· variables para personalizar el embed","· 埋め込みをカスタマイズする変数","· 用于自定义嵌入消息的变量","· variabili per personalizzare l'embed"],"Imagen grande HTTPS":["Large HTTPS image","Imagen grande HTTPS","大きなHTTPS画像","大型 HTTPS 图片","Immagine HTTPS grande"],"Thumbnail HTTPS":["HTTPS thumbnail","Thumbnail HTTPS","HTTPSサムネイル","HTTPS 缩略图","Miniatura HTTPS"],"Footer":["Footer","Footer","フッター","页脚","Piè di pagina"],"Publicar en canal (ID)":["Publish in channel (ID)","Publicar en canal (ID)","チャンネルに公開（ID）","发布到频道（ID）","Pubblica nel canale (ID)"],"⚙️ Configurar botones":["⚙️ Configure buttons","⚙️ Configurar botones","⚙️ ボタンを設定","⚙️ 配置按钮","⚙️ Configura pulsanti"],"Vista previa del embed":["Embed preview","Vista previa del embed","埋め込みプレビュー","嵌入消息预览","Anteprima embed"],"Guardar plantilla":["Save template","Guardar plantilla","テンプレートを保存","保存模板","Salva modello"],"Publicar plantilla":["Publish template","Publicar plantilla","テンプレートを公開","发布模板","Pubblica modello"],"Plantillas guardadas":["Saved templates","Plantillas guardadas","保存済みテンプレート","已保存模板","Modelli salvati"],"← Volver al embed":["← Back to embed","← Volver al embed","← 埋め込みに戻る","← 返回嵌入消息","← Torna all'embed"],"🔘 Editor de botones":["🔘 Button editor","🔘 Editor de botones","🔘 ボタンエディター","🔘 按钮编辑器","🔘 Editor pulsanti"],"Estilo":["Style","Estilo","スタイル","样式","Stile"],"Principal · azul":["Primary · blue","Principal · azul","プライマリ · 青","主要 · 蓝色","Principale · blu"],"Secundario · gris":["Secondary · grey","Secundario · gris","セカンダリ · グレー","次要 · 灰色","Secondario · grigio"],"Función":["Function","Función","機能","功能","Funzione"],"Mostrar acceso a un canal":["Show access to a channel","Mostrar acceso a un canal","チャンネルへのアクセスを表示","显示频道入口","Mostra l'accesso a un canale"],"Mostrar un embed privado":["Show a private embed","Mostrar un embed privado","非公開埋め込みを表示","显示私密嵌入消息","Mostra un embed privato"],"Mostrar varios embeds privados":["Show multiple private embeds","Mostrar varios embeds privados","複数の非公開埋め込みを表示","显示多个私密嵌入消息","Mostra più embed privati"],"Responder con un mensaje privado":["Reply with a private message","Responder con un mensaje privado","非公開メッセージで返信","通过私密消息回复","Rispondi con un messaggio privato"],"Enviar un mensaje directo":["Send a direct message","Enviar un mensaje directo","ダイレクトメッセージを送信","发送私信","Invia un messaggio diretto"],"Asignar un rol al presionar":["Assign a role when pressed","Asignar un rol al presionar","押したときにロールを付与","点击时分配身份组","Assegna un ruolo alla pressione"],"ID del canal":["Channel ID","ID del canal","チャンネルID","频道 ID","ID canale"],"URL HTTPS":["HTTPS URL","URL HTTPS","HTTPS URL","HTTPS URL","URL HTTPS"],"ID del rol asignable":["Assignable role ID","ID del rol asignable","付与するロールID","可分配身份组 ID","ID del ruolo assegnabile"],"Embed privado":["Private embed","Embed privado","非公開埋め込み","私密嵌入消息","Embed privato"],"Varios embeds privados":["Multiple private embeds","Varios embeds privados","複数の非公開埋め込み","多个私密嵌入消息","Più embed privati"],"← Volver a Comunidad":["← Back to Community","← Volver a Comunidad","← コミュニティに戻る","← 返回社区","← Torna alla Community"],"Formularios de este servidor":["Forms for this server","Formularios de este servidor","このサーバーのフォーム","此服务器的表单","Moduli di questo server"],"Crear otro formulario":["Create another form","Crear otro formulario","別のフォームを作成","创建另一个表单","Crea un altro modulo"],"Ambas opciones · Discord y web":["Both options · Discord and web","Ambas opciones · Discord y web","両方 · DiscordとWeb","两种方式 · Discord 和网页","Entrambe le opzioni · Discord e web"],"Solo formulario en Discord · DM":["Discord form only · DM","Solo formulario en Discord · DM","Discordフォームのみ · DM","仅 Discord 表单 · 私信","Solo modulo Discord · DM"],"Solo formulario web · estilo Google Forms":["Web form only · Google Forms style","Solo formulario web · estilo Google Forms","Webフォームのみ · Google Forms風","仅网页表单 · Google Forms 风格","Solo modulo web · stile Google Forms"],"Canal donde se publica el formulario (ID)":["Channel where the form is posted (ID)","Canal donde se publica el formulario (ID)","フォームを投稿するチャンネル（ID）","发布表单的频道（ID）","Canale in cui pubblicare il modulo (ID)"],"Canal privado que recibe las respuestas (ID)":["Private channel receiving responses (ID)","Canal privado que recibe las respuestas (ID)","回答を受け取る非公開チャンネル（ID）","接收回复的私密频道（ID）","Canale privato che riceve le risposte (ID)"],"Preguntas":["Questions","Preguntas","質問","问题","Domande"],"＋ Agregar pregunta":["＋ Add question","＋ Agregar pregunta","＋ 質問を追加","＋ 添加问题","＋ Aggiungi domanda"],"Guardar formulario":["Save form","Guardar formulario","フォームを保存","保存表单","Salva modulo"],"Publicar en Discord":["Publish in Discord","Publicar en Discord","Discordに公開","发布到 Discord","Pubblica su Discord"],"Eliminar formulario":["Delete form","Eliminar formulario","フォームを削除","删除表单","Elimina modulo"],"Abrir formulario web":["Open web form","Abrir formulario web","Webフォームを開く","打开网页表单","Apri modulo web"],"✉️":["✉️","✉️","✉️","✉️","✉️"],"Bienvenida privada":["Private welcome","Bienvenida privada","非公開のウェルカム","私密欢迎消息","Benvenuto privato"],"Mensaje directo y embed de bienvenida.":["Direct message and welcome embed.","Mensaje directo y embed de bienvenida.","ダイレクトメッセージとウェルカム埋め込み。","私信和欢迎嵌入消息。","Messaggio diretto ed embed di benvenuto."],"🌙":["🌙","🌙","🌙","🌙","🌙"],"Despedidas":["Goodbyes","Despedidas","お別れメッセージ","告别消息","Saluti"],"Mensaje cuando alguien sale.":["Message sent when someone leaves.","Mensaje cuando alguien sale.","メンバーが退出したときのメッセージ。","成员离开时发送的消息。","Messaggio inviato quando qualcuno esce."],"💎":["💎","💎","💎","💎","💎"],"Agradecimiento por impulsar el servidor.":["Thank-you message for boosting the server.","Agradecimiento por impulsar el servidor.","サーバーをブーストしてくれた人へのお礼。","感谢为服务器 Boost 的成员。","Messaggio di ringraziamento per il boost del server."],"📋":["📋","📋","📋","📋","📋"],"Canal para los registros de eventos de Molly.":["Channel for Molly event logs.","Canal para los registros de eventos de Molly.","Mollyのイベントログ用チャンネル。","用于记录 Molly 事件的频道。","Canale per i registri degli eventi di Molly."],"← Volver a Herramientas":["← Back to tools","← Volver a Herramientas","← ツールに戻る","← 返回工具","← Torna agli strumenti"],"Puedes seleccionar varios canales.":["You can select multiple channels.","Puedes seleccionar varios canales.","複数のチャンネルを選択できます。","你可以选择多个频道。","Puoi selezionare più canali."],"Tipo de mensaje":["Message type","Tipo de mensaje","メッセージの種類","消息类型","Tipo di messaggio"],"Todos los mensajes":["All messages","Todos los mensajes","すべてのメッセージ","所有消息","Tutti i messaggi"],"Mensajes con archivos adjuntos":["Messages with attachments","Mensajes con archivos adjuntos","添付ファイル付きメッセージ","带附件的消息","Messaggi con allegati"],"Reglas configuradas":["Configured rules","Reglas configuradas","設定済みルール","已配置规则","Regole configurate"],"Cargando reglas…":["Loading rules…","Cargando reglas…","ルールを読み込み中…","正在加载规则…","Caricamento regole…"],"🤝 Sistema de alianzas":["🤝 Alliance system","🤝 Sistema de alianzas","🤝 提携システム","🤝 联盟系统","🤝 Sistema di alleanze"],"Nombre: Mi comunidad":["Name: My community","Nombre: Mi comunidad","名前：コミュニティ名","名称：我的社区","Nome: La mia community"],"Miembros: 250":["Members: 250","Miembros: 250","メンバー：250","成员：250","Membri: 250"],"Sitio web: https://ejemplo.com":["Website: https://example.com","Sitio web: https://ejemplo.com","ウェブサイト：https://example.com","网站：https://example.com","Sito web: https://example.com"],"Etiquetas: comunidad, juegos, anime":["Tags: community, games, anime","Etiquetas: comunidad, juegos, anime","タグ：コミュニティ、ゲーム、アニメ","标签：社区、游戏、动漫","Tag: community, giochi, anime"],"Rol: @Representante":["Role: @Representative","Rol: @Representante","ロール：@代表者","身份组：@代表","Ruolo: @Rappresentante"],"(opcional)":["(optional)","(opcional)","（任意）","（可选）","(facoltativo)"],"Placeholders disponibles para alianzas":["Available alliance placeholders","Placeholders disponibles para alianzas","提携用プレースホルダー","联盟占位符","Placeholder disponibili per le alleanze"],"Mensaje normal":["Normal message","Mensaje normal","通常メッセージ","普通消息","Messaggio normale"],"Embed de la alianza":["Alliance embed","Embed de la alianza","提携埋め込み","联盟嵌入消息","Embed dell'alleanza"],"Alianzas recibidas":["Received alliances","Alianzas recibidas","受信した提携","收到的联盟申请","Alleanze ricevute"],"Cargando alianzas…":["Loading alliances…","Cargando alianzas…","提携を読み込み中…","正在加载联盟…","Caricamento alleanze…"],"Modalidad de bienvenida":["Welcome mode","Modalidad de bienvenida","ウェルカム方式","欢迎模式","Modalità di benvenuto"],"Pública":["Public","Pública","公開","公开","Pubblica"],"Privada":["Private","Privada","非公開","私密","Privata"],"Canal de destino (ID)":["Destination channel (ID)","Canal de destino (ID)","送信先チャンネル（ID）","目标频道（ID）","Canale di destinazione (ID)"],"Rol para mencionar (ID, opcional)":["Role to mention (ID, optional)","Rol para mencionar (ID, opcional)","メンションするロール（ID、任意）","要提及的身份组（ID，可选）","Ruolo da menzionare (ID, facoltativo)"],"Mensaje privado":["Private message","Mensaje privado","非公開メッセージ","私密消息","Messaggio privato"],"Embed privado guardado":["Saved private embed","Embed privado guardado","保存済み非公開埋め込み","已保存的私密嵌入消息","Embed privato salvato"],"Sin plantilla":["No template","Sin plantilla","テンプレートなし","无模板","Nessun modello"],"Usar plantilla guardada":["Use saved template","Usar plantilla guardada","保存済みテンプレートを使用","使用已保存模板","Usa modello salvato"],"Embed manual / mensaje":["Manual embed / message","Embed manual / mensaje","手動埋め込み／メッセージ","手动嵌入消息／消息","Embed manuale / messaggio"],"Imagen HTTPS":["HTTPS image","Imagen HTTPS","HTTPS画像","HTTPS 图片","Immagine HTTPS"],"Miniatura HTTPS":["HTTPS thumbnail","Miniatura HTTPS","HTTPSサムネイル","HTTPS 缩略图","Miniatura HTTPS"],"Autor":["Author","Autor","作成者","作者","Autore"],"Icono del autor HTTPS":["Author icon HTTPS","Icono del autor HTTPS","作成者アイコンHTTPS","作者图标 HTTPS","Icona autore HTTPS"],"🧪 Probar evento":["🧪 Test event","🧪 Probar evento","🧪 イベントをテスト","🧪 测试事件","🧪 Prova evento"],"🎟️ Sistema de tickets":["🎟️ Ticket system","🎟️ Sistema de tickets","🎟️ チケットシステム","🎟️ 工单系统","🎟️ Sistema ticket"],"Canal del panel (ID)":["Panel channel (ID)","Canal del panel (ID)","パネルチャンネル（ID）","面板频道（ID）","Canale del pannello (ID)"],"Roles de soporte (IDs separados por coma)":["Support roles (comma-separated IDs)","Roles de soporte (IDs separados por coma)","サポートロール（IDをカンマ区切り）","支持身份组（ID 用逗号分隔）","Ruoli di supporto (ID separati da virgole)"],"Formato de nombre":["Name format","Formato de nombre","名前の形式","名称格式","Formato del nome"],"ticket-001-usuario":["ticket-001-user","ticket-001-usuario","ticket-001-ユーザー","ticket-001-用户","ticket-001-utente"],"ticket-001":["ticket-001","ticket-001","ticket-001","ticket-001","ticket-001"],"usuario":["user","usuario","ユーザー","用户","utente"],"ticket-de-usuario":["user-ticket","ticket-de-usuario","ユーザーのチケット","用户工单","ticket-utente"],"Embed del panel":["Panel embed","Embed del panel","パネル埋め込み","面板嵌入消息","Embed del pannello"],"Predeterminado":["Default","Predeterminado","デフォルト","默认","Predefinito"],"Embed dentro del ticket":["Embed inside the ticket","Embed dentro del ticket","チケット内の埋め込み","工单内嵌入消息","Embed dentro il ticket"],"Tipos de solicitud":["Request types","Tipos de solicitud","リクエストの種類","请求类型","Tipi di richiesta"],"Publicar / actualizar panel":["Publish / update panel","Publicar / actualizar panel","パネルを公開／更新","发布／更新面板","Pubblica / aggiorna pannello"],"🚀 Molly Servers · Bump":["🚀 Molly Servers · Bump","🚀 Molly Servers · Bump","🚀 Molly Servers · Bump","🚀 Molly Servers · Bump","🚀 Molly Servers · Bump"],"Dale visibilidad a tu comunidad. El bump desde la web y desde Discord comparte el mismo enfriamiento.":["Give your community more visibility. Bumping from the website and Discord shares the same cooldown.","Dale visibilidad a tu comunidad. El bump desde la web y desde Discord comparte el mismo enfriamiento.","コミュニティを目立たせましょう。WebとDiscordのbumpは同じクールダウンを共有します。","提升社区曝光度。网页和 Discord 的 bump 共用同一冷却时间。","Dai visibilità alla tua community. Il bump dal sito e da Discord condivide lo stesso tempo di attesa."],"Próximo bump":["Next bump","Próximo bump","次のbump","下次 bump","Prossimo bump"],"Disponible":["Available","Disponible","利用可能","可用","Disponibile"],"🚀 Hacer bump":["🚀 Bump now","🚀 Hacer bump","🚀 今すぐbump","🚀 立即 bump","🚀 Fai bump"],"Ir a registrar servidor":["Go to server listing","Ir a registrar servidor","サーバー登録へ","前往服务器登记","Vai alla registrazione del server"],"ID del bot que confirma el bump":["Bot ID that confirms the bump","ID del bot que confirma el bump","bumpを確認するボットID","确认 bump 的机器人 ID","ID del bot che conferma il bump"],"Mensaje del recordatorio":["Reminder message","Mensaje del recordatorio","リマインダーメッセージ","提醒消息","Messaggio promemoria"],"Guardar recordatorio":["Save reminder","Guardar recordatorio","リマインダーを保存","保存提醒","Salva promemoria"],"🌐 Ficha de Molly Servers":["🌐 Molly Servers listing","🌐 Ficha de Molly Servers","🌐 Molly Serversの掲載情報","🌐 Molly Servers 资料","🌐 Scheda Molly Servers"],"Videojuegos":["Gaming","Videojuegos","ゲーム","游戏","Videogiochi"],"Anime":["Anime","Anime","アニメ","动漫","Anime"],"Arte":["Art","Arte","アート","艺术","Arte"],"Música":["Music","Música","音楽","音乐","Musica"],"Roleplay":["Roleplay","Roleplay","ロールプレイ","角色扮演","Roleplay"],"Soporte":["Support","Soporte","サポート","支持","Supporto"],"Otros":["Other","Otros","その他","其他","Altro"],"Guardar ficha":["Save listing","Guardar ficha","掲載情報を保存","保存资料","Salva scheda"],"Registrar servidor":["List server","Registrar servidor","サーバーを登録","登记服务器","Registra server"],"♡ Molly ·":["♡ Molly ·","♡ Molly ·","♡ Molly ·","♡ Molly ·","♡ Molly ·"],"🏠 Inicio":["🏠 Home","🏠 Inicio","🏠 ホーム","🏠 首页","🏠 Home"],"👥 Social":["👥 Social","👥 Social","👥 ソーシャル","👥 社交","👥 Social"],"♡ Mi perfil":["♡ My profile","♡ Mi perfil","♡ マイプロフィール","♡ 我的个人资料","♡ Il mio profilo"],"🌐 Servidores":["🌐 Servers","🌐 Servidores","🌐 サーバー","🌐 服务器","🌐 Server"],"⚙️ Dashboard":["⚙️ Dashboard","⚙️ Dashboard","⚙️ ダッシュボード","⚙️ 控制面板","⚙️ Dashboard"],"Tu espacio social en Molly":["Your social space on Molly","Tu espacio social en Molly","Mollyでのソーシャルスペース","你在 Molly 的社交空间","Il tuo spazio social su Molly"],"♡ Social":["♡ Social","♡ Social","♡ ソーシャル","♡ 社交","♡ Social"],"Compartir con la comunidad":["Share with the community","Compartir con la comunidad","コミュニティと共有","与社区分享","Condividi con la community"],"Para publicar y comentar,":["To post and comment,","Para publicar y comentar,","投稿やコメントをするには、","要发布和评论，","Per pubblicare e commentare,"],"iniciá sesión con Discord":["sign in with Discord","iniciá sesión con Discord","Discordでログインしてください","请使用 Discord 登录","accedi con Discord"],"✨ Actualizaciones":["✨ Updates","✨ Actualizaciones","✨ 更新","✨ 更新","✨ Aggiornamenti"],"🛟 Ayuda":["🛟 Help","🛟 Ayuda","🛟 ヘルプ","🛟 帮助","🛟 Aiuto"],"💡 Ideas y sugerencias":["💡 Ideas and suggestions","💡 Ideas y sugerencias","💡 アイデアと提案","💡 想法与建议","💡 Idee e suggerimenti"],"Reportes pendientes de la comunidad. Las acciones quedan registradas.":["Pending community reports. Actions are logged.","Reportes pendientes de la comunidad. Las acciones quedan registradas.","コミュニティからの未処理の報告です。操作は記録されます。","社区待处理举报。所有操作都会记录。","Segnalazioni della community in sospeso. Le azioni vengono registrate."],"Herramientas exclusivas para moderadores y desarrolladores.":["Tools reserved for moderators and developers.","Herramientas exclusivas para moderadores y desarrolladores.","モデレーターと開発者専用ツール。","版主和开发者专用工具。","Strumenti riservati a moderatori e sviluppatori."],"Cargando reportes…":["Loading reports…","Cargando reportes…","報告を読み込み中…","正在加载举报…","Caricamento segnalazioni…"],"⚙️ Administrar insignias de moderador":["⚙️ Manage moderator badges","⚙️ Administrar insignias de moderador","⚙️ モデレーターバッジを管理","⚙️ 管理版主徽章","⚙️ Gestisci badge moderatore"],"Solo los IDs de desarrolladores pueden asignar o retirar esta insignia.":["Only developer IDs can grant or remove this badge.","Solo los IDs de desarrolladores pueden asignar o retirar esta insignia.","このバッジを付与または削除できるのは開発者IDのみです。","只有开发者 ID 可以授予或移除此徽章。","Solo gli ID degli sviluppatori possono assegnare o rimuovere questo badge."],"Asignar moderador":["Assign moderator","Asignar moderador","モデレーターを割り当て","设置版主","Assegna moderatore"],"Cargando moderadores…":["Loading moderators…","Cargando moderadores…","モデレーターを読み込み中…","正在加载版主…","Caricamento moderatori…"],"Suspender temporalmente":["Suspend temporarily","Suspender temporalmente","一時停止","暂时停用","Sospendi temporaneamente"],"Bloquear de Social":["Block from Social","Bloquear de Social","Socialからブロック","禁止使用 Social","Blocca da Social"],"Levantar medida":["Lift restriction","Levantar medida","制限を解除","解除限制","Rimuovi la misura"],"1 hora":["1 hour","1 hora","1時間","1 小时","1 ora"],"24 horas":["24 hours","24 horas","24時間","24 小时","24 ore"],"3 días":["3 days","3 días","3日間","3 天","3 giorni"],"7 días":["7 days","7 días","7日間","7 天","7 giorni"],"30 días":["30 days","30 días","30日間","30 天","30 giorni"],"📣 Novedades internas para Social":["📣 Internal Social updates","📣 Novedades internas para Social","📣 Social内部のお知らせ","📣 Social 内部公告","📣 Aggiornamenti interni di Social"],"Publicar novedad interna":["Publish internal update","Publicar novedad interna","内部のお知らせを公開","发布内部公告","Pubblica aggiornamento interno"],"Para todos":["For everyone","Para todos","すべての人","所有人","Per tutti"],"Publicaciones recientes":["Recent posts","Publicaciones recientes","最近の投稿","近期帖子","Post recenti"],"Siguiendo":["Following","Siguiendo","フォロー中","正在关注","Seguiti"],"Novedades de tus conexiones":["Updates from people you follow","Novedades de tus conexiones","フォロー中の人のお知らせ","关注对象的动态","Aggiornamenti delle persone che segui"],"Todo":["All","Todo","すべて","全部","Tutto"],"💡 Ideas":["💡 Ideas","💡 Ideas","💡 アイデア","💡 想法","💡 Idee"],"💬 Charlas":["💬 Discussions","💬 Charlas","💬 雑談","💬 讨论","💬 Discussioni"],"Cargando publicaciones…":["Loading posts…","Cargando publicaciones…","投稿を読み込み中…","正在加载帖子…","Caricamento post…"],"Publicaciones breves y actualizaciones recientes de los perfiles que elegiste seguir.":["Short posts and recent updates from profiles you have chosen to follow.","Publicaciones breves y actualizaciones recientes de los perfiles que elegiste seguir.","フォローしたプロフィールの短い投稿や最新情報です。","你选择关注的个人资料发布的简短帖子和近期动态。","Post brevi e aggiornamenti recenti dei profili che hai scelto di seguire."],"Cargando novedades…":["Loading updates…","Cargando novedades…","お知らせを読み込み中…","正在加载动态…","Caricamento aggiornamenti…"],"COMUNIDAD":["COMMUNITY","COMUNIDAD","コミュニティ","社区","COMMUNITY"],"Personas para descubrir":["People to discover","Personas para descubrir","新しい人を見つける","发现新朋友","Persone da scoprire"],"Cargando perfiles…":["Loading profiles…","Cargando perfiles…","プロフィールを読み込み中…","正在加载个人资料…","Caricamento profili…"],"♡ Ver a quienes sigo":["♡ View who I follow","♡ Ver a quienes sigo","♡ フォロー中を見る","♡ 查看我关注的人","♡ Vedi chi seguo"],"ESPACIO COMPARTIDO":["SHARED SPACE","ESPACIO COMPARTIDO","共有スペース","共享空间","SPAZIO CONDIVISO"],"Sobre Social":["About Social","Sobre Social","Socialについて","关于 Social","Informazioni su Social"],"Este es el punto de encuentro de quienes forman parte de Molly.":["This is the meeting place for everyone who is part of Molly.","Este es el punto de encuentro de quienes forman parte de Molly.","ここはMollyに参加する人たちの交流の場です。","这里是 Molly 社区成员的交流空间。","Questo è il punto d'incontro di chi fa parte di Molly."],"Tratemos a todos con respeto.":["Let's treat everyone with respect.","Tratemos a todos con respeto.","誰に対しても敬意を持って接しましょう。","请尊重每一个人。","Trattiamo tutti con rispetto."],"Denunciar contenido":["Report content","Denunciar contenido","コンテンツを報告","举报内容","Segnala contenuto"],"Enviar denuncia":["Submit report","Enviar denuncia","報告を送信","提交举报","Invia segnalazione"],"seguidores":["followers","seguidores","フォロワー","粉丝","follower"],"siguiendo":["following","siguiendo","フォロー中","正在关注","seguiti"],"♡ Seguir":["♡ Follow","♡ Seguir","♡ フォロー","♡ 关注","♡ Segui"],"Conectar Discord para seguir":["Connect Discord to follow","Conectar Discord para seguir","フォローするにはDiscordに接続","连接 Discord 后即可关注","Collega Discord per seguire"],"🛠️ Centro de desarrolladores":["🛠️ Developer centre","🛠️ Centro de desarrolladores","🛠️ 開発者センター","🛠️ 开发者中心","🛠️ Centro sviluppatori"],"TU ESPACIO · APARIENCIA":["YOUR SPACE · APPEARANCE","TU ESPACIO · APARIENCIA","あなたのスペース · 外観","你的空间 · 外观","IL TUO SPAZIO · ASPETTO"],"Personalizar mi perfil":["Customise my profile","Personalizar mi perfil","プロフィールをカスタマイズ","自定义个人资料","Personalizza il mio profilo"],"Estado personal":["Personal status","Estado personal","個人ステータス","个人状态","Stato personale"],"Vista previa del avatar":["Avatar preview","Vista previa del avatar","アバターのプレビュー","头像预览","Anteprima avatar"],"Bloques transparentes":["Transparent panels","Bloques transparentes","透明パネル","透明区块","Riquadri trasparenti"],"0 monedas":["0 coins","0 monedas","0コイン","0 金币","0 monete"],"0 objetos en la bolsa":["0 items in your bag","0 objetos en la bolsa","バッグのアイテム 0個","背包中有 0 件物品","0 oggetti nella borsa"],"💼 Sin empleo activo":["💼 No active job","💼 Sin empleo activo","💼 現在の仕事はありません","💼 当前没有工作","💼 Nessun lavoro attivo"],"🧬 Tu universo de razas":["🧬 Your race collection","🧬 Tu universo de razas","🧬 あなたの種族コレクション","🧬 你的种族收藏","🧬 Il tuo universo di razze"],"Gira por nuevas razas, descubre rarezas y conserva hasta tres favoritas.":["Roll for new races, discover rare ones and keep up to three favourites.","Gira por nuevas razas, descubre rarezas y conserva hasta tres favoritas.","新しい種族を引き当て、レア種族を見つけて、お気に入りを最大3つ保存しましょう。","抽取新种族、发现稀有种族，并最多保留三个收藏。","Ottieni nuove razze, scopri quelle rare e conserva fino a tre preferite."],"Cada giro cuesta 2 de esencia. Puedes hacer de 1 a 5 giros.":["Each roll costs 2 essence. You can make 1 to 5 rolls.","Cada giro cuesta 2 de esencia. Puedes hacer de 1 a 5 giros.","1回の抽選にはエッセンスが2必要です。1～5回引けます。","每次抽取消耗 2 点精华。你可以抽取 1 到 5 次。","Ogni tentativo costa 2 essenze. Puoi effettuare da 1 a 5 tentativi."],"✨ 0 de esencia":["✨ 0 essence","✨ 0 de esencia","✨ エッセンス 0","✨ 0 精华","✨ 0 essenze"],"Cantidad de giros":["Number of rolls","Cantidad de giros","抽選回数","抽取次数","Numero di tentativi"],"1 giro · 2 esencia":["1 roll · 2 essence","1 giro · 2 esencia","1回 · エッセンス2","1 次 · 2 精华","1 tentativo · 2 essenze"],"2 giros · 4 esencia":["2 rolls · 4 essence","2 giros · 4 esencia","2回 · エッセンス4","2 次 · 4 精华","2 tentativi · 4 essenze"],"3 giros · 6 esencia":["3 rolls · 6 essence","3 giros · 6 esencia","3回 · エッセンス6","3 次 · 6 精华","3 tentativi · 6 essenze"],"4 giros · 8 esencia":["4 rolls · 8 essence","4 giros · 8 esencia","4回 · エッセンス8","4 次 · 8 精华","4 tentativi · 8 essenze"],"5 giros · 10 esencia":["5 rolls · 10 essence","5 giros · 10 esencia","5回 · エッセンス10","5 次 · 10 精华","5 tentativi · 10 essenze"],"✨ Girar razas":["✨ Roll for races","✨ Girar razas","✨ 種族を引く","✨ 抽取种族","✨ Ottieni razze"],"Marca hasta tres razas que quieras guardar. Las repetidas se convierten en esencia.":["Select up to three races to keep. Duplicates are converted into essence.","Marca hasta tres razas que quieras guardar. Las repetidas se convierten en esencia.","保存したい種族を最大3つ選択してください。重複した種族はエッセンスに変換されます。","最多选择三个要保留的种族。重复种族会转化为精华。","Seleziona fino a tre razze da conservare. I doppioni vengono convertiti in essenze."],"Rechazar todos":["Reject all","Rechazar todos","すべて拒否","全部拒绝","Rifiuta tutto"],"Reemplazar y guardar":["Replace and save","Reemplazar y guardar","置き換えて保存","替换并保存","Sostituisci e salva"],"0/3":["0/3","0/3","0/3","0/3","0/3"],"Datos compartidos con el comando /profile de Molly.":["Data shared with Molly's /profile command.","Datos compartidos con el comando /profile de Molly.","Mollyの/profileコマンドと共有されるデータです。","与 Molly 的 /profile 命令共享的数据。","Dati condivisi con il comando /profile di Molly."],"📤 Interacciones realizadas":["📤 Interactions given","📤 Interacciones realizadas","📤 行ったインタラクション","📤 发出的互动","📤 Interazioni inviate"],"📥 Interacciones recibidas":["📥 Interactions received","📥 Interacciones recibidas","📥 受け取ったインタラクション","📥 收到的互动","📥 Interazioni ricevute"],"🏅 Logros":["🏅 Achievements","🏅 Logros","🏅 実績","🏅 成就","🏅 Obiettivi"],"🐾 Mascotas":["🐾 Pets","🐾 Mascotas","🐾 ペット","🐾 宠物","🐾 Animali"],"Compartir una novedad":["Share an update","Compartir una novedad","近況を共有","分享动态","Condividi un aggiornamento"],"Publicar novedad":["Publish update","Publicar novedad","近況を公開","发布动态","Pubblica aggiornamento"],"♡ Novedades":["♡ Updates","♡ Novedades","♡ お知らせ","♡ 动态","♡ Aggiornamenti"],"🐾 Mascota":["🐾 Pet","🐾 Mascota","🐾 ペット","🐾 宠物","🐾 Animale"],"ENCICLOPEDIA":["ENCYCLOPAEDIA","ENCICLOPEDIA","図鑑","图鉴","ENCICLOPEDIA"],"Probabilidades aproximadas de cada raza por giro. Las mutaciones son independientes.":["Approximate chance of each race per roll. Mutations are independent.","Probabilidades aproximadas de cada raza por giro. Las mutaciones son independientes.","各抽選での種族ごとのおおよその確率です。変異は独立しています。","每次抽取获得各个种族的概率估算。变异独立计算。","Probabilità approssimative di ogni razza per tentativo. Le mutazioni sono indipendenti."],"ACCESO PRIVADO · EQUIPO MOLLY":["PRIVATE ACCESS · MOLLY TEAM","ACCESO PRIVADO · EQUIPO MOLLY","非公開アクセス · MOLLYチーム","私人访问 · MOLLY 团队","ACCESSO PRIVATO · TEAM MOLLY"],"🛡️ Progreso de insignia AutoMod":["🛡️ AutoMod badge progress","🛡️ Progreso de insignia AutoMod","🛡️ AutoModバッジの進行状況","🛡️ AutoMod 徽章进度","🛡️ Progresso badge AutoMod"],"Calculando…":["Calculating…","Calculando…","計算中…","正在计算…","Calcolo…"],"← Volver al inicio":["← Back to home","← Volver al inicio","← ホームに戻る","← 返回首页","← Torna alla home"],"🎨 Galería de la comunidad":["🎨 Community gallery","🎨 Galería de la comunidad","🎨 コミュニティギャラリー","🎨 社区画廊","🎨 Galleria della community"],"Abrir fanarts ↗":["Open fan art ↗","Abrir fanarts ↗","ファンアートを開く ↗","打开同人作品 ↗","Apri fan art ↗"],"Iniciá sesión con Discord para guardar tu personalización.":["Sign in with Discord to save your customisation.","Iniciá sesión con Discord para guardar tu personalización.","カスタマイズを保存するにはDiscordにログインしてください。","使用 Discord 登录以保存自定义设置。","Accedi con Discord per salvare la personalizzazione."],"Conectar Discord ↗":["Connect Discord ↗","Conectar Discord ↗","Discordに接続 ↗","连接 Discord ↗","Collega Discord ↗"],"Especial desbloqueable":["Unlockable special feature","Especial desbloqueable","解除可能な特別機能","可解锁的特别功能","Funzione speciale sbloccabile"],"Controla el ancho y la distribución del contenido en páginas compatibles.":["Controls the width and layout of content on supported pages.","Controla el ancho y la distribución del contenido en páginas compatibles.","対応ページのコンテンツ幅とレイアウトを調整します。","控制支持页面的内容宽度和布局。","Controlla la larghezza e la disposizione dei contenuti nelle pagine supportate."],"Molly original":["Molly original","Molly original","Mollyオリジナル","Molly 原版","Molly originale"],"Minimalista pastel":["Pastel minimal","Minimalista pastel","パステルミニマル","柔和极简","Minimalista pastello"],"RGB neón":["Neon RGB","RGB neón","ネオンRGB","霓虹 RGB","RGB neon"],"Programador / terminal":["Developer / terminal","Programador / terminal","プログラマー／ターミナル","程序员／终端","Programmatore / terminale"],"Simbólico (broma)":["Symbolic (joke)","Simbólico (broma)","シンボリック（ジョーク）","象征风格（玩笑）","Simbolico (scherzo)"],"Cambia la apariencia general de las páginas compatibles.":["Changes the overall appearance of supported pages.","Cambia la apariencia general de las páginas compatibles.","対応ページ全体の外観を変更します。","更改支持页面的整体外观。","Modifica l'aspetto generale delle pagine supportate."],"Lenguaje del estilo programador":["Developer style language","Lenguaje del estilo programador","プログラマースタイルの言語","程序员风格语言","Linguaggio dello stile programmatore"],"JavaScript":["JavaScript","JavaScript","JavaScript","JavaScript","JavaScript"],"Python":["Python","Python","Python","Python","Python"],"C++":["C++","C++","C++","C++","C++"],"Solo modifica la estética de los controles.":["Only changes the appearance of the controls.","Solo modifica la estética de los controles.","コントロールの見た目のみ変更します。","仅更改控件外观。","Modifica solo l'aspetto dei controlli."],"Elegí el tono y el fondo de la página.":["Choose the page colour and background.","Elegí el tono y el fondo de la página.","ページの色調と背景を選択します。","选择页面色调和背景。","Scegli il tono e lo sfondo della pagina."],"Fondo ilustrado especial":["Special illustrated background","Fondo ilustrado especial","特別なイラスト背景","特别插画背景","Sfondo illustrato speciale"],"Según la estación":["Seasonal","Según la estación","季節に合わせる","随季节变化","In base alla stagione"],"Destellos suaves":["Soft sparkles","Destellos suaves","柔らかなきらめき","柔和闪光","Scintille delicate"],"Corazones flotantes":["Floating hearts","Corazones flotantes","浮かぶハート","漂浮爱心","Cuori fluttuanti"],"Burbujas mágicas":["Magic bubbles","Burbujas mágicas","魔法の泡","魔法气泡","Bolle magiche"],"Lluvia de estrellas":["Starfall","Lluvia de estrellas","星の雨","流星雨","Pioggia di stelle"],"Sin partículas":["No particles","Sin partículas","パーティクルなし","无粒子效果","Nessuna particella"],"Personalizá la sensación de movimiento de Molly.":["Customise Molly's motion effects.","Personalizá la sensación de movimiento de Molly.","Mollyの動きの演出をカスタマイズします。","自定义 Molly 的动态效果。","Personalizza gli effetti di movimento di Molly."],"Animación de la estación actual":["Current season animation","Animación de la estación actual","現在の季節のアニメーション","当前季节动画","Animazione della stagione corrente"],"Nieve suave":["Gentle snow","Nieve suave","やさしい雪","柔和飘雪","Neve delicata"],"Pétalos flotantes":["Floating petals","Pétalos flotantes","舞い散る花びら","飘落花瓣","Petali fluttuanti"],"Sin animaciones":["No animations","Sin animaciones","アニメーションなし","无动画","Nessuna animazione"],"Animaciones de botones":["Button animations","Animaciones de botones","ボタンアニメーション","按钮动画","Animazioni dei pulsanti"],"Brillo suave":["Soft glow","Brillo suave","柔らかな輝き","柔和光晕","Bagliore tenue"],"Pulso":["Pulse","Pulso","パルス","脉冲","Impulso"],"Rebote":["Bounce","Rebote","バウンス","弹跳","Rimbalzo"],"Sin animación":["No animation","Sin animación","アニメーションなし","无动画","Nessuna animazione"],"La distribución especial sigue siendo un secreto; el fondo ilustrado y los efectos de partículas ya están disponibles.":["The special layout remains a secret; the illustrated background and particle effects are already available.","La distribución especial sigue siendo un secreto; el fondo ilustrado y los efectos de partículas ya están disponibles.","特別なレイアウトはまだ秘密です。イラスト背景とパーティクル効果は利用できます。","特别布局仍是秘密；插画背景和粒子效果已开放使用。","La disposizione speciale resta un segreto; lo sfondo illustrato e gli effetti particellari sono già disponibili."],"Controlá los efectos y el ambiente musical.":["Adjust sound effects and the musical atmosphere.","Controlá los efectos y el ambiente musical.","効果音と音楽の雰囲気を調整します。","调整音效和音乐氛围。","Regola gli effetti sonori e l'atmosfera musicale."],"Sonidos discretos al pulsar botones, enlaces y controles.":["Subtle sounds when pressing buttons, links and controls.","Sonidos discretos al pulsar botones, enlaces y controles.","ボタン、リンク、コントロールを押したときの控えめな音。","点击按钮、链接和控件时播放轻柔音效。","Suoni discreti quando premi pulsanti, link e controlli."],"Volumen de efectos de sonido":["Sound effects volume","Volumen de efectos de sonido","効果音の音量","音效音量","Volume degli effetti sonori"],"Un tono suave al pulsar teclas fuera de los campos de escritura.":["A soft tone when pressing keys outside text fields.","Un tono suave al pulsar teclas fuera de los campos de escritura.","入力欄以外でキーを押したときの柔らかな音。","在输入框以外按键时播放轻柔提示音。","Un tono delicato quando premi i tasti fuori dai campi di testo."],"Música instrumental según la estación; comienza después de una interacción.":["Seasonal instrumental music; playback starts after an interaction.","Música instrumental según la estación; comienza después de una interacción.","季節に合わせたインストゥルメンタル音楽。操作後に再生が始まります。","应季器乐音乐；交互后开始播放。","Musica strumentale stagionale; la riproduzione inizia dopo un'interazione."],"Una muestra de los colores y el estilo seleccionados.":["A preview of the selected colours and style.","Una muestra de los colores y el estilo seleccionados.","選択した色とスタイルのプレビューです。","所选颜色和样式的预览。","Un'anteprima dei colori e dello stile selezionati."],"RADIO MOLLY":["RADIO MOLLY","RADIO MOLLY","RADIO MOLLY","RADIO MOLLY","RADIO MOLLY"],"MÚSICA INSTRUMENTAL · LICENCIAS ABIERTAS":["INSTRUMENTAL MUSIC · OPEN LICENCES","MÚSICA INSTRUMENTAL · LICENCIAS ABIERTAS","インストゥルメンタル音楽 · オープンライセンス","器乐音乐 · 开放许可","MUSICA STRUMENTALE · LICENZE APERTE"],"UN RINCÓN PARA ESCUCHAR":["A PLACE TO LISTEN","UN RINCÓN PARA ESCUCHAR","音楽を楽しむ場所","聆听音乐的一角","UN ANGOLO PER ASCOLTARE"],"Una pausa con Molly":["A little break with Molly","Una pausa con Molly","Mollyとひと休み","与 Molly 一起休息片刻","Una pausa con Molly"],"Elegí una estación, explorá la selección y dejá que la música acompañe tu momento.":["Choose a season, explore the selection and let the music accompany your moment.","Elegí una estación, explorá la selección y dejá que la música acompañe tu momento.","季節を選び、曲を探して、音楽とともにひとときを過ごしましょう。","选择一个季节，浏览曲目，让音乐陪伴你的时光。","Scegli una stagione, esplora la selezione e lascia che la musica accompagni il tuo momento."],"❄️":["❄️","❄️","❄️","❄️","❄️"],"❄️ INVIERNO · 01 / 20":["❄️ WINTER · 01 / 20","❄️ INVIERNO · 01 / 20","❄️ 冬 · 01 / 20","❄️ 冬季 · 01 / 20","❄️ INVERNO · 01 / 20"],"Copos de cristal":["Crystal snowflakes","Copos de cristal","クリスタルスノーフレーク","水晶雪花","Fiocchi di cristallo"],"Artista · estilo · licencia":["Artist · style · licence","Artista · estilo · licencia","アーティスト · スタイル · ライセンス","艺术家 · 风格 · 许可","Artista · stile · licenza"],"Ver fuente y licencia":["View source and licence","Ver fuente y licencia","出典とライセンスを見る","查看来源和许可","Vedi fonte e licenza"],"Aleatorio activado":["Shuffle on","Aleatorio activado","シャッフル有効","随机播放已开启","Riproduzione casuale attiva"],"♫":["♫","♫","♫","♫","♫"],"Volumen":["Volume","Volumen","音量","音量","Volume"],"Radio Molly reúne instrumentales, música clásica y piezas tradicionales. Cada pista incluye su fuente y licencia; algunas grabaciones requieren atribución.":["Radio Molly brings together instrumentals, classical music and traditional pieces. Each track includes its source and licence; some recordings require attribution.","Radio Molly reúne instrumentales, música clásica y piezas tradicionales. Cada pista incluye su fuente y licencia; algunas grabaciones requieren atribución.","Radio Mollyでは、インストゥルメンタル、クラシック音楽、伝統音楽をお楽しみいただけます。各トラックには出典とライセンスが記載され、一部の録音には帰属表示が必要です。","Radio Molly 汇集器乐、古典音乐和传统曲目。每首曲目都附有来源和许可；部分录音需要署名。","Radio Molly raccoglie brani strumentali, musica classica e pezzi tradizionali. Ogni traccia include fonte e licenza; alcune registrazioni richiedono attribuzione."],"Lista de reproducción":["Playlist","Lista de reproducción","プレイリスト","播放列表","Playlist"],"Seleccioná una pista para escucharla.":["Select a track to play it.","Seleccioná una pista para escucharla.","再生するトラックを選択してください。","选择一首曲目进行播放。","Seleziona una traccia per ascoltarla."],"20 pistas":["20 tracks","20 pistas","20曲","20 首曲目","20 tracce"],"ESTACIÓN":["SEASON","ESTACIÓN","季節","季节","STAGIONE"],"❄️ Invierno":["❄️ Winter","❄️ Invierno","❄️ 冬","❄️ 冬季","❄️ Inverno"],"🌸 Primavera":["🌸 Spring","🌸 Primavera","🌸 春","🌸 春季","🌸 Primavera"],"☀️ Verano":["☀️ Summer","☀️ Verano","☀️ 夏","☀️ 夏季","☀️ Estate"],"🍂 Otoño":["🍂 Autumn","🍂 Otoño","🍂 秋","🍂 秋季","🍂 Autunno"],"🎹 Ambiental y especial":["🎹 Ambient and special","🎹 Ambiental y especial","🎹 アンビエント・特集","🎹 氛围与特别曲目","🎹 Ambientale e speciale"],"Lista para reproducir":["Ready to play","Lista para reproducir","再生準備完了","准备播放","Pronta per la riproduzione"],"Canciones · licencias abiertas y dominio público":["Tracks · open licences and public domain","Canciones · licencias abiertas y dominio público","楽曲 · オープンライセンスとパブリックドメイン","曲目 · 开放许可与公有领域","Brani · licenze aperte e pubblico dominio"],"GALERÍA DE LA COMUNIDAD":["COMMUNITY GALLERY","GALERÍA DE LA COMUNIDAD","コミュニティギャラリー","社区画廊","GALLERIA DELLA COMMUNITY"],"🎨 Muro de fanarts":["🎨 Fan art wall","🎨 Muro de fanarts","🎨 ファンアートウォール","🎨 同人作品墙","🎨 Bacheca fan art"],"Compartí tus ilustraciones de Molly, apoyá a otros artistas y descubrí las obras favoritas de la comunidad. Los fanarts se revisan antes de hacerse públicos.":["Share your Molly illustrations, support other artists and discover the community's favourite works. Fan art is reviewed before publication.","Compartí tus ilustraciones de Molly, apoyá a otros artistas y descubrí las obras favoritas de la comunidad. Los fanarts se revisan antes de hacerse públicos.","Mollyのイラストを共有し、ほかのアーティストを応援して、コミュニティのお気に入り作品を見つけましょう。ファンアートは公開前に審査されます。","分享 Molly 插画、支持其他艺术家，并发现社区最喜爱的作品。同人作品须经审核后才会公开。","Condividi le tue illustrazioni di Molly, sostieni altri artisti e scopri le opere preferite dalla community. Le fan art vengono esaminate prima della pubblicazione."],"Compartir un fanart":["Submit fan art","Compartir un fanart","ファンアートを投稿","分享同人作品","Condividi una fan art"],"Subí una imagen PNG, JPG, WEBP o GIF de hasta 6 MB. Solo se aceptan ilustraciones propias o que tengas permiso para publicar.":["Upload a PNG, JPG, WEBP or GIF image up to 6 MB. Only submit your own illustrations or works you have permission to publish.","Subí una imagen PNG, JPG, WEBP o GIF de hasta 6 MB. Solo se aceptan ilustraciones propias o que tengas permiso para publicar.","最大6MBのPNG、JPG、WEBP、GIF画像をアップロードできます。自分の作品、または公開許可を得た作品のみ投稿できます。","上传不超过 6 MB 的 PNG、JPG、WEBP 或 GIF 图片。仅接受自己的插画或已获准发布的作品。","Carica un'immagine PNG, JPG, WEBP o GIF fino a 6 MB. Sono ammesse solo illustrazioni proprie o che hai il permesso di pubblicare."],"Revisión del equipo":["Team review","Revisión del equipo","チームによる確認","团队审核","Revisione del team"],"Fanarts de la comunidad":["Community fan art","Fanarts de la comunidad","コミュニティのファンアート","社区同人作品","Fan art della community"],"Ordenados por más likes. La obra mejor valorada se destaca y puede ser seleccionada para aparecer en los espacios visuales de Molly.":["Sorted by likes. The highest-rated work is featured and may be selected for Molly's visual spaces.","Ordenados por más likes. La obra mejor valorada se destaca y puede ser seleccionada para aparecer en los espacios visuales de Molly.","いいね数順です。最も評価の高い作品は注目表示され、Mollyのビジュアルエリアに掲載される場合があります。","按点赞数排序。评分最高的作品会被突出展示，并可能被选入 Molly 的视觉展示区域。","Ordinati per numero di Mi piace. L'opera più apprezzata viene messa in evidenza e può essere selezionata per gli spazi visivi di Molly."],"Cargando fanarts…":["Loading fan art…","Cargando fanarts…","ファンアートを読み込み中…","正在加载同人作品…","Caricamento fan art…"],"DESCUBRÍ NUEVAS HERRAMIENTAS":["DISCOVER NEW TOOLS","DESCUBRÍ NUEVAS HERRAMIENTAS","新しいツールを見つけよう","发现新工具","SCOPRI NUOVI STRUMENTI"],"Un directorio para descubrir bots de Discord creados por la comunidad. Cada cuenta puede publicar un solo bot.":["A directory for discovering Discord bots created by the community. Each account can list one bot.","Un directorio para descubrir bots de Discord creados por la comunidad. Cada cuenta puede publicar un solo bot.","コミュニティが作成したDiscordボットを見つけるためのディレクトリです。各アカウントが掲載できるボットは1つです。","用于发现社区创建的 Discord 机器人的目录。每个账户只能发布一个机器人。","Una directory per scoprire bot Discord creati dalla community. Ogni account può pubblicare un solo bot."],"Publicar mi bot":["List my bot","Publicar mi bot","自分のボットを掲載","发布我的机器人","Pubblica il mio bot"],"Iniciá sesión con Discord y completá los datos de tu aplicación.":["Sign in with Discord and complete your application's details.","Iniciá sesión con Discord y completá los datos de tu aplicación.","Discordでログインし、アプリケーション情報を入力してください。","使用 Discord 登录并填写应用程序信息。","Accedi con Discord e completa i dati della tua applicazione."],"ID de aplicación":["Application ID","ID de aplicación","アプリケーションID","应用 ID","ID applicazione"],"Clave pública":["Public key","Clave pública","公開鍵","公钥","Chiave pubblica"],"Nombre del bot":["Bot name","Nombre del bot","ボット名","机器人名称","Nome del bot"],"Enlace para añadirlo (opcional)":["Add link (optional)","Enlace para añadirlo (opcional)","追加リンク（任意）","添加链接（可选）","Link per aggiungerlo (facoltativo)"],"Sitio web (opcional)":["Website (optional)","Sitio web (opcional)","ウェブサイト（任意）","网站（可选）","Sito web (facoltativo)"],"URL del avatar (opcional)":["Avatar URL (optional)","URL del avatar (opcional)","アバターURL（任意）","头像 URL（可选）","URL avatar (facoltativo)"],"URL del banner (opcional)":["Banner URL (optional)","URL del banner (opcional)","バナーURL（任意）","横幅 URL（可选）","URL banner (facoltativo)"],"Publicar bot":["Publish bot","Publicar bot","ボットを公開","发布机器人","Pubblica bot"],"Bots publicados":["Published bots","Bots publicados","公開済みボット","已发布机器人","Bot pubblicati"],"Cargando bots…":["Loading bots…","Cargando bots…","ボットを読み込み中…","正在加载机器人…","Caricamento bot…"],"UN PROYECTO HECHO CON CARIÑO":["A PROJECT MADE WITH CARE","UN PROYECTO HECHO CON CARIÑO","心を込めて作られたプロジェクト","用心打造的项目","UN PROGETTO REALIZZATO CON CURA"],"Ayudanos a que Molly":["Help Molly","Ayudanos a que Molly","Mollyを応援してください","帮助 Molly","Aiuta Molly"],"siga creciendo.":["keep growing.","siga creciendo.","成長を続けられるように。","继续成长。","a continuare a crescere."],"Cada aporte voluntario ayuda a sostener el alojamiento, la infraestructura y el desarrollo. Si hoy no podés donar, usar Molly y compartir el proyecto también es una gran ayuda.":["Every voluntary contribution helps support hosting, infrastructure and development. If you cannot donate today, using Molly and sharing the project is also a great help.","Cada aporte voluntario ayuda a sostener el alojamiento, la infraestructura y el desarrollo. Si hoy no podés donar, usar Molly y compartir el proyecto también es una gran ayuda.","任意の寄付は、ホスティング、インフラ、開発の維持に役立ちます。寄付が難しい場合でも、Mollyを利用しプロジェクトを共有していただけると助かります。","每一笔自愿捐助都有助于维持托管、基础设施和开发。如果今天无法捐助，使用 Molly 并分享项目同样是很大的帮助。","Ogni contributo volontario aiuta a sostenere hosting, infrastruttura e sviluppo. Se oggi non puoi donare, usare Molly e condividere il progetto è comunque un grande aiuto."],"APORTE VOLUNTARIO":["VOLUNTARY CONTRIBUTION","APORTE VOLUNTARIO","任意の寄付","自愿捐助","CONTRIBUTO VOLONTARIO"],"Elegí cuánto aportar":["Choose an amount","Elegí cuánto aportar","寄付額を選択","选择捐助金额","Scegli quanto contribuire"],"Seleccioná un importe o escribí uno personalizado. La moneda y la confirmación final se mostrarán en PayPal según la configuración de la cuenta receptora.":["Select an amount or enter a custom one. The currency and final confirmation will be shown by PayPal according to the recipient account settings.","Seleccioná un importe o escribí uno personalizado. La moneda y la confirmación final se mostrarán en PayPal según la configuración de la cuenta receptora.","金額を選択するか、任意の金額を入力してください。通貨と最終確認は受取アカウントの設定に応じてPayPalに表示されます。","选择金额或输入自定义金额。PayPal 将根据收款账户设置显示货币和最终确认信息。","Seleziona un importo o inseriscine uno personalizzato. La valuta e la conferma finale saranno mostrate da PayPal in base alle impostazioni dell'account destinatario."],"O ingresá otro importe":["Or enter another amount","O ingresá otro importe","または別の金額を入力","或输入其他金额","Oppure inserisci un altro importo"],"Importe seleccionado: 5 (moneda configurada en PayPal).":["Selected amount: 5 (currency set in PayPal).","Importe seleccionado: 5 (moneda configurada en PayPal).","選択金額：5（通貨はPayPalで設定）。","已选金额：5（货币由 PayPal 设置）。","Importo selezionato: 5 (valuta configurata su PayPal)."],"💗 Continuar con PayPal":["💗 Continue with PayPal","💗 Continuar con PayPal","💗 PayPalに進む","💗 继续前往 PayPal","💗 Continua con PayPal"],"El pago se realiza fuera de Molly, directamente en PayPal. Revisá el importe y la moneda antes de confirmar.":["Payment takes place outside Molly, directly through PayPal. Check the amount and currency before confirming.","El pago se realiza fuera de Molly, directamente en PayPal. Revisá el importe y la moneda antes de confirmar.","支払いはMollyの外部でPayPalを通じて行われます。確定する前に金額と通貨を確認してください。","付款将在 Molly 之外直接通过 PayPal 完成。确认前请检查金额和货币。","Il pagamento avviene fuori da Molly, direttamente su PayPal. Controlla importo e valuta prima di confermare."],"NUESTRA PROMESA":["OUR PROMISE","NUESTRA PROMESA","私たちの約束","我们的承诺","LA NOSTRA PROMESSA"],"Molly sigue siendo para todos.":["Molly remains for everyone.","Molly sigue siendo para todos.","Mollyはこれからもすべての人に開かれています。","Molly 始终面向所有人。","Molly resta per tutti."],"Sin ventajas por donar":["No donation perks","Sin ventajas por donar","寄付特典なし","捐助不附带特权","Nessun vantaggio per le donazioni"],"No hay roles especiales, comandos exclusivos, monedas ni prioridad por aportar.":["There are no special roles, exclusive commands, coins or priority for contributing.","No hay roles especiales, comandos exclusivos, monedas ni prioridad por aportar.","寄付による特別なロール、専用コマンド、コイン、優先権はありません。","捐助不会获得特殊身份组、专属命令、货币或优先权。","Non sono previsti ruoli speciali, comandi esclusivi, monete o priorità per chi contribuisce."],"Siempre voluntario":["Always voluntary","Siempre voluntario","常に任意","始终自愿","Sempre volontario"],"Donar es opcional. Podés disfrutar de Molly sin realizar ningún aporte.":["Donations are optional. You can enjoy Molly without making a contribution.","Donar es opcional. Podés disfrutar de Molly sin realizar ningún aporte.","寄付は任意です。寄付をしなくてもMollyを利用できます。","捐助完全自愿。不捐助也可以正常使用 Molly。","Donare è facoltativo. Puoi usare Molly senza effettuare alcun contributo."],"Pago externo":["External payment","Pago externo","外部決済","外部付款","Pagamento esterno"],"PayPal gestiona el pago. Molly no solicita ni almacena datos de tarjetas o cuentas bancarias.":["PayPal handles the payment. Molly does not request or store card or bank account details.","PayPal gestiona el pago. Molly no solicita ni almacena datos de tarjetas o cuentas bancarias.","支払いはPayPalが処理します。Mollyはカード情報や銀行口座情報を要求・保存しません。","付款由 PayPal 处理。Molly 不会请求或存储银行卡或银行账户信息。","PayPal gestisce il pagamento. Molly non richiede né memorizza dati di carte o conti bancari."],"Apoyo al proyecto":["Support the project","Apoyo al proyecto","プロジェクトを支援","支持项目","Sostieni il progetto"],"Los aportes ayudan con gastos de operación y mejoras generales de Molly.":["Contributions help cover operating costs and general improvements to Molly.","Los aportes ayudan con gastos de operación y mejoras generales de Molly.","寄付はMollyの運営費と全般的な改善に役立ちます。","捐助有助于支付 Molly 的运营成本并改进项目。","I contributi aiutano a coprire i costi operativi e i miglioramenti generali di Molly."],"GRACIAS POR ESTAR":["THANK YOU FOR BEING HERE","GRACIAS POR ESTAR","応援ありがとうございます","感谢你的支持","GRAZIE DI ESSERCI"],"Personas que apoyan a Molly":["People supporting Molly","Personas que apoyan a Molly","Mollyを応援する人々","支持 Molly 的人","Persone che sostengono Molly"],"Un espacio para agradecer a quienes eligen aparecer públicamente en nuestro mural de apoyo.":["A space to thank those who choose to appear publicly on our supporters' wall.","Un espacio para agradecer a quienes eligen aparecer públicamente en nuestro mural de apoyo.","支援者ウォールへの掲載を希望された方々に感謝を伝えるスペースです。","在这里感谢那些选择公开显示在支持者墙上的人。","Uno spazio per ringraziare chi sceglie di apparire pubblicamente nella bacheca dei sostenitori."],"El mural está empezando":["The wall is just getting started","El mural está empezando","ウォールは準備中です","支持者墙刚刚起步","La bacheca è agli inizi"],"Próximamente aparecerán aquí los perfiles de las personas que hayan donado y autorizado expresamente que publiquemos su nombre y avatar. Donar no implica aparecer automáticamente.":["Profiles of donors who have explicitly authorised publication of their name and avatar will appear here soon. Donating does not automatically add you.","Próximamente aparecerán aquí los perfiles de las personas que hayan donado y autorizado expresamente que publiquemos su nombre y avatar. Donar no implica aparecer automáticamente.","寄付を行い、名前とアバターの公開を明示的に許可した方のプロフィールが近日中に表示されます。寄付しただけで自動的に掲載されることはありません。","很快，这里将显示已捐助并明确授权公开姓名和头像的用户资料。捐助并不意味着自动展示。","Qui appariranno presto i profili di chi ha donato e autorizzato esplicitamente la pubblicazione del proprio nome e avatar. Donare non comporta la comparsa automatica."],"La publicación de perfiles será voluntaria y requerirá autorización. No publicaremos automáticamente nombres, fotos ni información de pagos. La aparición en este mural no otorga beneficios ni privilegios.":["Profile publication is voluntary and requires authorisation. We will not automatically publish names, photos or payment information. Appearing on this wall grants no benefits or privileges.","La publicación de perfiles será voluntaria y requerirá autorización. No publicaremos automáticamente nombres, fotos ni información de pagos. La aparición en este mural no otorga beneficios ni privilegios.","プロフィールの掲載は任意で、許可が必要です。氏名、写真、支払い情報を自動的に公開することはありません。このウォールへの掲載による特典や優遇はありません。","个人资料展示为自愿行为，且需要授权。我们不会自动公开姓名、照片或付款信息。出现在支持者墙上不会带来任何福利或特权。","La pubblicazione dei profili è volontaria e richiede autorizzazione. Non pubblicheremo automaticamente nomi, foto o dati di pagamento. Apparire in questa bacheca non comporta vantaggi o privilegi."],"PREGUNTAS FRECUENTES":["FREQUENTLY ASKED QUESTIONS","PREGUNTAS FRECUENTES","よくある質問","常见问题","DOMANDE FREQUENTI"],"Antes de aportar":["Before contributing","Antes de aportar","寄付の前に","捐助前","Prima di contribuire"],"¿Tengo que donar para usar Molly?":["Do I have to donate to use Molly?","¿Tengo que donar para usar Molly?","Mollyを使うには寄付が必要ですか？","使用 Molly 必须捐助吗？","Devo donare per usare Molly?"],"No. Molly seguirá siendo gratuita y sus funciones no dependerán de las donaciones.":["No. Molly will remain free, and its features will not depend on donations.","No. Molly seguirá siendo gratuita y sus funciones no dependerán de las donaciones.","いいえ。Mollyは今後も無料で、機能が寄付に左右されることはありません。","不需要。Molly 将继续免费，功能不会取决于捐助。","No. Molly continuerà a essere gratuita e le sue funzioni non dipenderanno dalle donazioni."],"¿Qué pasa después de tocar el botón?":["What happens after I press the button?","¿Qué pasa después de tocar el botón?","ボタンを押すとどうなりますか？","点击按钮后会发生什么？","Cosa succede dopo aver premuto il pulsante?"],"Se abrirá PayPal en otra pestaña con el importe seleccionado. Revisá la moneda, el destinatario y el total antes de confirmar.":["PayPal will open in another tab with the selected amount. Check the currency, recipient and total before confirming.","Se abrirá PayPal en otra pestaña con el importe seleccionado. Revisá la moneda, el destinatario y el total antes de confirmar.","選択した金額でPayPalが別タブに開きます。確定前に通貨、受取人、合計金額を確認してください。","PayPal 将在新标签页中打开并显示所选金额。确认前请检查货币、收款人和总额。","PayPal si aprirà in un'altra scheda con l'importo selezionato. Controlla valuta, destinatario e totale prima di confermare."],"¿Puedo donar cualquier importe?":["Can I donate any amount?","¿Puedo donar cualquier importe?","任意の金額を寄付できますか？","我可以捐助任意金额吗？","Posso donare qualsiasi importo?"],"Podés elegir uno de los importes sugeridos o escribir otro. PayPal puede aplicar límites o restricciones según la cuenta, la moneda y el país.":["You can choose one of the suggested amounts or enter another. PayPal may apply limits or restrictions based on the account, currency and country.","Podés elegir uno de los importes sugeridos o escribir otro. PayPal puede aplicar límites o restricciones según la cuenta, la moneda y el país.","候補の金額を選ぶか、別の金額を入力できます。PayPalはアカウント、通貨、国に応じて制限を適用する場合があります。","你可以选择建议金额或输入其他金额。PayPal 可能根据账户、货币和国家/地区施加限制。","Puoi scegliere uno degli importi suggeriti o inserirne un altro. PayPal può applicare limiti o restrizioni in base ad account, valuta e Paese."],"¿Mi perfil aparecerá en el mural?":["Will my profile appear on the wall?","¿Mi perfil aparecerá en el mural?","自分のプロフィールはウォールに表示されますか？","我的个人资料会出现在支持者墙上吗？","Il mio profilo apparirà nella bacheca?"],"No automáticamente. Solo se publicará si nos das autorización explícita mediante el procedimiento de participación que habilitemos.":["Not automatically. It will only be published if you give explicit permission through the participation process we provide.","No automáticamente. Solo se publicará si nos das autorización explícita mediante el procedimiento de participación que habilitemos.","自動的には掲載されません。用意された参加手続きで明示的に許可した場合のみ掲載されます。","不会自动展示。只有通过我们启用的参与流程明确授权后才会发布。","Non automaticamente. Verrà pubblicato solo se concedi un'autorizzazione esplicita tramite la procedura di partecipazione che renderemo disponibile."],"¿Quién procesa el pago?":["Who processes the payment?","¿Quién procesa el pago?","支払いは誰が処理しますか？","由谁处理付款？","Chi gestisce il pagamento?"],"El pago se procesa en PayPal y está sujeto a sus condiciones, disponibilidad y políticas. Molly no recibe ni almacena los datos de tu medio de pago.":["Payment is processed by PayPal and is subject to its terms, availability and policies. Molly does not receive or store your payment details.","El pago se procesa en PayPal y está sujeto a sus condiciones, disponibilidad y políticas. Molly no recibe ni almacena los datos de tu medio de pago.","支払いはPayPalが処理し、その利用規約、提供状況、ポリシーに従います。Mollyは支払い情報を受け取ったり保存したりしません。","付款由 PayPal 处理，并受其条款、可用性和政策约束。Molly 不会接收或存储你的付款信息。","Il pagamento è gestito da PayPal ed è soggetto a termini, disponibilità e politiche del servizio. Molly non riceve né memorizza i dati del tuo metodo di pagamento."],"Página principal ↗":["Home page ↗","Página principal ↗","ホームページ ↗","主页 ↗","Pagina iniziale ↗"],"Cargando cuestionario…":["Loading questionnaire…","Cargando cuestionario…","アンケートを読み込み中…","正在加载问卷…","Caricamento questionario…"],"FORMULARIO DE LA COMUNIDAD":["COMMUNITY FORM","FORMULARIO DE LA COMUNIDAD","コミュニティフォーム","社区表单","MODULO DELLA COMMUNITY"],"Tu nombre (opcional)":["Your name (optional)","Tu nombre (opcional)","お名前（任意）","你的姓名（可选）","Il tuo nome (facoltativo)"],"No completar":["Do not fill in","No completar","入力しないでください","请勿填写","Non compilare"],"Enviar respuestas":["Submit answers","Enviar respuestas","回答を送信","提交回答","Invia risposte"],"Tus respuestas se envían al equipo del servidor para su revisión. No compartas información sensible.":["Your answers are sent to the server team for review. Do not share sensitive information.","Tus respuestas se envían al equipo del servidor para su revisión. No compartas información sensible.","回答はサーバーチームに送信され、確認されます。機密情報を共有しないでください。","你的回答将发送给服务器团队审核。请勿分享敏感信息。","Le tue risposte vengono inviate al team del server per la revisione. Non condividere informazioni sensibili."],"MOLLY · FORMULARIOS":["MOLLY · FORMS","MOLLY · FORMULARIOS","MOLLY · フォーム","MOLLY · 表单","MOLLY · MODULI"],"¡Respuesta enviada!":["Response submitted!","¡Respuesta enviada!","回答を送信しました！","回答已提交！","Risposta inviata!"],"Gracias por completar el cuestionario. El equipo del servidor podrá revisar tu respuesta.":["Thank you for completing the questionnaire. The server team will be able to review your response.","Gracias por completar el cuestionario. El equipo del servidor podrá revisar tu respuesta.","アンケートへの回答ありがとうございます。サーバーチームが回答を確認できます。","感谢你填写问卷。服务器团队将能够查看你的回答。","Grazie per aver completato il questionario. Il team del server potrà esaminare la tua risposta."],"MOLLY · SEGURIDAD":["MOLLY · SECURITY","MOLLY · SEGURIDAD","MOLLY · セキュリティ","MOLLY · 安全","MOLLY · SICUREZZA"],"Verificación del servidor":["Server verification","Verificación del servidor","サーバー認証","服务器验证","Verifica del server"],"Iniciá sesión con Discord para confirmar tu cuenta y completar la verificación de este servidor.":["Sign in with Discord to confirm your account and complete verification for this server.","Iniciá sesión con Discord para confirmar tu cuenta y completar la verificación de este servidor.","Discordにログインしてアカウントを確認し、このサーバーの認証を完了してください。","使用 Discord 登录以确认账户并完成此服务器的验证。","Accedi con Discord per confermare il tuo account e completare la verifica di questo server."],"Preparando verificación…":["Preparing verification…","Preparando verificación…","認証を準備中…","正在准备验证…","Preparazione della verifica…"],"Comprobar secuencia":["Check sequence","Comprobar secuencia","順番を確認","检查顺序","Verifica la sequenza"]});


  Object.assign(entries, {"Molly Bots":["Molly Bots","Molly Bots","Molly Bots","Molly Bots","Molly Bots"],"🍯 Honeypot":["🍯 Honeypot","🍯 Honeypot","🍯 ハニーポット","🍯 蜜罐","🍯 Honeypot"],"🧩 Constructor de embeds":["🧩 Embed builder","🧩 Constructor de embeds","🧩 埋め込み作成ツール","🧩 嵌入消息创建器","🧩 Creatore di embed"],"📝 Creador de formularios":["📝 Form builder","📝 Creador de formularios","📝 フォーム作成","📝 表单创建器","📝 Creatore di moduli"],"Bienvenidas":["Welcome messages","Bienvenidas","ウェルカムメッセージ","欢迎消息","Messaggi di benvenuto"],"✨ Autorreacciones":["✨ Auto-reactions","✨ Autorreacciones","✨ 自動リアクション","✨ 自动回应","✨ Reazioni automatiche"],"Canal de registros (ID)":["Log channel (ID)","Canal de registros (ID)","ログチャンネル（ID）","日志频道（ID）","Canale dei registri (ID)"],"Unirse":["Join","Unirse","参加","加入","Unisciti"],". Los administradores pueden registrar su servidor, publicar una invitación y destacarlo con un bump.":[". Administrators can list their server, publish an invite and feature it with a bump.",". Los administradores pueden registrar su servidor, publicar una invitación y destacarlo con un bump.",". 管理者はサーバーを登録し、招待リンクを掲載してbumpで目立たせることができます。",". 管理员可以登记服务器、发布邀请链接并通过 bump 提升展示。",". Gli amministratori possono registrare il server, pubblicare un invito e metterlo in evidenza con un bump."],"🤖 Explorar Molly Bots":["🤖 Explore Molly Bots","🤖 Explorar Molly Bots","🤖 Molly Botsを探す","🤖 探索 Molly Bots","🤖 Esplora Molly Bots"],"Todos los idiomas":["All languages","Todos los idiomas","すべての言語","所有语言","Tutte le lingue"],"Español":["Spanish","Español","スペイン語","西班牙语","Spagnolo"],"Inglés":["English","Inglés","英語","英语","Inglese"],"Francés":["French","Francés","フランス語","法语","Francese"],"Bumpeados recientemente":["Recently bumped","Bumpeados recientemente","最近bumpされた順","最近 bump","Bump recenti"],"Cargando comunidades…":["Loading communities…","Cargando comunidades…","コミュニティを読み込み中…","正在加载社区…","Caricamento community…"],"Aviso de cookies":["Cookie notice","Aviso de cookies","Cookieのお知らせ","Cookie 提示","Avviso sui cookie"],"Neón RGB":["Neon RGB","Neón RGB","ネオンRGB","霓虹 RGB","Neon RGB"],"Imagen":["Image","Imagen","画像","图片","Immagine"],"♡ Molly · Un proyecto comunitario, gratuito y voluntario.":["♡ Molly · A free, voluntary community project.","♡ Molly · Un proyecto comunitario, gratuito y voluntario.","♡ Molly · 無料で参加できる、任意のコミュニティプロジェクト。","♡ Molly · 一个免费、自愿参与的社区项目。","♡ Molly · Un progetto comunitario gratuito e volontario."]});


  Object.assign(entries, {"ÚLTIMA ACTUALIZACIÓN · 5 DE DICIEMBRE DE 2026":["LAST UPDATED · 5 DECEMBER 2026","ÚLTIMA ACTUALIZACIÓN · 5 DE DICIEMBRE DE 2026","最終更新 · 2026年12月5日","最后更新 · 2026年12月5日","ULTIMO AGGIORNAMENTO · 5 DICEMBRE 2026"],"En breve:":["In brief:","En breve:","要約：","简要说明：","In breve:"],"Molly procesa la información necesaria para ofrecer las funciones que elegís utilizar. No solicita tu contraseña de Discord ni vende tus datos personales. Las donaciones se procesan en PayPal y no son necesarias para usar el Servicio.":["Molly processes the information needed to provide the features you choose to use. It does not ask for your Discord password or sell your personal data. Donations are processed by PayPal and are not required to use the Service.","Molly procesa la información necesaria para ofrecer las funciones que elegís utilizar. No solicita tu contraseña de Discord ni vende tus datos personales. Las donaciones se procesan en PayPal y no son necesarias para usar el Servicio.","Mollyは、選択した機能を提供するために必要な情報を処理します。Discordのパスワードを求めたり、個人データを販売したりすることはありません。寄付はPayPalで処理され、サービスの利用に必要ありません。","Molly 会处理提供你选择使用的功能所需的信息。Molly 不会索取你的 Discord 密码，也不会出售你的个人数据。捐助由 PayPal 处理，并非使用本服务的必要条件。","Molly tratta le informazioni necessarie per fornire le funzioni che scegli di utilizzare. Non richiede la password Discord né vende i tuoi dati personali. Le donazioni vengono gestite da PayPal e non sono necessarie per usare il Servizio."],"2. Datos que se procesan":["2. Data processed","2. Datos que se procesan","2. 处理的数据","2. 处理的数据","2. Dati trattati"],"3. Finalidades":["3. Purposes","3. Finalidades","3. 使用目的","3. 使用目的","3. Finalità"],"4. Discord y terceros":["4. Discord and third parties","4. Discord y terceros","4. Discord及第三方","4. Discord 和第三方","4. Discord e terze parti"],"5. Cookies y almacenamiento local":["5. Cookies and local storage","5. Cookies y almacenamiento local","5. Cookieとローカルストレージ","5. Cookie 与本地存储","5. Cookie e archiviazione locale"],"6. Conservación y seguridad":["6. Retention and security","6. Conservación y seguridad","6. 保存期間とセキュリティ","6. 保存期限与安全","6. Conservazione e sicurezza"],"7. Tus opciones y solicitudes":["7. Your choices and requests","7. Tus opciones y solicitudes","7. 選択肢とリクエスト","7. 你的选择与请求","7. Le tue opzioni e richieste"],"8. Edad y comunidades":["8. Age and communities","8. Edad y comunidades","8. 年齢とコミュニティ","8. 年龄与社区","8. Età e community"],"9. Cambios y contacto":["9. Changes and contact","9. Cambios y contacto","9. 変更とお問い合わせ","9. 更改与联系","9. Modifiche e contatti"],"Molly es un proyecto independiente que ofrece un bot de Discord y herramientas web relacionadas. El repositorio público del proyecto está disponible en":["Molly is an independent project providing a Discord bot and related web tools. The project's public repository is available on","Molly es un proyecto independiente que ofrece un bot de Discord y herramientas web relacionadas. El repositorio público del proyecto está disponible en","MollyはDiscordボットと関連ウェブツールを提供する独立プロジェクトです。プロジェクトの公開リポジトリは次の場所にあります：","Molly 是一个独立项目，提供 Discord 机器人及相关网页工具。项目的公开代码仓库位于","Molly è un progetto indipendente che offre un bot Discord e strumenti web correlati. Il repository pubblico del progetto è disponibile su"],"GitHub":["GitHub","GitHub","GitHub","GitHub","GitHub"],". Esta política se aplica a los componentes operados por el proyecto; Discord y otros proveedores mantienen sus propias políticas.":[". This policy applies to components operated by the project; Discord and other providers maintain their own policies.",". Esta política se aplica a los componentes operados por el proyecto; Discord y otros proveedores mantienen sus propias políticas.",". 本ポリシーはプロジェクトが運営するコンポーネントに適用されます。Discordおよびその他のプロバイダーには、それぞれ独自のポリシーがあります。",". 本政策适用于由项目运营的组件；Discord 和其他服务提供商各自遵循其政策。",". Questa informativa si applica ai componenti gestiti dal progetto; Discord e gli altri fornitori mantengono le proprie policy."],"2. Datos que se pueden procesar":["2. Data that may be processed","2. Datos que se pueden procesar","2. 処理される可能性のあるデータ","2. 可能处理的数据","2. Dati che possono essere trattati"],"Datos de cuenta de Discord:":["Discord account data:","Datos de cuenta de Discord:","Discordアカウントデータ：","Discord 账户数据：","Dati dell'account Discord:"],"identificador de usuario, nombre, avatar y datos básicos que Discord devuelve durante la autenticación. Molly no recibe ni solicita tu contraseña.":["user ID, name, avatar and basic details returned by Discord during authentication. Molly does not receive or ask for your password.","identificador de usuario, nombre, avatar y datos básicos que Discord devuelve durante la autenticación. Molly no recibe ni solicita tu contraseña.","ユーザーID、名前、アバター、および認証時にDiscordから返される基本情報。Mollyがパスワードを受け取ったり要求したりすることはありません。","用户 ID、名称、头像以及 Discord 在身份验证期间返回的基本信息。Molly 不会接收或索取你的密码。","ID utente, nome, avatar e dati di base restituiti da Discord durante l'autenticazione. Molly non riceve né richiede la tua password."],"Datos de servidores:":["Server data:","Datos de servidores:","サーバーデータ：","服务器数据：","Dati dei server:"],"identificadores y nombres de servidores, canales y roles; permisos disponibles; y ajustes que los administradores configuren para que el bot funcione.":["server, channel and role IDs and names; available permissions; and settings configured by administrators for the bot to work.","identificadores y nombres de servidores, canales y roles; permisos disponibles; y ajustes que los administradores configuren para que el bot funcione.","サーバー、チャンネル、ロールのIDと名前、利用可能な権限、およびボットの動作に必要な管理者設定。","服务器、频道和身份组的 ID 与名称；可用权限；以及管理员为机器人配置的设置。","ID e nomi di server, canali e ruoli; permessi disponibili; e impostazioni configurate dagli amministratori per il funzionamento del bot."],"Contenido que enviás o configurás:":["Content you submit or configure:","Contenido que enviás o configurás:","送信または設定するコンテンツ：","你提交或配置的内容：","Contenuti che invii o configuri:"],"respuestas a formularios, postulaciones, tickets, mensajes de configuración, embeds, biografías, publicaciones, fanarts y otros datos que decidas compartir mediante funciones habilitadas.":["form responses, applications, tickets, configuration messages, embeds, biographies, posts, fan art and other data you choose to share through enabled features.","respuestas a formularios, postulaciones, tickets, mensajes de configuración, embeds, biografías, publicaciones, fanarts y otros datos que decidas compartir mediante funciones habilitadas.","フォームへの回答、申請、チケット、設定メッセージ、埋め込み、プロフィール、投稿、ファンアート、および有効な機能を通じて共有することを選択したその他のデータ。","表单回复、申请、工单、配置消息、嵌入消息、简介、帖子、同人作品，以及你选择通过已启用功能分享的其他数据。","risposte ai moduli, candidature, ticket, messaggi di configurazione, embed, biografie, post, fan art e altri dati che scegli di condividere tramite le funzioni abilitate."],"Datos de actividad:":["Activity data:","Datos de actividad:","アクティビティデータ：","活动数据：","Dati di attività:"],"contadores y eventos necesarios para niveles, logros, invitaciones, economía, estadísticas, moderación y herramientas de comunidad. La información concreta depende de las funciones activas y de la configuración del servidor.":["counters and events needed for levels, achievements, invites, economy, statistics, moderation and community tools. The specific information depends on enabled features and server settings.","contadores y eventos necesarios para niveles, logros, invitaciones, economía, estadísticas, moderación y herramientas de comunidad. La información concreta depende de las funciones activas y de la configuración del servidor.","レベル、実績、招待、経済、統計、モデレーション、コミュニティツールに必要なカウンターとイベント。具体的な情報は有効な機能とサーバー設定によって異なります。","用于等级、成就、邀请、经济、统计、管理和社区工具的计数器与事件。具体信息取决于启用的功能和服务器设置。","contatori ed eventi necessari per livelli, obiettivi, inviti, economia, statistiche, moderazione e strumenti community. Le informazioni specifiche dipendono dalle funzioni attive e dalle impostazioni del server."],"Datos técnicos:":["Technical data:","Datos técnicos:","技術データ：","技术数据：","Dati tecnici:"],"información básica de solicitud, fecha y hora, estado de sesión y registros de errores o seguridad necesarios para mantener el servicio y diagnosticar fallos.":["basic request information, date and time, session status, and error or security logs needed to maintain the service and diagnose issues.","información básica de solicitud, fecha y hora, estado de sesión y registros de errores o seguridad necesarios para mantener el servicio y diagnosticar fallos.","基本的なリクエスト情報、日時、セッション状態、およびサービス維持や問題診断に必要なエラー・セキュリティログ。","基本请求信息、日期和时间、会话状态，以及维护服务和诊断故障所需的错误或安全日志。","informazioni di base sulle richieste, data e ora, stato della sessione e registri di errori o sicurezza necessari a mantenere il servizio e diagnosticare i problemi."],"Preferencias del navegador:":["Browser preferences:","Preferencias del navegador:","ブラウザー設定：","浏览器偏好：","Preferenze del browser:"],"ajustes de apariencia, sonido, idioma y estado de avisos que el sitio puede guardar en el almacenamiento local del dispositivo.":["appearance, sound and language settings, and notice status that the website may store in the device's local storage.","ajustes de apariencia, sonido, idioma y estado de avisos que el sitio puede guardar en el almacenamiento local del dispositivo.","ウェブサイトがデバイスのローカルストレージに保存する場合がある、外観、サウンド、言語の設定および通知状態。","网站可能保存在设备本地存储中的外观、声音、语言设置及提示状态。","impostazioni di aspetto, suono, lingua e stato degli avvisi che il sito può salvare nella memoria locale del dispositivo."],"Iniciar y proteger sesiones, validar el acceso al dashboard y comprobar permisos de administración.":["Start and protect sessions, validate dashboard access and check administrative permissions.","Iniciar y proteger sesiones, validar el acceso al dashboard y comprobar permisos de administración.","セッションの開始と保護、ダッシュボードへのアクセス検証、管理権限の確認。","启动和保护会话、验证控制面板访问权限并检查管理权限。","Avviare e proteggere le sessioni, convalidare l'accesso alla dashboard e verificare i permessi amministrativi."],"Guardar las preferencias y configuraciones solicitadas por los administradores.":["Save preferences and settings requested by administrators.","Guardar las preferencias y configuraciones solicitadas por los administradores.","管理者が指定した設定と環境設定を保存します。","保存管理员要求的偏好和配置。","Salvare le preferenze e le configurazioni richieste dagli amministratori."],"Ejecutar comandos, formularios, tickets, perfiles, niveles, economía, invitaciones, moderación y automatizaciones activadas.":["Run commands, forms, tickets, profiles, levels, economy, invites, moderation and enabled automations.","Ejecutar comandos, formularios, tickets, perfiles, niveles, economía, invitaciones, moderación y automatizaciones activadas.","コマンド、フォーム、チケット、プロフィール、レベル、経済、招待、モデレーション、有効化された自動化を実行します。","运行命令、表单、工单、个人资料、等级、经济、邀请、管理和已启用的自动化功能。","Eseguire comandi, moduli, ticket, profili, livelli, economia, inviti, moderazione e automazioni attivate."],"Mostrar perfiles, publicaciones o servidores que hayas decidido hacer públicos o que un administrador haya configurado para mostrarse.":["Display profiles, posts or servers that you have chosen to make public or that an administrator has configured for display.","Mostrar perfiles, publicaciones o servidores que hayas decidido hacer públicos o que un administrador haya configurado para mostrarse.","公開することを選択したプロフィール、投稿、サーバー、または管理者が表示するよう設定した情報を表示します。","展示你选择公开的个人资料、帖子或服务器，或管理员配置为公开展示的内容。","Mostrare profili, post o server che hai scelto di rendere pubblici o che un amministratore ha configurato per la visualizzazione."],"Detectar errores, prevenir abuso, proteger la disponibilidad y mantener la integridad del Servicio.":["Detect errors, prevent abuse, protect availability and maintain the integrity of the Service.","Detectar errores, prevenir abuso, proteger la disponibilidad y mantener la integridad del Servicio.","エラーの検出、不正利用の防止、可用性の保護、サービスの完全性の維持。","检测错误、防止滥用、保障可用性并维护服务完整性。","Rilevare errori, prevenire abusi, proteggere la disponibilità e mantenere l'integrità del Servizio."],"Enviar notificaciones cuando una función lo requiera o cuando te hayas suscrito voluntariamente a ellas.":["Send notifications when a feature requires them or when you have voluntarily subscribed to them.","Enviar notificaciones cuando una función lo requiera o cuando te hayas suscrito voluntariamente a ellas.","機能上必要な場合、または利用者が任意で登録した場合に通知を送信します。","在功能需要或你自愿订阅时发送通知。","Inviare notifiche quando una funzione lo richiede o quando ti sei iscritto volontariamente."],"La información no se utiliza para vender perfiles publicitarios propios ni para elaborar un expediente comercial de cada miembro.":["The information is not used to sell advertising profiles or build a commercial dossier for each member.","La información no se utiliza para vender perfiles publicitarios propios ni para elaborar un expediente comercial de cada miembro.","この情報を独自の広告プロフィールの販売や、各メンバーの商用記録の作成に使用することはありません。","这些信息不会用于出售广告画像，也不会为每位成员建立商业档案。","Le informazioni non vengono utilizzate per vendere profili pubblicitari né per creare un dossier commerciale di ogni membro."],"Las donaciones se procesan directamente en PayPal. Molly no recibe ni almacena los datos completos de tarjetas o cuentas bancarias introducidos allí.":["Donations are processed directly by PayPal. Molly does not receive or store full card or bank account details entered there.","Las donaciones se procesan directamente en PayPal. Molly no recibe ni almacena los datos completos de tarjetas o cuentas bancarias introducidos allí.","寄付はPayPalで直接処理されます。MollyはPayPalに入力されたカード番号や銀行口座情報の全体を受け取ったり保存したりしません。","捐助由 PayPal 直接处理。Molly 不会接收或存储在 PayPal 中输入的完整银行卡或银行账户信息。","Le donazioni vengono elaborate direttamente da PayPal. Molly non riceve né memorizza i dati completi delle carte o dei conti bancari inseriti lì."],"Estos proveedores actúan bajo sus propios términos y políticas. Revisá sus documentos antes de iniciar sesión, reproducir contenido o realizar pagos.":["These providers operate under their own terms and policies. Review their documents before signing in, playing content or making payments.","Estos proveedores actúan bajo sus propios términos y políticas. Revisá sus documentos antes de iniciar sesión, reproducir contenido o realizar pagos.","これらのプロバイダーは独自の規約とポリシーに基づいて運営されています。ログイン、コンテンツ再生、支払いの前に各文書を確認してください。","这些提供商依据各自的条款和政策运营。登录、播放内容或付款前，请先查看其相关文件。","Questi fornitori operano secondo i propri termini e politiche. Consulta i loro documenti prima di accedere, riprodurre contenuti o effettuare pagamenti."],"El sitio utiliza una cantidad limitada de tecnologías del navegador para que las funciones puedan operar:":["The website uses a limited number of browser technologies to make its features work:","El sitio utiliza una cantidad limitada de tecnologías del navegador para que las funciones puedan operar:","本サイトでは、機能を動作させるために限られたブラウザー技術を使用します：","网站使用少量浏览器技术来支持其功能运行：","Il sito utilizza un numero limitato di tecnologie del browser per consentire il funzionamento delle funzioni:"],"Cookie":["Cookie","Cookie","Cookie","Cookie","Cookie"],"cookie técnica HttpOnly utilizada para mantener la sesión iniciada. Su duración máxima configurada es de siete días; puede caducar antes o eliminarse al cerrar sesión.":["an HttpOnly technical cookie used to keep you signed in. Its configured maximum lifetime is seven days; it may expire earlier or be removed when you sign out.","cookie técnica HttpOnly utilizada para mantener la sesión iniciada. Su duración máxima configurada es de siete días; puede caducar antes o eliminarse al cerrar sesión.","ログイン状態を維持するためのHttpOnly技術Cookieです。設定された最長有効期間は7日間ですが、それ以前に期限切れとなる場合や、ログアウト時に削除される場合があります。","用于维持登录状态的 HttpOnly 技术 Cookie。配置的最长有效期为七天；也可能提前过期或在退出登录时被删除。","cookie tecnica HttpOnly utilizzato per mantenere la sessione. La durata massima configurata è di sette giorni; può scadere prima o essere eliminato al logout."],"cookie temporal de seguridad utilizada durante el inicio de sesión con Discord. Su duración configurada es de diez minutos.":["a temporary security cookie used during Discord sign-in. Its configured lifetime is ten minutes.","cookie temporal de seguridad utilizada durante el inicio de sesión con Discord. Su duración configurada es de diez minutos.","Discordログイン中に使用する一時的なセキュリティCookieです。設定された有効期間は10分です。","在 Discord 登录期间使用的临时安全 Cookie。配置的有效期为十分钟。","cookie temporaneo di sicurezza utilizzato durante l'accesso con Discord. La durata configurata è di dieci minuti."],"Almacenamiento local:":["Local storage:","Almacenamiento local:","ローカルストレージ：","本地存储：","Archiviazione locale:"],"puede guardar preferencias de sonido, música, apariencia, idioma y si ya se mostró un aviso de novedades o cookies. No es una cookie HTTP y podés borrarlo desde los ajustes del navegador.":["may store sound, music, appearance and language preferences, and whether a news or cookie notice has already been shown. It is not an HTTP cookie and you can clear it in your browser settings.","puede guardar preferencias de sonido, música, apariencia, idioma y si ya se mostró un aviso de novedades o cookies. No es una cookie HTTP y podés borrarlo desde los ajustes del navegador.","サウンド、音楽、外観、言語の設定、およびお知らせやCookie通知の表示済み状態を保存する場合があります。HTTP Cookieではなく、ブラウザー設定から削除できます。","可能保存声音、音乐、外观和语言偏好，以及是否已显示公告或 Cookie 提示。它不是 HTTP Cookie，可在浏览器设置中清除。","può salvare preferenze di suono, musica, aspetto e lingua, nonché lo stato di visualizzazione degli avvisi di novità o cookie. Non è un cookie HTTP e puoi cancellarlo dalle impostazioni del browser."],"Cuando se desinstala Molly, las copias persistentes o registros históricos podrían no eliminarse automáticamente. Para solicitar revisión o eliminación de datos controlados por el proyecto, consultá la sección siguiente.":["When Molly is uninstalled, persistent copies or historical logs may not be deleted automatically. To request a review or deletion of data controlled by the project, see the following section.","Cuando se desinstala Molly, las copias persistentes o registros históricos podrían no eliminarse automáticamente. Para solicitar revisión o eliminación de datos controlados por el proyecto, consultá la sección siguiente.","Mollyをアンインストールしても、永続的なコピーや過去のログが自動的に削除されるとは限りません。プロジェクトが管理するデータの確認または削除を依頼するには、次のセクションをご覧ください。","卸载 Molly 时，持久副本或历史记录可能不会自动删除。如需请求审核或删除由项目控制的数据，请参阅下一节。","Quando Molly viene disinstallato, le copie persistenti o i registri storici potrebbero non essere eliminati automaticamente. Per richiedere la revisione o la cancellazione dei dati controllati dal progetto, consulta la sezione seguente."],"Para consultas o solicitudes, utilizá los canales de soporte enlazados desde el sitio o la comunidad oficial. También podés revisar el":["For enquiries or requests, use the support channels linked from the website or the official community. You can also review the","Para consultas o solicitudes, utilizá los canales de soporte enlazados desde el sitio o la comunidad oficial. También podés revisar el","お問い合わせやご依頼には、サイトまたは公式コミュニティからリンクされているサポート窓口をご利用ください。また、次のプロジェクトリポジトリもご確認いただけます：","如有疑问或请求，请使用网站或官方社区链接的支持渠道。你也可以查看","Per domande o richieste, utilizza i canali di supporto collegati dal sito o dalla community ufficiale. Puoi anche consultare il"],"repositorio del proyecto":["project repository","repositorio del proyecto","プロジェクトリポジトリ","项目代码仓库","repository del progetto"],". Evitá publicar información personal en incidencias públicas.":[". Avoid posting personal information in public issues.",". Evitá publicar información personal en incidencias públicas.",". 公開の課題報告に個人情報を投稿しないでください。",". 请勿在公开问题中发布个人信息。",". Evita di pubblicare informazioni personali nelle segnalazioni pubbliche."],"Esta política describe el funcionamiento previsto del Servicio y no constituye asesoramiento jurídico. Puede requerir adaptación a la entidad responsable, jurisdicción y proveedores concretos antes de un uso comercial.":["This policy describes the Service as intended to operate and does not constitute legal advice. It may need to be adapted to the responsible entity, jurisdiction and specific providers before commercial use.","Esta política describe el funcionamiento previsto del Servicio y no constituye asesoramiento jurídico. Puede requerir adaptación a la entidad responsable, jurisdicción y proveedores concretos antes de un uso comercial.","本ポリシーはサービスの想定される運用を説明するものであり、法的助言ではありません。商用利用の前に、責任主体、管轄、具体的なプロバイダーに合わせた調整が必要な場合があります。","本政策描述服务的预期运行方式，不构成法律建议。商业使用前，可能需要根据责任主体、司法管辖区和具体服务提供商进行调整。","Questa informativa descrive il funzionamento previsto del Servizio e non costituisce consulenza legale. Prima di un uso commerciale potrebbe essere necessario adattarla all'entità responsabile, alla giurisdizione e ai fornitori specifici."],"Gracias por confiar en Molly. Tu privacidad y la seguridad de las comunidades importan. ♡":["Thank you for trusting Molly. Your privacy and community safety matter. ♡","Gracias por confiar en Molly. Tu privacidad y la seguridad de las comunidades importan. ♡","Mollyを信頼していただきありがとうございます。皆さんのプライバシーとコミュニティの安全を大切にしています。♡","感谢你信任 Molly。你的隐私和社区安全对我们很重要。♡","Grazie per la fiducia in Molly. La tua privacy e la sicurezza delle community sono importanti. ♡"],"Leer términos de servicio":["Read the terms of service","Leer términos de servicio","利用規約を読む","阅读服务条款","Leggi i termini di servizio"],"♡ Molly · Política de privacidad y cookies · Actualizada el 5 de diciembre de 2026.":["♡ Molly · Privacy and cookie policy · Updated on 5 December 2026.","♡ Molly · Política de privacidad y cookies · Actualizada el 5 de diciembre de 2026.","♡ Molly · プライバシーとCookieポリシー · 2026年12月5日更新。","♡ Molly · 隐私与 Cookie 政策 · 更新于 2026 年 12 月 5 日。","♡ Molly · Informativa sulla privacy e cookie · Aggiornata il 5 dicembre 2026."],"En pocas palabras:":["In a nutshell:","En pocas palabras:","要点：","简而言之：","In poche parole:"],"1. El servicio":["1. The service","1. El servicio","1. サービス","1. 服务","1. Il servizio"],"2. Cuentas y permisos":["2. Accounts and permissions","2. Cuentas y permisos","2. アカウントと権限","2. 账户与权限","2. Account e permessi"],"3. Uso aceptable":["3. Acceptable use","3. Uso aceptable","3. 許容される利用","3. 可接受的使用方式","3. Uso accettabile"],"4. Contenido y comunidades":["4. Content and communities","4. Contenido y comunidades","4. コンテンツとコミュニティ","4. 内容与社区","4. Contenuti e community"],"5. Molly Servers":["5. Molly Servers","5. Molly Servers","5. Molly Servers","5. Molly Servers","5. Molly Servers"],"6. Donaciones":["6. Donations","6. Donaciones","6. 寄付","6. 捐助","6. Donazioni"],"7. Mural de donadores":["7. Supporters' wall","7. Mural de donadores","7. 支援者ウォール","7. 支持者墙","7. Bacheca dei sostenitori"],"8. Servicios externos":["8. External services","8. Servicios externos","8. 外部サービス","8. 外部服务","8. Servizi esterni"],"9. Privacidad y datos":["9. Privacy and data","9. Privacidad y datos","9. プライバシーとデータ","9. 隐私与数据","9. Privacy e dati"],"10. Disponibilidad":["10. Availability","10. Disponibilidad","10. 利用可能性","10. 可用性","10. Disponibilità"],"11. Responsabilidad":["11. Liability","11. Responsabilidad","11. 責任","11. 责任","11. Responsabilità"],"12. Cambios y contacto":["12. Changes and contact","12. Cambios y contacto","12. 変更とお問い合わせ","12. 更改与联系","12. Modifiche e contatti"],"Radio Molly y derechos de audio:":["Radio Molly and audio rights:","Radio Molly y derechos de audio:","Radio Mollyと音源の権利：","Radio Molly 与音频版权：","Radio Molly e diritti audio:"],"El inicio de sesión web se realiza mediante Discord. Molly no solicita tu contraseña de Discord.":["Web sign-in is provided through Discord. Molly does not ask for your Discord password.","El inicio de sesión web se realiza mediante Discord. Molly no solicita tu contraseña de Discord.","WebログインはDiscordを通じて行われます。MollyがDiscordのパスワードを求めることはありません。","网页登录通过 Discord 完成。Molly 不会索取你的 Discord 密码。","L'accesso al sito avviene tramite Discord. Molly non richiede la tua password Discord."],"El dashboard solo debe utilizarse para servidores en los que tengas permisos suficientes. Las acciones administrativas requieren autorización correspondiente.":["The dashboard should only be used for servers where you have sufficient permissions. Administrative actions require the appropriate authorisation.","El dashboard solo debe utilizarse para servidores en los que tengas permisos suficientes. Las acciones administrativas requieren autorización correspondiente.","ダッシュボードは、十分な権限を持つサーバーでのみ使用してください。管理操作には適切な認可が必要です。","仅应在你拥有足够权限的服务器中使用控制面板。管理操作需要相应授权。","La dashboard deve essere utilizzata solo per i server in cui disponi di permessi sufficienti. Le azioni amministrative richiedono l'autorizzazione appropriata."],"Sos responsable de proteger tu cuenta y de las acciones realizadas desde ella. Si sospechás un acceso no autorizado, protegé tu cuenta desde Discord y avisá al equipo del proyecto.":["You are responsible for protecting your account and for actions performed through it. If you suspect unauthorised access, secure your account through Discord and notify the project team.","Sos responsable de proteger tu cuenta y de las acciones realizadas desde ella. Si sospechás un acceso no autorizado, protegé tu cuenta desde Discord y avisá al equipo del proyecto.","アカウントの保護およびアカウントを通じて行われる操作は利用者の責任です。不正アクセスが疑われる場合は、Discordでアカウントを保護し、プロジェクトチームにお知らせください。","你有责任保护自己的账户并对通过该账户执行的操作负责。如果怀疑存在未经授权的访问，请通过 Discord 保护账户并通知项目团队。","Sei responsabile della protezione del tuo account e delle azioni eseguite tramite esso. Se sospetti un accesso non autorizzato, proteggi il tuo account tramite Discord e avvisa il team del progetto."],"La instalación del bot y la configuración de permisos deben ser autorizadas por alguien con facultades para administrar el servidor.":["The bot installation and permission settings must be authorised by someone with the authority to manage the server.","La instalación del bot y la configuración de permisos deben ser autorizadas por alguien con facultades para administrar el servidor.","ボットのインストールと権限設定は、サーバーを管理する権限を持つ人が承認する必要があります。","机器人安装和权限配置必须由有权管理服务器的人授权。","L'installazione del bot e la configurazione dei permessi devono essere autorizzate da una persona abilitata ad amministrare il server."],"El uso de Molly debe respetar las reglas de Discord y la legislación aplicable.":["Use of Molly must comply with Discord's rules and applicable law.","El uso de Molly debe respetar las reglas de Discord y la legislación aplicable.","Mollyの利用はDiscordのルールおよび適用される法律を遵守する必要があります。","使用 Molly 必须遵守 Discord 规则及适用法律。","L'uso di Molly deve rispettare le regole di Discord e la normativa applicabile."],"Podemos restringir o retirar contenido del sitio o del directorio cuando existan motivos razonables para considerar que incumple estas condiciones, vulnera derechos o pone en riesgo el Servicio o a otras personas.":["We may restrict or remove content from the website or directory where there are reasonable grounds to believe it breaches these terms, infringes rights or puts the Service or other people at risk.","Podemos restringir o retirar contenido del sitio o del directorio cuando existan motivos razonables para considerar que incumple estas condiciones, vulnera derechos o pone en riesgo el Servicio o a otras personas.","本規約への違反、権利侵害、またはサービスや他者への危険があると合理的に判断される場合、サイトやディレクトリのコンテンツを制限または削除することがあります。","如有合理理由认为内容违反本条款、侵犯权利或危及服务或他人，我们可能会限制或移除网站或目录中的内容。","Possiamo limitare o rimuovere contenuti dal sito o dalla directory quando sussistono motivi ragionevoli per ritenere che violino queste condizioni, ledano diritti o mettano a rischio il Servizio o altre persone."],"5. Molly Servers y sistema de bump":["5. Molly Servers and the bump system","5. Molly Servers y sistema de bump","5. Molly Serversとbumpシステム","5. Molly Servers 与 bump 系统","5. Molly Servers e sistema bump"],"6. Donaciones y aportes voluntarios":["6. Donations and voluntary contributions","6. Donaciones y aportes voluntarios","6. 寄付と任意の支援","6. 捐助与自愿贡献","6. Donazioni e contributi volontari"],"Las donaciones son aportes voluntarios destinados a ayudar con los costos de operación, alojamiento, infraestructura y desarrollo general de Molly.":["Donations are voluntary contributions intended to help cover Molly's operating, hosting, infrastructure and general development costs.","Las donaciones son aportes voluntarios destinados a ayudar con los costos de operación, alojamiento, infraestructura y desarrollo general de Molly.","寄付は、Mollyの運営、ホスティング、インフラ、全般的な開発費用を支援するための任意の拠出です。","捐助是自愿提供的款项，用于帮助支付 Molly 的运营、托管、基础设施和总体开发成本。","Le donazioni sono contributi volontari destinati ad aiutare a coprire i costi operativi, di hosting, infrastruttura e sviluppo generale di Molly."],"Donar no es un requisito para utilizar el bot, el dashboard, el directorio ni ninguna función disponible.":["Donating is not a requirement for using the bot, dashboard, directory or any available feature.","Donar no es un requisito para utilizar el bot, el dashboard, el directorio ni ninguna función disponible.","ボット、ダッシュボード、ディレクトリ、その他の機能を利用するために寄付は必要ありません。","使用机器人、控制面板、目录或任何可用功能都不需要捐助。","Donare non è un requisito per utilizzare il bot, la dashboard, la directory o qualsiasi funzione disponibile."],"Las donaciones no compran ni desbloquean roles, comandos, monedas, prioridad, acceso especial, moderación preferente ni ventajas de ningún tipo.":["Donations do not purchase or unlock roles, commands, coins, priority, special access, preferential moderation or any other benefits.","Las donaciones no compran ni desbloquean roles, comandos, monedas, prioridad, acceso especial, moderación preferente ni ventajas de ningún tipo.","寄付によってロール、コマンド、コイン、優先権、特別アクセス、優先的なモデレーションなどの特典を購入・解除することはできません。","捐助不会购买或解锁身份组、命令、货币、优先权、特殊访问权限、优先管理或任何其他优势。","Le donazioni non acquistano né sbloccano ruoli, comandi, monete, priorità, accessi speciali, moderazione preferenziale o vantaggi di alcun tipo."],"El pago se procesa en una plataforma externa (PayPal). Antes de confirmar, revisá el destinatario, importe, moneda y condiciones que muestre esa plataforma.":["Payment is processed on an external platform (PayPal). Before confirming, check the recipient, amount, currency and terms shown by that platform.","El pago se procesa en una plataforma externa (PayPal). Antes de confirmar, revisá el destinatario, importe, moneda y condiciones que muestre esa plataforma.","支払いは外部プラットフォーム（PayPal）で処理されます。確定前に、そのプラットフォームに表示される受取人、金額、通貨、条件を確認してください。","付款通过外部平台（PayPal）处理。确认前，请检查该平台显示的收款方、金额、货币和条款。","Il pagamento viene elaborato su una piattaforma esterna (PayPal). Prima di confermare, controlla destinatario, importo, valuta e condizioni mostrate dalla piattaforma."],"Molly no recibe ni almacena los datos completos de tarjetas o cuentas bancarias ingresados en la plataforma de pago.":["Molly does not receive or store full card or bank account details entered on the payment platform.","Molly no recibe ni almacena los datos completos de tarjetas o cuentas bancarias ingresados en la plataforma de pago.","Mollyは決済プラットフォームに入力されたカード情報や銀行口座情報の全体を受け取ったり保存したりしません。","Molly 不会接收或存储在支付平台中输入的完整银行卡或银行账户信息。","Molly non riceve né memorizza i dati completi delle carte o dei conti bancari inseriti nella piattaforma di pagamento."],"La disponibilidad de pagos, monedas, límites, comisiones, conversiones y transferencias depende de PayPal y de la cuenta receptora. Un enlace de donación no garantiza que todos los métodos o países estén habilitados.":["Payment availability, currencies, limits, fees, conversions and transfers depend on PayPal and the recipient account. A donation link does not guarantee that all methods or countries are supported.","La disponibilidad de pagos, monedas, límites, comisiones, conversiones y transferencias depende de PayPal y de la cuenta receptora. Un enlace de donación no garantiza que todos los métodos o países estén habilitados.","支払い方法、通貨、上限、手数料、両替、送金の利用可否はPayPalおよび受取アカウントによって異なります。寄付リンクがすべての方法や国で利用できることを保証するものではありません。","付款、货币、限额、手续费、兑换和转账的可用性取决于 PayPal 和收款账户。捐助链接并不保证所有方式或国家/地区均可使用。","La disponibilità di pagamenti, valute, limiti, commissioni, conversioni e trasferimenti dipende da PayPal e dall'account destinatario. Un link per le donazioni non garantisce che tutti i metodi o Paesi siano abilitati."],"Las consultas, cancelaciones, disputas o reembolsos de una operación se tramitan de acuerdo con las condiciones y procedimientos del proveedor de pago y la normativa aplicable. No prometemos resultados ni plazos que dependan de terceros.":["Enquiries, cancellations, disputes or refunds for a transaction are handled according to the payment provider's terms and procedures and applicable law. We do not promise outcomes or timescales that depend on third parties.","Las consultas, cancelaciones, disputas o reembolsos de una operación se tramitan de acuerdo con las condiciones y procedimientos del proveedor de pago y la normativa aplicable. No prometemos resultados ni plazos que dependan de terceros.","取引に関する問い合わせ、キャンセル、異議申し立て、返金は、決済プロバイダーの条件・手続きおよび適用法に従って処理されます。第三者に依存する結果や期間を保証するものではありません。","交易相关的咨询、取消、争议或退款将根据支付提供商的条款和程序以及适用法律处理。我们不承诺取决于第三方的结果或时间安排。","Le richieste, le cancellazioni, le contestazioni o i rimborsi di un'operazione vengono gestiti secondo le condizioni e le procedure del fornitore di pagamento e la normativa applicabile. Non promettiamo risultati o tempistiche che dipendono da terzi."],"El proyecto puede cambiar o pausar el enlace de donación. Si el enlace no funciona, no realices pagos por medios alternativos que no estén publicados oficialmente en el sitio.":["The project may change or pause the donation link. If the link does not work, do not make payments through alternative methods that are not officially published on the website.","El proyecto puede cambiar o pausar el enlace de donación. Si el enlace no funciona, no realices pagos por medios alternativos que no estén publicados oficialmente en el sitio.","プロジェクトは寄付リンクを変更または一時停止する場合があります。リンクが機能しない場合、サイトで公式に公開されていない別の方法で支払わないでください。","项目可能会更改或暂停捐助链接。如果链接无法使用，请勿通过网站未正式公布的其他方式付款。","Il progetto può modificare o sospendere il link per le donazioni. Se il link non funziona, non effettuare pagamenti tramite metodi alternativi non pubblicati ufficialmente sul sito."],"7. Mural de donadores y reconocimiento público":["7. Supporters' wall and public recognition","7. Mural de donadores y reconocimiento público","7. 支援者ウォールと公開の謝辞","7. 支持者墙与公开鸣谢","7. Bacheca dei sostenitori e riconoscimento pubblico"],"8. Servicios y enlaces de terceros":["8. Third-party services and links","8. Servicios y enlaces de terceros","8. 第三者サービスとリンク","8. 第三方服务与链接","8. Servizi e link di terze parti"],"Podemos limitar o suspender el acceso cuando sea razonablemente necesario para proteger el Servicio, a sus usuarios o a terceros, investigar abusos o cumplir obligaciones legales.":["We may limit or suspend access where reasonably necessary to protect the Service, its users or third parties, investigate abuse or meet legal obligations.","Podemos limitar o suspender el acceso cuando sea razonablemente necesario para proteger el Servicio, a sus usuarios o a terceros, investigar abusos o cumplir obligaciones legales.","サービス、その利用者、第三者を保護し、不正利用を調査し、法的義務を果たすために合理的に必要な場合、アクセスを制限または停止することがあります。","如为保护服务、用户或第三方，调查滥用行为或履行法律义务而有合理必要，我们可能会限制或暂停访问。","Possiamo limitare o sospendere l'accesso quando ragionevolmente necessario per proteggere il Servizio, i suoi utenti o terzi, indagare sugli abusi o adempiere agli obblighi di legge."],"Nada en estas condiciones pretende excluir derechos o responsabilidades que no puedan limitarse legalmente. Si una disposición no resulta aplicable, las demás seguirán vigentes en la medida permitida.":["Nothing in these terms is intended to exclude rights or liabilities that cannot legally be limited. If a provision is unenforceable, the remaining provisions will continue to apply to the extent permitted.","Nada en estas condiciones pretende excluir derechos o responsabilidades que no puedan limitarse legalmente. Si una disposición no resulta aplicable, las demás seguirán vigentes en la medida permitida.","本規約は、法律上制限できない権利や責任を除外することを意図したものではありません。ある条項が適用できない場合でも、許される範囲で他の条項は引き続き有効です。","本条款不旨在排除法律上不可限制的权利或责任。如果某项规定不适用，其余规定将在允许的范围内继续有效。","Nulla in queste condizioni intende escludere diritti o responsabilità che non possono essere limitati per legge. Se una disposizione non è applicabile, le altre continueranno a essere valide nella misura consentita."],"Si tenés preguntas, necesitás reportar un problema o querés solicitar que retiremos un perfil del mural, utilizá los canales de soporte publicados en el sitio o en la comunidad oficial de Molly.":["If you have questions, need to report an issue or wish to request removal of a profile from the wall, use the support channels published on the website or in Molly's official community.","Si tenés preguntas, necesitás reportar un problema o querés solicitar que retiremos un perfil del mural, utilizá los canales de soporte publicados en el sitio o en la comunidad oficial de Molly.","質問がある場合、問題を報告する場合、またはウォールからプロフィールを削除したい場合は、サイトまたはMolly公式コミュニティに掲載されているサポート窓口をご利用ください。","如有疑问、需要报告问题或希望申请从支持者墙移除个人资料，请使用网站或 Molly 官方社区公布的支持渠道。","Se hai domande, devi segnalare un problema o vuoi richiedere la rimozione di un profilo dalla bacheca, utilizza i canali di supporto pubblicati sul sito o nella community ufficiale di Molly."],"Estas condiciones se interpretarán conforme a la normativa aplicable. No sustituyen asesoramiento jurídico y pueden requerir revisión profesional antes de utilizar el Servicio con fines comerciales o de recibir aportes de forma habitual.":["These terms will be interpreted in accordance with applicable law. They do not replace legal advice and may require professional review before using the Service commercially or routinely receiving contributions.","Estas condiciones se interpretarán conforme a la normativa aplicable. No sustituyen asesoramiento jurídico y pueden requerir revisión profesional antes de utilizar el Servicio con fines comerciales o de recibir aportes de forma habitual.","本規約は適用法に従って解釈されます。法的助言に代わるものではなく、サービスを商用利用したり、継続的に寄付を受け取ったりする前に専門家による確認が必要な場合があります。","本条款将根据适用法律进行解释。其不替代法律建议，在商业使用本服务或定期接收捐助前，可能需要专业审查。","Queste condizioni saranno interpretate secondo la normativa applicabile. Non sostituiscono una consulenza legale e potrebbero richiedere una revisione professionale prima di utilizzare il Servizio a fini commerciali o di ricevere contributi abitualmente."],"Al continuar utilizando Molly, confirmás que leíste estas condiciones. Gracias por ayudar a mantener una comunidad respetuosa y un proyecto abierto para todos. ♡":["By continuing to use Molly, you confirm that you have read these terms. Thank you for helping keep the community respectful and the project open to everyone. ♡","Al continuar utilizando Molly, confirmás que leíste estas condiciones. Gracias por ayudar a mantener una comunidad respetuosa y un proyecto abierto para todos. ♡","Mollyを引き続き利用することで、本規約を読んだことを確認したものとします。誰もが参加できる、敬意あるコミュニティとオープンなプロジェクトの維持にご協力いただきありがとうございます。♡","继续使用 Molly 即表示你确认已阅读这些条款。感谢你帮助维护一个相互尊重、向所有人开放的社区项目。♡","Continuando a utilizzare Molly, confermi di aver letto queste condizioni. Grazie per contribuire a mantenere una community rispettosa e un progetto aperto a tutti. ♡"],"Ver donaciones":["View donations","Ver donaciones","寄付を見る","查看捐助","Visualizza donazioni"],"♡ Molly · Términos de servicio · Actualizado el 5 de diciembre de 2026.":["♡ Molly · Terms of service · Updated on 5 December 2026.","♡ Molly · Términos de servicio · Actualizado el 5 de diciembre de 2026.","♡ Molly · 利用規約 · 2026年12月5日更新。","♡ Molly · 服务条款 · 更新于 2026 年 12 月 5 日。","♡ Molly · Termini di servizio · Aggiornato il 5 dicembre 2026."]});


  Object.assign(entries, {"4. Discord y otros proveedores":["4. Discord and other providers","4. Discord y otros proveedores","4. Discordおよびその他のプロバイダー","4. Discord 和其他服务提供商","4. Discord e altri fornitori"],"molly_session":["molly_session","molly_session","molly_session","molly_session","molly_session"],"molly_oauth_state":["molly_oauth_state","molly_oauth_state","molly_oauth_state","molly_oauth_state","molly_oauth_state"],"12. Cambios, ley aplicable y contacto":["12. Changes, governing law and contact","12. Cambios, ley aplicable y contacto","12. 変更、準拠法、お問い合わせ","12. 更改、适用法律与联系","12. Modifiche, legge applicabile e contatti"],"🏆 Top de monedas":["🏆 Top coin balances","🏆 Top de monedas","🏆 コイン残高ランキング","🏆 金币余额榜","🏆 Classifica saldo monete"],"Los 20 usuarios con mayor saldo.":["The 20 users with the highest balance.","Los 20 usuarios con mayor saldo.","残高が最も多い上位20名です。","余额最高的 20 位用户。","I 20 utenti con il saldo più alto."]});


  Object.assign(entries, {"MOLLY":["MOLLY","MOLLY","MOLLY","MOLLY","MOLLY"],"· MANUAL OFICIAL":["· OFFICIAL GUIDE","· MANUAL OFICIAL","· 公式マニュアル","· 官方手册","· MANUALE UFFICIALE"],"Repositorio":["Repository","Repositorio","リポジトリ","代码仓库","Repository"],"Versión 0.43.8":["Version 0.43.8","Versión 0.43.8","バージョン 0.43.8","版本 0.43.8","Versione 0.43.8"],"Comandos Slash y prefijo":["Slash and prefix commands","Comandos Slash y prefijo","スラッシュコマンドとプレフィックスコマンド","斜杠命令与前缀命令","Comandi Slash e con prefisso"],"Dashboard paso a paso":["Dashboard walkthrough","Dashboard paso a paso","ダッシュボードの使い方","控制面板分步指南","Guida passo passo alla dashboard"],"Placeholders y ejemplos":["Placeholders and examples","Placeholders y ejemplos","プレースホルダーと例","占位符与示例","Placeholder ed esempi"],"Pruebas locales interactivas":["Interactive local tests","Pruebas locales interactivas","インタラクティブなローカルテスト","交互式本地测试","Test locali interattivi"],"Referencia técnica":["Technical reference","Referencia técnica","技術リファレンス","技术参考","Riferimento tecnico"],"0.43.8 · Localización multilingüe":["0.43.8 · Multilingual localisation","0.43.8 · Localización multilingüe","0.43.8 · 多言語対応","0.43.8 · 多语言本地化","0.43.8 · Localizzazione multilingue"],"0.43.2 · Seguridad e instalación unificada":["0.43.2 · Security and unified installation","0.43.2 · Seguridad e instalación unificada","0.43.2 · セキュリティと統合インストール","0.43.2 · 安全与统一安装","0.43.2 · Sicurezza e installazione unificata"],"0.42.0 · Perfiles, Social y Radio renovados":["0.42.0 · Refreshed profiles, Social and Radio","0.42.0 · Perfiles, Social y Radio renovados","0.42.0 · プロフィール、Social、Radioを刷新","0.42.0 · 个人资料、Social 和 Radio 更新","0.42.0 · Profili, Social e Radio rinnovati"],"0.41.9 · Perfiles multimedia y experiencia visual":["0.41.9 · Multimedia profiles and visual experience","0.41.9 · Perfiles multimedia y experiencia visual","0.41.9 · マルチメディアプロフィールとビジュアル体験","0.41.9 · 多媒体个人资料与视觉体验","0.41.9 · Profili multimediali ed esperienza visiva"],"0.41.8 · Estabilidad y almacenamiento":["0.41.8 · Stability and storage","0.41.8 · Estabilidad y almacenamiento","0.41.8 · 安定性とストレージ","0.41.8 · 稳定性与存储","0.41.8 · Stabilità e archiviazione"],"0.41.7 · Perfiles y comandos globales":["0.41.7 · Profiles and global commands","0.41.7 · Perfiles y comandos globales","0.41.7 · プロフィールとグローバルコマンド","0.41.7 · 个人资料与全局命令","0.41.7 · Profili e comandi globali"],"0.41.6 · Social reorganizado":["0.41.6 · Social reorganised","0.41.6 · Social reorganizado","0.41.6 · Socialを再編","0.41.6 · Social 重新组织","0.41.6 · Social riorganizzato"],"0.41.5 · Navegación reorganizada":["0.41.5 · Navigation reorganised","0.41.5 · Navegación reorganizada","0.41.5 · ナビゲーションを再編","0.41.5 · 导航重新组织","0.41.5 · Navigazione riorganizzata"],"1. Alcance y límites":["1. Scope and limitations","1. Alcance y límites","1. 範囲と制限","1. 范围与限制","1. Ambito e limiti"],"0.40.81 · CAPTCHA y roles por actividad":["0.40.81 · CAPTCHA and activity roles","0.40.81 · CAPTCHA y roles por actividad","0.40.81 · CAPTCHAとアクティビティロール","0.40.81 · CAPTCHA 与活跃度身份组","0.40.81 · CAPTCHA e ruoli per attività"],"0.40.80 · Seguridad reforzada":["0.40.80 · Enhanced security","0.40.80 · Seguridad reforzada","0.40.80 · セキュリティ強化","0.40.80 · 安全性增强","0.40.80 · Sicurezza rafforzata"],"0.40.79 · Comandos globales":["0.40.79 · Global commands","0.40.79 · Comandos globales","0.40.79 · グローバルコマンド","0.40.79 · 全局命令","0.40.79 · Comandi globali"],"0.40.78 · Molly: versión estable":["0.40.78 · Molly: stable release","0.40.78 · Molly: versión estable","0.40.78 · Molly：安定版","0.40.78 · Molly：稳定版本","0.40.78 · Molly: versione stabile"],"0.40.77 · Alineación de botones":["0.40.77 · Button alignment","0.40.77 · Alineación de botones","0.40.77 · ボタン配置","0.40.77 · 按钮对齐","0.40.77 · Allineamento pulsanti"],"0.40.76 · Ruleta de razas y efectos visuales":["0.40.76 · Race roulette and visual effects","0.40.76 · Ruleta de razas y efectos visuales","0.40.76 · 種族ルーレットと視覚効果","0.40.76 · 种族抽选与视觉效果","0.40.76 · Ruota delle razze ed effetti visivi"],"0.40.75 · Perfiles y documentación":["0.40.75 · Profiles and documentation","0.40.75 · Perfiles y documentación","0.40.75 · プロフィールとドキュメント","0.40.75 · 个人资料与文档","0.40.75 · Profili e documentazione"],"0.40.66 · Minería, empleos y tiro con arco":["0.40.66 · Mining, jobs and archery","0.40.66 · Minería, empleos y tiro con arco","0.40.66 · 採掘、仕事、アーチェリー","0.40.66 · 采矿、工作与射箭","0.40.66 · Estrazione, lavori e tiro con l'arco"],"2. Primeros pasos":["2. Getting started","2. Primeros pasos","2. はじめに","2. 入门","2. Primi passi"],"3. Cómo ejecutar comandos":["3. Running commands","3. Cómo ejecutar comandos","3. コマンドの実行方法","3. 如何执行命令","3. Eseguire i comandi"],"4. Catálogo de comandos":["4. Command catalogue","4. Catálogo de comandos","4. コマンド一覧","4. 命令目录","4. Catalogo dei comandi"],"5. Prefijo y alias":["5. Prefix and aliases","5. Prefijo y alias","5. プレフィックスとエイリアス","5. 前缀与别名","5. Prefisso e alias"],"6. Recorrido del dashboard":["6. Dashboard tour","6. Recorrido del dashboard","6. ダッシュボードの案内","6. 控制面板导览","6. Panoramica della dashboard"],"7. Comunidad y eventos":["7. Community and events","7. Comunidad y eventos","7. コミュニティとイベント","7. 社区与事件","7. Community ed eventi"],"8. Seguridad y AutoMod":["8. Security and AutoMod","8. Seguridad y AutoMod","8. セキュリティとAutoMod","8. 安全与 AutoMod","8. Sicurezza e AutoMod"],"9. Embeds y botones":["9. Embeds and buttons","9. Embeds y botones","9. 埋め込みとボタン","9. 嵌入消息与按钮","9. Embed e pulsanti"],"10. Formularios":["10. Forms","10. Formularios","10. フォーム","10. 表单","10. Moduli"],"11. Tickets":["11. Tickets","11. Tickets","11. チケット","11. 工单","11. Ticket"],"12. Economía":["12. Economy","12. Economía","12. 経済","12. 经济","12. Economia"],"13. XP y niveles":["13. XP and levels","13. XP y niveles","13. XPとレベル","13. XP 与等级","13. XP e livelli"],"14. Placeholders":["14. Placeholders","14. Placeholders","14. プレースホルダー","14. 占位符","14. Placeholder"],"15. Laboratorio interactivo":["15. Interactive lab","15. Laboratorio interactivo","15. インタラクティブラボ","15. 交互实验室","15. Laboratorio interattivo"],"16. Permisos e intents":["16. Permissions and intents","16. Permisos e intents","16. 権限とインテント","16. 权限与 intents","16. Permessi e intents"],"17. Diagnóstico":["17. Troubleshooting","17. Diagnóstico","17. トラブルシューティング","17. 故障排除","17. Diagnostica"],"18. Buenas prácticas":["18. Best practices","18. Buenas prácticas","18. ベストプラクティス","18. 最佳实践","18. Buone pratiche"],"19. Referencias y cambios":["19. References and changes","19. Referencias y cambios","19. 参考情報と変更履歴","19. 参考与变更","19. Riferimenti e modifiche"],"Idiomas disponibles: inglés británico, español latinoamericano, japonés, chino simplificado e italiano.":["Available languages: British English, Latin American Spanish, Japanese, Simplified Chinese and Italian.","Idiomas disponibles: inglés británico, español latinoamericano, japonés, chino simplificado e italiano.","対応言語：イギリス英語、ラテンアメリカスペイン語、日本語、簡体字中国語、イタリア語。","支持语言：英式英语、拉丁美洲西班牙语、日语、简体中文和意大利语。","Lingue disponibili: inglese britannico, spagnolo latinoamericano, giapponese, cinese semplificato e italiano."],"Los nombres de comandos Slash, subcomandos y opciones se mantienen en inglés británico, independientemente del idioma elegido para los paneles.":["Slash command names, subcommands and options remain in British English, regardless of the language selected for the panels.","Los nombres de comandos Slash, subcomandos y opciones se mantienen en inglés británico, independientemente del idioma elegido para los paneles.","パネルで選択した言語にかかわらず、Slashコマンド名、サブコマンド、オプションはイギリス英語のままです。","无论面板选择何种语言，Slash 命令名称、子命令和选项均保持英式英语。","I nomi dei comandi Slash, dei sottocomandi e delle opzioni restano in inglese britannico, indipendentemente dalla lingua scelta per i pannelli."],"Los dashboards de Discord respetan el idioma guardado para cada servidor, incluidos los controles de comunidad, seguridad, moderación, tickets y herramientas.":["Discord dashboards use the language saved for each server, including community, security, moderation, tickets and tools controls.","Los dashboards de Discord respetan el idioma guardado para cada servidor, incluidos los controles de comunidad, seguridad, moderación, tickets y herramientas.","Discordのダッシュボードは、コミュニティ、セキュリティ、モデレーション、チケット、ツールの各コントロールを含め、サーバーごとに保存された言語に従います。","Discord 控制面板会遵循每个服务器保存的语言设置，包括社区、安全、管理、工单和工具控件。","Le dashboard Discord rispettano la lingua salvata per ogni server, inclusi i controlli di community, sicurezza, moderazione, ticket e strumenti."],"Los textos personalizados, nombres de canales y roles, mensajes configurados e identificadores internos no se modifican al traducir los controles.":["Custom text, channel and role names, configured messages and internal identifiers are not changed when controls are translated.","Los textos personalizados, nombres de canales y roles, mensajes configurados e identificadores internos no se modifican al traducir los controles.","カスタムテキスト、チャンネル名とロール名、設定済みメッセージ、内部IDは、コントロールの翻訳時に変更されません。","翻译控件时，不会更改自定义文本、频道和身份组名称、已配置消息或内部标识符。","I testi personalizzati, i nomi di canali e ruoli, i messaggi configurati e gli identificatori interni non vengono modificati quando si traducono i controlli."],"Los accesos directos de administración incluyen":["Administrative shortcuts include","Los accesos directos de administración incluyen","管理用ショートカット：","管理快捷入口包括","Le scorciatoie di amministrazione includono"],". El acceso principal continúa siendo":[". The main entry point remains",". El acceso principal continúa siendo",". メインのアクセス方法は引き続き",". 主要入口仍为",". L'accesso principale rimane"],"La biblioteca utiliza por defecto el canal":["The library uses this channel by default","La biblioteca utiliza por defecto el canal","ライブラリのデフォルトチャンネル：","素材库默认使用频道","La libreria utilizza per impostazione predefinita il canale"],"Activa también":["Also enable","Activa también","次も有効にしてください","同时启用","Attiva anche"],"Escribe el nombre de una categoría, como":["Enter a category name, such as","Escribe el nombre de una categoría, como","次のようなカテゴリー名を入力してください：","输入类别名称，例如","Inserisci il nome di una categoria, ad esempio"],"Envía los GIF o animaciones MP4/WebM en los mensajes siguientes. Molly los registra y evita duplicados.":["Send GIFs or MP4/WebM animations in the following messages. Molly registers them and prevents duplicates.","Envía los GIF o animaciones MP4/WebM en los mensajes siguientes. Molly los registra y evita duplicados.","続くメッセージでGIFまたはMP4/WebMアニメーションを送信してください。Mollyが登録し、重複を防ぎます。","在后续消息中发送 GIF 或 MP4/WebM 动画。Molly 会登记并避免重复。","Invia GIF o animazioni MP4/WebM nei messaggi successivi. Molly li registra ed evita i duplicati."],"Al iniciar, Molly comprueba el canal, revisa permisos y recupera GIF antiguos recorriendo el historial.":["On startup, Molly checks the channel, reviews permissions and retrieves older GIFs by scanning message history.","Al iniciar, Molly comprueba el canal, revisa permisos y recupera GIF antiguos recorriendo el historial.","起動時にMollyはチャンネルと権限を確認し、履歴を調べて以前のGIFを取得します。","启动时，Molly 会检查频道和权限，并遍历历史消息找回旧 GIF。","All'avvio, Molly controlla il canale, verifica i permessi e recupera i vecchi GIF esaminando la cronologia."],"Si no reconoce una categoría o no puede leer el texto, Molly responde con una indicación de diagnóstico.":["If a category is not recognised or the text cannot be read, Molly responds with a diagnostic prompt.","Si no reconoce una categoría o no puede leer el texto, Molly responde con una indicación de diagnóstico.","カテゴリーを認識できない場合やテキストを読めない場合、Mollyは診断案内を返信します。","如果无法识别类别或读取文本，Molly 会回复诊断提示。","Se non riconosce una categoria o non riesce a leggere il testo, Molly risponde con un'indicazione diagnostica."],"como un mensaje normal para ver todas las categorías y la cantidad de GIF de cada una. El texto solo se reconoce en ese canal. Usa":["as a regular message to view all categories and the number of GIFs in each. This text is recognised only in that channel. Use","como un mensaje normal para ver todas las categorías y la cantidad de GIF de cada una. El texto solo se reconoce en ese canal. Usa","通常のメッセージとして送信すると、すべてのカテゴリーと各GIFの数を確認できます。このテキストはそのチャンネルでのみ認識されます。次を使用してください：","作为普通消息发送，即可查看所有类别及每类 GIF 数量。此文本仅在该频道中识别。使用","come messaggio normale per visualizzare tutte le categorie e il numero di GIF per ciascuna. Il testo viene riconosciuto solo in quel canale. Usa"],"Cuando Molly detecta una oleada de entradas, el servidor puede elegir la respuesta para las cuentas recientes:":["When Molly detects a join raid, the server can choose how to respond to recent accounts:","Cuando Molly detecta una oleada de entradas, el servidor puede elegir la respuesta para las cuentas recientes:","Mollyが参加ラッシュを検出すると、サーバーは新しいアカウントへの対応を選択できます：","当 Molly 检测到集中加入时，服务器可以选择对近期账户采取的响应：","Quando Molly rileva un'ondata di ingressi, il server può scegliere come intervenire sugli account recenti:"],"La propiedad del servidor y los miembros con permisos de":["The server owner and members with the","La propiedad del servidor y los miembros con permisos de","サーバー所有者および次の権限を持つメンバー：","服务器所有者以及拥有以下权限的成员：","Il proprietario del server e i membri con il permesso di"],"quedan excluidos de estas sanciones automáticas. Configura umbrales y respuesta desde":["are excluded from these automatic sanctions. Configure thresholds and responses from","quedan excluidos de estas sanciones automáticas. Configura umbrales y respuesta desde","はこれらの自動処分の対象外です。しきい値と対応を次から設定してください：","不受这些自动处罚影响。请在以下位置配置阈值和响应：","sono esclusi da queste sanzioni automatiche. Configura soglie e risposte da"],"y revisa los registros antes de habilitar sanciones.":["and review the logs before enabling sanctions.","y revisa los registros antes de habilitar sanciones.","処分を有効にする前にログを確認してください。","并在启用处罚前检查日志。","e controlla i registri prima di abilitare le sanzioni."],"Protección contra bots externos":["Protection against external bots","Protección contra bots externos","外部ボット対策","外部机器人防护","Protezione dai bot esterni"],"Un solo enlace de instalación":["A single installation link","Un solo enlace de instalación","インストールリンクは1つ","统一安装链接","Un unico link di installazione"],"El botón de instalación de la web y":["The website installation button and","El botón de instalación de la web y","Webサイトのインストールボタンと","网站上的安装按钮和","Il pulsante di installazione del sito e"],"utilizan el mismo enlace de Discord. En el flujo de instalación se puede elegir entre":["use the same Discord link. During installation, you can choose between","utilizan el mismo enlace de Discord. En el flujo de instalación se puede elegir entre","は同じDiscordリンクを使用します。インストール時に次から選択できます：","使用同一个 Discord 链接。在安装流程中，你可以选择","utilizzano lo stesso link Discord. Durante l'installazione puoi scegliere tra"],"Para publicar este flujo, en Discord Developer Portal → Installation activa":["To enable this flow, activate the following in Discord Developer Portal → Installation","Para publicar este flujo, en Discord Developer Portal → Installation activa","このフローを公開するには、Discord Developer Portal → Installationで次を有効にしてください：","要启用此流程，请在 Discord Developer Portal → Installation 中开启","Per attivare questo flusso, nel Discord Developer Portal → Installation abilita"],"y configura los permisos predeterminados: User Install con":["and configure the default permissions: User Install with","y configura los permisos predeterminados: User Install con","デフォルト権限を設定してください：User Installでは次を使用します：","并配置默认权限：User Install 使用","e configura i permessi predefiniti: User Install con"],"Los comandos personales y sociales compatibles pueden usarse mediante User Install y los contextos DM admitidos. Los comandos de moderación, administración, comunidad y configuración siguen requiriendo instalación en servidor.":["Supported personal and social commands can be used through User Install and supported DM contexts. Moderation, administration, community and configuration commands still require server installation.","Los comandos personales y sociales compatibles pueden usarse mediante User Install y los contextos DM admitidos. Los comandos de moderación, administración, comunidad y configuración siguen requiriendo instalación en servidor.","対応する個人・ソーシャルコマンドはUser Installとサポート対象のDMコンテキストで使用できます。モデレーション、管理、コミュニティ、設定コマンドには引き続きサーバーへのインストールが必要です。","支持的个人和社交命令可通过 User Install 及受支持的私信上下文使用。管理、审核、社区和配置命令仍需安装到服务器。","I comandi personali e social supportati possono essere usati tramite User Install e i contesti DM supportati. I comandi di moderazione, amministrazione, community e configurazione richiedono ancora l'installazione nel server."],"El catálogo distingue entre comandos registrados globalmente, comandos de prefijo y opciones de subcomandos. Si una opción no aparece en Discord, no la escribas manualmente: comprueba el nombre del comando y la sincronización del bot.":["The catalogue distinguishes globally registered commands, prefix commands and subcommand options. If an option does not appear in Discord, do not type it manually: check the command name and bot synchronisation.","El catálogo distingue entre comandos registrados globalmente, comandos de prefijo y opciones de subcomandos. Si una opción no aparece en Discord, no la escribas manualmente: comprueba el nombre del comando y la sincronización del bot.","この一覧では、グローバル登録コマンド、プレフィックスコマンド、サブコマンドのオプションを区別しています。Discordに表示されないオプションは手入力せず、コマンド名とボットの同期状態を確認してください。","目录区分全局注册命令、前缀命令和子命令选项。如果某个选项没有显示在 Discord 中，请勿手动输入；请检查命令名称和机器人同步状态。","Il catalogo distingue tra comandi registrati globalmente, comandi con prefisso e opzioni dei sottocomandi. Se un'opzione non compare in Discord, non inserirla manualmente: verifica il nome del comando e la sincronizzazione del bot."],"Cómo leer el catálogo:":["How to read the catalogue:","Cómo leer el catálogo:","コマンド一覧の読み方：","如何阅读命令目录：","Come leggere il catalogo:"]});


  Object.assign(entries, {"♡ MOLLY SE ACTUALIZÓ":["♡ MOLLY HAS BEEN UPDATED","♡ MOLLY SE ACTUALIZÓ","♡ MOLLYが更新されました","♡ MOLLY 已更新","♡ MOLLY È STATA AGGIORNATA"],"Multilingual dashboard fixes and startup repair":["Multilingual dashboard fixes and startup repair","Correcciones multilingües del dashboard y reparación del inicio","ダッシュボードの多言語対応と起動時の修正","控制面板多语言修复与启动问题修正","Correzioni multilingue della dashboard e avvio ripristinato"],"Se corrige un error de sintaxis que impedía iniciar Molly en Altare después de la actualización.":["A syntax error that prevented Molly from starting on Altare after the update has been fixed.","Se corrige un error de sintaxis que impedía iniciar Molly en Altare después de la actualización.","更新後にAltareでMollyが起動できなくなる構文エラーを修正しました。","修复了更新后导致 Molly 无法在 Altare 启动的语法错误。","È stato corretto un errore di sintassi che impediva a Molly di avviarsi su Altare dopo l'aggiornamento."],"Los textos dinámicos de los dashboards de Discord ahora pasan por el traductor completo del idioma seleccionado, no solo por coincidencias exactas.":["Dynamic text in Discord dashboards now uses the full translator for the selected language, rather than exact matches only.","Los textos dinámicos de los dashboards de Discord ahora pasan por el traductor completo del idioma seleccionado, no solo por coincidencias exactas.","Discordダッシュボードの動的テキストが、完全一致だけでなく選択した言語の翻訳エンジン全体を通るようになりました。","Discord 控制面板中的动态文本现在会经过所选语言的完整翻译器，而不再仅依赖精确匹配。","I testi dinamici delle dashboard Discord ora utilizzano il traduttore completo della lingua selezionata, non solo le corrispondenze esatte."],"Se conserva el catálogo de comandos en inglés británico; los nombres internos y valores de opciones no se traducen.":["The command catalogue remains in British English; internal names and option values are not translated.","Se conserva el catálogo de comandos en inglés británico; los nombres internos y valores de opciones no se traducen.","コマンド一覧はイギリス英語のまま維持され、内部名やオプション値は翻訳されません。","命令目录仍使用英式英语；内部名称和选项值不会被翻译。","Il catalogo dei comandi resta in inglese britannico; i nomi interni e i valori delle opzioni non vengono tradotti."],"Novedades de Molly":["Molly updates","Novedades de Molly","Mollyのお知らせ","Molly 更新","Novità di Molly"],"Versión":["Version","Versión","バージョン","版本","Versione"],"📌 Mitty ahora es Molly":["📌 Mitty is now Molly","📌 Mitty ahora es Molly","📌 MittyはMollyになりました","📌 Mitty 现在更名为 Molly","📌 Mitty ora è Molly"],"Mitty evolucionó y adoptó el nombre Molly para representar la identidad actual del proyecto. Este aviso es permanente y seguirá formando parte de las novedades en futuras actualizaciones.":["Mitty evolved and adopted the name Molly to reflect the project's current identity. This notice is permanent and will remain part of future release updates.","Mitty evolucionó y adoptó el nombre Molly para representar la identidad actual del proyecto. Este aviso es permanente y seguirá formando parte de las novedades en futuras actualizaciones.","Mittyはプロジェクトの現在のアイデンティティを表すため、Mollyへと進化し名称を変更しました。このお知らせは恒久的なもので、今後の更新情報にも表示されます。","Mitty 已发展并更名为 Molly，以体现项目当前的身份。此公告为永久内容，今后的更新中也会继续显示。","Mitty si è evoluta e ha adottato il nome Molly per rappresentare l'identità attuale del progetto. Questo avviso è permanente e continuerà a comparire nelle future novità."],"Ver cambios y ejemplos en la documentación":["View changes and examples in the documentation","Ver cambios y ejemplos en la documentación","ドキュメントで変更点と例を見る","在文档中查看更改和示例","Visualizza modifiche ed esempi nella documentazione"],"¡Entendido!":["Got it!","¡Entendido!","了解しました！","知道了！","Capito!"],"Molly se ha actualizado":["Molly has been updated","Molly se ha actualizado","Mollyが更新されました","Molly 已更新","Molly è stata aggiornata"],"Hay mejoras nuevas disponibles en Molly.":["New improvements are available in Molly.","Hay mejoras nuevas disponibles en Molly.","Mollyに新しい改善が追加されました。","Molly 有新的改进可用。","Sono disponibili nuovi miglioramenti in Molly."],"Ver cambios":["View changes","Ver cambios","変更を見る","查看更改","Visualizza modifiche"]});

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
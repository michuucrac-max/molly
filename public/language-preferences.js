(()=> {
  const locales = ["en-GB", "es-419", "ja-JP", "zh-CN", "it-IT"];
  const entries = {
    "Social":["Social","Social","ソーシャル","社交","Social"],
    "Explorar":["Explore","Explorar","探す","探索","Esplora"],
    "Inicio":["Home","Inicio","ホーム","首页","Home"],
    "Economía":["Economy","Economía","経済","经济","Economia"],
    "Perfil":["Profile","Perfil","プロフィール","个人资料","Profilo"],
    "Servidores":["Servers","Servidores","サーバー","服务器","Server"],
    "Molly Servers":["Molly Servers","Molly Servers","Molly Servers","Molly Servers","Molly Servers"],
    "Fanarts":["Fanart","Fanarts","ファンアート","同人作品","Fanart"],
    "Ayuda":["Help","Ayuda","ヘルプ","帮助","Aiuto"],
    "Documentación":["Documentation","Documentación","ドキュメント","文档","Documentazione"],
    "Privacidad":["Privacy","Privacidad","プライバシー","隐私","Privacy"],
    "Términos y condiciones":["Terms and conditions","Términos y condiciones","利用規約","服务条款","Termini e condizioni"],
    "Conectar Discord":["Connect Discord","Conectar Discord","Discordに接続","连接 Discord","Collega Discord"],
    "Iniciar sesión":["Log in","Iniciar sesión","ログイン","登录","Accedi"],
    "Cerrar sesión":["Log out","Cerrar sesión","ログアウト","退出登录","Esci"],
    "Buscar":["Search","Buscar","検索","搜索","Cerca"],
    "Mi cuenta":["My account","Mi cuenta","マイアカウント","我的账户","Il mio account"],
    "Preferencias":["Preferences","Preferencias","設定","偏好设置","Preferenze"],
    "Volver al inicio":["Back to home","Volver al inicio","ホームに戻る","返回首页","Torna alla home"],
    "Personalizá tu página":["Customise your page","Personalizá tu página","ページをカスタマイズ","自定义你的页面","Personalizza la tua pagina"],
    "TU PERFIL · APARIENCIA":["YOUR PROFILE · APPEARANCE","TU PERFIL · APARIENCIA","プロフィール · 外観","个人资料 · 外观","IL TUO PROFILO · ASPETTO"],
    "Idioma":["Language","Idioma","言語","语言","Lingua"],
    "Idioma de la web":["Website language","Idioma de la web","ウェブサイトの言語","网站语言","Lingua del sito"],
    "Elegí el idioma de la experiencia web de Molly.":["Choose the language for Molly's web experience.","Elegí el idioma de la experiencia web de Molly.","Mollyのウェブ言語を選択してください。","选择 Molly 网站体验的语言。","Scegli la lingua dell'esperienza web di Molly."],
    "Guardar personalización":["Save customisation","Guardar personalización","カスタマイズを保存","保存自定义设置","Salva personalizzazione"],
    "Organización":["Layout","Organización","レイアウト","布局","Organizzazione"],
    "Definí cómo se distribuye el contenido.":["Choose how content is arranged.","Definí cómo se distribuye el contenido.","コンテンツの配置を選択します。","选择内容的排列方式。","Scegli come organizzare i contenuti."],
    "Tamaño y distribución":["Size and layout","Tamaño y distribución","サイズとレイアウト","大小与布局","Dimensioni e layout"],
    "Equilibrado":["Balanced","Equilibrado","バランス","均衡","Bilanciato"],
    "Pequeño":["Small","Pequeño","小","小","Piccolo"],
    "Grande":["Large","Grande","大","大","Grande"],
    "Centrado":["Centred","Centrado","中央","居中","Centrato"],
    "Compacto":["Compact","Compacto","コンパクト","紧凑","Compatto"],
    "Amplio":["Wide","Amplio","ワイド","宽屏","Ampio"],
    "Estilo visual global":["Global visual style","Estilo visual global","全体のビジュアルスタイル","全局视觉风格","Stile visivo globale"],
    "Colores y ambiente":["Colours and atmosphere","Colores y ambiente","色と雰囲気","颜色与氛围","Colori e atmosfera"],
    "Tema de la página":["Page theme","Tema de la página","ページテーマ","页面主题","Tema della pagina"],
    "Oscuro":["Dark","Oscuro","ダーク","深色","Scuro"],
    "Claro":["Light","Claro","ライト","浅色","Chiaro"],
    "Color principal":["Accent colour","Color principal","アクセントカラー","主题色","Colore principale"],
    "Fondo de la web":["Website background","Fondo de la web","ウェブサイトの背景","网站背景","Sfondo del sito"],
    "Fondo de temporada":["Seasonal background","Fondo de temporada","季節の背景","季节背景","Sfondo stagionale"],
    "Color sólido":["Solid colour","Color sólido","単色","纯色","Colore uniforme"],
    "Estilo de partículas":["Particle style","Estilo de partículas","パーティクルのスタイル","粒子效果","Stile delle particelle"],
    "Movimiento y animaciones":["Motion and animations","Movimiento y animaciones","動きとアニメーション","动态与动画","Movimento e animazioni"],
    "Animaciones de la página":["Page animations","Animaciones de la página","ページアニメーション","页面动画","Animazioni della pagina"],
    "Sonido":["Sound","Sonido","サウンド","声音","Audio"],
    "Sonidos de botones":["Button sounds","Sonidos de botones","ボタン音","按钮音效","Suoni dei pulsanti"],
    "Sonidos de teclado":["Keyboard sounds","Sonidos de teclado","キーボード音","键盘音效","Suoni della tastiera"],
    "Música instrumental ambiental":["Ambient instrumental music","Música instrumental ambiental","環境音楽","环境器乐音乐","Musica strumentale ambientale"],
    "Vista previa":["Preview","Vista previa","プレビュー","预览","Anteprima"],
    "Mis servidores":["My servers","Mis servidores","管理するサーバー","我的服务器","I miei server"],
    "Servidores donde podés administrar a Molly o invitarla.":["Servers where you can manage Molly or invite her.","Servidores donde podés administrar a Molly o invitarla.","Mollyを管理または招待できるサーバーです。","你可以管理 Molly 或邀请 Molly 加入的服务器。","Server in cui puoi gestire Molly o invitarla."],
    "Sincronizar Discord":["Synchronise Discord","Sincronizar Discord","Discordと同期","同步 Discord","Sincronizza Discord"],
    "Cargando servidores…":["Loading servers…","Cargando servidores…","サーバーを読み込み中…","正在加载服务器…","Caricamento server…"],
    "Elegí un servidor":["Choose a server","Elegí un servidor","サーバーを選択","选择服务器","Scegli un server"],
    "Comunidad":["Community","Comunidad","コミュニティ","社区","Community"],
    "Seguridad":["Security","Seguridad","セキュリティ","安全","Sicurezza"],
    "Herramientas":["Tools","Herramientas","ツール","工具","Strumenti"],
    "Tickets y soporte":["Tickets and support","Tickets y soporte","チケットとサポート","工单与支持","Ticket e assistenza"],
    "Servidor y visibilidad":["Server and visibility","Servidor y visibilidad","サーバーと公開設定","服务器与展示","Server e visibilità"],
    "Miembros":["Members","Miembros","メンバー","成员","Membri"],
    "Abrir":["Open","Abrir","開く","打开","Apri"],
    "Invitar":["Invite","Invitar","招待","邀请","Invita"],
    "Volver":["Back","Volver","戻る","返回","Indietro"],
    "Guardar cambios":["Save changes","Guardar cambios","変更を保存","保存更改","Salva modifiche"],
    "Cancelar":["Cancel","Cancelar","キャンセル","取消","Annulla"],

    "Sobre Molly":["About Molly","Sobre Molly","Mollyについて","关于 Molly","Informazioni su Molly"],
    "Características":["Features","Características","機能","功能","Funzionalità"],
    "Comandos":["Commands","Comandos","コマンド","命令","Comandi"],
    "Equipo":["Team","Equipo","チーム","团队","Team"],
    "Invitar a Molly":["Invite Molly","Invitar a Molly","Mollyを招待","邀请 Molly","Invita Molly"],
    "Tu comunidad, a tu manera":["Your community, your way","Tu comunidad, a tu manera","あなたのコミュニティを、あなたらしく","打造属于你的社区","La tua community, a modo tuo"],
    "Panel de Molly":["Molly dashboard","Panel de Molly","Mollyダッシュボード","Molly 控制面板","Dashboard di Molly"],
    "Tu servidor, tus reglas.":["Your server, your rules.","Tu servidor, tus reglas.","あなたのサーバー、あなたのルール。","你的服务器，你的规则。","Il tuo server, le tue regole."],
    "Elegí un servidor y abrí la herramienta que quieras configurar. Los cambios se aplican al bot.":["Choose a server and open the tool you want to configure. Changes are applied to the bot.","Elegí un servidor y abrí la herramienta que quieras configurar. Los cambios se aplican al bot.","サーバーを選び、設定したいツールを開いてください。変更はボットに反映されます。","选择服务器并打开要配置的工具。更改将应用到机器人。","Scegli un server e apri lo strumento da configurare. Le modifiche vengono applicate al bot."],
    "Conectá Discord para administrar los servidores en los que tenés permisos.":["Connect Discord to manage the servers where you have permission.","Conectá Discord para administrar los servidores en los que tenés permisos.","Discordに接続して、管理権限のあるサーバーを管理してください。","连接 Discord 以管理你有权限的服务器。","Collega Discord per gestire i server per cui hai i permessi."],
    "Continuar con Discord":["Continue with Discord","Continuar con Discord","Discordで続行","使用 Discord 继续","Continua con Discord"],
    "Sin servidores disponibles":["No servers available","Sin servidores disponibles","利用可能なサーバーはありません","没有可用服务器","Nessun server disponibile"],
    "No se encontraron servidores.":["No servers were found.","No se encontraron servidores.","サーバーが見つかりません。","没有找到服务器。","Non sono stati trovati server."],
    "Selecciona un servidor":["Select a server","Selecciona un servidor","サーバーを選択","选择服务器","Seleziona un server"],
    "Administrar":["Manage","Administrar","管理","管理","Gestisci"],
    "Cargando…":["Loading…","Cargando…","読み込み中…","正在加载…","Caricamento…"],
    "Cargando perfil…":["Loading profile…","Cargando perfil…","プロフィールを読み込み中…","正在加载个人资料…","Caricamento profilo…"],
    "No se pudo cargar la información.":["The information could not be loaded.","No se pudo cargar la información.","情報を読み込めませんでした。","无法加载信息。","Impossibile caricare le informazioni."],
    "No se pudo guardar.":["Could not save.","No se pudo guardar.","保存できませんでした。","无法保存。","Impossibile salvare."],
    "Cambios guardados.":["Changes saved.","Cambios guardados.","変更を保存しました。","更改已保存。","Modifiche salvate."],
    "Guardar":["Save","Guardar","保存","保存","Salva"],
    "Editar":["Edit","Editar","編集","编辑","Modifica"],
    "Eliminar":["Delete","Eliminar","削除","删除","Elimina"],
    "Crear":["Create","Crear","作成","创建","Crea"],
    "Publicar":["Publish","Publicar","公開","发布","Pubblica"],
    "Buscar servidores":["Search servers","Buscar servidores","サーバーを検索","搜索服务器","Cerca server"],
    "Descripción":["Description","Descripción","説明","描述","Descrizione"],
    "Categoría":["Category","Categoría","カテゴリー","类别","Categoria"],
    "Etiquetas":["Tags","Etiquetas","タグ","标签","Tag"],
    "Invitación":["Invite link","Invitación","招待リンク","邀请链接","Link di invito"],
    "Sitio web":["Website","Sitio web","ウェブサイト","网站","Sito web"],
    "Seguidores":["Followers","Seguidores","フォロワー","关注者","Follower"],
    "Seguidos":["Following","Seguidos","フォロー中","正在关注","Seguiti"],
    "Publicaciones":["Posts","Publicaciones","投稿","帖子","Post"],
    "Biografía":["Biography","Biografía","自己紹介","简介","Biografia"],
    "Estado":["Status","Estado","ステータス","状态","Stato"],
    "Editar perfil":["Edit profile","Editar perfil","プロフィールを編集","编辑个人资料","Modifica profilo"],
    "Seguir":["Follow","Seguir","フォロー","关注","Segui"],
    "Dejar de seguir":["Unfollow","Dejar de seguir","フォロー解除","取消关注","Non seguire più"],
    "Ver perfil":["View profile","Ver perfil","プロフィールを見る","查看个人资料","Visualizza profilo"],
    "Interacciones":["Interactions","Interacciones","インタラクション","互动","Interazioni"],
    "Actividad":["Activity","Actividad","アクティビティ","活动","Attività"],
    "Nivel":["Level","Nivel","レベル","等级","Livello"],
    "Experiencia":["Experience","Experiencia","経験値","经验","Esperienza"],
    "Logros":["Achievements","Logros","実績","成就","Obiettivi"],
    "Inventario":["Inventory","Inventario","インベントリ","库存","Inventario"],
    "Monedas":["Coins","Monedas","コイン","金币","Monete"],
    "Sin publicaciones todavía.":["No posts yet.","Sin publicaciones todavía.","まだ投稿はありません。","还没有帖子。","Nessun post per ora."],
    "No hay resultados.":["No results.","No hay resultados.","結果はありません。","没有结果。","Nessun risultato."],
    "Cargar más":["Load more","Cargar más","さらに読み込む","加载更多","Carica altro"],
    "Ver más":["See more","Ver más","もっと見る","查看更多","Mostra altro"],
    "Volver":["Back","Volver","戻る","返回","Indietro"],
    "Cerrar":["Close","Cerrar","閉じる","关闭","Chiudi"],
    "Aceptar":["Accept","Aceptar","承認","接受","Accetta"],
    "Rechazar":["Reject","Rechazar","拒否","拒绝","Rifiuta"],
    "Sí":["Yes","Sí","はい","是","Sì"],
    "No":["No","No","いいえ","否","No"],
    "Público":["Public","Público","公開","公开","Pubblico"],
    "Privado":["Private","Privado","非公開","私密","Privato"],
    "Todos":["All","Todos","すべて","全部","Tutti"],
    "Seleccionar archivo":["Choose file","Seleccionar archivo","ファイルを選択","选择文件","Seleziona file"],
    "Arrastrá archivos aquí o hacé clic para seleccionarlos.":["Drag files here or click to choose them.","Arrastrá archivos aquí o hacé clic para seleccionarlos.","ここにファイルをドラッグするか、クリックして選択してください。","将文件拖到此处或点击选择。","Trascina qui i file o fai clic per selezionarli."],
    "Imagen, GIF o vídeo":["Image, GIF or video","Imagen, GIF o vídeo","画像、GIF、動画","图片、GIF 或视频","Immagine, GIF o video"],
    "Los cambios se guardan en tu cuenta y se aplican en las páginas de Molly cuando inicies sesión.":["Changes are saved to your account and applied across Molly pages when you sign in.","Los cambios se guardan en tu cuenta y se aplican en las páginas de Molly cuando inicies sesión.","変更はアカウントに保存され、ログイン時にMollyの各ページへ適用されます。","更改会保存到你的账户，并在登录后应用到 Molly 的页面。","Le modifiche vengono salvate nel tuo account e applicate alle pagine di Molly quando accedi."],
    "Modo de optimización":["Optimisation mode","Modo de optimización","最適化モード","优化模式","Modalità di ottimizzazione"],
    "Reduce partículas, fondos animados y efectos para ahorrar recursos.":["Reduces particles, animated backgrounds and effects to save resources.","Reduce partículas, fondos animados y efectos para ahorrar recursos.","パーティクル、アニメーション背景、エフェクトを減らしてリソースを節約します。","减少粒子、动态背景和特效以节省资源。","Riduce particelle, sfondi animati ed effetti per risparmiare risorse."],
    "Mensajes animados de Molly":["Molly's animated messages","Mensajes animados de Molly","Mollyのアニメーションメッセージ","Molly 动态消息","Messaggi animati di Molly"],
    "Mostrar mensajes que recorren la pantalla.":["Show messages that move across the screen.","Mostrar mensajes que recorren la pantalla.","画面を横切るメッセージを表示します。","显示横穿屏幕的消息。","Mostra i messaggi che scorrono sullo schermo."],
    "Estilo especial desbloqueado":["Special style unlocked","Estilo especial desbloqueado","特別なスタイルを解除しました","已解锁特殊样式","Stile speciale sbloccato"],
    "Ya podés usar la distribución, el fondo ilustrado y las partículas RGB.":["You can now use the layout, illustrated background and RGB particles.","Ya podés usar la distribución, el fondo ilustrado y las partículas RGB.","レイアウト、イラスト背景、RGBパーティクルを利用できます。","现在可以使用布局、插画背景和 RGB 粒子。","Ora puoi usare il layout, lo sfondo illustrato e le particelle RGB."],
    "Galería de la comunidad":["Community gallery","Galería de la comunidad","コミュニティギャラリー","社区画廊","Galleria della community"],
    "Compartí tus ilustraciones y descubrí los fanarts destacados de Molly.":["Share your illustrations and discover Molly's featured fan art.","Compartí tus ilustraciones y descubrí los fanarts destacados de Molly.","イラストを共有して、Mollyの注目ファンアートを見つけましょう。","分享你的插画并发现 Molly 精选同人作品。","Condividi le tue illustrazioni e scopri le fan art in evidenza di Molly."],
    "Abrir fanarts":["Open fan art","Abrir fanarts","ファンアートを開く","打开同人作品","Apri fan art"],
    "Documentación funcional · guía de usuario y administración":["Product documentation · user and admin guide","Documentación funcional · guía de usuario y administración","製品ドキュメント · ユーザー・管理者ガイド","产品文档 · 用户与管理员指南","Documentazione del prodotto · guida utente e amministratore"],
    "Todo Molly, explicado paso a paso.":["Molly, explained step by step.","Todo Molly, explicado paso a paso.","Mollyをステップごとに解説します。","一步步了解 Molly。","Molly, spiegata passo dopo passo."],
    "Índice de contenidos":["Contents","Índice de contenidos","目次","目录","Indice dei contenuti"],
    "Primeros pasos":["Getting started","Primeros pasos","はじめに","入门指南","Per iniziare"],
    "Catálogo de comandos":["Command catalogue","Catálogo de comandos","コマンド一覧","命令目录","Catalogo dei comandi"],
    "Recorrido del dashboard":["Dashboard overview","Recorrido del dashboard","ダッシュボードの概要","控制面板概览","Panoramica della dashboard"],
    "Permisos e intents":["Permissions and intents","Permisos e intents","権限とインテント","权限与意图","Permessi e intent"],
    "Diagnóstico":["Troubleshooting","Diagnóstico","トラブルシューティング","故障排除","Risoluzione dei problemi"],
    "Galería":["Gallery","Galería","ギャラリー","画廊","Galleria"],
    "Privacidad y datos":["Privacy and data","Privacidad y datos","プライバシーとデータ","隐私与数据","Privacy e dati"],
    "Términos":["Terms","Términos","利用規約","条款","Termini"],
    "No hay servidores para mostrar.":["There are no servers to display.","No hay servidores para mostrar.","表示するサーバーはありません。","没有可显示的服务器。","Non ci sono server da mostrare."],
    "Aún no hay servidores registrados.":["No servers have been listed yet.","Aún no hay servidores registrados.","まだ登録されたサーバーはありません。","尚未登记任何服务器。","Non ci sono ancora server registrati."],
    "No se pudo completar la solicitud.":["The request could not be completed.","No se pudo completar la solicitud.","リクエストを完了できませんでした。","无法完成请求。","Impossibile completare la richiesta."],
    "La sesión ha caducado. Inicia sesión de nuevo.":["Your session has expired. Please sign in again.","La sesión ha caducado. Inicia sesión de nuevo.","セッションの有効期限が切れました。もう一度ログインしてください。","会话已过期，请重新登录。","La sessione è scaduta. Accedi di nuovo."],
    "Selecciona una opción":["Choose an option","Selecciona una opción","オプションを選択","选择一个选项","Seleziona un'opzione"],
    "Selecciona un canal":["Select a channel","Selecciona un canal","チャンネルを選択","选择频道","Seleziona un canale"],
    "Selecciona un rol":["Select a role","Selecciona un rol","ロールを選択","选择身份组","Seleziona un ruolo"],
    "Nombre":["Name","Nombre","名前","名称","Nome"],
    "Fecha":["Date","Fecha","日付","日期","Data"],
    "Hora":["Time","Hora","時刻","时间","Ora"],
    "Estado del servidor":["Server status","Estado del servidor","サーバーの状態","服务器状态","Stato del server"],
    "Mi perfil":["My profile","Mi perfil","マイプロフィール","我的个人资料","Il mio profilo"],
    "Tu perfil":["Your profile","Tu perfil","あなたのプロフィール","你的个人资料","Il tuo profilo"],
    "Perfil público":["Public profile","Perfil público","公開プロフィール","公开个人资料","Profilo pubblico"],
    "Personalizar perfil":["Customise profile","Personalizar perfil","プロフィールをカスタマイズ","自定义个人资料","Personalizza profilo"],
    "No hay actividad reciente.":["No recent activity.","No hay actividad reciente.","最近のアクティビティはありません。","没有近期活动。","Nessuna attività recente."],
    "No hay interacciones registradas.":["No interactions have been recorded.","No hay interacciones registradas.","インタラクションは記録されていません。","尚无互动记录。","Nessuna interazione registrata."],
    "No hay datos disponibles.":["No data available.","No hay datos disponibles.","利用可能なデータはありません。","没有可用数据。","Nessun dato disponibile."],
    "Aplicar":["Apply","Aplicar","適用","应用","Applica"],
    "Guardar y continuar":["Save and continue","Guardar y continuar","保存して続行","保存并继续","Salva e continua"],
    "Configuración":["Settings","Configuración","設定","设置","Impostazioni"],
    "Apariencia":["Appearance","Apariencia","外観","外观","Aspetto"],
    "Notificaciones":["Notifications","Notificaciones","通知","通知","Notifiche"],
    "General":["General","General","一般","常规","Generale"],
    "Comunidad y mensajes":["Community and messages","Comunidad y mensajes","コミュニティとメッセージ","社区与消息","Community e messaggi"],
    "Seguridad y moderación":["Security and moderation","Seguridad y moderación","セキュリティとモデレーション","安全与管理","Sicurezza e moderazione"],
    "XP y rangos":["XP and ranks","XP y rangos","XPとランク","经验与等级","XP e classifiche"],
    "Tickets":["Tickets","Tickets","チケット","工单","Ticket"],
    "Economía global":["Global economy","Economía global","グローバル経済","全局经济","Economia globale"],
    "Herramientas del servidor":["Server tools","Herramientas del servidor","サーバーツール","服务器工具","Strumenti del server"]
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
const spanish = [
  ["es-AR", "Español (Argentina)", "es-AR-ElenaNeural", "es-AR-TomasNeural"],
  ["es-BO", "Español (Bolivia)", "es-BO-SofiaNeural", "es-BO-MarceloNeural"],
  ["es-CL", "Español (Chile)", "es-CL-CatalinaNeural", "es-CL-LorenzoNeural"],
  ["es-CO", "Español (Colombia)", "es-CO-SalomeNeural", "es-CO-GonzaloNeural"],
  ["es-CR", "Español (Costa Rica)", "es-CR-MariaNeural", "es-CR-JuanNeural"],
  ["es-CU", "Español (Cuba)", "es-CU-BelkysNeural", "es-CU-ManuelNeural"],
  ["es-DO", "Español (República Dominicana)", "es-DO-RamonaNeural", "es-DO-EmilioNeural"],
  ["es-EC", "Español (Ecuador)", "es-EC-AndreaNeural", "es-EC-LuisNeural"],
  ["es-ES", "Español (España)", "es-ES-ElviraNeural", "es-ES-AlvaroNeural"],
  ["es-GQ", "Español (Guinea Ecuatorial)", "es-GQ-TeresaNeural", "es-GQ-JavierNeural"],
  ["es-GT", "Español (Guatemala)", "es-GT-MartaNeural", "es-GT-AndresNeural"],
  ["es-HN", "Español (Honduras)", "es-HN-KarlaNeural", "es-HN-CarlosNeural"],
  ["es-MX", "Español (México)", "es-MX-DaliaNeural", "es-MX-JorgeNeural"],
  ["es-NI", "Español (Nicaragua)", "es-NI-YolandaNeural", "es-NI-FedericoNeural"],
  ["es-PA", "Español (Panamá)", "es-PA-MargaritaNeural", "es-PA-RobertoNeural"],
  ["es-PE", "Español (Perú)", "es-PE-CamilaNeural", "es-PE-AlexNeural"],
  ["es-PR", "Español (Puerto Rico)", "es-PR-KarinaNeural", "es-PR-VictorNeural"],
  ["es-PY", "Español (Paraguay)", "es-PY-TaniaNeural", "es-PY-MarioNeural"],
  ["es-SV", "Español (El Salvador)", "es-SV-LorenaNeural", "es-SV-RodrigoNeural"],
  ["es-US", "Español (Estados Unidos)", "es-US-PalomaNeural", "es-US-AlonsoNeural"],
  ["es-UY", "Español (Uruguay)", "es-UY-ValentinaNeural", "es-UY-MateoNeural"],
  ["es-VE", "Español (Venezuela)", "es-VE-PaolaNeural", "es-VE-SebastianNeural"]
];

const other = [
  ["en-US", "English (United States)", "en-US-AriaNeural", "en-US-GuyNeural"],
  ["en-GB", "English (United Kingdom)", "en-GB-SoniaNeural", "en-GB-RyanNeural"],
  ["en-AU", "English (Australia)", "en-AU-NatashaNeural", "en-AU-WilliamNeural"],
  ["en-CA", "English (Canada)", "en-CA-ClaraNeural", "en-CA-LiamNeural"],
  ["en-IN", "English (India)", "en-IN-NeerjaNeural", "en-IN-PrabhatNeural"],
  ["ja-JP", "日本語 (Japón)", "ja-JP-NanamiNeural", "ja-JP-KeitaNeural"],
  ["pt-BR", "Português (Brasil)", "pt-BR-FranciscaNeural", "pt-BR-AntonioNeural"],
  ["pt-PT", "Português (Portugal)", "pt-PT-RaquelNeural", "pt-PT-DuarteNeural"],
  ["fr-FR", "Français (France)", "fr-FR-YvetteNeural", "fr-FR-MauriceNeural"],
  ["fr-CA", "Français (Canada)", "fr-CA-SylvieNeural", "fr-CA-AntoineNeural"],
  ["de-DE", "Deutsch (Deutschland)", "de-DE-KatjaNeural", "de-DE-ConradNeural"],
  ["it-IT", "Italiano (Italia)", "it-IT-ElsaNeural", "it-IT-DiegoNeural"],
  ["ru-RU", "Русский (Россия)", "ru-RU-SvetlanaNeural", "ru-RU-DmitryNeural"],
  ["zh-CN", "中文 (普通话)", "zh-CN-XiaoyanNeural", "zh-CN-YunfengNeural"],
  ["zh-TW", "中文 (台灣)", "zh-TW-HsiaoChenNeural", "zh-TW-YunJheNeural"],
  ["ko-KR", "한국어 (대한민국)", "ko-KR-SunHiNeural", "ko-KR-InJoonNeural"],
  ["ar-SA", "العربية (السعودية)", "ar-SA-ZariyahNeural", "ar-SA-HamedNeural"],
  ["ar-EG", "العربية (مصر)", "ar-EG-SalmaNeural", "ar-EG-ShakirNeural"],
  ["hi-IN", "हिन्दी (भारत)", "hi-IN-SwaraNeural", "hi-IN-MadhurNeural"],
  ["nl-NL", "Nederlands (Nederland)", "nl-NL-ColetteNeural", "nl-NL-MaartenNeural"],
  ["pl-PL", "Polski (Polska)", "pl-PL-AgnieszkaNeural", "pl-PL-MarekNeural"],
  ["tr-TR", "Türkçe (Türkiye)", "tr-TR-EmelNeural", "tr-TR-AhmetNeural"]
];

export const TTS_LANGUAGES = Object.freeze([...spanish, ...other].map(
  ([value, name]) => Object.freeze({ value, name })
));

export const TTS_VOICES = Object.freeze(Object.fromEntries(
  [...spanish, ...other].map(([locale, , female, male]) => [
    locale,
    Object.freeze({ female, male })
  ])
));

function normalize(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase();
}

export function searchTtsLanguages(query = "", limit = 25) {
  const needle = normalize(query).trim();
  const matches = needle
    ? TTS_LANGUAGES.filter(({ name, value }) =>
        normalize(name).includes(needle) || normalize(value).includes(needle)
      )
    : TTS_LANGUAGES;
  return matches.slice(0, Math.max(0, Math.min(25, Number(limit) || 25)));
}

export function getTtsVoice(language, type = "female") {
  const voices = TTS_VOICES[String(language)] || TTS_VOICES["es-CO"];
  return voices[type] || voices.female;
}

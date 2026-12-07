/*
 * Translations. Arabic is right-to-left; the UI flips automatically via <html dir>.
 * To add a language: copy the 'en' block, translate, and add the code to APP_CONFIG.languages.
 */
(function () {
  'use strict';
  const STRINGS = {
    ar: {
      langName: 'العربية',
      openFile: 'فتح ملف', readerTitle: 'قراءة المستندات', readerDesc: 'افتح ملفات PDF وWord وExcel والنصوص',
      toPdf: 'حوّل إلى PDF', converting: 'جارٍ التحويل إلى PDF…', convertedPdf: 'تم إنشاء ملف PDF',
      search: 'بحث', searchPlaceholder: 'ابحث في النص', noMatches: 'لا توجد نتائج', close: 'إغلاق',
      noText: 'هذا الملف صور بدون نص، لا يمكن البحث فيه', fontSize: 'حجم الخط', emptyDoc: 'هذا المستند فارغ',
      unsupportedDoc: 'هذا النوع لا يُفتح بعد (Word القديم .doc، ODT، PowerPoint). احفظه بصيغة DOCX أو PDF ثم افتحه.',
      unknownFile: 'نوع هذا الملف غير معروف', nothingShared: 'لم يصل أي ملف',
      tools: 'الأدوات', myFiles: 'ملفاتي', openPdf: 'فتح ملف PDF',
      emptyFilesTitle: 'لا توجد ملفات بعد',
      emptyFilesBody: 'افتح ملف PDF أو Word أو Excel، أو اختر أداة. ملفاتك تظهر هنا.',
      pages: (n) => (n === 1 ? 'صفحة واحدة' : n === 2 ? 'صفحتان' : n <= 10 ? `${n} صفحات` : `${n} صفحة`),
      toolNames: {
        merge: 'دمج الملفات', split: 'تقسيم واستخراج', organize: 'ترتيب الصفحات', compress: 'ضغط PDF',
        sign: 'التوقيع', fill: 'نص وتاريخ', convert: 'تحويل', protect: 'كلمة السر',
        toImages: 'PDF إلى صور', imagesToPdf: 'صور إلى PDF'
      },
      toolDescs: {
        merge: 'اجمع ملفات PDF وصورًا في ملف واحد', split: 'استخرج صفحات أو قسّم الملف',
        organize: 'رتّب الصفحات ودوّرها واحذفها', compress: 'صغّر حجم الملف',
        sign: 'وقّع بإصبعك على أي صفحة', fill: 'املأ الاستمارات بالنص والتاريخ',
        convert: 'من PDF إلى صور والعكس', protect: 'اقفل الملف بكلمة سر أو افتحه',
        toImages: 'كل صفحة تصبح صورة JPG أو PNG', imagesToPdf: 'اجمع صورك في ملف PDF واحد'
      },
      cancel: 'إلغاء', done: 'تم', back: 'رجوع', save: 'حفظ', delete: 'حذف', share: 'مشاركة', download: 'تنزيل',
      rename: 'إعادة التسمية', fileName: 'اسم الملف', more: 'المزيد', next: 'التالي', previous: 'السابق',
      settings: 'الإعدادات', language: 'اللغة', about: 'حول التطبيق', version: 'الإصدار', developer: 'المطوّر',
      privacyNote: 'كل الملفات تُعالج على جهازك. لا يتم رفع أي شيء.',
      privacyPolicy: 'سياسة الخصوصية', contact: 'تواصل معنا',
      processing: 'جارٍ المعالجة…', reading: 'جارٍ فتح الملف…', saving: 'جارٍ إنشاء الملف…',
      errorGeneric: 'حدث خطأ، حاول مرة أخرى', install: 'تثبيت التطبيق',
      storageWarning: 'التخزين غير متاح في هذا المتصفح: نزّل ملفاتك قبل الإغلاق.',
      notPdf: 'هذا الملف ليس PDF', damaged: 'تعذّر فتح هذا الملف. قد يكون تالفًا.',
      errorImage: 'تعذّر فتح هذه الصورة',
      passwordNeeded: 'هذا الملف محمي بكلمة سر. أدخلها لفتحه:', password: 'كلمة السر',
      badPassword: 'كلمة السر غير صحيحة', showPassword: 'إظهار',
      ready: 'الملف جاهز', filesReady: (n) => `${n} ملفات جاهزة`, savedToFiles: 'محفوظ في «ملفاتي»',
      preview: 'معاينة', otherTools: 'أداة أخرى', downloadZip: 'تنزيل الكل (ZIP)', shareAll: 'مشاركة الكل',
      useTool: 'استعمل أداة', chooseTool: 'ماذا تريد أن تفعل بهذا الملف؟',
      deleteFile: 'حذف الملف', confirmDeleteFile: 'حذف هذا الملف من «ملفاتي»؟', deleted: 'تم الحذف',
      deleteAll: 'حذف كل الملفات المحفوظة', confirmDeleteAll: 'حذف كل الملفات من «ملفاتي» نهائيًا؟',
      addFiles: 'إضافة ملفات', addImages: 'إضافة صور', image: 'صورة',
      dragHint: 'اسحب من المقبض لتغيير الترتيب',
      needTwo: 'أضف ملفين على الأقل للدمج', needOne: 'أضف صورة واحدة على الأقل',
      mergeBtn: (n) => `دمج ${n} ملفات`, makePdfBtn: (n) => (n === 1 ? 'إنشاء PDF' : `إنشاء PDF من ${n} صور`),
      pageSize: 'حجم الصفحة', sizes: { a4: 'A4', letter: 'Letter', fit: 'حسب الصورة' },
      splitModes: { select: 'اختيار صفحات', each: 'كل صفحة', ranges: 'نطاقات' },
      selectHint: 'اضغط على الصفحات التي تريد استخراجها في ملف واحد',
      eachHint: (n) => `سيتم إنشاء ${n} ملفات، ملف لكل صفحة`,
      rangesHint: 'مثال: 1-3، 5، 8-10. كل نطاق يصبح ملفًا مستقلًا.',
      rangesInvalid: 'النطاقات غير صحيحة', selectAll: 'تحديد الكل', selectNone: 'إلغاء التحديد',
      extractBtn: (n) => (n ? `استخراج ${n} صفحة` : 'اختر صفحات'), splitBtn: (n) => `تقسيم إلى ${n} ملفات`,
      organizeHint: 'اضغط مطولًا على صفحة ثم اسحبها لتغيير مكانها',
      rotate: 'تدوير', rotateAll: 'تدوير الكل', reverse: 'عكس الترتيب', deletePage: 'حذف الصفحة',
      noPagesLeft: 'يجب أن تبقى صفحة واحدة على الأقل', moveBefore: 'تقديم', moveAfter: 'تأخير',
      compressLevels: { light: 'خفيف', medium: 'متوسط', strong: 'قوي' },
      compressDescs: {
        light: 'أفضل جودة، تصغير بسيط',
        medium: 'توازن بين الجودة والحجم (مُستحسن)',
        strong: 'أصغر حجم ممكن، جودة صور أقل'
      },
      compressBtn: 'ضغط الملف', compressing: 'جارٍ الضغط…', currentSize: 'الحجم الحالي',
      compressNote: 'النصوص تبقى واضحة وقابلة للنسخ؛ الضغط يخص الصور داخل الملف.',
      alreadySmall: 'هذا الملف مضغوط أصلًا، لم نجد ما يمكن تصغيره أكثر. جرّب المستوى «قوي».',
      sizeChange: (a, b, p) => `${a} → ${b} (−${p}%)`,
      signature: 'توقيع', text: 'نص', date: 'تاريخ', mark: 'علامة',
      newSignature: 'توقيع جديد', drawHere: 'ارسم توقيعك هنا بإصبعك', clear: 'مسح', ink: 'لون الحبر',
      inks: { black: 'أسود', blue: 'أزرق' }, mySignatures: 'توقيعاتي', emptySignature: 'ارسم توقيعك أولًا',
      signHint: 'اضغط «توقيع»، ثم اسحبه إلى مكانه. اسحب الزاوية لتكبيره أو تصغيره.',
      fillHint: 'أضف نصًا أو تاريخًا، ثم اسحبه إلى مكانه. اضغط على النص لتعديله.',
      enterText: 'اكتب النص', textColor: 'اللون', check: 'صح', cross: 'خطأ',
      noItems: 'أضف توقيعًا أو نصًا أولًا', pageOf: (a, b) => `${a} / ${b}`, zoom: 'تكبير',
      removeItem: 'إزالة', resize: 'تغيير الحجم',
      format: 'الصيغة', quality: 'الدقة', qualities: { normal: 'عادية (150 dpi)', high: 'عالية (300 dpi)' },
      pagesToConvert: 'الصفحات', allPages: 'كل الصفحات', somePages: 'صفحات محددة',
      convertBtn: 'تحويل', converting: 'جارٍ التحويل…',
      lockIntro: 'ستُطلب كلمة السر عند فتح الملف في أي تطبيق.', passwordConfirm: 'أعد كتابة كلمة السر',
      passwordMismatch: 'كلمتا السر غير متطابقتين', passwordShort: 'كلمة السر قصيرة (4 أحرف على الأقل)',
      lockBtn: 'قفل الملف', forgetWarning: 'احفظ كلمة السر جيدًا: لا يمكن استرجاعها إذا نسيتها.',
      unlockIntro: 'هذا الملف كان محميًا وتم فتحه. احفظ نسخة منه بدون كلمة سر.',
      unlockBtn: 'إزالة كلمة السر',
      suffix: {
        merged: 'مدمج', extract: 'صفحات', part: 'جزء', organized: 'مرتب', compressed: 'مضغوط',
        signed: 'موقع', filled: 'معبأ', locked: 'محمي', unlocked: 'مفتوح', images: 'صور', pdf: 'PDF'
      },
      defaultCompression: 'مستوى الضغط الافتراضي', imagePageSize: 'حجم الصفحة عند تحويل الصور',
      suggest: 'اقترح ميزة', suggestCardBody: 'اقترحها علينا وسنعمل على إضافتها في أقرب تحديث.',
      suggestIntro: 'اكتب الميزة التي تحتاجها في التطبيق، وسنعمل على إضافتها في أقرب تحديث.',
      suggestPlaceholder: 'مثال: أريد إضافة علامة مائية على الصفحات…',
      suggestContact: 'بريدك أو رقم هاتفك (اختياري، لنخبرك عند إضافتها)', send: 'إرسال',
      suggestSent: 'شكرًا! وصلنا اقتراحك.', suggestFail: 'تعذّر الإرسال. تحقّق من الإنترنت وحاول مجددًا.',
      suggestEmail: 'إرسال عبر البريد الإلكتروني', suggestEmpty: 'اكتب اقتراحك أولًا',
      moreApps: 'تطبيقات أخرى', getApp: 'تحميل', privacyAds: 'الخصوصية والإعلانات'
    },
    fr: {
      langName: 'Français',
      openFile: 'Ouvrir un fichier', readerTitle: 'Lire des documents', readerDesc: 'Ouvrez PDF, Word, Excel et fichiers texte',
      toPdf: 'Convertir en PDF', converting: 'Conversion en PDF…', convertedPdf: 'PDF créé',
      search: 'Rechercher', searchPlaceholder: 'Rechercher dans le texte', noMatches: 'Aucun résultat', close: 'Fermer',
      noText: 'Ce PDF ne contient que des images : pas de texte à rechercher', fontSize: 'Taille du texte', emptyDoc: 'Ce document est vide',
      unsupportedDoc: 'Ce format ne s’ouvre pas encore (ancien Word .doc, ODT, PowerPoint). Enregistrez-le en DOCX ou PDF puis ouvrez-le.',
      unknownFile: 'Type de fichier inconnu', nothingShared: 'Aucun fichier reçu',
      tools: 'Outils', myFiles: 'Mes fichiers', openPdf: 'Ouvrir un PDF',
      emptyFilesTitle: 'Aucun fichier pour le moment',
      emptyFilesBody: 'Ouvrez un PDF, un Word ou un Excel, ou choisissez un outil. Vos fichiers apparaissent ici.',
      pages: (n) => (n <= 1 ? `${n} page` : `${n} pages`),
      toolNames: {
        merge: 'Fusionner', split: 'Diviser / extraire', organize: 'Organiser les pages', compress: 'Compresser',
        sign: 'Signer', fill: 'Texte et date', convert: 'Convertir', protect: 'Mot de passe',
        toImages: 'PDF en images', imagesToPdf: 'Images en PDF'
      },
      toolDescs: {
        merge: 'Réunir PDF et images en un seul fichier', split: 'Extraire des pages ou découper',
        organize: 'Réordonner, pivoter, supprimer', compress: 'Réduire la taille du fichier',
        sign: 'Signer au doigt sur n’importe quelle page', fill: 'Remplir un formulaire avec texte et date',
        convert: 'PDF en images et inversement', protect: 'Verrouiller ou déverrouiller un PDF',
        toImages: 'Chaque page devient une image JPG ou PNG', imagesToPdf: 'Réunir vos photos dans un PDF'
      },
      cancel: 'Annuler', done: 'Terminé', back: 'Retour', save: 'Enregistrer', delete: 'Supprimer', share: 'Partager', download: 'Télécharger',
      rename: 'Renommer', fileName: 'Nom du fichier', more: 'Plus', next: 'Suivante', previous: 'Précédente',
      settings: 'Paramètres', language: 'Langue', about: 'À propos', version: 'Version', developer: 'Développeur',
      privacyNote: 'Tout est traité sur votre appareil. Rien n’est envoyé en ligne.',
      privacyPolicy: 'Politique de confidentialité', contact: 'Nous contacter',
      processing: 'Traitement…', reading: 'Ouverture du fichier…', saving: 'Création du fichier…',
      errorGeneric: 'Une erreur est survenue, réessayez', install: 'Installer l’application',
      storageWarning: 'Stockage indisponible dans ce navigateur : téléchargez vos fichiers avant de fermer.',
      notPdf: 'Ce fichier n’est pas un PDF', damaged: 'Impossible d’ouvrir ce fichier. Il est peut-être endommagé.',
      errorImage: 'Impossible d’ouvrir cette image',
      passwordNeeded: 'Ce PDF est protégé. Saisissez son mot de passe :', password: 'Mot de passe',
      badPassword: 'Mot de passe incorrect', showPassword: 'Afficher',
      ready: 'Fichier prêt', filesReady: (n) => `${n} fichiers prêts`, savedToFiles: 'Enregistré dans « Mes fichiers »',
      preview: 'Aperçu', otherTools: 'Autre outil', downloadZip: 'Tout télécharger (ZIP)', shareAll: 'Tout partager',
      useTool: 'Utiliser un outil', chooseTool: 'Que voulez-vous faire avec ce fichier ?',
      deleteFile: 'Supprimer le fichier', confirmDeleteFile: 'Supprimer ce fichier de « Mes fichiers » ?', deleted: 'Supprimé',
      deleteAll: 'Supprimer tous les fichiers enregistrés', confirmDeleteAll: 'Supprimer définitivement tous les fichiers ?',
      addFiles: 'Ajouter des fichiers', addImages: 'Ajouter des images', image: 'Image',
      dragHint: 'Faites glisser la poignée pour changer l’ordre',
      needTwo: 'Ajoutez au moins deux fichiers', needOne: 'Ajoutez au moins une image',
      mergeBtn: (n) => `Fusionner ${n} fichiers`, makePdfBtn: (n) => (n === 1 ? 'Créer le PDF' : `Créer le PDF (${n} images)`),
      pageSize: 'Format de page', sizes: { a4: 'A4', letter: 'Letter', fit: 'Taille de l’image' },
      splitModes: { select: 'Choisir', each: 'Chaque page', ranges: 'Plages' },
      selectHint: 'Touchez les pages à extraire dans un seul fichier',
      eachHint: (n) => `${n} fichiers seront créés, un par page`,
      rangesHint: 'Exemple : 1-3, 5, 8-10. Chaque plage devient un fichier.',
      rangesInvalid: 'Plages incorrectes', selectAll: 'Tout sélectionner', selectNone: 'Tout désélectionner',
      extractBtn: (n) => (n ? `Extraire ${n} page${n > 1 ? 's' : ''}` : 'Choisissez des pages'), splitBtn: (n) => `Diviser en ${n} fichiers`,
      organizeHint: 'Appui long sur une page puis glissez-la pour la déplacer',
      rotate: 'Pivoter', rotateAll: 'Tout pivoter', reverse: 'Inverser l’ordre', deletePage: 'Supprimer la page',
      noPagesLeft: 'Il faut garder au moins une page', moveBefore: 'Avancer', moveAfter: 'Reculer',
      compressLevels: { light: 'Légère', medium: 'Moyenne', strong: 'Forte' },
      compressDescs: {
        light: 'Meilleure qualité, petite réduction',
        medium: 'Équilibre qualité / taille (recommandé)',
        strong: 'Taille minimale, images moins nettes'
      },
      compressBtn: 'Compresser', compressing: 'Compression…', currentSize: 'Taille actuelle',
      compressNote: 'Le texte reste net et sélectionnable : la compression porte sur les images du fichier.',
      alreadySmall: 'Ce fichier est déjà bien compressé. Essayez le niveau « Forte ».',
      sizeChange: (a, b, p) => `${a} → ${b} (−${p} %)`,
      signature: 'Signature', text: 'Texte', date: 'Date', mark: 'Coche',
      newSignature: 'Nouvelle signature', drawHere: 'Signez ici avec le doigt', clear: 'Effacer', ink: 'Encre',
      inks: { black: 'Noir', blue: 'Bleu' }, mySignatures: 'Mes signatures', emptySignature: 'Dessinez d’abord votre signature',
      signHint: 'Touchez « Signature », puis faites-la glisser. Tirez le coin pour la redimensionner.',
      fillHint: 'Ajoutez du texte ou la date, puis faites-le glisser. Touchez un texte pour le modifier.',
      enterText: 'Saisissez le texte', textColor: 'Couleur', check: 'Coche', cross: 'Croix',
      noItems: 'Ajoutez d’abord une signature ou un texte', pageOf: (a, b) => `${a} / ${b}`, zoom: 'Zoom',
      removeItem: 'Retirer', resize: 'Redimensionner',
      format: 'Format', quality: 'Résolution', qualities: { normal: 'Normale (150 dpi)', high: 'Haute (300 dpi)' },
      pagesToConvert: 'Pages', allPages: 'Toutes les pages', somePages: 'Certaines pages',
      convertBtn: 'Convertir', converting: 'Conversion…',
      lockIntro: 'Le mot de passe sera demandé à l’ouverture du fichier, dans n’importe quelle application.', passwordConfirm: 'Confirmez le mot de passe',
      passwordMismatch: 'Les mots de passe ne correspondent pas', passwordShort: 'Mot de passe trop court (4 caractères minimum)',
      lockBtn: 'Verrouiller', forgetWarning: 'Notez bien ce mot de passe : il ne peut pas être récupéré.',
      unlockIntro: 'Ce fichier était protégé et a été ouvert. Enregistrez une copie sans mot de passe.',
      unlockBtn: 'Retirer le mot de passe',
      suffix: {
        merged: 'fusionné', extract: 'pages', part: 'partie', organized: 'organisé', compressed: 'compressé',
        signed: 'signé', filled: 'rempli', locked: 'protégé', unlocked: 'déverrouillé', images: 'images', pdf: 'PDF'
      },
      defaultCompression: 'Compression par défaut', imagePageSize: 'Format des pages pour les images',
      suggest: 'Suggérer une fonctionnalité', suggestCardBody: 'Proposez-la : nous l’ajouterons dans une prochaine mise à jour.',
      suggestIntro: 'Décrivez la fonctionnalité dont vous avez besoin : nous travaillerons à l’ajouter rapidement.',
      suggestPlaceholder: 'Exemple : ajouter un filigrane sur les pages…',
      suggestContact: 'Votre e-mail ou téléphone (facultatif, pour vous prévenir)', send: 'Envoyer',
      suggestSent: 'Merci ! Votre suggestion est bien arrivée.', suggestFail: 'Envoi impossible. Vérifiez la connexion et réessayez.',
      suggestEmail: 'Envoyer par e-mail', suggestEmpty: 'Écrivez d’abord votre suggestion',
      moreApps: 'Autres applications', getApp: 'Installer', privacyAds: 'Confidentialité et annonces'
    },
    en: {
      langName: 'English',
      openFile: 'Open a file', readerTitle: 'Read documents', readerDesc: 'Open PDF, Word, Excel and text files',
      toPdf: 'Convert to PDF', converting: 'Converting to PDF…', convertedPdf: 'PDF created',
      search: 'Search', searchPlaceholder: 'Search in text', noMatches: 'No results', close: 'Close',
      noText: 'This PDF only has images: there is no text to search', fontSize: 'Text size', emptyDoc: 'This document is empty',
      unsupportedDoc: 'This format can’t be opened yet (old Word .doc, ODT, PowerPoint). Save it as DOCX or PDF, then open it.',
      unknownFile: 'Unknown file type', nothingShared: 'No file received',
      tools: 'Tools', myFiles: 'My files', openPdf: 'Open a PDF',
      emptyFilesTitle: 'No files yet',
      emptyFilesBody: 'Open a PDF, Word or Excel file, or pick a tool. Your files appear here.',
      pages: (n) => (n === 1 ? '1 page' : `${n} pages`),
      toolNames: {
        merge: 'Merge', split: 'Split / extract', organize: 'Organize pages', compress: 'Compress',
        sign: 'Sign', fill: 'Text & date', convert: 'Convert', protect: 'Password',
        toImages: 'PDF to images', imagesToPdf: 'Images to PDF'
      },
      toolDescs: {
        merge: 'Combine PDFs and images into one file', split: 'Extract pages or split the file',
        organize: 'Reorder, rotate and delete pages', compress: 'Make the file smaller',
        sign: 'Sign with your finger on any page', fill: 'Fill in forms with text and dates',
        convert: 'PDF to images and back', protect: 'Lock a PDF with a password or unlock it',
        toImages: 'Every page becomes a JPG or PNG image', imagesToPdf: 'Put your photos in one PDF'
      },
      cancel: 'Cancel', done: 'Done', back: 'Back', save: 'Save', delete: 'Delete', share: 'Share', download: 'Download',
      rename: 'Rename', fileName: 'File name', more: 'More', next: 'Next', previous: 'Previous',
      settings: 'Settings', language: 'Language', about: 'About', version: 'Version', developer: 'Developer',
      privacyNote: 'Everything is processed on your device. Nothing is uploaded.',
      privacyPolicy: 'Privacy policy', contact: 'Contact us',
      processing: 'Processing…', reading: 'Opening the file…', saving: 'Creating the file…',
      errorGeneric: 'Something went wrong, please try again', install: 'Install app',
      storageWarning: 'Storage is unavailable in this browser: download your files before closing.',
      notPdf: 'This file is not a PDF', damaged: 'This file could not be opened. It may be damaged.',
      errorImage: 'This image could not be opened',
      passwordNeeded: 'This PDF is password-protected. Enter its password:', password: 'Password',
      badPassword: 'Wrong password', showPassword: 'Show',
      ready: 'Your file is ready', filesReady: (n) => `${n} files ready`, savedToFiles: 'Saved in “My files”',
      preview: 'Preview', otherTools: 'Another tool', downloadZip: 'Download all (ZIP)', shareAll: 'Share all',
      useTool: 'Use a tool', chooseTool: 'What do you want to do with this file?',
      deleteFile: 'Delete file', confirmDeleteFile: 'Delete this file from “My files”?', deleted: 'Deleted',
      deleteAll: 'Delete all saved files', confirmDeleteAll: 'Permanently delete every file in “My files”?',
      addFiles: 'Add files', addImages: 'Add images', image: 'Image',
      dragHint: 'Drag the handle to change the order',
      needTwo: 'Add at least two files to merge', needOne: 'Add at least one image',
      mergeBtn: (n) => `Merge ${n} files`, makePdfBtn: (n) => (n === 1 ? 'Create PDF' : `Create PDF from ${n} images`),
      pageSize: 'Page size', sizes: { a4: 'A4', letter: 'Letter', fit: 'Image size' },
      splitModes: { select: 'Pick pages', each: 'Every page', ranges: 'Ranges' },
      selectHint: 'Tap the pages to extract into one file',
      eachHint: (n) => `${n} files will be created, one per page`,
      rangesHint: 'Example: 1-3, 5, 8-10. Each range becomes its own file.',
      rangesInvalid: 'Invalid ranges', selectAll: 'Select all', selectNone: 'Select none',
      extractBtn: (n) => (n ? `Extract ${n} page${n > 1 ? 's' : ''}` : 'Pick pages'), splitBtn: (n) => `Split into ${n} files`,
      organizeHint: 'Long-press a page, then drag it to move it',
      rotate: 'Rotate', rotateAll: 'Rotate all', reverse: 'Reverse order', deletePage: 'Delete page',
      noPagesLeft: 'At least one page must remain', moveBefore: 'Move earlier', moveAfter: 'Move later',
      compressLevels: { light: 'Light', medium: 'Medium', strong: 'Strong' },
      compressDescs: {
        light: 'Best quality, small reduction',
        medium: 'Balance of quality and size (recommended)',
        strong: 'Smallest file, softer images'
      },
      compressBtn: 'Compress', compressing: 'Compressing…', currentSize: 'Current size',
      compressNote: 'Text stays sharp and selectable: compression applies to the images inside the file.',
      alreadySmall: 'This file is already well compressed. Try the “Strong” level.',
      sizeChange: (a, b, p) => `${a} → ${b} (−${p}%)`,
      signature: 'Signature', text: 'Text', date: 'Date', mark: 'Mark',
      newSignature: 'New signature', drawHere: 'Sign here with your finger', clear: 'Clear', ink: 'Ink',
      inks: { black: 'Black', blue: 'Blue' }, mySignatures: 'My signatures', emptySignature: 'Draw your signature first',
      signHint: 'Tap “Signature”, then drag it into place. Drag the corner to resize it.',
      fillHint: 'Add text or a date, then drag it into place. Tap a text to edit it.',
      enterText: 'Type the text', textColor: 'Colour', check: 'Tick', cross: 'Cross',
      noItems: 'Add a signature or some text first', pageOf: (a, b) => `${a} / ${b}`, zoom: 'Zoom',
      removeItem: 'Remove', resize: 'Resize',
      format: 'Format', quality: 'Resolution', qualities: { normal: 'Normal (150 dpi)', high: 'High (300 dpi)' },
      pagesToConvert: 'Pages', allPages: 'All pages', somePages: 'Some pages',
      convertBtn: 'Convert', converting: 'Converting…',
      lockIntro: 'The password will be asked whenever the file is opened, in any app.', passwordConfirm: 'Repeat the password',
      passwordMismatch: 'The passwords do not match', passwordShort: 'Password too short (at least 4 characters)',
      lockBtn: 'Lock file', forgetWarning: 'Keep this password safe: it cannot be recovered.',
      unlockIntro: 'This file was protected and is now open. Save a copy without a password.',
      unlockBtn: 'Remove password',
      suffix: {
        merged: 'merged', extract: 'pages', part: 'part', organized: 'organized', compressed: 'compressed',
        signed: 'signed', filled: 'filled', locked: 'locked', unlocked: 'unlocked', images: 'images', pdf: 'PDF'
      },
      defaultCompression: 'Default compression', imagePageSize: 'Page size for images',
      suggest: 'Suggest a feature', suggestCardBody: 'Tell us and we will work to add it in an upcoming update.',
      suggestIntro: 'Describe the feature you need in the app, and we will work to add it soon.',
      suggestPlaceholder: 'Example: I would like to add a watermark to pages…',
      suggestContact: 'Your e-mail or phone (optional, so we can tell you when it is ready)', send: 'Send',
      suggestSent: 'Thank you! We received your suggestion.', suggestFail: 'Could not send. Check your connection and try again.',
      suggestEmail: 'Send by e-mail', suggestEmpty: 'Write your suggestion first',
      moreApps: 'More apps', getApp: 'Get', privacyAds: 'Privacy & ads'
    }
  };

  const RTL = new Set(['ar', 'he', 'fa', 'ur']);
  let lang = 'ar';

  function pickInitial(cfgDefault, available, saved) {
    if (saved && available.includes(saved)) return saved;
    if (cfgDefault && cfgDefault !== 'auto' && available.includes(cfgDefault)) return cfgDefault;
    const nav = (navigator.languages || [navigator.language || '']).map((l) => String(l).slice(0, 2).toLowerCase());
    for (const l of nav) if (available.includes(l)) return l;
    return available.includes('ar') ? 'ar' : available[0];
  }

  function setLang(l) {
    lang = STRINGS[l] ? l : 'en';
    document.documentElement.lang = lang;
    document.documentElement.dir = RTL.has(lang) ? 'rtl' : 'ltr';
  }

  function t(key, ...args) {
    const parts = key.split('.');
    let v = STRINGS[lang];
    for (const p of parts) v = v && v[p];
    if (v == null) { v = STRINGS.en; for (const p of parts) v = v && v[p]; }
    return typeof v === 'function' ? v(...args) : v == null ? key : v;
  }

  const locale = () => ({ ar: 'ar-MA', fr: 'fr-FR', en: 'en-GB' }[lang] || lang);

  window.I18n = { STRINGS, setLang, t, pickInitial, get lang() { return lang; }, locale };
})();

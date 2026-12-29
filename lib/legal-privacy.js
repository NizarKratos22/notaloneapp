// The privacy page. It lists what store.js, check.js, signin.js, calls.js and shop.js really keep: change it together with them.
export default {
  tone: 'derja',
  title: { en: 'Your privacy', fr: 'Ta vie privée', ar: 'خصوصيتك', tn: 'خصوصيتك' },
  lead: {
    en: 'What Orkali knows about you, who sees it, and when it is erased.',
    fr: 'Ce qu’Orkali sait de toi, qui le voit, et quand c’est effacé.',
    ar: 'ما تعرفه أوركالي عنك، ومن يراه، ومتى يُحذف.',
    tn: 'شنوة تعرف أوركالي عليك، شكون يشوفو، ووقتاش يتفسخ.',
  },
  sections: [
    {
      id: 'who',
      h: { en: 'Who is responsible', fr: 'Qui est responsable', ar: 'من المسؤول', tn: 'شكون المسؤول' },
      body: [
        {
          if: 'seller',
          en: 'This is who is responsible for your data:',
          fr: 'Voici qui est responsable de tes données :',
          ar: 'المسؤول عن بياناتك هو:',
          tn: 'هذا المسؤول على معلوماتك:',
        },
        { if: 'seller', part: 'seller' },
        {
          if: '!seller',
          en: 'The name, address, phone and email of whoever is responsible for Orkali are not filled in yet. They have to be shown here before Orkali opens.',
          fr: 'Le nom, l’adresse, le téléphone et l’e-mail du responsable d’Orkali ne sont pas encore indiqués. Ils doivent apparaître ici avant l’ouverture.',
          ar: 'لم نُضف بعد اسم المسؤول عن أوركالي وعنوانه وهاتفه وبريده. يجب أن تظهر هنا قبل افتتاح أوركالي.',
          tn: 'اسم المسؤول على أوركالي وعنوانو وتليفونو والإيميل متاعو مازلنا ما حطّيناهمش. لازم يظهرو هنا قبل ما تتحل أوركالي.',
        },
        {
          if: 'host',
          en: 'Our server is run by {host}.',
          fr: 'Notre serveur est hébergé par {host}.',
          ar: 'خادم أوركالي مستضاف لدى {host}.',
          tn: 'السيرفر متاعنا عند {host}.',
        },
        {
          if: '!host',
          en: 'Also missing here: the company that hosts our server, and its country.',
          fr: 'Il manque aussi l’entreprise qui héberge notre serveur, et son pays.',
          ar: 'وينقص هنا أيضًا: الشركة التي تستضيف خادمنا وبلدها.',
          tn: 'ومازال ناقص هنا زادة: الشركة اللي فيها السيرفر متاعنا وبلادها.',
        },
        {
          if: 'declared',
          en: 'Our declaration to the INPDP, the Tunisian authority for personal data: {inpdp}.',
          fr: 'Notre déclaration à l’INPDP, l’Instance nationale de protection des données personnelles : {inpdp}.',
          ar: 'تصريحنا لدى الهيئة الوطنية لحماية المعطيات الشخصية (INPDP): {inpdp}.',
          tn: 'التصريح متاعنا عند الهيئة الوطنية لحماية المعطيات الشخصية (INPDP): {inpdp}.',
        },
        {
          if: '!declared',
          en: 'Also missing here: our declaration to the INPDP, the Tunisian authority for personal data.',
          fr: 'Il manque aussi notre déclaration à l’INPDP, l’Instance nationale de protection des données personnelles.',
          ar: 'وينقص هنا أيضًا: تصريحنا لدى الهيئة الوطنية لحماية المعطيات الشخصية (INPDP).',
          tn: 'ومازال ناقص هنا زادة: التصريح متاعنا للهيئة الوطنية لحماية المعطيات الشخصية (INPDP).',
        },
        {
          en: 'In Tunisia, your personal data is protected by organic law 2004-63.',
          fr: 'En Tunisie, tes données personnelles sont protégées par la loi organique 2004-63.',
          ar: 'في تونس، يحمي القانون الأساسي عدد 63 لسنة 2004 معطياتك الشخصية.',
          tn: 'في تونس، القانون الأساسي عدد 63 لسنة 2004 يحمي معلوماتك الشخصية.',
        },
      ],
    },
    {
      id: 'kept',
      h: { en: 'What we keep, why, and for how long', fr: 'Ce qu’on garde, pourquoi, et jusqu’à quand', ar: 'ما نحتفظ به، ولماذا، وإلى متى', tn: 'شنوة نخلّيو عندنا، علاش، ولوقتاش' },
      body: [
        {
          en: 'Deleting your account erases almost everything at once. What stays is written below.',
          fr: 'Supprimer ton compte efface presque tout, tout de suite. Ce qui reste est écrit ci-dessous.',
          ar: 'حذف حسابك يمحو كل شيء تقريبًا على الفور. أما ما يبقى فمذكور أدناه.',
          tn: 'كي تفسخ حسابك، تقريبا كل شي يتفسخ في وقتها. واللي يقعد مكتوب هنا.',
        },
        { rows: [
          {
            h: { en: 'Your sign-in', fr: 'Ta connexion', ar: 'دخولك إلى أوركالي', tn: 'الدخول متاعك' },
            p: {
              en: 'Your email, if you sign in by email or with Google. An account number, if you use Google, Facebook or Apple. The day you joined, the last day you opened Orkali, and the state of your account. This is how we recognise you.',
              fr: 'Ton e-mail, si tu passes par l’e-mail ou par Google. Un numéro de compte, si tu passes par Google, Facebook ou Apple. Le jour de ton arrivée, le dernier jour où tu as ouvert Orkali et l’état de ton compte. C’est ce qui nous permet de te reconnaître.',
              ar: 'بريدك الإلكتروني، إذا دخلت به أو بحساب Google. ورقم حساب، إذا دخلت بحساب Google أو Facebook أو Apple. ويوم انضمامك، وآخر يوم فتحت فيه أوركالي، وحالة حسابك. بهذا نتعرف عليك.',
              tn: 'الإيميل متاعك، كان تدخل بيه ولّا بـGoogle. ونومرو حساب، كان تدخل بـGoogle ولّا Facebook ولّا Apple. ونهار اللي جيت، وآخر نهار حلّيت فيه أوركالي، وحالة حسابك. هكّا نعرفوك.',
            },
            until: {
              en: 'Erased with your account. Each sign-in lasts {sessionDays} days at most.',
              fr: 'Effacé avec ton compte. Une connexion dure {sessionDays} jours au maximum.',
              ar: 'يُحذف مع حسابك. وتنتهي كل جلسة دخول بعد {sessionDays} يومًا على الأكثر.',
              tn: 'يتفسخ مع حسابك. وكل دخول يقعد {sessionDays} يوم بالأكثر.',
            },
          },
          {
            h: { en: 'Your birth date', fr: 'Ta date de naissance', ar: 'تاريخ ولادتك', tn: 'تاريخ ولادتك' },
            p: {
              en: 'To know that you are 18 or over. If you are under 18, we do not keep the date and we close the account.',
              fr: 'Pour savoir si tu as 18 ans ou plus. Si tu as moins, on ne garde pas la date et on ferme le compte.',
              ar: 'لنعرف أن عمرك 18 سنة أو أكثر. إذا كان أقل، لا نحتفظ بالتاريخ ونغلق الحساب.',
              tn: 'باش نعرفو اللي عمرك 18 سنة ولّا أكثر. كان أقل، ما نخلّيوش التاريخ عندنا ونسكّرو الحساب.',
            },
            until: { en: 'Erased with your account.', fr: 'Effacée avec ton compte.', ar: 'يُحذف مع حسابك.', tn: 'يتفسخ مع حسابك.' },
          },
          {
            if: '!amazon',
            h: { en: 'Your selfie', fr: 'Ton selfie', ar: 'صورة السيلفي', tn: 'السيلفي متاعك' },
            p: {
              en: 'For the 18+ check, and to see that your answer woman or man fits and that a profile picture is really you. Nothing else. It is kept encrypted while it waits for our team. After that we keep only the result and its date.',
              fr: 'Pour la vérification 18+, et pour voir que ta réponse femme ou homme correspond et qu’une photo de profil est bien toi. Rien d’autre. Il est gardé chiffré en attendant notre équipe. Ensuite, on garde seulement le résultat et sa date.',
              ar: 'للتحقق من العمر، ولنتأكد أن إجابتك امرأة أو رجل مطابقة وأن صورة الملف صورتك فعلًا. لا غير. تُحفظ مشفّرة إلى أن يراها فريقنا. بعد ذلك نحتفظ بالنتيجة وتاريخها فقط.',
              tn: 'للتثبّت من العمر، وباش نشوفو اللي جوابك مرا ولّا راجل يواتي واللي تصويرة البروفيل متاعك بالحق. وبرك. يتخبّى مشفّر حتى يشوفو الفريق متاعنا. من بعد نخلّيو كان النتيجة وتاريخها.',
            },
            until: { en: 'Erased as soon as our team has decided.', fr: 'Effacé dès que notre équipe a décidé.', ar: 'تُحذف فور قرار فريقنا.', tn: 'يتفسخ كي الفريق متاعنا يقرر.' },
          },
          {
            if: 'amazon',
            h: { en: 'Your selfies', fr: 'Tes selfies', ar: 'صور السيلفي', tn: 'السيلفيات متاعك' },
            p: {
              en: 'Three photos of your face while you follow three moves. We use them to see that you are an adult, that a real person is there, that your answer woman or man fits, that a profile picture is really you, and that nothing in the photos is forbidden. Amazon looks first, and our team when it is not clear. They are kept encrypted: while they wait for our team, or for up to {selfieDays} days when Amazon said yes, so that our team can look again. The age Amazon guessed is kept and erased with them. After that we keep only the result and its date.',
              fr: 'Trois photos de ton visage pendant que tu suis trois mouvements. Elles servent à voir que tu es adulte, qu’une vraie personne est là, que ta réponse femme ou homme correspond, qu’une photo de profil est bien toi, et que rien d’interdit n’est visible. Amazon regarde d’abord, et notre équipe quand ce n’est pas clair. Elles sont gardées chiffrées : en attendant notre équipe, ou jusqu’à {selfieDays} jours si Amazon a dit oui, pour que notre équipe puisse les revoir. L’âge estimé par Amazon est gardé et effacé avec elles. Ensuite, on garde seulement le résultat et sa date.',
              ar: 'ثلاث صور لوجهك بينما تتبع ثلاث حركات. نستخدمها لنرى أنك بالغ، وأن أمامنا شخصًا حقيقيًا، وأن إجابتك امرأة أو رجل مطابقة، وأن صورة الملف صورتك فعلًا، وأن الصور خالية من أي شيء ممنوع. تنظر Amazon أولًا، ثم فريقنا إذا لم يكن الأمر واضحًا. تُحفظ مشفّرة: إلى أن يراها فريقنا، أو حتى {selfieDays} أيام إذا وافقت Amazon، ليتمكن فريقنا من مراجعتها. ويُحفظ العمر الذي قدّرته Amazon ويُحذف معها. بعد ذلك نحتفظ بالنتيجة وتاريخها فقط.',
              tn: 'ثلاثة تصاور لوجهك وإنتي تعمل في ثلاثة حركات. بيهم نشوفو اللي إنتي كبير، اللي فمّا شخص بالحق، اللي جوابك مرا ولّا راجل يواتي، اللي تصويرة البروفيل متاعك بالحق، واللي ما فمّا حتى شي ممنوع في التصاور. Amazon تشوف الأول، والفريق متاعنا كي ما يكونش واضح. يتخبّاو مشفّرين: حتى يشوفهم الفريق، ولّا حتى لـ{selfieDays} أيام كان Amazon قالت إي، باش الفريق ينجم يعاود يشوفهم. والعمر اللي قدّرتو Amazon يتخبّى ويتفسخ معاهم. من بعد نخلّيو كان النتيجة وتاريخها.',
            },
            until: { en: 'Erased as soon as our team has decided, or {selfieDays} days after Amazon said yes at the latest.', fr: 'Effacés dès que notre équipe a décidé, ou au plus tard {selfieDays} jours après l’accord d’Amazon.', ar: 'تُحذف فور قرار فريقنا، أو خلال {selfieDays} أيام على الأكثر بعد قبول Amazon.', tn: 'يتفسخو كي الفريق متاعنا يقرر، ولّا بعد {selfieDays} أيام بالكثير من وقت اللي Amazon قالت إي.' },
          },
          {
            h: { en: 'Your profile picture', fr: 'Ta photo de profil', ar: 'صورة ملفك', tn: 'تصويرة البروفيل متاعك' },
            p: {
              en: 'Only if you add one. We check that it is you and that it follows the rules. Then the person in a call with you sees it when your camera is off.',
              fr: 'Seulement si tu en ajoutes une. On vérifie que c’est toi et qu’elle respecte les règles. Ensuite, la personne en appel avec toi la voit quand ta caméra est coupée.',
              ar: 'فقط إذا أضفتها. نتحقق من أنها صورتك وأنها تحترم القواعد. بعد ذلك يراها من هو في مكالمة معك عندما تكون الكاميرا مغلقة.',
              tn: 'كان تزيدها إنتي برك. نتثبّتو اللي هي متاعك وتحترم القواعد. ومن بعد اللي معاك في المكالمة يشوفها كي تبدا الكاميرا مسكّرة.',
            },
            until: { en: 'Erased when you remove it in {ui_account}, or with your account.', fr: 'Effacée quand tu la retires dans {ui_account}, ou avec ton compte.', ar: 'تُحذف عندما تزيلها من {ui_account}، أو مع حسابك.', tn: 'تتفسخ كي تنحّيها من {ui_account}، ولّا مع حسابك.' },
          },
          {
            h: { en: 'Your profile', fr: 'Ton profil', ar: 'ملفك الشخصي', tn: 'البروفيل متاعك' },
            p: {
              en: 'Your first name or nickname, your answer (woman, man or no answer), your languages and your interests. We use them to find you people to meet.',
              fr: 'Ton prénom ou ton pseudo, ta réponse (femme, homme ou pas de réponse), tes langues et tes centres d’intérêt. Ça sert à te trouver des gens à rencontrer.',
              ar: 'اسمك الأول أو المستعار، وإجابتك (امرأة أو رجل أو دون إجابة)، ولغاتك واهتماماتك. نستخدمها لنجد لك أشخاصًا تلتقي بهم.',
              tn: 'اسمك ولّا تربيجتك، وجوابك (مرا، راجل، ولّا من غير جواب)، واللغات اللي تحكيها والحاجات اللي تحبها. بيهم نلقاولك شكون تقابل.',
            },
            until: { en: 'Erased with your account.', fr: 'Effacé avec ton compte.', ar: 'يُحذف مع حسابك.', tn: 'يتفسخ مع حسابك.' },
          },
          {
            h: { en: 'What you agreed to', fr: 'Ce que tu as accepté', ar: 'ما وافقت عليه', tn: 'الحاجات اللي قبلتها' },
            p: {
              en: 'Which text, which version, in which language and when. It is our proof.',
              fr: 'Quel texte, quelle version, dans quelle langue et quand. C’est notre preuve.',
              ar: 'أي نص، وأي نسخة، وبأي لغة، ومتى. هذا هو دليلنا.',
              tn: 'أناهو النص، أناهي النسخة، بأناهي لغة ووقتاش. هذا الدليل متاعنا.',
            },
            until: { en: 'Erased with your account.', fr: 'Effacé avec ton compte.', ar: 'يُحذف مع حسابك.', tn: 'يتفسخ مع حسابك.' },
          },
          {
            h: { en: 'Meetings and blocks', fr: 'Tes rencontres et tes blocages', ar: 'اللقاءات والحظر', tn: 'المقابلات والبلوكاج' },
            p: {
              en: 'Which two accounts met and when, never what was said or shown in the call. This is what lets you report someone after a call. Also who blocked whom, and how many people you met that day.',
              fr: 'Quels comptes se sont croisés et quand, jamais ce qui s’est dit ou montré pendant l’appel. C’est ce qui permet de signaler quelqu’un après un appel. Et aussi qui a bloqué qui, et ton nombre de rencontres du jour.',
              ar: 'أي حسابين التقيا ومتى، لا ما قيل ولا ما ظهر في المكالمة. هذا ما يسمح لك بالإبلاغ بعد المكالمة. وأيضًا من حظر من، وعدد لقاءاتك في اليوم.',
              tn: 'أناهم الزوز حسابات اللي تقابلو ووقتاش، وعمرنا ما نكتبو شنوة تقال ولّا شنوة ظهر في المكالمة. هكّا تنجم تبلّغ بعد المكالمة. وزادة شكون بلوكا شكون، وقدّاش من واحد قابلت في النهار.',
            },
            until: {
              en: 'Meetings are erased after {recentDays} days. Deleting your account erases the blocks you made. Blocks and reports against you stay under an internal number, with a code that recognises you if you come back.',
              fr: 'Les rencontres sont effacées après {recentDays} jours. Supprimer ton compte efface les blocages que tu as faits. Ceux qui te visent, et les signalements, restent sous un numéro interne, avec un code qui te reconnaît si tu reviens.',
              ar: 'تُحذف اللقاءات بعد {recentDays} يومًا. وحذف حسابك يمحو الحظر الذي وضعته أنت. أما الحظر والبلاغات ضدك فتبقى تحت رقم داخلي، مع رمز نتعرف به عليك إذا عدت.',
              tn: 'المقابلات يتفسخو بعد {recentDays} يوم. وكي تفسخ حسابك، يتفسخ معاه البلوكاج اللي عملتو إنتي. أما البلوكاج والبلاغات اللي عليك يقعدو تحت نومرو داخلي، ومعاهم كود نعرفوك بيه كان ترجع.',
            },
          },
          {
            h: { en: 'Your messages', fr: 'Tes messages', ar: 'رسائلك', tn: 'الميساجات متاعك' },
            p: {
              en: 'What you write to someone you met, when, and whether it was read. Kept encrypted. Our team reads messages only when one of the two reports the other, and then only the last five from the reported person. What you write during a call goes straight to the other person and is not saved: only the last five lines of each of you stay in memory for up to {lineMinutes} minutes, in case of a report.',
              fr: 'Ce que tu écris à quelqu’un que tu as croisé, quand, et si c’est lu. Gardé chiffré. Notre équipe ne lit des messages que si l’un de vous signale l’autre, et seulement les cinq derniers de la personne signalée. Ce que tu écris pendant un appel va directement à l’autre personne et n’est pas enregistré : seules les cinq dernières lignes de chacun restent en mémoire, {lineMinutes} minutes au plus, en cas de signalement.',
              ar: 'ما تكتبه لشخص التقيته، ومتى، وهل قُرئ. تُحفظ الرسائل مشفّرة. لا يقرأ فريقنا الرسائل إلا إذا أبلغ أحدكما عن الآخر، وعندئذ يقرأ فقط آخر خمس رسائل من الشخص المبلَّغ عنه. أما ما تكتبه أثناء المكالمة فيصل مباشرة إلى الشخص الآخر ولا يُحفظ: تبقى فقط آخر خمسة أسطر من كل منكما في الذاكرة لمدة {lineMinutes} دقيقة على الأكثر، تحسبًا لأي بلاغ.',
              tn: 'شنوة تكتب لشخص قابلتو، وقتاش، وكان تقرا. تتخبّى مشفّرة. الفريق متاعنا ما يقرا الميساجات كان كي واحد منكم يبلّغ على الآخر، ووقتها يقرا كان آخر خمسة من اللي تبلّغ عليه. واللي تكتبو في وسط المكالمة يمشي طول للآخر وما يتسجّلش: يقعدو كان آخر خمسة سطور من كل واحد في الذاكرة، {lineMinutes} دقيقة بالكثير، كان صار تبليغ.',
            },
            until: { en: 'Erased {recentDays} days after your last call with each other at the latest, when one of you blocks or reports the other, or with either account.', fr: 'Effacés au plus tard {recentDays} jours après votre dernier appel ensemble, quand l’un de vous bloque ou signale l’autre, ou avec l’un des deux comptes.', ar: 'تُحذف بعد {recentDays} يومًا على الأكثر من آخر مكالمة بينكما، أو عندما يحظر أحدكما الآخر أو يبلّغ عنه، أو مع أحد الحسابين.', tn: 'يتفسخو بعد {recentDays} يوم بالأكثر من آخر مكالمة بيناتكم، ولّا كي واحد منكم يبلوكي الآخر ولّا يبلّغ عليه، ولّا مع واحد من الزوز حسابات.' },
          },
          {
            h: { en: 'Reports', fr: 'Les signalements', ar: 'البلاغات', tn: 'البلاغات' },
            p: {
              en: 'Who reported whom, why and when, and the last five messages the reported person wrote to the one who reports. They protect everyone else.',
              fr: 'Qui a signalé qui, pourquoi et quand, et les cinq derniers messages écrits par la personne signalée à celle qui signale. Ça protège les autres.',
              ar: 'من أبلغ عمّن، ولماذا، ومتى، وآخر خمس رسائل كتبها الشخص المبلَّغ عنه إلى من أبلغ. هذا يحمي الآخرين.',
              tn: 'شكون بلّغ على شكون، علاش ووقتاش، وآخر خمسة ميساجات كتبهم اللي تبلّغ عليه للي بلّغ. هذا يحمي الناس الأخرى.',
            },
            until: {
              en: 'No end date is set yet. When an account is deleted, only an internal number remains.',
              fr: 'Aucune date de fin n’est encore fixée. Quand un compte est supprimé, il n’en reste qu’un numéro interne.',
              ar: 'لم نحدد بعد تاريخًا لحذفها. وعند حذف حساب، لا يبقى منه إلا رقم داخلي.',
              tn: 'مازلنا ما حدّدناش وقتاش يتفسخو. وكي حساب يتفسخ، ما يقعد منّو كان نومرو داخلي.',
            },
          },
          {
            h: { en: 'Gems, VIP and purchases', fr: 'Gemmes, VIP et achats', ar: 'الجواهر وVIP والمشتريات', tn: 'الجواهر والـVIP والشريات' },
            p: {
              en: 'Your balance and every movement. For each purchase: the product, the price, the date, the payment company, its reference, the way you paid, your language and the version of the terms. Payments that were started and never finished are kept too.',
              fr: 'Ton solde et chaque mouvement. Pour chaque achat : le produit, le prix, la date, l’entreprise de paiement, sa référence, le moyen de paiement, ta langue et la version des conditions. Les paiements commencés et jamais terminés sont gardés aussi.',
              ar: 'رصيدك وكل حركة فيه. ولكل عملية شراء: المنتج والسعر والتاريخ وشركة الدفع ورقم العملية لديها وطريقة الدفع ولغتك ونسخة الشروط. ونحتفظ أيضًا بالدفعات التي بدأت ولم تكتمل.',
              tn: 'قدّاش عندك وكل حركة. ولكل شرية: شنوة شريت، السوم، التاريخ، شركة الخلاص، نومرو العملية عندها، كيفاش خلّصت، لغتك ونسخة الشروط. ونخلّيو زادة الخلاص اللي تبدا وما كملش.',
            },
            until: {
              en: 'Balance and movements are erased with your account. Purchases stay in our books, detached from your account. No end date is set yet.',
              fr: 'Le solde et les mouvements sont effacés avec ton compte. Les achats restent dans notre comptabilité, détachés de ton compte. Aucune date de fin n’est encore fixée.',
              ar: 'يُحذف الرصيد والحركات مع حسابك. وتبقى المشتريات في سجلاتنا المالية دون ربطها بحسابك. ولم نحدد بعد تاريخًا لحذفها.',
              tn: 'الجواهر والحركات يتفسخو مع حسابك. والشريات يقعدو في المحاسبة متاعنا، مفصولين على حسابك. ومازلنا ما حدّدناش وقتاش يتفسخو.',
            },
          },
          {
            h: { en: 'Paused and closed accounts', fr: 'Les comptes suspendus ou fermés', ar: 'الحسابات الموقوفة والمغلقة', tn: 'الحسابات الموقّفة والمسكّرة' },
            p: {
              en: 'A code worked out from your email and your sign-in number. It lets us recognise someone who was removed, or whom our team asked for a new check, even without keeping their address. A closed account keeps its email until you delete the account.',
              fr: 'Un code calculé à partir de ton e-mail et de ton numéro de connexion. Il sert à reconnaître une personne exclue, ou à qui notre équipe a demandé une nouvelle vérification, même sans garder son adresse. Un compte fermé garde son e-mail jusqu’à ce que tu supprimes le compte.',
              ar: 'رمز محسوب من بريدك ومن رقم دخولك. نتعرف به على من استبعدناه، أو من طلب منه فريقنا تحققًا جديدًا، حتى دون الاحتفاظ ببريده. ويحتفظ الحساب المغلق ببريده إلى أن تحذف الحساب.',
              tn: 'كود محسوب من الإيميل متاعك ومن نومرو الدخول. بيه نعرفو اللي خرّجناه، ولّا اللي الفريق متاعنا طلب منّو تثبّت جديد، حتى من غير ما نخلّيو الإيميل متاعو. والحساب المسكّر يقعد فيه الإيميل حتى لين تفسخ الحساب.',
            },
            until: {
              en: 'Stays even after the account is deleted. Erased if you pass the 18+ check again.',
              fr: 'Reste même après la suppression du compte. Effacé si une nouvelle vérification 18+ est validée.',
              ar: 'يبقى حتى بعد حذف الحساب. ويُحذف إذا اجتزت التحقق من العمر من جديد.',
              tn: 'يقعد حتى بعد ما الحساب يتفسخ. ويتفسخ كان تتعدّى في التثبّت من العمر مرة أخرى.',
            },
          },
          {
            h: { en: 'Safety copies', fr: 'Les copies de sauvegarde', ar: 'النسخ الاحتياطية', tn: 'النسخ الاحتياطية' },
            p: { en: 'We copy the database every day, without the selfies, in case something breaks.', fr: 'On copie la base de données chaque jour, sans les selfies, en cas de panne.', ar: 'ننسخ قاعدة البيانات كل يوم، من دون صور السيلفي، تحسبًا لأي عطل.', tn: 'كل نهار نعملو نسخة من كل شي، من غير السيلفيات، كان يصير عطب.' },
            until: { en: 'Each copy is erased after {backupDays} days. Until then, what you deleted is still in it.', fr: 'Chaque copie est effacée après {backupDays} jours. D’ici là, ce que tu as supprimé y reste.', ar: 'تُحذف كل نسخة بعد {backupDays} يومًا. وحتى ذلك الحين يبقى فيها ما حذفته.', tn: 'كل نسخة تتفسخ بعد {backupDays} يوم. وحتى لوقتها، اللي فسختو يقعد فيها.' },
          },
          {
            h: { en: 'Your internet address (IP)', fr: 'Ton adresse internet (IP)', ar: 'عنوانك على الإنترنت (IP)', tn: 'عنوانك في الأنترنات (IP)' },
            p: {
              en: 'When you sign in or ask for a code by email, we remember this address for a short while to stop abuse. We never write it in our database.',
              fr: 'Quand tu te connectes ou demandes un code par e-mail, on retient cette adresse un court moment pour bloquer les abus. On ne l’écrit jamais dans notre base de données.',
              ar: 'عندما تدخل أو تطلب رمزًا بالبريد، نتذكر هذا العنوان لوقت قصير لمنع سوء الاستخدام. ولا نكتبه أبدًا في قاعدة بياناتنا.',
              tn: 'كي تدخل ولّا تطلب كود بالإيميل، نتفكّرو العنوان هذا شوية وقت باش حد ما يبالغ في الطلبات. وعمرنا ما نكتبوه في قاعدة البيانات متاعنا.',
            },
            until: { en: 'Forgotten within {ipMinutes} minutes.', fr: 'Oubliée au bout de {ipMinutes} minutes au maximum.', ar: 'ننساه خلال {ipMinutes} دقيقة على الأكثر.', tn: 'ننساوه في {ipMinutes} دقيقة بالأكثر.' },
          },
        ] },
      ],
    },
    {
      id: 'seen',
      h: { en: 'What other people see', fr: 'Ce que les autres voient', ar: 'ما يراه الآخرون', tn: 'شنوة يشوفو الناس الأخرى' },
      body: [
        { list: [
          {
            en: 'The person you meet sees your first name or nickname, your picture, and the languages and interests you share. They hear your voice. When your camera is off, they see your profile picture instead, if you added one.',
            fr: 'La personne que tu rencontres voit ton prénom ou ton pseudo, ton image, et les langues et centres d’intérêt que vous avez en commun. Elle entend ta voix. Quand ta caméra est coupée, elle voit ta photo de profil à la place, si tu en as ajouté une.',
            ar: 'من تلتقيه يرى اسمك الأول أو المستعار، وصورتك في الكاميرا، واللغات والاهتمامات المشتركة بينكما. ويسمع صوتك. وعندما تكون الكاميرا مغلقة، يرى صورة ملفك بدلًا منها، إذا أضفتها.',
            tn: 'الشخص اللي تقابلو يشوف اسمك ولّا تربيجتك، وتصويرتك في الكاميرا، واللغات والحاجات اللي تجمعكم. ويسمع صوتك. وكي تبدا الكاميرا مسكّرة، يشوف تصويرة البروفيل في بلاصتها، كان زدتها.',
          },
          {
            en: 'Their screen takes its colour from your first language and its pattern from your first interest, so they may guess these too.',
            fr: 'Son écran prend la couleur de ta première langue et le motif de ton premier centre d’intérêt : elle peut donc les deviner aussi.',
            ar: 'تأخذ شاشته لونها من أول لغة اخترتها ونقشها من أول اهتمام اخترته، فقد يخمّنهما أيضًا.',
            tn: 'الشاشة متاعو تاخذ اللون من أول لغة عندك والرسمة من أول حاجة تحبها، وهكّا ينجم يعرفهم زادة.',
          },
          {
            en: 'They never see your email, your birth date, your age or your purchases.',
            fr: 'Elle ne voit jamais ton e-mail, ta date de naissance, ton âge ni tes achats.',
            ar: 'لا يرى أبدًا بريدك ولا تاريخ ولادتك ولا عمرك ولا مشترياتك.',
            tn: 'عمرو ما يشوف الإيميل متاعك، ولا تاريخ ولادتك، ولا عمرك، ولا شرياتك.',
          },
          {
            en: 'We do not show whether you said woman or man. But people can choose who they meet, so the other person may guess.',
            fr: 'On n’affiche pas si tu as répondu femme ou homme. Mais comme on peut choisir qui rencontrer, l’autre peut le deviner.',
            ar: 'لا نعرض إجابتك (امرأة أو رجل). لكن يمكن اختيار من نلتقي، لذلك قد يخمّنها الطرف الآخر.',
            tn: 'ما نورّيوش جوابك (مرا ولّا راجل). أما الناس تنجم تختار شكون تقابل، وهكّا الآخر ينجم يفهمها وحدو.',
          },
          {
            en: 'There is no public profile and no list of members.',
            fr: 'Il n’y a ni profil public, ni liste des membres.',
            ar: 'لا يوجد ملف شخصي عام ولا قائمة أعضاء.',
            tn: 'ما فمّاش بروفيل يشوفوه الناس الكل، وما فمّاش قايمة فيها الأعضاء.',
          },
          {
            en: 'When our team does a check, it sees your name, your age, your answer (woman or man), your selfie and your profile picture. To help people and keep them safe, it can also look at your account: email, how you sign in, the day you joined and the last day you came, age, profile, purchases, gems and VIP, number of calls, how many people blocked you, the reports against you and how many you sent. It does not see whom you met. What the team does with your account is written down and erased with the account, or after a year.',
            fr: 'Quand notre équipe fait une vérification, elle voit ton nom, ton âge, ta réponse (femme ou homme), ton selfie et ta photo de profil. Pour aider et protéger les gens, elle peut aussi consulter ton compte : e-mail, façon de te connecter, jour d’inscription et dernière visite, âge, profil, achats, gemmes et VIP, nombre d’appels, nombre de blocages reçus, signalements reçus et nombre de signalements envoyés. Elle ne voit pas qui tu as rencontré. Ce que l’équipe fait sur ton compte est noté, puis effacé avec le compte, ou après un an.',
            ar: 'عندما يقوم فريقنا بالتحقق، يرى اسمك وعمرك وإجابتك (امرأة أو رجل) وصورة السيلفي وصورة ملفك. ولمساعدة الناس وحمايتهم، يمكنه أيضًا الاطلاع على حسابك: البريد، وطريقة الدخول، ويوم التسجيل، وآخر يوم دخلت فيه، والعمر، والملف الشخصي، والمشتريات، والجواهر وVIP، وعدد المكالمات، وعدد من حظروك، والبلاغات ضدك، وعدد البلاغات التي أرسلتها. ولا يرى من التقيت. وما يفعله الفريق في حسابك يُسجَّل، ثم يُمحى مع الحساب أو بعد سنة.',
            tn: 'كي الفريق متاعنا يتثبّت، يشوف اسمك وعمرك وجوابك (مرا ولّا راجل) والسيلفي وتصويرة البروفيل. وباش يعاون الناس ويحميهم، ينجم زادة يشوف حسابك: الإيميل، كيفاش تدخل، نهار التسجيل، آخر نهار دخلت فيه، العمر، البروفيل، الشريات، الجواهر والـVIP، قدّاش من مكالمة عملت، قدّاش من واحد بلوكاك، البلاغات اللي عليك، وقدّاش من بلاغ بعثت. ما يشوفش شكون قابلت. واللي يعملو الفريق في حسابك يتسجّل، ويتفسخ مع الحساب ولّا بعد عام.',
          },
          {
            if: 'amazon',
            en: 'If Amazon looked at your selfies, our team also sees the age it guessed.',
            fr: 'Si Amazon a regardé tes selfies, notre équipe voit aussi l’âge estimé.',
            ar: 'إذا نظرت Amazon إلى صور السيلفي، يرى فريقنا أيضًا العمر الذي قدّرته.',
            tn: 'كان Amazon شافت السيلفيات متاعك، الفريق متاعنا يشوف زادة العمر اللي قدّرتو.',
          },
        ] },
      ],
    },
    {
      id: 'calls',
      h: { en: 'Your calls', fr: 'Tes appels', ar: 'مكالماتك', tn: 'مكالماتك' },
      body: [
        {
          if: '!relay',
          en: 'Picture and sound go straight from your device to the other person’s. We do not record them.',
          fr: 'L’image et le son vont directement de ton appareil à celui de l’autre. On ne les enregistre pas.',
          ar: 'تنتقل الصورة والصوت مباشرة من جهازك إلى جهاز الطرف الآخر. ولا نسجّلهما.',
          tn: 'التصويرة والصوت يمشيو ديراكت من جهازك لجهاز الآخر. وما نسجّلوهمش.',
        },
        {
          if: '!relay',
          en: 'To connect like this, each device needs the other’s internet address (IP). So someone with technical skills can find yours during a call. It can give away your internet provider and your rough area, not your name or your street.',
          fr: 'Pour ça, chaque appareil a besoin de l’adresse internet (IP) de l’autre. Quelqu’un qui s’y connaît peut donc trouver la tienne pendant un appel. Elle peut révéler ton opérateur et ta région, pas ton nom ni ta rue.',
          ar: 'لذلك يحتاج كل جهاز إلى عنوان الآخر على الإنترنت (IP). ويستطيع شخص له معرفة تقنية أن يجد عنوانك أثناء المكالمة. قد يكشف هذا العنوان شركة الإنترنت لديك ومنطقتك، لا اسمك ولا شارعك.',
          tn: 'وباش يصير هذا، كل جهاز يلزمو عنوان الآخر في الأنترنات (IP). معناها واحد يفهم في التقنية ينجم يلقى عنوانك وقت المكالمة. العنوان هذا ينجم يكشف شركة الأنترنات متاعك والجهة اللي إنتي فيها، موش اسمك ولا دارك.',
        },
        {
          if: 'finder',
          en: 'Another server helps the two devices find each other. It sees your IP address, but the call does not pass through it.',
          fr: 'Un autre serveur aide les deux appareils à se trouver. Il voit ton adresse IP, mais l’appel ne passe pas par lui.',
          ar: 'يساعد خادم آخر الجهازين على الاتصال. يرى عنوان IP الخاص بك، لكن المكالمة لا تمر عبره.',
          tn: 'سيرفر آخر يعاون الزوز أجهزة باش يتلاقاو. يشوف الـIP متاعك، أما المكالمة ما تتعدّاش عليه.',
        },
        {
          if: 'helper',
          en: 'Another server helps the two devices find each other, and passes the call along when they cannot connect directly. It sees your IP address but not the call, which is encrypted.',
          fr: 'Un autre serveur aide les deux appareils à se trouver, et fait passer l’appel quand ils n’arrivent pas à se joindre directement. Il voit ton adresse IP, mais pas l’appel, qui est chiffré.',
          ar: 'يساعد خادم آخر الجهازين على الاتصال، وينقل المكالمة إذا تعذّر الاتصال المباشر. يرى عنوان IP الخاص بك، لكنه لا يرى المكالمة لأنها مشفّرة.',
          tn: 'سيرفر آخر يعاون الزوز أجهزة باش يتلاقاو، ويعدّي المكالمة كي ما ينجموش يتكونكتاو ديراكت. يشوف الـIP متاعك، أما ما يشوفش المكالمة على خاطرها مشفّرة.',
        },
        {
          if: 'relay',
          en: 'Picture and sound pass through a relay server, encrypted. The relay sees your internet address (IP), but the other person does not. We do not record calls.',
          fr: 'L’image et le son passent, chiffrés, par un serveur relais. Ce relais voit ton adresse internet (IP), mais l’autre personne ne la voit pas. On n’enregistre pas les appels.',
          ar: 'تمر الصورة والصوت مشفّرين عبر خادم وسيط. يرى هذا الخادم عنوانك على الإنترنت (IP)، ولا يراه الطرف الآخر. ولا نسجّل المكالمات.',
          tn: 'التصويرة والصوت يتعدّاو مشفّرين على سيرفر في الوسط. السيرفر هذا يشوف عنوانك في الأنترنات (IP)، والآخر ما يشوفوش. وما نسجّلوش المكالمات.',
        },
        {
          en: 'The other person can still film their screen. The {rules} forbid it, but we cannot prevent it.',
          fr: 'L’autre peut toujours filmer son écran. Nos {rules} l’interdisent, mais on ne peut pas l’en empêcher.',
          ar: 'يستطيع الطرف الآخر تصوير شاشته. {rules} تمنع ذلك، لكننا لا نستطيع إيقافه.',
          tn: 'الآخر ينجم يصوّر الشاشة متاعو. {rules} تمنع هذا، أما ما ننجموش نمنعوه.',
        },
      ],
    },
    {
      id: 'companies',
      h: { en: 'Other companies', fr: 'Les autres entreprises', ar: 'الشركات الأخرى', tn: 'الشركات الأخرى' },
      body: [
        {
          en: 'They come in only when you use them, except Google Fonts, which is on every page.',
          fr: 'Elles n’interviennent que si tu les utilises, sauf Google Fonts, présent sur chaque page.',
          ar: 'لا يصلها شيء إلا إذا استخدمتها، ما عدا Google Fonts الموجودة في كل صفحة.',
          tn: 'ما يوصلهم شي كان ما تستعملهمش، إلا Google Fonts، على خاطرها في كل صفحة.',
        },
        { list: [
          {
            en: '*Google, Facebook, Apple*: only if you sign in with them. They then know that you use Orkali. Google gives us your email and an account number. Facebook and Apple give us only an account number.',
            fr: '*Google, Facebook, Apple* : seulement si tu te connectes avec. Ils savent alors que tu utilises Orkali. Google nous donne ton e-mail et un numéro de compte. Facebook et Apple nous donnent seulement un numéro de compte.',
            ar: '*Google وFacebook وApple*: فقط إذا دخلت بحسابك لديها. عندئذ تعرف أنك تستخدم أوركالي. تعطينا Google بريدك ورقم حساب، أما Facebook وApple فتعطياننا رقم حساب فقط.',
            tn: '*Google وFacebook وApple*: كان تدخل بيهم برك. وقتها يعرفو اللي إنتي تستعمل أوركالي. Google تعطينا الإيميل متاعك ونومرو حساب. وFacebook وApple يعطيونا نومرو حساب برك.',
          },
          {
            en: '*Brevo*: only if you ask for a code by email. It receives your address and the code, to send it to you.',
            fr: '*Brevo* : seulement si tu demandes un code par e-mail. Brevo reçoit ton adresse et le code, pour te l’envoyer.',
            ar: '*Brevo*: فقط إذا طلبت رمزًا بالبريد. يصلها عنوان بريدك الإلكتروني والرمز لترسله إليك.',
            tn: '*Brevo*: كان تطلب كود بالإيميل برك. يوصلها الإيميل متاعك والكود باش تبعثهولك.',
          },
          {
            if: 'cloud',
            en: '*Cloudflare*: during a call, it helps the two devices connect and can pass the call along, encrypted. It sees your IP address, not the call.',
            fr: '*Cloudflare* : pendant un appel, Cloudflare aide les deux appareils à se joindre et peut faire passer l’appel, chiffré. Il voit ton adresse IP, pas l’appel.',
            ar: '*Cloudflare*: أثناء المكالمة، تساعد الجهازين على الاتصال، وقد تنقل المكالمة مشفّرة. ترى عنوان IP الخاص بك، ولا ترى المكالمة.',
            tn: '*Cloudflare*: وقت المكالمة، تعاون الزوز أجهزة باش يتكونكتاو، وتنجم تعدّي المكالمة مشفّرة. تشوف الـIP متاعك، أما ما تشوفش المكالمة.',
          },
          {
            if: 'amazon',
            en: '*Amazon Web Services*: at the moment of a check, its face service ({aws}) receives your selfies and your profile picture, without your name. It answers with an estimated age, whether a face looks like a woman or a man, what the face does, whether two photos show the same person, and whether something in them is forbidden. Its terms let it keep images to improve the service, unless we have switched that off. If you ask for a person to check, it receives nothing.',
            fr: '*Amazon Web Services* : au moment d’une vérification, son service de visage ({aws}) reçoit tes selfies et ta photo de profil, sans ton nom. Il répond avec un âge estimé, si le visage ressemble à une femme ou à un homme, ce que fait le visage, si deux photos montrent la même personne, et si quelque chose d’interdit est visible. Ses conditions lui permettent de garder des images pour améliorer le service, sauf si on a désactivé ça. Si tu demandes qu’une personne vérifie, il ne reçoit rien.',
            ar: '*Amazon Web Services*: عند التحقق، تصل صور السيلفي وصورة ملفك، دون اسمك، إلى خدمة الوجوه لديها ({aws}). تجيب بعمر تقديري، وهل يبدو الوجه لامرأة أو رجل، وماذا يفعل الوجه، وهل تُظهر صورتان الشخص نفسه، وهل فيها شيء ممنوع. تسمح لها شروطها بالاحتفاظ بصور لتحسين الخدمة، إلا إذا أوقفنا ذلك. وإذا طلبت أن يتحقق شخص، فلا يصلها شيء.',
            tn: '*Amazon Web Services*: وقت التثبّت، خدمة الوجوه متاعها ({aws}) توصلها السيلفيات وتصويرة البروفيل، من غير اسمك. تجاوب بعمر تقريبي، كان الوجه يشبه لمرا ولّا راجل، شنوة يعمل الوجه، كان زوز تصاور فيهم نفس الشخص، وكان فيهم حاجة ممنوعة. الشروط متاعها تخلّيها تحتفظ بتصاور باش تحسّن الخدمة، إلا إذا سكّرناها. وكان تطلب شخص يتثبّت، ما يوصلها شي.',
          },
          {
            en: '*Flouci or Konnect*: only if you pay. They receive the order (number, product, amount). You type your card details on their page, never on Orkali.',
            fr: '*Flouci ou Konnect* : seulement si tu paies. Ils reçoivent la commande (numéro, produit, montant). Tu entres ta carte sur leur page, jamais sur Orkali.',
            ar: '*Flouci أو Konnect*: فقط إذا دفعت. يصلها الطلب (الرقم والمنتج والمبلغ). وتُدخل بيانات بطاقتك في صفحتها، لا في أوركالي.',
            tn: '*Flouci ولّا Konnect*: كان تخلّص برك. يوصلهم الطلب (النومرو، شنوة شريت، وقدّاش). ومعلومات الكارطة تكتبها في الصفحة متاعهم، موش في أوركالي.',
          },
          {
            en: '*Google Fonts*: our pages fetch their lettering from Google, which then sees your IP address.',
            fr: '*Google Fonts* : nos pages chargent leur police d’écriture chez Google, qui voit donc ton adresse IP.',
            ar: '*Google Fonts*: تحمّل صفحاتنا خطوط الكتابة من Google، ولذلك ترى Google عنوان IP الخاص بك.',
            tn: '*Google Fonts*: صفحاتنا تجيب الخط من عند Google، وهكّا Google تشوف الـIP متاعك.',
          },
        ] },
        {
          en: 'No ads, no trackers. We count totals for each day, such as new accounts, calls and sales. These totals do not say who.',
          fr: 'Pas de publicité, pas de traceurs. On compte des totaux par jour, comme les nouveaux comptes, les appels et les ventes. Ces totaux ne disent pas qui.',
          ar: 'لا إعلانات ولا أدوات تتبّع. نحسب أعدادًا إجمالية لكل يوم، مثل الحسابات الجديدة والمكالمات والمبيعات. ولا تكشف هذه الأعداد هوية أحد.',
          tn: 'ما فمّاش إشهار، وما فمّا حتى حاجة تتبّع فيك. نحسبو المجموع متاع كل نهار، كيما الحسابات الجدد والمكالمات والمبيعات. والمجموع ما يقولش شكون.',
        },
        {
          en: 'If Tunisian law requires it, we may have to give data to the authorities.',
          fr: 'Si la loi tunisienne l’exige, on peut devoir transmettre des données aux autorités.',
          ar: 'إذا فرض القانون التونسي ذلك، فقد نضطر إلى تسليم بيانات للسلطات.',
          tn: 'كان القانون التونسي يفرض علينا، ينجم يلزمنا نعطيو معلومات للسلطات.',
        },
      ],
    },
    {
      id: 'cookies',
      h: { en: 'Cookies and your browser', fr: 'Cookies et navigateur', ar: 'ملفات الكوكيز والمتصفح', tn: 'الكوكيز والمتصفح' },
      body: [
        {
          en: 'Orkali uses two cookies. Neither is there to follow you.',
          fr: 'Orkali utilise deux cookies. Aucun ne sert à te suivre.',
          ar: 'تستخدم أوركالي ملفين من الكوكيز. لا يُستخدم أي منهما لتتبّعك.',
          tn: 'أوركالي تستعمل زوز كوكيز. حتى واحد فيهم ما يتبّع فيك.',
        },
        { list: [
          {
            en: '*lang* remembers your language for {langDays} days.',
            fr: '*lang* retient ta langue pendant {langDays} jours.',
            ar: 'الملف *lang* يتذكر لغتك لمدة {langDays} يومًا.',
            tn: 'الكوكي *lang* يتفكّر لغتك {langDays} يوم.',
          },
          {
            en: '*orkali_trip* is set only when you sign in with Google, Facebook or Apple. It checks that the answer comes back to the same browser. It lasts {tripMinutes} minutes.',
            fr: '*orkali_trip* n’apparaît que si tu te connectes avec Google, Facebook ou Apple. Il vérifie que la réponse revient au même navigateur. Il dure {tripMinutes} minutes.',
            ar: 'الملف *orkali_trip* لا يُستخدم إلا عند الدخول بحساب Google أو Facebook أو Apple. يتأكد من أن الرد يعود إلى المتصفح نفسه. ويدوم {tripMinutes} دقيقة.',
            tn: 'الكوكي *orkali_trip* ما يتحط كان كي تدخل بـGoogle ولّا Facebook ولّا Apple. يتثبّت اللي الجواب يرجع لنفس المتصفح. يقعد {tripMinutes} دقيقة.',
          },
        ] },
        {
          en: 'Your browser also keeps the key that leaves you signed in, your choice about the blur, and a note that we have already welcomed you. Signing out removes the key. For the rest, clear Orkali’s data in your browser.',
          fr: 'Ton navigateur garde aussi la clé de ta connexion, ton choix pour le flou, et le fait qu’on t’a déjà souhaité la bienvenue. La clé est effacée quand tu te déconnectes. Pour le reste, efface les données d’Orkali dans ton navigateur.',
          ar: 'يحتفظ متصفحك أيضًا بمفتاح دخولك، وباختيارك بشأن التمويه، وبعلامة تعني أننا رحّبنا بك من قبل. تسجيل الخروج يحذف المفتاح. ولحذف الباقي، امسح بيانات أوركالي من متصفحك.',
          tn: 'المتصفح متاعك يخلّي عندو زادة المفتاح متاع دخولك، واختيارك في التغبيش، وعلامة معناها رحّبنا بيك قبل. كي تخرج من الحساب، المفتاح يتنحّى. وباش تنحّي الباقي، امسح بيانات أوركالي من المتصفح.',
        },
      ],
    },
    {
      id: 'rights',
      h: { en: 'Your rights', fr: 'Tes droits', ar: 'حقوقك', tn: 'حقوقك' },
      body: [
        { list: [
          {
            en: '*See*: {ui_account} shows your email, your purchases and your gem movements. You can also ask us for a copy of everything. The law gives us one month to send it.',
            fr: '*Voir* : {ui_account} affiche ton e-mail, tes achats et les mouvements de tes gemmes. Tu peux aussi nous demander une copie de tout. La loi nous donne un mois pour te l’envoyer.',
            ar: '*الاطلاع*: يعرض {ui_account} بريدك ومشترياتك وحركة جواهرك. ويمكنك أيضًا أن تطلب منا نسخة من كل شيء. يمنحنا القانون شهرًا واحدًا لإرسالها إليك.',
            tn: '*تشوف*: {ui_account} يورّيك الإيميل متاعك وشرياتك وحركة جواهرك. وتنجم زادة تطلب منّا نسخة من كل شي. القانون يعطينا شهر باش نبعثوهالك.',
          },
          {
            en: '*Correct*: you can change your languages and interests in {ui_account}. For anything else, ask us.',
            fr: '*Corriger* : tu peux changer tes langues et tes centres d’intérêt dans {ui_account}. Pour le reste, demande-nous.',
            ar: '*التصحيح*: يمكنك تغيير لغاتك واهتماماتك من {ui_account}. ولأي شيء آخر، اطلب منا التصحيح.',
            tn: '*تصلّح*: تنجم تبدّل اللغات والحاجات اللي تحبها من {ui_account}. وأي حاجة أخرى، اطلبها منّا.',
          },
          {
            en: '*Delete*: open {ui_account}, press {ui_del}, then press once more. It happens at once, and your gems and VIP are lost. Section {kept} says what stays.',
            fr: '*Supprimer* : ouvre {ui_account}, appuie sur {ui_del}, puis appuie encore une fois. C’est immédiat, et tu perds tes gemmes et ton VIP. Le point {kept} dit ce qui reste.',
            ar: '*الحذف*: افتح {ui_account}، ثم اضغط على {ui_del}، ثم اضغط مرة ثانية. يتم الحذف فورًا، وتخسر جواهرك وVIP. النقطة {kept} تبيّن ما يبقى.',
            tn: '*تفسخ*: حل {ui_account}، انزل على {ui_del}، وعاود انزل مرة أخرى. يتفسخ في وقتها، وتخسر جواهرك والـVIP. النقطة {kept} تقول شنوة يقعد.',
          },
          {
            en: '*Say no*: you can take back your agreement, or object to a use of your data. Ask us, or delete your account.',
            fr: '*Dire non* : tu peux retirer ton accord, ou t’opposer à une utilisation de tes données. Demande-nous, ou supprime ton compte.',
            ar: '*الرفض*: يمكنك سحب موافقتك أو الاعتراض على استخدام بياناتك. اطلب منا ذلك، أو احذف حسابك.',
            tn: '*تقول لا*: تنجم ترجع في موافقتك، ولّا ترفض كيفاش نستعملو معلوماتك. قلّنا، ولّا افسخ حسابك.',
          },
        ] },
        { if: 'seller', en: 'To ask us: {mail}.', fr: 'Pour nous écrire : {mail}.', ar: 'لمراسلتنا: {mail}.', tn: 'باش تكتبلنا: {mail}.' },
        {
          if: '!seller',
          en: 'The address for writing to us is not filled in yet.',
          fr: 'L’adresse pour nous écrire n’est pas encore indiquée.',
          ar: 'لم نُضف بعد العنوان الذي تراسلنا عليه.',
          tn: 'العنوان اللي تكتبلنا عليه مازلنا ما حطّيناهش.',
        },
        {
          en: 'You can also turn to the INPDP, the Tunisian authority for personal data.',
          fr: 'Tu peux aussi t’adresser à l’INPDP, l’Instance nationale de protection des données personnelles.',
          ar: 'يمكنك أيضًا التوجه إلى الهيئة الوطنية لحماية المعطيات الشخصية (INPDP).',
          tn: 'تنجم زادة تمشي للهيئة الوطنية لحماية المعطيات الشخصية (INPDP).',
        },
      ],
    },
  ],
};

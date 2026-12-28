// The rules page. Each sentence is written in all four languages side by side.
// {names} are filled in by legal.js, *stars* make bold, and `if` shows a sentence only while something is true.
export default {
  tone: 'french',
  title: { en: 'Orkali’s rules', fr: 'Les règles d’Orkali', ar: 'قواعد أوركالي', tn: 'قواعد أوركالي' },
  lead: {
    en: 'What is allowed on Orkali, what is not, and what you can do when someone goes too far.',
    fr: 'Ce qui est permis sur Orkali, ce qui ne l’est pas, et quoi faire quand quelqu’un va trop loin.',
    ar: 'ما المسموح في أوركالي، وما الممنوع، وماذا تفعل إذا تجاوز أحدهم الحدود.',
    tn: 'شنوة مسموح في أوركالي، شنوة ممنوع، وشنوة تعمل كي واحد يفوت حدودو.',
  },
  sections: [
    {
      id: 'adults',
      h: { en: 'Adults only', fr: 'Réservé aux adultes', ar: 'للبالغين فقط', tn: 'للكبار برك' },
      body: [
        {
          en: 'Orkali is for people aged 18 and over. Nobody can make a call before passing the check.',
          fr: 'Orkali est réservé aux 18 ans et plus. Personne ne peut passer d’appel avant la vérification.',
          ar: 'أوركالي مخصصة لمن بلغ 18 سنة. لا يمكن لأحد إجراء مكالمة قبل اجتياز التحقق.',
          tn: 'أوركالي للي عمرهم 18 سنة وأكثر. حتى حد ما ينجم يعمل مكالمة قبل ما نتثبّتو من عمرو.',
        },
        { list: [
          {
            en: 'You give your birth date, once. If you are under 18, the account closes and stays closed.',
            fr: 'Tu donnes ta date de naissance, une seule fois. Si tu as moins de 18 ans, le compte est fermé pour de bon.',
            ar: 'تُدخل تاريخ ولادتك مرة واحدة. إذا كان عمرك أقل من 18 سنة، يُغلق الحساب نهائيًا.',
            tn: 'تعطينا تاريخ ولادتك مرة وحدة. كان عمرك تحت 18 سنة، الحساب يتسكّر نهائيا.',
          },
          {
            if: '!amazon',
            en: 'Then you take a live selfie, with a gesture chosen at random. Someone on our team looks at it and decides.',
            fr: 'Ensuite tu prends un selfie en direct, avec un geste tiré au sort. Quelqu’un de notre équipe regarde la photo et décide.',
            ar: 'ثم تلتقط صورة سيلفي مباشرة مع حركة نختارها عشوائيًا. يراها شخص من فريقنا ويقرر.',
            tn: 'من بعد تاخذ سيلفي بالكاميرا، مع حركة نختاروها بالزهر. واحد من الفريق متاعنا يشوف التصويرة ويقرر.',
          },
          {
            if: 'amazon',
            en: 'Then you follow three short moves in front of the camera. A face check from Amazon looks at the photos first. If it clearly sees an adult, you come in. Our team can look at these photos again for {selfieDays} days, and ask you for a new check. If it is not clear, someone on our team looks and decides. After a pause or a report, our team always looks. The machine never refuses anyone, and you can ask for a person from the start.',
            fr: 'Ensuite tu suis trois petits mouvements devant la caméra. Une vérification du visage d’Amazon regarde d’abord les photos. Si elle voit clairement un adulte, tu entres. Notre équipe peut revoir ces photos pendant {selfieDays} jours, et te demander une nouvelle vérification. Si ce n’est pas clair, quelqu’un de notre équipe regarde et décide. Après une pause ou un signalement, notre équipe regarde toujours. La machine ne refuse jamais personne, et tu peux demander une personne dès le début.',
            ar: 'ثم تتبع ثلاث حركات قصيرة أمام الكاميرا. تنظر خدمة التحقق من الوجه لدى Amazon في الصور أولًا. إذا رأت بوضوح شخصًا بالغًا، يُقبل حسابك مباشرة. ويمكن لفريقنا مراجعة هذه الصور خلال {selfieDays} أيام، وأن يطلب منك تحققًا جديدًا. وإذا لم يكن الأمر واضحًا، ينظر شخص من فريقنا ويقرر. وبعد إيقاف أو بلاغ، ينظر فريقنا دائمًا. الآلة لا ترفض أحدًا أبدًا، ويمكنك أن تطلب شخصًا منذ البداية.',
            tn: 'من بعد تعمل ثلاثة حركات صغار قدّام الكاميرا. التثبّت من الوجه متاع Amazon يشوف التصاور الأول. كان يشوف واضح اللي إنتي كبير، تدخل. والفريق متاعنا ينجم يعاود يشوف التصاور هاذم في {selfieDays} أيام، ويطلب منّك تثبّت جديد. كان موش واضح، واحد من الفريق متاعنا يشوف ويقرر. وبعد توقيف ولّا بلاغ، الفريق متاعنا ديما يشوف. الماكينة عمرها ما ترفض حد، وتنجم تطلب شخص من الأول.',
          },
          {
            en: 'If your answer (woman or man) clearly does not fit your photo, our team can take it away. You can still use Orkali.',
            fr: 'Si ta réponse (femme ou homme) ne correspond clairement pas à ta photo, notre équipe peut la retirer. Tu peux quand même utiliser Orkali.',
            ar: 'إذا كان واضحًا أن إجابتك (امرأة أو رجل) لا تطابق صورتك، يمكن لفريقنا حذفها. ويمكنك مع ذلك استخدام أوركالي.',
            tn: 'كان جوابك (مرا ولّا راجل) واضح اللي ما يواتيش تصويرتك، الفريق متاعنا ينجم ينحّيه. وتنجم تكمّل تستعمل أوركالي.',
          },
          {
            en: 'If the photo is not clear, we ask you for another one.',
            fr: 'Si la photo n’est pas nette, on t’en demande une autre.',
            ar: 'إذا لم تكن الصورة واضحة، نطلب منك صورة أخرى.',
            tn: 'كان التصويرة موش واضحة، نطلبو منّك وحدة أخرى.',
          },
          {
            en: 'A profile picture shows only you, with your face visible. People see it only after it has been checked, and only during a call with you when your camera is off.',
            fr: 'La photo de profil te montre toi seulement, visage visible. Les gens la voient seulement après vérification, et seulement pendant un appel avec toi quand ta caméra est coupée.',
            ar: 'صورة الملف تُظهرك أنت وحدك ووجهك واضح. لا يراها الناس إلا بعد التحقق منها، وفقط أثناء مكالمة معك عندما تكون الكاميرا مغلقة.',
            tn: 'تصويرة البروفيل فيها إنتي برك ووجهك باين. الناس ما يشوفوها كان بعد ما نتثبّتو منها، وكان في مكالمة معاك كي تبدا الكاميرا مسكّرة.',
          },
        ] },
        {
          en: 'This check lowers the risk, but it does not prove anyone’s age. If someone looks under 18, report them right away.',
          fr: 'Cette vérification réduit les risques, mais ce n’est pas une preuve d’âge. Si quelqu’un te semble avoir moins de 18 ans, signale-le tout de suite.',
          ar: 'هذا التحقق يقلّل الخطر، لكنه ليس إثباتًا للعمر. إذا بدا لك أن شخصًا لم يبلغ 18 سنة، فأبلغ عنه فورًا.',
          tn: 'التثبّت هذا ينقّص من الخطر، أما ماهوش دليل على العمر. كان حد يظهرلك تحت 18 سنة، بلّغ عليه طول.',
        },
      ],
    },
    {
      id: 'forbidden',
      h: { en: 'What gets you removed', fr: 'Ce qui peut te faire exclure', ar: 'ما يُخرجك من أوركالي', tn: 'شنوة يخرّجك من أوركالي' },
      body: [
        {
          en: 'All of this is forbidden, on camera, by voice, in pictures and in messages:',
          fr: 'Tout ça est interdit, à la caméra, à la voix, en photo et dans les messages :',
          ar: 'كل هذا ممنوع، أمام الكاميرا وبالصوت وفي الصور والرسائل:',
          tn: 'هذا الكل ممنوع، في الكاميرا وبالصوت وفي التصاور والميساجات:',
        },
        { no: true, list: [
          {
            en: 'Nudity and any sexual behaviour.',
            fr: 'La nudité et tout comportement sexuel.',
            ar: 'العُري وأي سلوك جنسي.',
            tn: 'العرا وأي تصرف جنسي.',
          },
          {
            en: 'Being under 18, or letting anyone under 18 join a call or appear in it.',
            fr: 'Avoir moins de 18 ans, ou laisser un mineur participer à un appel ou y apparaître.',
            ar: 'أن يكون عمرك أقل من 18 سنة، أو أن تسمح لقاصر بالمشاركة في المكالمة أو الظهور فيها.',
            tn: 'تكون تحت 18 سنة، ولّا تخلّي حد تحت 18 سنة يشارك في المكالمة ولّا يظهر فيها.',
          },
          {
            en: 'Harassment, insults, hate and threats.',
            fr: 'Le harcèlement, les insultes, la haine et les menaces.',
            ar: 'المضايقة والشتم والكراهية والتهديد.',
            tn: 'المضايقة والسبّان والكره والتهديد.',
          },
          {
            en: 'Filming, recording or sharing a call. A screenshot counts too.',
            fr: 'Filmer, enregistrer ou partager un appel. Une capture d’écran compte aussi.',
            ar: 'تصوير المكالمة أو تسجيلها أو نشرها، ولو بلقطة شاشة.',
            tn: 'تصوّر المكالمة ولّا تسجّلها ولّا تنشرها، حتى كان سكرين شوت برك.',
          },
          {
            en: 'Scams, and asking people for money.',
            fr: 'Les arnaques et les demandes d’argent.',
            ar: 'الاحتيال وطلب المال.',
            tn: 'التحيّل وطلب الفلوس.',
          },
          {
            en: 'Pretending to be someone else.',
            fr: 'Se faire passer pour quelqu’un d’autre.',
            ar: 'انتحال شخصية غيرك.',
            tn: 'تعمل روحك واحد آخر.',
          },
          {
            en: 'Selling or advertising anything, including sexual services.',
            fr: 'Vendre quelque chose ou faire de la pub, y compris pour des services sexuels.',
            ar: 'بيع أي شيء أو الإعلان عنه، بما في ذلك الخدمات الجنسية.',
            tn: 'تبيع أي حاجة ولّا تعمللها إشهار، حتى الخدمات الجنسية.',
          },
        ] },
        {
          en: 'Nobody at Orkali watches your calls. We act on reports, so please send them.',
          fr: 'Personne chez Orkali ne regarde tes appels. On agit grâce aux signalements, alors n’hésite pas.',
          ar: 'لا أحد في أوركالي يشاهد مكالماتك. نتصرف بناءً على البلاغات، فلا تتردد في الإبلاغ.',
          tn: 'حتى حد في أوركالي ما يتفرّج في مكالماتك. نتحرّكو بالبلاغات، على هذاكا ما تتردّدش وبلّغ.',
        },
      ],
    },
    {
      id: 'tools',
      h: { en: '{ui_skip}, {ui_block}, {ui_report}', fr: '{ui_skip}, {ui_block}, {ui_report}', ar: '{ui_skip}، {ui_block}، {ui_report}', tn: '{ui_skip}، {ui_block}، {ui_report}' },
      body: [
        {
          en: 'These buttons stay on screen during the whole call.',
          fr: 'Ces boutons restent à l’écran pendant tout l’appel.',
          ar: 'تبقى هذه الأزرار على الشاشة طوال المكالمة.',
          tn: 'الفلسات هاذم ديما قدّامك في المكالمة.',
        },
        { list: [
          {
            en: '{ui_skip}: you go on to the next person. It is not a report, and the two of you may meet again.',
            fr: '{ui_skip} : tu passes à la personne suivante. Ce n’est pas un signalement, et vous pouvez vous recroiser.',
            ar: '{ui_skip}: تنتقل إلى الشخص التالي. هذا ليس بلاغًا، وقد تلتقيان مرة أخرى.',
            tn: '{ui_skip}: تمشي للشخص اللي بعدو. هذا موش بلاغ، وتنجمو تتقابلو مرة أخرى.',
          },
          {
            en: '{ui_block}: the call ends and your two accounts are never matched again. This cannot be undone.',
            fr: '{ui_block} : l’appel s’arrête et vos deux comptes ne se croiseront plus. Tu ne peux pas revenir en arrière.',
            ar: '{ui_block}: تنتهي المكالمة ولن يلتقي حساباكما بعد ذلك. ولا يمكن التراجع عن الحظر.',
            tn: '{ui_block}: المكالمة توفى، وحسابك وحسابو ما عادش يتقابلو. وما تنجمش ترجع فيها.',
          },
          {
            en: '{ui_report}: you choose a reason, the call ends and the person is blocked. We do not tell them who reported them.',
            fr: '{ui_report} : tu choisis une raison, l’appel s’arrête et la personne est bloquée. On ne lui dit pas qui l’a signalée.',
            ar: '{ui_report}: تختار السبب، فتنتهي المكالمة ويُحظر الشخص. ولا نخبره بمن أبلغ عنه.',
            tn: '{ui_report}: تختار السبب، المكالمة توفى والشخص يتبلوكا. وما نقولولوش شكون بلّغ عليه.',
          },
        ] },
        {
          en: 'Every call starts blurred, and you decide when to see the other person. Only your own screen is blurred: they may see you from the start. You can change this in {ui_account}.',
          fr: 'Chaque appel commence flouté, et c’est toi qui décides quand voir l’autre. Seul ton écran est flouté : l’autre te voit peut-être dès le début. Tu peux changer ça dans {ui_account}.',
          ar: 'تبدأ كل مكالمة مموّهة، وأنت تقرر متى تظهر لك صورة الطرف الآخر. التمويه على شاشتك أنت فقط: قد يراك الطرف الآخر منذ البداية. يمكنك تغيير ذلك من {ui_account}.',
          tn: 'كل مكالمة تبدا مغبّشة، وإنتي تقرر وقتاش تشوف الآخر. شاشتك إنتي برك مغبّشة: الآخر ينجم يكون يشوف فيك من الأول. تنجم تبدّلها من {ui_account}.',
        },
        {
          en: 'Is the call already over? Open {ui_recent} from the start screen. You can write to someone, report or block them for {recentDays} days after a call. Blocking also erases your messages to each other. The list shows only your latest calls, so do not wait too long.',
          fr: 'L’appel est déjà fini ? Ouvre {ui_recent} depuis l’écran de départ. Tu peux écrire à quelqu’un, le signaler ou le bloquer pendant {recentDays} jours après un appel. Bloquer efface aussi vos messages. La liste ne montre que tes derniers appels, alors n’attends pas trop.',
          ar: 'هل انتهت المكالمة؟ افتح {ui_recent} من شاشة البداية. يمكنك مراسلة شخص أو الإبلاغ عنه أو حظره خلال {recentDays} يومًا بعد المكالمة. والحظر يمحو رسائلكما أيضًا. تعرض القائمة آخر مكالماتك فقط، فلا تتأخر.',
          tn: 'المكالمة وفات؟ حل {ui_recent} من الصفحة اللي تبدا منها. تنجم تكتب لشخص، تبلّغ عليه ولّا تبلوكيه حتى لـ{recentDays} يوم بعد المكالمة. والبلوكاج يفسخ زادة الميساجات بيناتكم. القايمة تورّي آخر مكالماتك برك، على هذاكا ما تبطاش.',
        },
      ],
    },
    {
      id: 'after',
      h: { en: 'After a report', fr: 'Après un signalement', ar: 'ماذا يحدث بعد البلاغ', tn: 'شنوة يصير بعد البلاغ' },
      body: [
        { list: [
          {
            en: '{ui_r_underage}: one report is enough. The account is paused until our team has checked it again. If the same person sends many of these reports in one day, the pause is no longer automatic.',
            fr: '{ui_r_underage} : un seul signalement suffit. Le compte est suspendu jusqu’à une nouvelle vérification. Si une même personne envoie beaucoup de ces signalements dans la journée, la suspension n’est plus automatique.',
            ar: '{ui_r_underage}: يكفي بلاغ واحد. يُوقف الحساب إلى أن يتحقق منه فريقنا من جديد. وإذا أرسل الشخص نفسه عددًا كبيرًا من هذه البلاغات في يوم واحد، فلن تؤدي بلاغاته بعد ذلك إلى إيقاف تلقائي.',
            tn: '{ui_r_underage}: بلاغ واحد يكفي. الحساب يتوقّف حتى لين الفريق متاعنا يعاود يتثبّت منّو. وكان نفس الشخص يبعث برشا بلاغات كيف هاذم في نهار واحد، ما عادش يتوقّف وحدو.',
          },
          {
            en: 'Any other reason: the account is paused once {reports} different people have reported it.',
            fr: 'Pour les autres raisons : le compte est suspendu dès que {reports} personnes différentes l’ont signalé.',
            ar: 'للأسباب الأخرى: يُوقف الحساب عندما يبلّغ عنه {reports} أشخاص مختلفين.',
            tn: 'الأسباب الأخرى: الحساب يتوقّف كي {reports} أشخاص مختلفين يبلّغو عليه.',
          },
          {
            en: 'A paused account cannot make calls. Deleting it and coming back with the same email, or the same Google, Facebook or Apple account, changes nothing.',
            fr: 'Un compte suspendu ne peut plus passer d’appels. Le supprimer et revenir avec le même e-mail, ou le même compte Google, Facebook ou Apple, n’y change rien.',
            ar: 'لا يمكن للحساب الموقوف إجراء مكالمات. وحذفه ثم العودة بالبريد نفسه، أو بحساب Google أو Facebook أو Apple نفسه، لا يغيّر شيئًا.',
            tn: 'الحساب الموقّف ما ينجمش يعمل مكالمات. وكان تفسخو وترجع بنفس الإيميل، ولّا بنفس حساب Google ولّا Facebook ولّا Apple، ما يتبدّل شي.',
          },
          {
            en: 'We receive the reason, the time and the two accounts. We have no picture of the call, because nothing is recorded. If the person wrote to you, we also receive their last five messages.',
            fr: 'On reçoit la raison, l’heure et les deux comptes. On n’a aucune image de l’appel, puisque rien n’est enregistré. Si la personne t’a écrit, on reçoit aussi ses cinq derniers messages.',
            ar: 'يصلنا السبب والوقت والحسابان. وليست لدينا أي صورة من المكالمة، لأننا لا نسجّل شيئًا. وإذا كتب لك الشخص، تصلنا أيضًا آخر خمس رسائل منه.',
            tn: 'يوصلنا السبب والوقت والزوز حسابات. وما عندنا حتى تصويرة من المكالمة، على خاطر ما نسجّلو شي. وكان الشخص كتبلك، توصلنا زادة آخر خمسة ميساجات متاعو.',
          },
        ] },
      ],
    },
    {
      id: 'mistake',
      h: { en: 'Paused by mistake?', fr: 'Ton compte est suspendu par erreur ?', ar: 'هل أُوقف حسابك خطأً؟', tn: 'حسابك توقّف بالغلط؟' },
      body: [
        {
          if: 'seller',
          en: 'Write to {mail}, from your account’s email if it has one, and tell us what happened.',
          fr: 'Écris à {mail}, depuis l’e-mail de ton compte s’il en a un, et raconte-nous ce qui s’est passé.',
          ar: 'راسلنا على {mail}، من بريد حسابك إن وُجد، واشرح لنا ما حدث.',
          tn: 'ابعثلنا على {mail}، من الإيميل متاع حسابك كان عندو واحد، واحكيلنا شنوة صار.',
        },
        {
          if: '!seller',
          en: 'The address for writing to us is not filled in yet. It has to be shown here before Orkali opens.',
          fr: 'L’adresse pour nous écrire n’est pas encore indiquée. Elle doit apparaître ici avant l’ouverture d’Orkali.',
          ar: 'لم نُضف بعد العنوان الذي تراسلنا عليه. يجب أن يظهر هنا قبل افتتاح أوركالي.',
          tn: 'العنوان اللي تكتبلنا عليه مازلنا ما حطّيناهش. لازم يظهر هنا قبل ما تتحل أوركالي.',
        },
        {
          en: 'If our team agrees, you do the 18+ check again. Your account comes back when the new photo is approved.',
          fr: 'Si notre équipe est d’accord, tu refais la vérification 18+. Ton compte revient quand ta nouvelle photo est validée.',
          ar: 'إذا وافق فريقنا، تعيد التحقق من عمرك. ويعود حسابك عند قبول صورتك الجديدة.',
          tn: 'كان الفريق متاعنا يوافق، تعاود التثبّت من العمر. حسابك يرجع كي تتقبل تصويرتك الجديدة.',
        },
        {
          en: 'An account closed because its owner is under 18 does not open again with another birth date. If you are an adult and we got it wrong, write to us too.',
          fr: 'Un compte fermé parce que la personne a moins de 18 ans ne rouvre pas avec une autre date de naissance. Si tu es adulte et qu’on s’est trompés, écris-nous aussi.',
          ar: 'الحساب الذي أُغلق لأن صاحبه لم يبلغ 18 سنة لا يُفتح من جديد بتاريخ ولادة آخر. وإذا كنت بالغًا وأخطأنا نحن، فراسلنا أيضًا.',
          tn: 'الحساب اللي تسكّر على خاطر مولاه تحت 18 سنة ما عادش يتحل بتاريخ ولادة آخر. كان عمرك 18 سنة ولّا أكثر وأحنا اللي غلطنا، ابعثلنا زادة.',
        },
      ],
    },
    {
      id: 'help',
      h: { en: 'Getting help in Tunisia', fr: 'Trouver de l’aide en Tunisie', ar: 'أين تجد المساعدة في تونس', tn: 'وين تلقى المساعدة في تونس' },
      body: [
        {
          loud: true,
          en: 'Is someone in danger right now? Call the police on {police} or the National Guard on {guard}.',
          fr: 'Quelqu’un est en danger maintenant ? Appelle la police au {police} ou la Garde nationale au {guard}.',
          ar: 'هل يوجد شخص في خطر الآن؟ اتصل بالشرطة على {police} أو بالحرس الوطني على {guard}.',
          tn: 'فمّا حد في خطر توّا؟ كلّم البوليس على {police} ولّا الحرس الوطني على {guard}.',
        },
        { list: [
          {
            en: 'Have you seen images of child sexual abuse online? Report them, in French or Arabic, on the Internet Watch Foundation’s page for Tunisia: {iwf}.',
            fr: 'Tu as vu en ligne des images d’abus sexuels sur un enfant ? Signale-les, en français ou en arabe, sur la page tunisienne de l’Internet Watch Foundation : {iwf}.',
            ar: 'هل رأيت على الإنترنت صور اعتداء جنسي على طفل؟ أبلغ عنها بالعربية أو بالفرنسية في صفحة تونس لدى مؤسسة Internet Watch Foundation: {iwf}.',
            tn: 'شفت في الأنترنات تصاور فيها اعتداء جنسي على طفل؟ بلّغ عليهم بالعربي ولّا بالفرنسي في صفحة تونس متاع Internet Watch Foundation: {iwf}.',
          },
          {
            en: 'Is a child being mistreated again and again, or sexually exploited? Tell the child protection delegate. In Tunisia, the law makes this everyone’s duty.',
            fr: 'Un enfant est régulièrement maltraité, ou exploité sexuellement ? Préviens le délégué à la protection de l’enfance. En Tunisie, la loi en fait un devoir pour tous.',
            ar: 'هل يتعرض طفل لسوء معاملة متكرر أو لاستغلال جنسي؟ أبلغ مندوب حماية الطفولة. القانون التونسي يجعل ذلك واجبًا على الجميع.',
            tn: 'فمّا طفل ديما يتعاملو معاه بالخايب، ولّا يستغلّو فيه جنسيا؟ أعلم مندوب حماية الطفولة. في تونس، القانون يقول هذا واجب على الناس الكل.',
          },
          {
            en: 'Before you report or block, write down the name and the time of the call. After that, the call leaves your list.',
            fr: 'Avant de signaler ou de bloquer, note le nom et l’heure de l’appel. Il disparaît ensuite de ta liste.',
            ar: 'قبل الإبلاغ أو الحظر، سجّل الاسم ووقت المكالمة، لأنها تختفي بعد ذلك من قائمتك.',
            tn: 'قبل ما تبلّغ ولّا تبلوكي، اكتب عندك الاسم ووقت المكالمة. من بعد تتنحّى من القايمة متاعك.',
          },
          {
            en: 'Orkali is not an emergency service. A report made here does not reach the police.',
            fr: 'Orkali n’est pas un service d’urgence. Un signalement fait ici n’est pas transmis à la police.',
            ar: 'أوركالي ليست خدمة طوارئ. البلاغ الذي ترسله هنا لا يصل إلى الشرطة.',
            tn: 'أوركالي موش خدمة نجدة. البلاغ اللي تبعثو هنا ما يوصلش للبوليس.',
          },
        ] },
      ],
    },
  ],
};

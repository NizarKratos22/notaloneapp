// The purchase terms. Prices and numbers come from config.js, never from here. How it works lives in shop.js, gateways.js and calls.js.
export default {
  tone: 'english',
  title: { en: 'Purchase terms', fr: 'Conditions de vente', ar: 'شروط البيع', tn: 'شروط البيع' },
  lead: {
    en: 'Gems and VIP: what you pay, what you get, and what to do if something goes wrong.',
    fr: 'Gemmes et VIP : ce que tu paies, ce que tu reçois, et quoi faire en cas de problème.',
    ar: 'الجواهر وVIP: ما تدفعه، وما تحصل عليه، وما تفعله إذا حدثت مشكلة.',
    tn: 'الجواهر والـVIP: قدّاش تخلّص، شنوة تاخذ، وشنوة تعمل كي تصير مشكلة.',
  },
  sections: [
    {
      id: 'seller',
      h: { en: 'Who sells', fr: 'Qui vend', ar: 'من البائع', tn: 'شكون يبيع' },
      body: [
        { if: 'seller', part: 'seller' },
        {
          if: '!seller',
          en: 'The seller’s name, address, phone and email are not filled in yet. Tunisian law 2000-83 says you must be able to see them before you pay. Until then, real payments stay switched off.',
          fr: 'Le nom, l’adresse, le téléphone et l’e-mail du vendeur ne sont pas encore indiqués. La loi tunisienne 2000-83 exige que tu puisses les voir avant de payer. D’ici là, les vrais paiements restent désactivés.',
          ar: 'لم نُضف بعد اسم البائع وعنوانه وهاتفه وبريده. يفرض القانون التونسي عدد 83 لسنة 2000 أن تراها قبل أن تدفع. وحتى ذلك الحين، يبقى الدفع الحقيقي متوقفًا.',
          tn: 'اسم البايع وعنوانو وتليفونو والإيميل متاعو مازلنا ما حطّيناهمش. القانون التونسي عدد 83 لسنة 2000 يفرض اللي تشوفهم قبل ما تخلّص. حتى لوقتها، الخلاص بالفلوس بالحق مسكّر.',
        },
      ],
    },
    {
      id: 'products',
      h: { en: 'What you can buy', fr: 'Ce que tu peux acheter', ar: 'ما يمكنك شراؤه', tn: 'شنوة تنجم تشري' },
      body: [
        {
          en: 'Meeting people is free. You pay only to choose who, or to send more than one message a day after a call.',
          fr: 'Rencontrer des gens, c’est gratuit. Tu ne paies que pour choisir qui, ou pour envoyer plus d’un message par jour après un appel.',
          ar: 'اللقاء بالناس مجاني. تدفع فقط لتختار من تلتقي، أو لترسل أكثر من رسالة في اليوم بعد المكالمة.',
          tn: 'تقابل الناس بلاش. ما تخلّص كان باش تختار شكون، ولّا باش تبعث أكثر من ميساج في النهار بعد المكالمة.',
        },
        {
          if: 'limit',
          en: 'Without VIP, open meetings are limited to {free} a day.',
          fr: 'Sans VIP, les rencontres gratuites sont limitées à {free} par jour.',
          ar: 'من دون VIP، عدد اللقاءات المفتوحة محدود بـ {free} في اليوم.',
          tn: 'من غير VIP، المقابلات اللي ما تختار فيهم شي ما يفوتوش {free} في النهار.',
        },
        { list: [
          {
            en: '*Gems*: {c_gender} for women or men, {c_lang} for a language, {c_interest} for an interest. If you make several choices, they add up. Gems are taken when someone is found, not before.',
            fr: '*Gemmes* : {c_gender} pour choisir femmes ou hommes, {c_lang} pour une langue, {c_interest} pour un centre d’intérêt. Si tu fais plusieurs choix, ils s’additionnent. Les gemmes partent quand on trouve quelqu’un, pas avant.',
            ar: '*الجواهر*: {c_gender} لاختيار نساء أو رجال، و{c_lang} للغة، و{c_interest} لاهتمام. إذا اخترت أكثر من شيء، تدفع المجموع. ولا تُخصم الجواهر إلا عند إيجاد شخص.',
            tn: '*الجواهر*: {c_gender} باش تختار نساء ولّا رجال، {c_lang} للغة، و{c_interest} لحاجة تحبها. كان تختار أكثر من حاجة، يتجمعو. والجواهر ما يتنحّاو كان كي نلقاو شخص.',
          },
          {
            en: '*Messages*: writing during a call is free. After it, one a day is free, to someone you met in a call. Each one after that costs {c_message} gems, taken when you send it. Nobody can send more than three in a row without an answer, with or without VIP.',
            fr: '*Messages* : écrire pendant un appel est gratuit. Après, un par jour est gratuit, à quelqu’un que tu as croisé dans un appel. Chacun des suivants coûte {c_message} gemmes, prises à l’envoi. Personne ne peut en envoyer plus de trois de suite sans réponse, avec ou sans VIP.',
            ar: '*الرسائل*: الكتابة أثناء المكالمة مجانية. وبعدها، رسالة واحدة في اليوم مجانية، إلى شخص التقيته في مكالمة. وثمن كل رسالة بعدها بالجواهر {c_message}، تُخصم عند الإرسال. ولا يمكن لأحد إرسال أكثر من ثلاث رسائل متتالية دون رد، مع VIP أو من دونه.',
            tn: '*الميساجات*: الكتيبة في وسط المكالمة بلاش. وبعدها، واحد في النهار بلاش، لشخص قابلتو في مكالمة. وكل واحد بعدو بـ{c_message} جواهر، يتنحّاو كي تبعث. حتى حد ما ينجم يبعث أكثر من ثلاثة ورا بعضهم من غير جواب، بالـVIP ولّا من غيرو.',
          },
          {
            en: '*VIP*: every choice at every meeting, and messages, without spending gems.',
            fr: '*VIP* : tous les choix à chaque rencontre, et les messages, sans dépenser de gemmes.',
            ar: '*VIP*: كل الخيارات في كل لقاء، والرسائل أيضًا، دون صرف جواهر.',
            tn: '*VIP*: الاختيارات الكل في كل مقابلة، والميساجات زادة، من غير ما تصرف جواهر.',
          },
        ] },
        { part: 'prices' },
        {
          en: 'Prices are in Tunisian dinars, all taxes included. The price you see is the price you pay.',
          fr: 'Les prix sont en dinars tunisiens, toutes taxes comprises. Le prix affiché est celui que tu paies.',
          ar: 'الأسعار بالدينار التونسي، شاملة لكل الأداءات. السعر الذي تراه هو ما تدفعه.',
          tn: 'الأسوام بالدينار التونسي، بالأداءات الكل. السوم اللي تشوفو هو اللي تخلّصو.',
        },
        {
          en: 'Choosing narrows the search. It does not promise that someone is there right then. Women and men are what people say about themselves.',
          fr: 'Tes choix resserrent la recherche, sans garantir que quelqu’un soit là au même moment. Femme ou homme, c’est ce que chacun déclare.',
          ar: 'الاختيار يضيّق البحث، ولا يضمن وجود شخص في تلك اللحظة. وكل شخص يصرّح بنفسه إن كان امرأة أو رجلًا.',
          tn: 'كي تختار، نلوّجو بين ناس أقل، وما نضمنوش اللي فمّا حد في وقتها. وكل واحد هو اللي يقول على روحو مرا ولّا راجل.',
        },
      ],
    },
    {
      id: 'paying',
      h: { en: 'How you pay', fr: 'Comment tu paies', ar: 'كيف تدفع', tn: 'كيفاش تخلّص' },
      body: [
        {
          if: 'test',
          en: 'Right now, payments are only a test. No money moves.',
          fr: 'Pour l’instant, les paiements sont un simple test. Aucun argent réel ne circule.',
          ar: 'الدفع الآن تجريبي فقط. لا يُدفع أي مال حقيقي.',
          tn: 'توّا الخلاص للتجربة برك. ما فمّاش فلوس بالحق.',
        },
        {
          if: 'off',
          en: 'Right now, payments are switched off.',
          fr: 'Pour l’instant, les paiements sont désactivés.',
          ar: 'الدفع متوقف الآن.',
          tn: 'توّا الخلاص مسكّر.',
        },
        { steps: [
          {
            en: 'Pass the 18+ check. Nobody can buy before that.',
            fr: 'Passe la vérification 18+. Personne ne peut acheter avant.',
            ar: 'اجتز التحقق من العمر. لا يمكن لأحد أن يشتري قبل ذلك.',
            tn: 'اتعدّى في التثبّت من العمر. حتى حد ما ينجم يشري قبل.',
          },
          {
            en: 'Choose, then check your order on the summary screen. You can still change it.',
            fr: 'Choisis, puis vérifie ta commande sur l’écran récapitulatif. Tu peux encore la changer.',
            ar: 'اختر، ثم راجع طلبك في شاشة الملخص. ما زال بإمكانك تعديله.',
            tn: 'اختار، ومن بعد ثبّت في الطلب متاعك. مازلت تنجم تبدّلو.',
          },
          {
            en: 'Pay on Flouci’s or Konnect’s own page. Orkali never sees your card number.',
            fr: 'Paie sur la page de Flouci ou de Konnect. Orkali ne voit jamais ton numéro de carte.',
            ar: 'ادفع في صفحة Flouci أو Konnect. لا ترى أوركالي رقم بطاقتك أبدًا.',
            tn: 'خلّص في صفحة Flouci ولّا Konnect. أوركالي عمرها ما تشوف نومرو الكارطة متاعك.',
          },
          {
            en: 'Once the payment is confirmed, your gems or VIP are added to your account.',
            fr: 'Dès que le paiement est confirmé, tes gemmes ou ton VIP sont ajoutés à ton compte.',
            ar: 'عند تأكيد الدفع، تُضاف الجواهر أو VIP إلى حسابك.',
            tn: 'كي يتأكّد الخلاص، الجواهر ولّا الـVIP يتزادو في حسابك.',
          },
        ] },
        {
          en: 'If the confirmation is late, we keep asking the payment company for {checkHours} hours. You can close the page meanwhile. Your purchases are in {ui_account}, under {ui_bought}.',
          fr: 'Si la confirmation tarde, on la redemande à l’entreprise de paiement pendant {checkHours} heures. En attendant, tu peux fermer la page. Tes achats sont dans {ui_account}, sous {ui_bought}.',
          ar: 'إذا تأخر التأكيد، نواصل سؤال شركة الدفع لمدة {checkHours} ساعات. يمكنك إغلاق الصفحة في الأثناء. تجد مشترياتك في {ui_account}، تحت {ui_bought}.',
          tn: 'كان التأكيد يبطى، نقعدو نسألو في شركة الخلاص {checkHours} سوايع. تنجم تسكّر الصفحة وإنتي تستنّى. شرياتك تلقاهم في {ui_account}، تحت {ui_bought}.',
        },
      ],
    },
    {
      id: 'vip',
      h: { en: 'VIP', fr: 'Le VIP', ar: 'اشتراك VIP', tn: 'الـVIP' },
      body: [
        { list: [
          {
            en: 'It starts as soon as the payment is confirmed, for the number of days you chose.',
            fr: 'Il commence dès que le paiement est confirmé, pour le nombre de jours que tu as choisi.',
            ar: 'يبدأ فور تأكيد الدفع، لعدد الأيام الذي اخترته.',
            tn: 'يبدا كي يتأكّد الخلاص، بعدد الأيام اللي اخترتو.',
          },
          {
            en: 'It ends by itself and never renews. We cannot charge you again without you.',
            fr: 'Il s’arrête tout seul et ne se renouvelle jamais. On ne peut pas te faire payer de nouveau sans ton accord.',
            ar: 'ينتهي وحده ولا يتجدد أبدًا. ولا يمكننا أن نأخذ منك مالًا مرة أخرى دون علمك وموافقتك.',
            tn: 'يوفى وحدو وعمرو ما يتجدد. وما ننجموش ناخذو منّك فلوس مرة أخرى من غير ما توافق.',
          },
          {
            en: 'If you buy again before it ends, the new days are added to the ones left.',
            fr: 'Si tu rachètes du VIP avant la fin, les nouveaux jours s’ajoutent à ceux qui restent.',
            ar: 'إذا اشتريت من جديد قبل نهايته، تُضاف الأيام الجديدة إلى ما بقي.',
            tn: 'كان تشري مرة أخرى قبل ما يوفى، الأيام الجديدة يتزادو على اللي قعدولك.',
          },
          {
            en: 'The days go by even if you do not use Orkali, or if your account is paused.',
            fr: 'Les jours passent même si tu n’utilises pas Orkali, ou si ton compte est suspendu.',
            ar: 'تمر الأيام حتى إذا لم تستخدم أوركالي، أو إذا أُوقف حسابك.',
            tn: 'الأيام تتعدّى حتى كان ما تستعملش أوركالي، ولّا كان حسابك موقّف.',
          },
        ] },
      ],
    },
    {
      id: 'gems',
      h: { en: 'Gems', fr: 'Les gemmes', ar: 'الجواهر', tn: 'الجواهر' },
      body: [
        { list: [
          {
            en: 'They never expire. They work only on Orkali: you cannot sell them, give them away or turn them into money.',
            fr: 'Elles n’expirent jamais. Elles ne servent que sur Orkali : tu ne peux ni les vendre, ni les donner, ni les changer en argent.',
            ar: 'لا تنتهي صلاحيتها أبدًا. تُستخدم في أوركالي فقط: لا يمكنك بيعها ولا إهداؤها ولا تحويلها إلى مال.',
            tn: 'ما يوفاوش بالوقت. يخدمو في أوركالي برك: ما تنجمش تبيعهم، ولا تعطيهم لحد، ولا تردّهم فلوس.',
          },
          {
            if: 'gift',
            en: 'We give you {welcome}, once per person, when your 18+ check is approved.',
            fr: 'On t’en offre {welcome}, une seule fois par personne, quand ta vérification 18+ est validée.',
            ar: 'نهديك {welcome} جوهرة، مرة واحدة لكل شخص، عند قبول التحقق من عمرك.',
            tn: 'نهديوك {welcome} جوهرة، مرة وحدة لكل واحد، كي يتقبل التثبّت متاعك.',
          },
          {
            en: 'They come back by themselves if the video never connects, or if the other person leaves in the first {fair} seconds.',
            fr: 'Elles te reviennent toutes seules si la vidéo ne se lance pas, ou si l’autre personne part dans les {fair} premières secondes.',
            ar: 'تعود إليك وحدها إذا لم يشتغل الفيديو، أو إذا غادر الطرف الآخر في أول {fair} ثوانٍ.',
            tn: 'يرجعولك وحدهم كان الفيديو ما خدمش، ولّا كان الآخر خرج في أول {fair} ثواني.',
          },
          {
            en: 'If you are the one who leaves once the video is on, they do not come back.',
            fr: 'Si c’est toi qui pars une fois la vidéo lancée, elles ne reviennent pas.',
            ar: 'إذا غادرت أنت بعد اشتغال الفيديو، فلا تعود إليك الجواهر.',
            tn: 'كان إنتي اللي خرجت والفيديو يخدم، ما يرجعوش.',
          },
          {
            en: 'The latest movements are in {ui_account}, under {ui_gems_moves}.',
            fr: 'Les derniers mouvements sont dans {ui_account}, sous {ui_gems_moves}.',
            ar: 'تجد آخر الحركات في {ui_account}، تحت {ui_gems_moves}.',
            tn: 'آخر الحركات تلقاهم في {ui_account}، تحت {ui_gems_moves}.',
          },
        ] },
        {
          en: 'If you delete your account, your gems and your VIP are lost.',
          fr: 'Si tu supprimes ton compte, tu perds tes gemmes et ton VIP.',
          ar: 'إذا حذفت حسابك، تخسر جواهرك وVIP.',
          tn: 'كان تفسخ حسابك، تخسر جواهرك والـVIP.',
        },
      ],
    },
    {
      id: 'withdraw',
      h: { en: 'Changing your mind', fr: 'Changer d’avis', ar: 'إذا غيّرت رأيك', tn: 'كان بدّلت رايك' },
      body: [
        {
          en: 'When you buy a service online, Tunisian law 2000-83 gives you {withdrawDays} working days from the purchase to withdraw.',
          fr: 'Quand tu achètes un service en ligne, la loi tunisienne 2000-83 te laisse {withdrawDays} jours ouvrables après l’achat pour te rétracter.',
          ar: 'عندما تشتري خدمة عبر الإنترنت، يمنحك القانون التونسي عدد 83 لسنة 2000 مهلة {withdrawDays} أيام عمل من تاريخ الشراء للعدول عنه.',
          tn: 'كي تشري خدمة من الأنترنات، القانون التونسي عدد 83 لسنة 2000 يعطيك {withdrawDays} أيام خدمة من نهار الشرية باش ترجع فيها.',
        },
        {
          en: 'There is an exception. If you ask for the service to start before those days are over, and you receive it, you can no longer withdraw, unless it has a defect.',
          fr: 'Il y a une exception. Si tu demandes que le service commence avant la fin de ce délai et que tu le reçois, tu ne peux plus te rétracter, sauf s’il a un défaut.',
          ar: 'هناك استثناء. إذا طلبت أن تبدأ الخدمة قبل نهاية هذه المهلة وحصلت عليها، فلا يمكنك العدول بعد ذلك، إلا إذا كان فيها عيب.',
          tn: 'أما فمّا استثناء. كان تطلب اللي الخدمة تبدا قبل ما يوفاو الأيام هاذم، وتوصلك، ما عادش تنجم ترجع فيها، إلا كان فيها عيب.',
        },
        {
          en: 'That is what the box on the summary screen means. Gems and VIP are delivered at once, so there is no purchase without it.',
          fr: 'C’est ce que veut dire la case à cocher sur l’écran récapitulatif. Les gemmes et le VIP sont livrés tout de suite, donc on ne peut pas acheter sans la cocher.',
          ar: 'هذا معنى الخانة التي تضع فيها علامة في شاشة الملخص. تُسلَّم الجواهر وVIP فورًا، لذلك لا يتم الشراء من دون هذه العلامة.',
          tn: 'هذا معنى الخانة اللي تحط فيها علامة قبل ما تخلّص. الجواهر والـVIP يوصلوك في وقتها، على هذاكا من غيرها ما تنجمش تشري.',
        },
        {
          en: 'The law does not mention gems or VIP days that you have not used yet. If that is your case, write to us.',
          fr: 'La loi ne parle pas des gemmes ou des jours de VIP que tu n’as pas encore utilisés. Si c’est ton cas, écris-nous.',
          ar: 'لا يتحدث القانون عن الجواهر أو أيام VIP التي لم تستخدمها بعد. إذا كانت هذه حالتك، فراسلنا.',
          tn: 'القانون ما يحكيش على الجواهر ولّا أيام الـVIP اللي مازلت ما استعملتهمش. كان هاذي حالتك، ابعثلنا.',
        },
      ],
    },
    {
      id: 'refunds',
      h: { en: 'Refunds', fr: 'Remboursements', ar: 'استرجاع المال', tn: 'ترجيع الفلوس' },
      body: [
        {
          en: 'You paid twice, you received nothing, or what you bought does not work? Write to us. We fix it or we give you your money back.',
          fr: 'Tu as payé deux fois, tu n’as rien reçu, ou ton achat ne marche pas ? Écris-nous. On corrige, ou on te rembourse.',
          ar: 'هل دفعت مرتين، أو لم يصلك شيء، أو لا يعمل ما اشتريته؟ راسلنا. نصلح الأمر أو نعيد إليك مالك.',
          tn: 'خلّصت مرتين، ولّا ما وصلك شي، ولّا اللي شريتو ما يخدمش؟ ابعثلنا. نصلّحوها ولّا نرجّعولك فلوسك.',
        },
        {
          en: 'The money goes back through the company you paid with. The gems or VIP days from that purchase are then taken off your account.',
          fr: 'L’argent repasse par l’entreprise avec laquelle tu as payé. Les gemmes ou les jours de VIP de cet achat sont ensuite retirés de ton compte.',
          ar: 'يعود المال عن طريق الشركة التي دفعت عبرها. ثم تُسحب من حسابك الجواهر أو أيام VIP التي جاءت من هذا الشراء.',
          tn: 'الفلوس ترجع على طريق الشركة اللي خلّصت بيها. ومن بعد الجواهر ولّا أيام الـVIP متاع الشرية هاذيكا يتنحّاو من حسابك.',
        },
        {
          en: 'When the law lets you withdraw, we have {refundDays} working days to pay you back.',
          fr: 'Quand la loi te permet de te rétracter, on a {refundDays} jours ouvrables pour te rembourser.',
          ar: 'عندما يسمح لك القانون بالعدول، لدينا {refundDays} أيام عمل لنعيد إليك مالك.',
          tn: 'كي القانون يخلّيك ترجع في الشرية، عندنا {refundDays} أيام خدمة باش نرجّعولك فلوسك.',
        },
      ],
    },
    {
      id: 'problem',
      h: { en: 'A problem?', fr: 'Un problème ?', ar: 'هل لديك مشكلة؟', tn: 'عندك مشكلة؟' },
      body: [
        {
          if: 'seller',
          en: 'Write to {mail} or call {phone}. Give us the date, the amount and your account’s email, if it has one.',
          fr: 'Écris à {mail} ou appelle le {phone}. Donne-nous la date, le montant et l’e-mail de ton compte, s’il en a un.',
          ar: 'راسلنا على {mail} أو اتصل بنا على {phone}. اذكر التاريخ والمبلغ وبريد حسابك إن وُجد.',
          tn: 'ابعثلنا على {mail} ولّا كلّمنا على {phone}. قلّنا التاريخ وقدّاش خلّصت والإيميل متاع حسابك، كان عندو واحد.',
        },
        {
          if: '!seller',
          en: 'The address for writing to us is not filled in yet. It has to be shown here before any real sale.',
          fr: 'L’adresse pour nous écrire n’est pas encore indiquée. Elle doit apparaître ici avant toute vraie vente.',
          ar: 'لم نُضف بعد العنوان الذي تراسلنا عليه. يجب أن يظهر هنا قبل أي بيع حقيقي.',
          tn: 'العنوان اللي تكتبلنا عليه مازلنا ما حطّيناهش. لازم يظهر هنا قبل أي بيعة بالحق.',
        },
        {
          en: 'You can also ask for an invoice and a written copy of your order.',
          fr: 'Tu peux aussi demander une facture et une copie écrite de ta commande.',
          ar: 'يمكنك أيضًا أن تطلب فاتورة ونسخة مكتوبة من طلبك.',
          tn: 'تنجم زادة تطلب فاتورة ونسخة مكتوبة من الطلب متاعك.',
        },
        {
          en: 'These terms can change. With each purchase we note which version you accepted, and that is the one that applies to it.',
          fr: 'Ces conditions peuvent changer. À chaque achat, on note la version que tu as acceptée, et c’est elle qui s’applique.',
          ar: 'قد تتغير هذه الشروط. مع كل شراء نسجّل النسخة التي قبلتها، وهي التي تنطبق عليه.',
          tn: 'الشروط هاذي تنجم تتبدّل. مع كل شرية نكتبو النسخة اللي قبلتها، وهي اللي تتطبّق.',
        },
      ],
    },
  ],
};

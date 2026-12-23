export interface HaditsArbainItem {
  number: number;
  title: string;
  category: 'Aqidah' | 'Ibadah' | 'Akhlak' | 'Muamalah' | 'Ilmu & Hati';
  narrator: string;
  arab: string;
  latin: string;
  translation: string;
  source: string;
  faedah: string;
}

/**
 * Pilihan hadits-hadits inti dari Kitab Al-Arba'in An-Nawawiyyah
 * (lengkap dengan teks Arab berharakat, transliterasi, terjemahan Indonesia, sumber, dan faedah ringkas).
 */
export const HADITS_ARBAIN_LIST: HaditsArbainItem[] = [
  {
    number: 1,
    title: 'Amal Tergantung Niatnya',
    category: 'Ilmu & Hati',
    narrator: 'Umar bin Al-Khaththab radhiyallahu ‘anhu',
    arab: 'إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ، وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى، فَمَنْ كَانَتْ هِجْرَتُهُ إِلَى اللهِ وَرَسُولِهِ فَهِجْرَتُهُ إِلَى اللهِ وَرَسُولِهِ، وَمَنْ كَانَتْ هِجْرَتُهُ لِدُنْيَا يُصِيبُهَا أَوِ امْرَأَةٍ يَنْكِحُهَا فَهِجْرَتُهُ إِلَى مَا هَاجَرَ إِلَيْهِ',
    latin: 'Innamal-a‘mālu bin-niyyāt, wa innamā likullimri’in mā nawā. Faman kānat hijratuhū ilallāhi wa rasūlihī fahijratuhū ilallāhi wa rasūlih, wa man kānat hijratuhū lidunyā yuṣībuhā awimra’atin yankiḥuhā fahijratuhū ilā mā hājara ilaih.',
    translation:
      'Sesungguhnya setiap amal perbuatan tergantung pada niatnya, dan setiap orang hanya mendapatkan sesuai dengan apa yang ia niatkan. Barang siapa hijrahnya karena Allah dan Rasul-Nya, maka hijrahnya kepada Allah dan Rasul-Nya. Barang siapa hijrahnya karena dunia yang ingin diraih atau wanita yang ingin dinikahi, maka hijrahnya sesuai dengan apa yang ia tuju.',
    source: 'HR. Bukhari no. 1 & Muslim no. 1907',
    faedah: 'Perbaharui niat ikhlas karena Allah sebelum setiap aktivitas agar pekerjaan harian bernilai ibadah.',
  },
  {
    number: 2,
    title: 'Islam, Iman, dan Ihsan',
    category: 'Aqidah',
    narrator: 'Umar bin Al-Khaththab radhiyallahu ‘anhu',
    arab: 'الإِحْسَانُ أَنْ تَعْبُدَ اللهَ كَأَنَّكَ تَرَاهُ، فَإِنْ لَمْ تَكُنْ تَرَاهُ فَإِنَّهُ يَرَاكَ',
    latin: 'Al-iḥsānu an ta‘budallāha ka’annaka tarāh, fa in lam takun tarāhu fa’innahū yarāk.',
    translation:
      '(Nabi bersabda tentang Ihsan:) “Ihsan adalah engkau beribadah kepada Allah seakan-akan engkau melihat-Nya. Jika engkau tidak melihat-Nya, maka sesungguhnya Dia melihatmu.” (Penggalan dari hadits Jibril yang memuat rukun Islam, rukun Iman, dan Ihsan.)',
    source: 'HR. Muslim no. 8',
    faedah: 'Kesadaran diawasi Allah (muraqabah) menjaga kualitas sholat, kejujuran, dan akhlak baik saat ramai maupun sendiri.',
  },
  {
    number: 3,
    title: 'Lima Pondasi Islam',
    category: 'Ibadah',
    narrator: 'Abdullah bin Umar radhiyallahu ‘anhuma',
    arab: 'بُنِيَ الإِسْلاَمُ عَلَى خَمْسٍ: شَهَادَةِ أَنْ لاَ إِلَهَ إِلاَّ اللهُ وَأَنَّ مُحَمَّدًا رَسُولُ اللهِ، وَإِقَامِ الصَّلاَةِ، وَإِيتَاءِ الزَّكَاةِ، وَالحَجِّ، وَصَوْمِ رَمَضَانَ',
    latin: 'Buniyal-islāmu ‘alā khams: syahādati an lā ilāha illallāhu wa anna Muḥammadan rasūlullāh, wa iqāmiṣ-ṣalāh, wa ītā’iz-zakāh, wal-ḥajj, wa ṣaumi ramaḍān.',
    translation:
      'Islam dibangun di atas lima perkara: bersaksi bahwa tiada tuhan yang berhak disembah selain Allah dan Muhammad adalah utusan Allah, mendirikan sholat, menunaikan zakat, berhaji ke Baitullah, dan berpuasa di bulan Ramadhan.',
    source: 'HR. Bukhari no. 8 & Muslim no. 16',
    faedah: 'Menjaga kelima rukun ini adalah prioritas utama sebelum sibuk mengejar urusan tambahan lainnya.',
  },
  {
    number: 5,
    title: 'Larangan Mengada-ada dalam Agama',
    category: 'Ibadah',
    narrator: 'Aisyah radhiyallahu ‘anha',
    arab: 'مَنْ أَحْدَثَ فِي أَمْرِنَا هَذَا مَا لَيْسَ مِنْهُ فَهُوَ رَدٌّ',
    latin: 'Man aḥdaṡa fī amrinā hāżā mā laisa minhu fahuwa radd.',
    translation:
      'Barang siapa membuat perkara baru dalam urusan agama kami ini yang bukan bagian darinya, maka perkara tersebut tertolak.',
    source: 'HR. Bukhari no. 2697 & Muslim no. 1718',
    faedah: 'Amal yang diterima mensyaratkan dua hal: niat ikhlas karena Allah dan sesuai tuntunan Rasulullah ﷺ.',
  },
  {
    number: 6,
    title: 'Halal, Haram, dan Menjaga Hati',
    category: 'Ilmu & Hati',
    narrator: 'An-Nu’man bin Basyir radhiyallahu ‘anhuma',
    arab: 'أَلاَ وَإِنَّ فِي الجَسَدِ مُضْغَةً إِذَا صَلَحَتْ صَلَحَ الجَسَدُ كُلُّهُ، وَإِذَا فَسَدَتْ فَسَدَ الجَسَدُ كُلُّهُ، أَلاَ وَهِيَ القَلْبُ',
    latin: 'Alā wa inna fil-jasadi muḍghatan iżā ṣalaḥat ṣalaḥal-jasadu kulluh, wa iżā fasadat fasadal-jasadu kulluh, alā wa hiyal-qalb.',
    translation:
      'Ketahuilah, sesungguhnya di dalam jasad terdapat segumpal daging. Jika ia baik, maka baik pula seluruh jasad. Jika ia rusak, maka rusak pula seluruh jasad. Ketahuilah, segumpal daging itu adalah hati. (Penggalan hadits tentang yang halal jelas, haram jelas, dan syubhat.)',
    source: 'HR. Bukhari no. 52 & Muslim no. 1599',
    faedah: 'Menjauhi perkara meragukan (syubhat) dan menjaga kebersihan hati adalah kunci keselamatan amal.',
  },
  {
    number: 7,
    title: 'Agama adalah Nasihat',
    category: 'Akhlak',
    narrator: 'Tamim Ad-Dari radhiyallahu ‘anhu',
    arab: 'الدِّينُ النَّصِيحَةُ. قُلْنَا: لِمَنْ؟ قَالَ: للهِ، وَلِكِتَابِهِ، وَلِرَسُولِهِ، وَلأَئِمَّةِ المُسْلِمِينَ وَعَامَّتِهِمْ',
    latin: 'Ad-dīnun-naṣīḥah. Qulnā: liman? Qāla: lillāh, wa likitābih, wa lirasūlih, wa li’a’immatil-muslimīna wa ‘āmmatihim.',
    translation:
      '“Agama adalah nasihat.” Kami bertanya, “Untuk siapa?” Beliau menjawab, “Untuk Allah, Kitab-Nya, Rasul-Nya, para pemimpin kaum muslimin, serta kaum muslimin secara umum.”',
    source: 'HR. Muslim no. 55',
    faedah: 'Nasihat berarti ketulusan dan menghendaki kebaikan dengan cara yang santun dan bijaksana.',
  },
  {
    number: 9,
    title: 'Kerjakan Sesuai Kemampuan',
    category: 'Ibadah',
    narrator: 'Abu Hurairah radhiyallahu ‘anhu',
    arab: 'مَا نَهَيْتُكُمْ عَنْهُ فَاجْتَنِبُوهُ، وَمَا أَمَرْتُكُمْ بِهِ فَأْتُوا مِنْهُ مَا اسْتَطَعْتُمْ',
    latin: 'Mā nahaitukum ‘anhu fajtanibūh, wa mā amartukum bihī fa’tū minhu mastaṭa‘tum.',
    translation:
      'Apa saja yang aku larang kepada kalian, maka jauhilah. Dan apa saja yang aku perintahkan kepada kalian, maka kerjakanlah semampu kalian.',
    source: 'HR. Bukhari no. 7288 & Muslim no. 1337',
    faedah: 'Islam agama yang mudah dan realistis; konsisten beramal sedikit demi sedikit jauh lebih baik daripada berhenti.',
  },
  {
    number: 11,
    title: 'Tinggalkan yang Meragukan',
    category: 'Ilmu & Hati',
    narrator: 'Al-Hasan bin Ali radhiyallahu ‘anhuma',
    arab: 'دَعْ مَا يَرِيبُكَ إِلَى مَا لاَ يَرِيبُكَ',
    latin: 'Da‘ mā yarībuka ilā mā lā yarībuk.',
    translation:
      'Tinggalkanlah apa yang meragukanmu menuju apa yang tidak meragukanmu.',
    source: 'HR. Tirmidzi no. 2518 & An-Nasa’i no. 5711',
    faedah: 'Hati yang tenang lahir dari memilih rezeki, ucapan, dan langkah yang jelas kehalalannya.',
  },
  {
    number: 12,
    title: 'Meninggalkan Hal yang Tidak Bermanfaat',
    category: 'Akhlak',
    narrator: 'Abu Hurairah radhiyallahu ‘anhu',
    arab: 'مِنْ حُسْنِ إِسْلاَمِ المَرْءِ تَرْكُهُ مَا لاَ يَعْنِيهِ',
    latin: 'Min ḥusni islāmil-mar’i tarkuhū mā lā ya‘nīh.',
    translation:
      'Di antara tanda baiknya keislaman seseorang adalah meninggalkan perkara yang tidak bermanfaat baginya.',
    source: 'HR. Tirmidzi no. 2317 & Ibnu Majah no. 3976',
    faedah: 'Saring konsumsi berita, perdebatan, dan media sosial agar waktu lebih banyak terisi untuk amal bermakna.',
  },
  {
    number: 13,
    title: 'Mencintai Kebaikan untuk Saudara',
    category: 'Akhlak',
    narrator: 'Anas bin Malik radhiyallahu ‘anhu',
    arab: 'لاَ يُؤْمِنُ أَحَدُكُمْ حَتَّى يُحِبَّ لأَخِيهِ مَا يُحِبُّ لِنَفْسِهِ',
    latin: 'Lā yu’minu aḥadukum ḥattā yuḥibba li’akhīhi mā yuḥibbu linafsih.',
    translation:
      'Tidak sempurna iman salah seorang di antara kalian hingga ia mencintai bagi saudaranya apa yang ia cintai bagi dirinya sendiri.',
    source: 'HR. Bukhari no. 13 & Muslim no. 45',
    faedah: 'Membersihkan hati dari iri dengki (hasad) sekaligus melatih empati dalam keluarga dan bertetangga.',
  },
  {
    number: 15,
    title: 'Berkata Baik atau Diam & Memuliakan Tamu',
    category: 'Akhlak',
    narrator: 'Abu Hurairah radhiyallahu ‘anhu',
    arab: 'مَنْ كَانَ يُؤْمِنُ بِاللهِ وَاليَوْمِ الآخِرِ فَلْيَقُلْ خَيْرًا أَوْ لِيَصْمُتْ، وَمَنْ كَانَ يُؤْمِنُ بِاللهِ وَاليَوْمِ الآخِرِ فَلْيُكْرِمْ جَارَهُ، وَمَنْ كَانَ يُؤْمِنُ بِاللهِ وَاليَوْمِ الآخِرِ فَلْيُكْرِمْ ضَيْفَهُ',
    latin: 'Man kāna yu’minu billāhi wal-yaumil-ākhiri falyaqul khairan aw liyaṣmut, wa man kāna yu’minu billāhi wal-yaumil-ākhiri falyukrim jārah, wa man kāna yu’minu billāhi wal-yaumil-ākhiri falyukrim ḍaifah.',
    translation:
      'Barang siapa beriman kepada Allah dan Hari Akhir, hendaklah ia berkata baik atau diam. Barang siapa beriman kepada Allah dan Hari Akhir, hendaklah ia memuliakan tetangganya. Dan barang siapa beriman kepada Allah dan Hari Akhir, hendaklah ia memuliakan tamunya.',
    source: 'HR. Bukhari no. 6018 & Muslim no. 47',
    faedah: 'Tiga ciri nyata iman: menjaga lisan/ketikan, ramah kepada tetangga, dan hangat menyambut tamu.',
  },
  {
    number: 16,
    title: 'Jangan Marah',
    category: 'Akhlak',
    narrator: 'Abu Hurairah radhiyallahu ‘anhu',
    arab: 'أَنَّ رَجُلاً قَالَ لِلنَّبِيِّ ﷺ: أَوْصِنِي. قَالَ: لاَ تَغْضَبْ. فَرَدَّدَ مِرَارًا، قَالَ: لاَ تَغْضَبْ',
    latin: 'Anna rajulan qāla lin-nabiyyi ﷺ: awṣinī. Qāla: lā taghḍab. Faraddada mirāran, qāla: lā taghḍab.',
    translation:
      'Seseorang berkata kepada Nabi ﷺ, “Berilah aku wasiat.” Beliau bersabda, “Jangan marah.” Orang itu mengulangi permintaannya beberapa kali, dan beliau tetap bersabda, “Jangan marah.”',
    source: 'HR. Bukhari no. 6116',
    faedah: 'Menahan amarah sesaat mencegah penyesalan panjang; biasakan istighfar, duduk, atau berwudhu saat emosi memuncak.',
  },
  {
    number: 17,
    title: 'Berbuat Baik (Ihsan) pada Segala Sesuatu',
    category: 'Muamalah',
    narrator: 'Syaddad bin Aus radhiyallahu ‘anhu',
    arab: 'إِنَّ اللهَ كَتَبَ الإِحْسَانَ عَلَى كُلِّ شَيْءٍ',
    latin: 'Innallāha katabal-iḥsāna ‘alā kulli syai’.',
    translation:
      'Sesungguhnya Allah mewajibkan berbuat ihsan (baik dan profesional) atas segala sesuatu.',
    source: 'HR. Muslim no. 1955',
    faedah: 'Ihsan meliputi kerja yang rapi, merawat hewan dan lingkungan, serta kelembutan dalam setiap urusan.',
  },
  {
    number: 18,
    title: 'Takwa, Iringi Keburukan dengan Kebaikan',
    category: 'Akhlak',
    narrator: 'Abu Dzar & Mu’adz bin Jabal radhiyallahu ‘anhuma',
    arab: 'اتَّقِ اللهَ حَيْثُمَا كُنْتَ، وَأَتْبِعِ السَّيِّئَةَ الحَسَنَةَ تَمْحُهَا، وَخَالِقِ النَّاسَ بِخُلُقٍ حَسَنٍ',
    latin: 'Ittaqillāha ḥaiṡumā kunt, wa atbi‘is-sayyi’atal-ḥasanata tamḥuhā, wa khāliqin-nāsa bikhuluqin ḥasan.',
    translation:
      'Bertakwalah kepada Allah di mana pun engkau berada. Iringilah perbuatan buruk dengan perbuatan baik, niscaya kebaikan itu akan menghapusnya. Dan pergaulilah manusia dengan akhlak yang baik.',
    source: 'HR. Tirmidzi no. 1987',
    faedah: 'Resep komplit memperbaiki hubungan dengan Allah (takwa), memperbaiki diri (taubat & amal saleh), dan hubungan dengan sesama.',
  },
  {
    number: 19,
    title: 'Jagalah Allah, Niscaya Allah Menjagamu',
    category: 'Aqidah',
    narrator: 'Abdullah bin Abbas radhiyallahu ‘anhuma',
    arab: 'احْفَظِ اللهَ يَحْفَظْكَ، احْفَظِ اللهَ تَجِدْهُ تُجَاهَكَ، إِذَا سَأَلْتَ فَاسْأَلِ اللهَ، وَإِذَا اسْتَعَنْتَ فَاسْتَعِنْ بِاللهِ',
    latin: 'Iḥfaẓillāha yaḥfaẓk, iḥfaẓillāha tajid-hu tujāhak. Iżā sa’alta fas’alillāh, wa iżasta‘anta fasta‘in billāh.',
    translation:
      'Jagalah (batasan-batasan) Allah, niscaya Allah akan menjagamu. Jagalah Allah, niscaya engkau mendapati-Nya di hadapanmu. Jika engkau meminta, mintalah kepada Allah. Jika engkau memohon pertolongan, mohonlah pertolongan kepada Allah.',
    source: 'HR. Tirmidzi no. 2516',
    faedah: 'Menjaga sholat, amanah, dan batasan halal-haram menjadi sebab pertolongan Allah saat menghadapi ujian.',
  },
  {
    number: 20,
    title: 'Rasa Malu Bagian dari Akhlak Kenabian',
    category: 'Akhlak',
    narrator: 'Abu Mas’ud Al-Anshari radhiyallahu ‘anhu',
    arab: 'إِنَّ مِمَّا أَدْرَكَ النَّاسُ مِنْ كَلاَمِ النُّبُوَّةِ الأُولَى: إِذَا لَمْ تَسْتَحِ فَاصْنَعْ مَا شِئْتَ',
    latin: 'Inna mimmā adrakan-nāsu min kalāmin-nubuwwatil-ūlā: iżā lam tastaḥi faṣna‘ mā syi’t.',
    translation:
      'Sesungguhnya di antara perkataan kenabian terdahulu yang sampai kepada manusia adalah: jika engkau tidak memiliki rasa malu, maka berbuatlah sesukamu.',
    source: 'HR. Bukhari no. 3483',
    faedah: 'Rasa malu kepada Allah adalah rem alami dari perbuatan yang merugikan diri sendiri dan orang lain.',
  },
  {
    number: 21,
    title: 'Katakan Beriman, Lalu Istiqamah',
    category: 'Aqidah',
    narrator: 'Sufyan bin Abdullah Ats-Tsaqafi radhiyallahu ‘anhu',
    arab: 'قُلْ: آمَنْتُ بِاللهِ، ثُمَّ اسْتَقِمْ',
    latin: 'Qul: āmantu billāh, ṡummastaqim.',
    translation:
      'Katakanlah: “Aku beriman kepada Allah,” kemudian beristiqamahlah (teguh dan konsistenlah).',
    source: 'HR. Muslim no. 38',
    faedah: 'Langkah paling kuat bukan memulai secara besar-besaran, tetapi bertahan konsisten setiap hari.',
  },
  {
    number: 23,
    title: 'Kesucian Sebagian dari Iman',
    category: 'Ibadah',
    narrator: 'Abu Malik Al-Asy’ari radhiyallahu ‘anhu',
    arab: 'الطُّهُورُ شَطْرُ الإِيمَانِ، وَالحَمْدُ للهِ تَمْلأُ المِيزَانَ، وَسُبْحَانَ اللهِ وَالحَمْدُ للهِ تَمْلآنِ مَا بَيْنَ السَّمَاوَاتِ وَالأَرْضِ، وَالصَّلاَةُ نُورٌ، وَالصَّدَقَةُ بُرْهَانٌ، وَالصَّبْرُ ضِيَاءٌ',
    latin: 'Aṭ-ṭuhūru syaṭrul-īmān, wal-ḥamdu lillāhi tamla’ul-mīzān, wa subḥānallāhi wal-ḥamdu lillāhi tamla’āni mā bainas-samāwāti wal-arḍ, waṣ-ṣalātu nūr, waṣ-ṣadaqatu burhān, waṣ-ṣabru ḍiyā’.',
    translation:
      'Kesucian adalah separuh dari iman. Ucapan Alhamdulillah memenuhi timbangan. Subhanallah dan Alhamdulillah memenuhi ruang antara langit dan bumi. Sholat adalah cahaya, sedekah adalah bukti nyata, dan kesabaran adalah sinar.',
    source: 'HR. Muslim no. 223',
    faedah: 'Kebersihan lahir-batin, syukur, dzikir ringan, sholat, sedekah, dan sabar adalah penopang energi jiwa setiap hari.',
  },
  {
    number: 24,
    title: 'Allah Mengharamkan Kezaliman',
    category: 'Muamalah',
    narrator: 'Abu Dzar Al-Ghifari radhiyallahu ‘anhu',
    arab: 'يَا عِبَادِي، إِنِّي حَرَّمْتُ الظُّلْمَ عَلَى نَفْسِي وَجَعَلْتُهُ بَيْنَكُمْ مُحَرَّمًا فَلاَ تَظَالَمُوا',
    latin: 'Yā ‘ibādī, innī ḥarramtuẓ-ẓulma ‘alā nafsī wa ja‘altuhū bainakum muḥarraman falā taẓālamū.',
    translation:
      '(Hadits Qudsi:) “Wahai hamba-hamba-Ku, sesungguhnya Aku mengharamkan kezaliman atas diri-Ku dan Aku menjadikannya haram di antara kalian, maka janganlah kalian saling menzalimi.”',
    source: 'HR. Muslim no. 2577',
    faedah: 'Keadilan adalah asas muamalah — jangan mengambil hak orang lain sekecil apa pun, baik harta maupun kehormatan.',
  },
  {
    number: 26,
    title: 'Setiap Sendi Punya Sedekah',
    category: 'Muamalah',
    narrator: 'Abu Hurairah radhiyallahu ‘anhu',
    arab: 'كُلُّ سُلاَمَى مِنَ النَّاسِ عَلَيْهِ صَدَقَةٌ، كُلَّ يَوْمٍ تَطْلُعُ فِيهِ الشَّمْسُ، تَعْدِلُ بَيْنَ اثْنَيْنِ صَدَقَةٌ، وَتُعِينُ الرَّجُلَ فِي دَابَّتِهِ فَتَحْمِلُهُ عَلَيْهَا أَوْ تَرْفَعُ لَهُ عَلَيْهَا مَتَاعَهُ صَدَقَةٌ، وَالكَلِمَةُ الطَّيِّبَةُ صَدَقَةٌ',
    latin: 'Kullu sulāmā minan-nāsi ‘alaihi ṣadaqah, kulla yaumin taṭlu‘u fīhisy-syams. Ta‘dilu bainas-naini ṣadaqah, wa tu‘īnur-rajula fī dābbatihī fataḥmiluhū ‘alaihā aw tarfa‘u lahū ‘alaihā matā‘ahū ṣadaqah, wal-kalimatuṭ-ṭayyibatu ṣadaqah.',
    translation:
      'Setiap ruas tulang manusia wajib disedekahi setiap hari saat matahari terbit: mendamaikan dua orang adalah sedekah, membantu seseorang dalam urusannya adalah sedekah, dan ucapan yang baik adalah sedekah.',
    source: 'HR. Bukhari no. 2989 & Muslim no. 1009',
    faedah: 'Sedekah tidak selalu uang; menolong orang, ucapan lembut, dan menyingkirkan bahaya dari jalan juga bernilai sedekah.',
  },
  {
    number: 27,
    title: 'Kebaikan adalah Akhlak Mulia',
    category: 'Ilmu & Hati',
    narrator: 'An-Nawwas bin Sam’an radhiyallahu ‘anhu',
    arab: 'البِرُّ حُسْنُ الخُلُقِ، وَالإِثْمُ مَا حَاكَ فِي صَدْرِكَ وَكَرِهْتَ أَنْ يَطَّلِعَ عَلَيْهِ النَّاسُ',
    latin: 'Al-birru ḥusnul-khuluq, wal-iṡmu mā ḥāka fī ṣadrika wa karihta an yaṭṭali‘a ‘alaihin-nās.',
    translation:
      'Kebaikan adalah akhlak yang mulia, sedangkan dosa adalah sesuatu yang mengganjal di dadamu dan engkau tidak suka jika orang lain mengetahuinya.',
    source: 'HR. Muslim no. 2553',
    faedah: 'Fitrah hati yang bersih dapat menjadi alarm dini saat hendak mengambil keputusan yang kurang tepat.',
  },
  {
    number: 31,
    title: 'Hakikat Zuhud',
    category: 'Ilmu & Hati',
    narrator: 'Sahl bin Sa’d As-Sa’idi radhiyallahu ‘anhu',
    arab: 'ازْهَدْ فِي الدُّنْيَا يُحِبُّكَ اللهُ، وَازْهَدْ فِيمَا عِنْدَ النَّاسِ يُحِبُّكَ النَّاسُ',
    latin: 'Izhad fid-dunyā yuḥibbukallāh, wazhad fīmā ‘indan-nāsi yuḥibbukan-nās.',
    translation:
      'Berlaku zuhudlah terhadap dunia, niscaya Allah mencintaimu. Dan jangan tamak terhadap apa yang dimiliki manusia, niscaya manusia mencintaimu.',
    source: 'HR. Ibnu Majah no. 4102',
    faedah: 'Zuhud bukan berarti miskin, melainkan tidak menjadikan dunia menguasai hati sehingga selalu lapang dan qana’ah.',
  },
  {
    number: 32,
    title: 'Jangan Membahayakan Diri & Orang Lain',
    category: 'Muamalah',
    narrator: 'Abu Sa’id Al-Khudri radhiyallahu ‘anhu',
    arab: 'لاَ ضَرَرَ وَلاَ ضِرَارَ',
    latin: 'Lā ḍarara wa lā ḍirār.',
    translation:
      'Tidak boleh membahayakan diri sendiri dan tidak boleh pula membalas bahaya dengan bahaya kepada orang lain.',
    source: 'HR. Ibnu Majah no. 2340 & Ahmad',
    faedah: 'Kaidah fiqih emas: selalu utamakan keselamatan, ketertiban, dan tidak merugikan sesama di rumah, jalan, maupun kerja.',
  },
  {
    number: 34,
    title: 'Mencegah Kemungkaran dengan Hikmah',
    category: 'Muamalah',
    narrator: 'Abu Sa’id Al-Khudri radhiyallahu ‘anhu',
    arab: 'مَنْ رَأَى مِنْكُمْ مُنْكَرًا فَلْيُغَيِّرْهُ بِيَدِهِ، فَإِنْ لَمْ يَسْتَطِعْ فَبِلِسَانِهِ، فَإِنْ لَمْ يَسْتَطِعْ فَبِقَلْبِهِ، وَذَلِكَ أَضْعَفُ الإِيمَانِ',
    latin: 'Man ra’ā minkum munkaran falyughayyirhu biyadih, fa in lam yastaṭi‘ fabilisānih, fa in lam yastaṭi‘ fabiqalbih, wa żālika aḍ‘aful-īmān.',
    translation:
      'Barang siapa di antara kalian melihat kemungkaran, maka ubahlah dengan tangannya. Jika tidak mampu, maka dengan lisannya. Jika tidak mampu, maka dengan hatinya, dan itulah selemah-lemah iman.',
    source: 'HR. Muslim no. 49',
    faedah: 'Menolak keburukan disesuaikan dengan wewenang, kemampuan, dan adab agar tidak menimbulkan mudarat lebih besar.',
  },
  {
    number: 36,
    title: 'Memudahkan Urusan Sesama & Menuntut Ilmu',
    category: 'Muamalah',
    narrator: 'Abu Hurairah radhiyallahu ‘anhu',
    arab: 'مَنْ نَفَّسَ عَنْ مُؤْمِنٍ كُرْبَةً مِنْ كُرَبِ الدُّنْيَا نَفَّسَ اللهُ عَنْهُ كُرْبَةً مِنْ كُرَبِ يَوْمِ القِيَامَةِ، وَاللهُ فِي عَوْنِ العَبْدِ مَا كَانَ العَبْدُ فِي عَوْنِ أَخِيهِ، وَمَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ اللهُ لَهُ بِهِ طَرِيقًا إِلَى الجَنَّةِ',
    latin: 'Man naffasa ‘an mu’minin kurbatan min kurabid-dunyā naffasallāhu ‘anhu kurbatan min kurabi yaumil-qiyāmah, wallāhu fī ‘aunil-‘abdi mā kānal-‘abdu fī ‘auni akhīh, wa man salaka ṭarīqan yaltamisu fīhi ‘ilman sahhalallāhu lahū bihī ṭarīqan ilal-jannah.',
    translation:
      'Barang siapa meringankan satu kesulitan seorang mukmin di dunia, Allah akan meringankan kesulitannya pada hari Kiamat. Allah senantiasa menolong hamba-Nya selama hamba itu menolong saudaranya. Dan barang siapa menempuh jalan untuk mencari ilmu, Allah akan memudahkan baginya jalan menuju surga.',
    source: 'HR. Muslim no. 2699',
    faedah: 'Dua magnet kemudahan hidup: rajin menolong orang yang sedang kesulitan dan terus belajar ilmu yang bermanfaat.',
  },
  {
    number: 40,
    title: 'Jadilah Seperti Musafir di Dunia',
    category: 'Ilmu & Hati',
    narrator: 'Abdullah bin Umar radhiyallahu ‘anhuma',
    arab: 'كُنْ فِي الدُّنْيَا كَأَنَّكَ غَرِيبٌ أَوْ عَابِرُ سَبِيلٍ',
    latin: 'Kun fid-dunyā ka’annaka gharībun aw ‘ābiru sabīl.',
    translation:
      'Jadilah engkau di dunia ini seakan-akan orang asing atau seorang pengembara (musafir).',
    source: 'HR. Bukhari no. 6416',
    faedah: 'Jangan menunda amal baik hingga besok; hidup di dunia adalah perjalanan singkat mengumpulkan bekal terbaik.',
  },
  {
    number: 42,
    title: 'Luasnya Ampunan Allah',
    category: 'Aqidah',
    narrator: 'Anas bin Malik radhiyallahu ‘anhu',
    arab: 'يَا ابْنَ آدَمَ، إِنَّكَ مَا دَعَوْتَنِي وَرَجَوْتَنِي غَفَرْتُ لَكَ عَلَى مَا كَانَ فِيكَ وَلاَ أُبَالِي',
    latin: 'Yabna Ādama, innaka mā da‘autanī wa rajautanī ghafartu laka ‘alā mā kāna fīka wa lā ubālī.',
    translation:
      '(Hadits Qudsi:) “Wahai anak Adam, sesungguhnya selama engkau berdoa kepada-Ku dan berharap kepada-Ku, Aku akan mengampuni dosa-dosamu apa pun yang telah engkau lakukan, dan Aku tidak peduli (sebesar apa pun itu).”',
    source: 'HR. Tirmidzi no. 3540',
    faedah: 'Jangan pernah putus asa dari rahmat Allah; sekecil apa pun langkah kembali (taubat) selalu diterima-Nya.',
  },
];

export const HADITS_ARBAIN_CATEGORIES = [
  'Semua',
  'Aqidah',
  'Ibadah',
  'Akhlak',
  'Muamalah',
  'Ilmu & Hati',
] as const;

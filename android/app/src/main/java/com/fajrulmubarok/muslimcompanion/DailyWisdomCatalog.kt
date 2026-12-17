package com.fajrulmubarok.muslimcompanion

import android.content.Context

data class WisdomEntry(
    val id: String,
    val kind: String, // "ayat" or "hadits"
    val arabic: String,
    val translation: String,
    val source: String,
    val surahNum: Int = 0,
    val ayatNum: Int = 0
)

object DailyWisdomCatalog {
    val ITEMS = listOf(
        WisdomEntry(
            id = "ayat-insyirah-5-6",
            kind = "ayat",
            arabic = "فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا",
            translation = "Sesungguhnya bersama kesulitan ada kemudahan. Sesungguhnya bersama kesulitan ada kemudahan.",
            source = "QS. Al-Insyirah: 5–6",
            surahNum = 94,
            ayatNum = 5
        ),
        WisdomEntry(
            id = "hadits-niat",
            kind = "hadits",
            arabic = "إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ، وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى",
            translation = "Sesungguhnya setiap amal perbuatan tergantung pada niatnya, dan setiap orang akan mendapat balasan sesuai apa yang ia niatkan.",
            source = "HR. Bukhari & Muslim"
        ),
        WisdomEntry(
            id = "ayat-baqarah-152",
            kind = "ayat",
            arabic = "فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ",
            translation = "Ingatlah Aku, niscaya Aku akan mengingat kalian. Bersyukurlah kepada-Ku dan janganlah kalian mengingkari nikmat-Ku.",
            source = "QS. Al-Baqarah: 152",
            surahNum = 2,
            ayatNum = 152
        ),
        WisdomEntry(
            id = "hadits-mukmin-ajaib",
            kind = "hadits",
            arabic = "عَجَبًا لِأَمْرِ الْمُؤْمِنِ إِنَّ أَمْرَهُ كُلَّهُ خَيْرٌ، إِنْ أَصَابَتْهُ سَرَّاءُ شَكَرَ وَإِنْ أَصَابَتْهُ ضَرَّاءُ صَبَرَ",
            translation = "Sungguh menakjubkan urusan seorang mukmin: seluruh urusannya baik baginya. Jika mendapat kelapangan ia bersyukur, dan jika ditimpa kesulitan ia bersabar.",
            source = "HR. Muslim"
        ),
        WisdomEntry(
            id = "ayat-rad-28",
            kind = "ayat",
            arabic = "أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ",
            translation = "Ingatlah, hanya dengan mengingat Allah hati menjadi tenteram.",
            source = "QS. Ar-Ra’d: 28",
            surahNum = 13,
            ayatNum = 28
        ),
        WisdomEntry(
            id = "hadits-khairukum-quran",
            kind = "hadits",
            arabic = "خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ",
            translation = "Sebaik-baik kalian adalah orang yang mempelajari Al-Qur’an dan mengajarkannya.",
            source = "HR. Bukhari"
        ),
        WisdomEntry(
            id = "ayat-talaq-2-3",
            kind = "ayat",
            arabic = "وَمَنْ يَتَّقِ اللَّهَ يَجْعَلْ لَهُ مَخْرَجًا ۝ وَيَرْزُقْهُ مِنْ حَيْثُ لَا يَحْتَسِبُ",
            translation = "Barang siapa bertakwa kepada Allah, niscaya Dia akan membukakan jalan keluar baginya dan memberinya rezeki dari arah yang tiada disangka-sangka.",
            source = "QS. At-Talaq: 2–3",
            surahNum = 65,
            ayatNum = 2
        ),
        WisdomEntry(
            id = "hadits-istiqamah",
            kind = "hadits",
            arabic = "أَحَبُّ الأَعْمَالِ إِلَى اللَّهِ أَدْوَمُهَا وَإِنْ قَلَّ",
            translation = "Amalan yang paling dicintai oleh Allah adalah amalan yang konsisten dikerjakan meskipun sedikit.",
            source = "HR. Bukhari & Muslim"
        ),
        WisdomEntry(
            id = "ayat-baqarah-286",
            kind = "ayat",
            arabic = "لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا",
            translation = "Allah tidak membebani seseorang melainkan sesuai dengan kesanggupannya.",
            source = "QS. Al-Baqarah: 286",
            surahNum = 2,
            ayatNum = 286
        ),
        WisdomEntry(
            id = "hadits-senyum-sedekah",
            kind = "hadits",
            arabic = "تَبَسُّمُكَ فِي وَجْهِ أَخِيكَ لَكَ صَدَقَةٌ",
            translation = "Senyummu di hadapan saudaramu adalah sedekah bagimu.",
            source = "HR. Tirmidzi"
        ),
        WisdomEntry(
            id = "ayat-ibrahim-7",
            kind = "ayat",
            arabic = "لَئِنْ شَكَرْتُمْ لَأَزِيدَنَّكُمْ",
            translation = "Sesungguhnya jika kamu bersyukur, pasti Kami akan menambah nikmat kepadamu.",
            source = "QS. Ibrahim: 7",
            surahNum = 14,
            ayatNum = 7
        ),
        WisdomEntry(
            id = "hadits-dzikir-ringan",
            kind = "hadits",
            arabic = "كَلِمَتَانِ خَفِيفَتَانِ عَلَى اللِّسَانِ ثَقِيلَتَانِ فِي الْمِيزَانِ: سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ",
            translation = "Dua kalimat yang ringan di lisan namun berat di timbangan amal: Subhanallahi wa bihamdihi, Subhanallahil ‘Azhim.",
            source = "HR. Bukhari & Muslim"
        ),
        WisdomEntry(
            id = "ayat-ghafir-60",
            kind = "ayat",
            arabic = "وَقَالَ رَبُّكُمُ ادْعُونِي أَسْتَجِبْ لَكُمْ",
            translation = "Dan Tuhanmu berfirman: Berdoalah kepada-Ku, niscaya akan Aku perkenankan bagimu.",
            source = "QS. Ghafir: 60",
            surahNum = 40,
            ayatNum = 60
        ),
        WisdomEntry(
            id = "hadits-bermanfaat",
            kind = "hadits",
            arabic = "خَيْرُ النَّاسِ أَنْفَعُهُمْ لِلنَّاسِ",
            translation = "Sebaik-baik manusia adalah yang paling bermanfaat bagi sesama manusia.",
            source = "HR. Ahmad & Thabrani"
        ),
        WisdomEntry(
            id = "ayat-ali-imran-139",
            kind = "ayat",
            arabic = "وَلَا تَهِنُوا وَلَا تَحْزَنُوا وَأَنْتُمُ الْأَعْلَوْنَ إِنْ كُنْتُمْ مُؤْمِنِينَ",
            translation = "Janganlah kamu bersikap lemah dan janganlah pula bersedih hati, padahal kamulah orang-orang yang paling tinggi derajatnya jika beriman.",
            source = "QS. Ali ‘Imran: 139",
            surahNum = 3,
            ayatNum = 139
        ),
        WisdomEntry(
            id = "hadits-mudahkan-urusan",
            kind = "hadits",
            arabic = "يَسِّرُوا وَلَا تُعَسِّرُوا، وَبَشِّرُوا وَلَا تُنَفِّرُوا",
            translation = "Permudahlah urusan dan jangan mempersulit, berilah kabar gembira dan jangan membuat orang menjauh.",
            source = "HR. Bukhari & Muslim"
        ),
        WisdomEntry(
            id = "ayat-zumar-53",
            kind = "ayat",
            arabic = "لَا تَقْنَطُوا مِنْ رَحْمَةِ اللَّهِ ۚ إِنَّ اللَّهَ يَغْفِرُ الذُّنُوبَ جَمِيعًا",
            translation = "Janganlah kamu berputus asa dari rahmat Allah. Sesungguhnya Allah mengampuni dosa-dosa semuanya.",
            source = "QS. Az-Zumar: 53",
            surahNum = 39,
            ayatNum = 53
        ),
        WisdomEntry(
            id = "hadits-hati-amal",
            kind = "hadits",
            arabic = "إِنَّ اللَّهَ لَا يَنْظُرُ إِلَى صُوَرِكُمْ وَأَمْوَالِكُمْ وَلَكِنْ يَنْظُرُ إِلَى قُلُوبِكُمْ وَأَعْمَالِكُمْ",
            translation = "Sesungguhnya Allah tidak memandang rupa dan harta kalian, tetapi memandang hati dan amal perbuatan kalian.",
            source = "HR. Muslim"
        ),
        WisdomEntry(
            id = "ayat-anfal-46",
            kind = "ayat",
            arabic = "وَاصْبِرُوا ۚ إِنَّ اللَّهَ مَعَ الصَّابِرِينَ",
            translation = "Dan bersabarlah kamu. Sesungguhnya Allah beserta orang-orang yang sabar.",
            source = "QS. Al-Anfal: 46",
            surahNum = 8,
            ayatNum = 46
        ),
        WisdomEntry(
            id = "hadits-menjaga-allah",
            kind = "hadits",
            arabic = "احْفَظِ اللَّهَ يَحْفَظْكَ، احْفَظِ اللَّهَ تَجِدْهُ تُجَاهَكَ",
            translation = "Jagalah perintah Allah, niscaya Allah menjagamu. Jagalah Allah, niscaya engkau mendapati-Nya selalu di hadapanmu.",
            source = "HR. Tirmidzi"
        ),
        WisdomEntry(
            id = "ayat-luqman-17",
            kind = "ayat",
            arabic = "يَا بُنَيَّ أَقِمِ الصَّلَاةَ وَأْمُرْ بِالْمَعْرُوفِ وَانْهَ عَنِ الْمُنْكَرِ وَاصْبِرْ عَلَىٰ مَا أَصَابَكَ",
            translation = "Wahai anakku, dirikanlah sholat, suruhlah manusia berbuat kebaikan, cegahlah kemungkaran, dan bersabarlah atas apa yang menimpamu.",
            source = "QS. Luqman: 17",
            surahNum = 31,
            ayatNum = 17
        ),
        WisdomEntry(
            id = "hadits-doa-mudah",
            kind = "hadits",
            arabic = "اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ",
            translation = "Ya Allah, tolonglah aku agar senantiasa mengingat-Mu, bersyukur kepada-Mu, dan memperbagus ibadah kepada-Mu.",
            source = "HR. Abu Dawud & Nasa’i"
        ),
        WisdomEntry(
            id = "ayat-baqarah-153",
            kind = "ayat",
            arabic = "يَا أَيُّهَا الَّذِينَ آمَنُوا اسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ ۚ إِنَّ اللَّهَ مَعَ الصَّابِرِينَ",
            translation = "Wahai orang-orang yang beriman! Mohonlah pertolongan (kepada Allah) dengan sabar dan sholat. Sungguh, Allah beserta orang-orang yang sabar.",
            source = "QS. Al-Baqarah: 153",
            surahNum = 2,
            ayatNum = 153
        ),
        WisdomEntry(
            id = "hadits-syukur-manusia",
            kind = "hadits",
            arabic = "مَنْ لَمْ يَشْكُرِ النَّاسَ لَمْ يَشْكُرِ اللَّهَ",
            translation = "Barang siapa yang tidak bersyukur kepada manusia, maka ia tidak bersyukur kepada Allah.",
            source = "HR. Abu Dawud & Tirmidzi"
        ),
        WisdomEntry(
            id = "ayat-ali-imran-159",
            kind = "ayat",
            arabic = "فَإِذَا عَزَمْتَ فَتَوَكَّلْ عَلَى اللَّهِ ۚ إِنَّ اللَّهَ يُحِبُّ الْمُتَوَكِّلِينَ",
            translation = "Kemudian apabila engkau telah membulatkan tekad, maka bertawakallah kepada Allah. Sungguh, Allah mencintai orang-orang yang bertawakal.",
            source = "QS. Ali ‘Imran: 159",
            surahNum = 3,
            ayatNum = 159
        ),
        WisdomEntry(
            id = "hadits-tahan-marah",
            kind = "hadits",
            arabic = "لَيْسَ الشَّدِيدُ بِالصُّرَعَةِ، إِنَّمَا الشَّدِيدُ الَّذِي يَمْلِكُ نَفْسَهُ عِنْدَ الْغَضَبِ",
            translation = "Orang yang kuat bukanlah yang pandai bergulat, melainkan orang yang mampu mengendalikan dirinya ketika marah.",
            source = "HR. Bukhari & Muslim"
        ),
        WisdomEntry(
            id = "ayat-baqarah-45",
            kind = "ayat",
            arabic = "وَاسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ ۚ وَإِنَّهَا لَكَبِيرَةٌ إِلَّا عَلَى الْخَاشِعِينَ",
            translation = "Dan mohonlah pertolongan (kepada Allah) dengan sabar dan sholat. Dan sesungguhnya yang demikian itu sungguh berat, kecuali bagi orang-orang yang khusyuk.",
            source = "QS. Al-Baqarah: 45",
            surahNum = 2,
            ayatNum = 45
        ),
        WisdomEntry(
            id = "hadits-berkata-baik",
            kind = "hadits",
            arabic = "مَنْ كَانَ يُؤْمِنُ بِاللَّهِ وَالْيَوْمِ الْآخِرِ فَلْيَقُلْ خَيْرًا أَوْ لِيَصْمُتْ",
            translation = "Barang siapa beriman kepada Allah dan hari akhir, hendaklah ia berkata baik atau diam.",
            source = "HR. Bukhari & Muslim"
        ),
        WisdomEntry(
            id = "ayat-fussilat-34",
            kind = "ayat",
            arabic = "ادْفَعْ بِالَّتِي هِيَ أَحْسَنُ فَإِذَا الَّذِي بَيْنَكَ وَبَيْنَهُ عَدَاوَةٌ كَأَنَّهُ وَلِيٌّ حَمِيمٌ",
            translation = "Tolaklah (kejahatan itu) dengan cara yang lebih baik, sehingga orang yang ada rasa permusuhan antara kamu dan dia seakan-akan menjadi teman yang setia.",
            source = "QS. Fussilat: 34",
            surahNum = 41,
            ayatNum = 34
        ),
        WisdomEntry(
            id = "hadits-kasih-sayang",
            kind = "hadits",
            arabic = "الرَّاحِمُونَ يَرْحَمُهُمُ الرَّحْمٰنُ، ارْحَمُوا مَنْ فِي الْأَرْضِ يَرْحَمْكُمْ مَنْ فِي السَّمَاءِ",
            translation = "Orang-orang yang penyayang akan disayangi oleh Yang Maha Penyayang. Sayangilah penduduk bumi, niscaya kalian akan disayangi oleh yang di langit.",
            source = "HR. Abu Dawud & Tirmidzi"
        ),
        WisdomEntry(
            id = "ayat-talaq-3",
            kind = "ayat",
            arabic = "وَمَنْ يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ",
            translation = "Dan barang siapa bertawakal kepada Allah, niscaya Allah akan mencukupkan (keperluan)nya.",
            source = "QS. At-Talaq: 3",
            surahNum = 65,
            ayatNum = 3
        ),
        WisdomEntry(
            id = "hadits-amal-jariah",
            kind = "hadits",
            arabic = "إِذَا مَاتَ الْإِنْسَانُ انْقَطَعَ عَمَلُهُ إِلَّا مِنْ ثَلَاثٍ: صَدَقَةٍ جَارِيَةٍ، أَوْ عِلْمٍ يُنْتَفَعُ بِهِ، أَوْ وَلَدٍ صَالِحٍ يَدْعُو لَهُ",
            translation = "Apabila manusia meninggal dunia, terputuslah amalnya kecuali tiga perkara: sedekah jariyah, ilmu yang bermanfaat, atau anak shalih yang mendoakannya.",
            source = "HR. Muslim"
        ),
        WisdomEntry(
            id = "ayat-baqarah-201",
            kind = "ayat",
            arabic = "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ",
            translation = "Ya Tuhan kami, berilah kami kebaikan di dunia dan kebaikan di akhirat, dan lindungilah kami dari azab neraka.",
            source = "QS. Al-Baqarah: 201",
            surahNum = 2,
            ayatNum = 201
        ),
        WisdomEntry(
            id = "hadits-malu-kebaikan",
            kind = "hadits",
            arabic = "الْحَيَاءُ لَا يَأْتِي إِلَّا بِخَيْرٍ",
            translation = "Sifat malu itu tidaklah mendatangkan sesuatu kecuali kebaikan.",
            source = "HR. Bukhari & Muslim"
        ),
        WisdomEntry(
            id = "ayat-rahman-60",
            kind = "ayat",
            arabic = "هَلْ جَزَاءُ الْإِحْسَانِ إِلَّا الْإِحْسَانُ",
            translation = "Tidak ada balasan untuk kebaikan selain kebaikan (pula).",
            source = "QS. Ar-Rahman: 60",
            surahNum = 55,
            ayatNum = 60
        ),
        WisdomEntry(
            id = "hadits-menuntut-ilmu",
            kind = "hadits",
            arabic = "مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ",
            translation = "Barang siapa menempuh suatu jalan untuk mencari ilmu, maka Allah akan memudahkan baginya jalan menuju surga.",
            source = "HR. Muslim"
        ),
        WisdomEntry(
            id = "ayat-ankabut-69",
            kind = "ayat",
            arabic = "وَالَّذِينَ جَاهَدُوا فِينَا لَنَهْدِيَنَّهُمْ سُبُلَنَا ۚ وَإِنَّ اللَّهَ لَمَعَ الْمُحْسِنِينَ",
            translation = "Dan orang-orang yang berjihad (bersungguh-sungguh) di jalan Kami, Kami akan tunjukkan kepada mereka jalan-jalan Kami. Dan sungguh, Allah beserta orang-orang yang berbuat baik.",
            source = "QS. Al-‘Ankabut: 69",
            surahNum = 29,
            ayatNum = 69
        ),
        WisdomEntry(
            id = "hadits-sholat-tepat-waktu",
            kind = "hadits",
            arabic = "أَحَبُّ الْأَعْمَالِ إِلَى اللَّهِ الصَّلَاةُ عَلَى وَقْتِهَا، ثُمَّ بِرُّ الْوَالِدَيْنِ",
            translation = "Amalan yang paling dicintai oleh Allah adalah sholat tepat pada waktunya, kemudian berbakti kepada kedua orang tua.",
            source = "HR. Bukhari & Muslim"
        ),
        WisdomEntry(
            id = "ayat-furqan-74",
            kind = "ayat",
            arabic = "رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا",
            translation = "Ya Tuhan kami, anugerahkanlah kepada kami pasangan dan keturunan kami sebagai penyenang hati, dan jadikanlah kami pemimpin bagi orang-orang yang bertakwa.",
            source = "QS. Al-Furqan: 74",
            surahNum = 25,
            ayatNum = 74
        ),
        WisdomEntry(
            id = "hadits-kejujuran",
            kind = "hadits",
            arabic = "عَلَيْكُمْ بِالصِّدْقِ، فَإِنَّ الصِّدْقَ يَهْدِي إِلَى الْبِرِّ، وَإِنَّ الْبِرَّ يَهْدِي إِلَى الْجَنَّةِ",
            translation = "Hendaklah kalian berlaku jujur, karena kejujuran mengantarkan pada kebaikan, dan kebaikan mengantarkan ke surga.",
            source = "HR. Bukhari & Muslim"
        ),
        WisdomEntry(
            id = "ayat-baqarah-186",
            kind = "ayat",
            arabic = "وَإِذَا سَأَلَكَ عِبَادِي عَنِّي فَإِنِّي قَرِيبٌ ۖ أُجِيبُ دَعْوَةَ الدَّاعِ إِذَا دَعَانِ",
            translation = "Dan apabila hamba-hamba-Ku bertanya kepadamu tentang Aku, maka sesungguhnya Aku dekat. Aku mengabulkan permohonan orang yang berdoa apabila ia berdoa kepada-Ku.",
            source = "QS. Al-Baqarah: 186",
            surahNum = 2,
            ayatNum = 186
        ),
        WisdomEntry(
            id = "hadits-doa-saudara",
            kind = "hadits",
            arabic = "دَعْوَةُ الْمَرْءِ الْمُسْلِمِ لِأَخِيهِ بِظَهْرِ الْغَيْبِ مُسْتَجَابَةٌ",
            translation = "Doa seorang muslim untuk saudaranya di saat saudaranya tidak mengetahuinya adalah doa yang mustajab (dikabulkan).",
            source = "HR. Muslim"
        ),
        WisdomEntry(
            id = "ayat-nahl-97",
            kind = "ayat",
            arabic = "مَنْ عَمِلَ صَالِحًا مِنْ ذَكَرٍ أَوْ أُنْثَىٰ وَهُوَ مُؤْمِنٌ فَلَنُحْيِيَنَّهُ حَيَاةً طَيِّبَةً",
            translation = "Barang siapa mengerjakan kebajikan, baik laki-laki maupun perempuan dalam keadaan beriman, maka pasti akan Kami berikan kepadanya kehidupan yang baik.",
            source = "QS. An-Nahl: 97",
            surahNum = 16,
            ayatNum = 97
        ),
        WisdomEntry(
            id = "hadits-sedekah-tidak-mengurangi",
            kind = "hadits",
            arabic = "مَا نَقَصَتْ صَدَقَةٌ مِنْ مَالٍ، وَمَا زَادَ اللَّهُ عَبْدًا بِعَفْوٍ إِلَّا عِزًّا",
            translation = "Sedekah tidaklah mengurangi harta, dan tidaklah Allah menambah bagi seorang hamba yang pemaaf kecuali kemuliaan.",
            source = "HR. Muslim"
        ),
        WisdomEntry(
            id = "ayat-hasyr-18",
            kind = "ayat",
            arabic = "يَا أَيُّهَا الَّذِينَ آمَنُوا اتَّقُوا اللَّهَ وَلْتَنْظُرْ نَفْسٌ مَا قَدَّمَتْ لِغَدٍ",
            translation = "Wahai orang-orang yang beriman! Bertakwalah kepada Allah dan hendaklah setiap orang memperhatikan apa yang telah diperbuatnya untuk hari esok (akhirat).",
            source = "QS. Al-Hasyr: 18",
            surahNum = 59,
            ayatNum = 18
        ),
        WisdomEntry(
            id = "hadits-akhlak-mulia",
            kind = "hadits",
            arabic = "إِنَّ مِنْ خِيَارِكُمْ أَحْسَنَكُمْ أَخْلَاقًا",
            translation = "Sesungguhnya di antara orang-orang yang terbaik di antara kalian adalah yang paling baik akhlaknya.",
            source = "HR. Bukhari & Muslim"
        ),
        WisdomEntry(
            id = "ayat-hujurat-10",
            kind = "ayat",
            arabic = "إِنَّمَا الْمُؤْمِنُونَ إِخْوَةٌ فَأَصْلِحُوا بَيْنَ أَخَوَيْكُمْ",
            translation = "Sesungguhnya orang-orang mukmin itu bersaudara, karena itu damaikanlah antara kedua saudaramu dan bertakwalah kepada Allah.",
            source = "QS. Al-Hujurat: 10",
            surahNum = 49,
            ayatNum = 10
        ),
        WisdomEntry(
            id = "hadits-cinta-saudara",
            kind = "hadits",
            arabic = "لَا يُؤْمِنُ أَحَدُكُمْ حَتَّى يُحِبَّ لِأَخِيهِ مَا يُحِبُّ لِنَفْسِهِ",
            translation = "Tidak sempurna iman salah seorang di antara kalian hingga ia mencintai kebaikan untuk saudaranya sebagaimana ia mencintainya untuk dirinya sendiri.",
            source = "HR. Bukhari & Muslim"
        ),
        WisdomEntry(
            id = "ayat-isra-7",
            kind = "ayat",
            arabic = "إِنْ أَحْسَنْتُمْ أَحْسَنْتُمْ لِأَنْفُسِكُمْ",
            translation = "Jika kamu berbuat baik, (berarti) kamu berbuat baik untuk dirimu sendiri.",
            source = "QS. Al-Isra’: 7",
            surahNum = 17,
            ayatNum = 7
        ),
        WisdomEntry(
            id = "hadits-syafaat-quran",
            kind = "hadits",
            arabic = "اقْرَءُوا الْقُرْآنَ فَإِنَّهُ يَأْتِي يَوْمَ الْقِيَامَةِ شَفِيعًا لِأَصْحَابِهِ",
            translation = "Bacalah Al-Qur’an, karena sesungguhnya ia akan datang pada hari kiamat sebagai pemberi syafaat bagi para pembacanya.",
            source = "HR. Muslim"
        ),
        WisdomEntry(
            id = "ayat-zalzalah-7-8",
            kind = "ayat",
            arabic = "فَمَنْ يَعْمَلْ مِثْقَالَ ذَرَّةٍ خَيْرًا يَرَهُ ۝ وَمَنْ يَعْمَلْ مِثْقَالَ ذَرَّةٍ شَرًّا يَرَهُ",
            translation = "Maka barang siapa mengerjakan kebaikan seberat zarrah, niscaya dia akan melihat (balasan)nya. Dan barang siapa mengerjakan kejahatan seberat zarrah, niscaya dia akan melihat (balasan)nya.",
            source = "QS. Az-Zalzalah: 7–8",
            surahNum = 99,
            ayatNum = 7
        ),
        WisdomEntry(
            id = "hadits-subuh-isya-jamaah",
            kind = "hadits",
            arabic = "مَنْ صَلَّى الْعِشَاءَ فِي جَمَاعَةٍ فَكَأَنَّمَا قَامَ نِصْفَ اللَّيْلِ، وَمَنْ صَلَّى الصُّبْحَ فِي جَمَاعَةٍ فَكَأَنَّمَا صَلَّى اللَّيْلَ كُلَّهُ",
            translation = "Barang siapa sholat Isya berjamaah, seakan-akan ia sholat separuh malam; dan barang siapa sholat Subuh berjamaah, seakan-akan ia sholat sepanjang malam.",
            source = "HR. Muslim"
        ),
        WisdomEntry(
            id = "ayat-anbiya-87",
            kind = "ayat",
            arabic = "لَا إِلٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ",
            translation = "Tidak ada Tuhan selain Engkau, Maha Suci Engkau. Sungguh, aku termasuk orang-orang yang zalim.",
            source = "QS. Al-Anbiya’: 87",
            surahNum = 21,
            ayatNum = 87
        ),
        WisdomEntry(
            id = "hadits-istighfar-harian",
            kind = "hadits",
            arabic = "وَاللَّهِ إِنِّي لَأَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ فِي الْيَوْمِ أَكْثَرَ مِنْ سَبْعِينَ مَرَّةً",
            translation = "Demi Allah, sesungguhnya aku memohon ampun kepada Allah dan bertaubat kepada-Nya dalam sehari lebih dari tujuh puluh kali.",
            source = "HR. Bukhari"
        ),
        WisdomEntry(
            id = "ayat-fatihah-5",
            kind = "ayat",
            arabic = "إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ",
            translation = "Hanya kepada Engkaulah kami menyembah dan hanya kepada Engkaulah kami memohon pertolongan.",
            source = "QS. Al-Fatihah: 5",
            surahNum = 1,
            ayatNum = 5
        ),
        WisdomEntry(
            id = "hadits-tasbih-tahmid-tahlil",
            kind = "hadits",
            arabic = "لَأَنْ أَقُولَ سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلٰهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ، أَحَبُّ إِلَيَّ مِمَّا طَلَعَتْ عَلَيْهِ الشَّمْسُ",
            translation = "Sungguh, aku mengucapkan Subhanallah, Alhamdulillah, La ilaha illallah, dan Allahu Akbar lebih aku cintai daripada segala sesuatu yang disinari matahari.",
            source = "HR. Muslim"
        ),
        WisdomEntry(
            id = "ayat-ikhlas-1-2",
            kind = "ayat",
            arabic = "قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ",
            translation = "Katakanlah (Muhammad): Dialah Allah Yang Maha Esa. Allah tempat meminta segala sesuatu.",
            source = "QS. Al-Ikhlas: 1–2",
            surahNum = 112,
            ayatNum = 1
        ),
        WisdomEntry(
            id = "hadits-kekayaan-hati",
            kind = "hadits",
            arabic = "لَيْسَ الْغِنَى عَنْ كَثْرَةِ الْعَرَضِ، وَلَكِنَّ الْغِنَى غِنَى النَّفْسِ",
            translation = "Bukanlah kekayaan itu karena banyaknya harta benda, melainkan kekayaan sejati adalah kaya hati (merasa cukup).",
            source = "HR. Bukhari & Muslim"
        ),
        WisdomEntry(
            id = "ayat-baqarah-255",
            kind = "ayat",
            arabic = "اللَّهُ لَا إِلٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ",
            translation = "Allah, tidak ada Tuhan selain Dia. Yang Maha Hidup, Yang terus-menerus mengurus (makhluk-Nya), tidak mengantuk dan tidak tidur.",
            source = "QS. Al-Baqarah: 255",
            surahNum = 2,
            ayatNum = 255
        ),
        WisdomEntry(
            id = "hadits-mukmin-kuat",
            kind = "hadits",
            arabic = "الْمُؤْمِنُ الْقَوِيُّ خَيْرٌ وَأَحَبُّ إِلَى اللَّهِ مِنَ الْمُؤْمِنِ الضَّعِيفِ، وَفِي كُلٍّ خَيْرٌ",
            translation = "Mukmin yang kuat lebih baik dan lebih dicintai oleh Allah daripada mukmin yang lemah, dan pada keduanya tetap ada kebaikan.",
            source = "HR. Muslim"
        ),
        WisdomEntry(
            id = "ayat-baqarah-261",
            kind = "ayat",
            arabic = "مَثَلُ الَّذِينَ يُنْفِقُونَ أَمْوَالَهُمْ فِي سَبِيلِ اللَّهِ كَمَثَلِ حَبَّةٍ أَنْبَتَتْ سَبْعَ سَنَابِلَ فِي كُلِّ سُنْبُلَةٍ مِائَةُ حَبَّةٍ",
            translation = "Perumpamaan orang yang menginfakkan hartanya di jalan Allah seperti sebutir biji yang menumbuhkan tujuh tangkai, pada setiap tangkai ada seratus biji.",
            source = "QS. Al-Baqarah: 261",
            surahNum = 2,
            ayatNum = 261
        ),
        WisdomEntry(
            id = "hadits-lapangkan-kesulitan",
            kind = "hadits",
            arabic = "مَنْ نَفَّسَ عَنْ مُؤْمِنٍ كُرْبَةً مِنْ كُرَبِ الدُّنْيَا نَفَّسَ اللَّهُ عَنْهُ كُرْبَةً مِنْ كُرَبِ يَوْمِ الْقِيَامَةِ",
            translation = "Barang siapa melapangkan satu kesusahan seorang mukmin di dunia, niscaya Allah akan melapangkan darinya kesusahan di hari kiamat.",
            source = "HR. Muslim"
        ),
        WisdomEntry(
            id = "ayat-baqarah-183",
            kind = "ayat",
            arabic = "يَا أَيُّهَا الَّذِينَ آمَنُوا كُتِبَ عَلَيْكُمُ الصِّيَامُ كَمَا كُتِبَ عَلَى الَّذِينَ مِنْ قَبْلِكُمْ لَعَلَّكُمْ تَتَّقُونَ",
            translation = "Wahai orang-orang yang beriman! Diwajibkan atas kamu berpuasa sebagaimana diwajibkan atas orang sebelum kamu agar kamu bertakwa.",
            source = "QS. Al-Baqarah: 183",
            surahNum = 2,
            ayatNum = 183
        ),
        WisdomEntry(
            id = "hadits-allah-menolong-hamba",
            kind = "hadits",
            arabic = "وَاللَّهُ فِي عَوْنِ الْعَبْدِ مَا كَانَ الْعَبْدُ فِي عَوْنِ أَخِيهِ",
            translation = "Allah senantiasa menolong seorang hamba selama hamba itu mau menolong saudaranya.",
            source = "HR. Muslim"
        ),
        WisdomEntry(
            id = "ayat-asr-1-3",
            kind = "ayat",
            arabic = "وَالْعَصْرِ ۝ إِنَّ الْإِنْسَانَ لَفِي خُسْرٍ ۝ إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ",
            translation = "Demi masa. Sungguh, manusia berada dalam kerugian, kecuali orang-orang yang beriman, mengerjakan kebajikan, serta saling menasihati untuk kebenaran dan kesabaran.",
            source = "QS. Al-‘Asr: 1–3",
            surahNum = 103,
            ayatNum = 1
        ),
        WisdomEntry(
            id = "hadits-tutup-aib",
            kind = "hadits",
            arabic = "مَنْ سَتَرَ مُسْلِمًا سَتَرَهُ اللَّهُ فِي الدُّنْيَا وَالْآخِرَةِ",
            translation = "Barang siapa menutupi aib seorang muslim, maka Allah akan menutupi aibnya di dunia dan di akhirat.",
            source = "HR. Muslim"
        ),
        WisdomEntry(
            id = "ayat-ahzab-56",
            kind = "ayat",
            arabic = "إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ ۚ يَا أَيُّهَا الَّذِينَ آمَنُوا صَلُّوا عَلَيْهِ وَسَلِّمُوا تَسْلِيمًا",
            translation = "Sesungguhnya Allah dan para malaikat-Nya bershalawat untuk Nabi. Wahai orang-orang yang beriman, bershalawatlah kamu untuk Nabi dan ucapkanlah salam dengan penuh penghormatan.",
            source = "QS. Al-Ahzab: 56",
            surahNum = 33,
            ayatNum = 56
        ),
        WisdomEntry(
            id = "hadits-nikmat-terlalaikan",
            kind = "hadits",
            arabic = "نِعْمَتَانِ مَغْبُونٌ فِيهِمَا كَثِيرٌ مِنَ النَّاسِ: الصِّحَّةُ وَالْفَرَاغُ",
            translation = "Ada dua nikmat yang banyak manusia tertipu dan lalai terhadapnya: nikmat kesehatan dan waktu luang.",
            source = "HR. Bukhari"
        ),
        WisdomEntry(
            id = "ayat-isra-23",
            kind = "ayat",
            arabic = "وَقَضَىٰ رَبُّكَ أَلَّا تَعْبُدُوا إِلَّا إِيَّاهُ وَبِالْوَالِدَيْنِ إِحْسَانًا",
            translation = "Dan Tuhanmu telah memerintahkan agar kamu jangan menyembah selain Dia dan hendaklah berbuat baik kepada kedua orang tua.",
            source = "QS. Al-Isra’: 23",
            surahNum = 17,
            ayatNum = 23
        ),
        WisdomEntry(
            id = "hadits-tinggalkan-sia-sia",
            kind = "hadits",
            arabic = "مِنْ حُسْنِ إِسْلَامِ الْمَرْءِ تَرْكُهُ مَا لَا يَعْنِيهِ",
            translation = "Di antara tanda baiknya keislaman seseorang adalah meninggalkan hal-hal yang tidak bermanfaat baginya.",
            source = "HR. Tirmidzi"
        ),
        WisdomEntry(
            id = "ayat-taha-114",
            kind = "ayat",
            arabic = "وَقُلْ رَبِّ زِدْنِي عِلْمًا",
            translation = "Dan katakanlah (berdoalah): Ya Tuhanku, tambahkanlah kepadaku ilmu pengetahuan.",
            source = "QS. Taha: 114",
            surahNum = 20,
            ayatNum = 114
        ),
        WisdomEntry(
            id = "hadits-kesucian-iman",
            kind = "hadits",
            arabic = "الطُّهُورُ شَطْرُ الْإِيمَانِ، وَالْحَمْدُ لِلَّهِ تَمْلَأُ الْمِيزَانَ",
            translation = "Kesucian adalah separuh dari keimanan, dan ucapan Alhamdulillah memenuhi timbangan amal.",
            source = "HR. Muslim"
        ),
        WisdomEntry(
            id = "ayat-mujadilah-11",
            kind = "ayat",
            arabic = "يَرْفَعِ اللَّهُ الَّذِينَ آمَنُوا مِنْكُمْ وَالَّذِينَ أُوتُوا الْعِلْمَ دَرَجَاتٍ",
            translation = "Allah akan mengangkat derajat orang-orang yang beriman di antaramu dan orang-orang yang diberi ilmu beberapa derajat.",
            source = "QS. Al-Mujadilah: 11",
            surahNum = 58,
            ayatNum = 11
        ),
        WisdomEntry(
            id = "hadits-sholat-jamaah-27",
            kind = "hadits",
            arabic = "صَلَاةُ الْجَمَاعَةِ تَفْضُلُ صَلَاةَ الْفَذِّ بِسَبْعٍ وَعِشْرِينَ دَرَجَةً",
            translation = "Sholat berjamaah lebih utama dua puluh tujuh derajat dibandingkan sholat sendirian.",
            source = "HR. Bukhari & Muslim"
        ),
        WisdomEntry(
            id = "ayat-ali-imran-173",
            kind = "ayat",
            arabic = "حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ",
            translation = "Cukuplah Allah menjadi penolong kami dan Allah adalah sebaik-baik pelindung.",
            source = "QS. Ali ‘Imran: 173",
            surahNum = 3,
            ayatNum = 173
        ),
        WisdomEntry(
            id = "hadits-subuh-jaminan-allah",
            kind = "hadits",
            arabic = "مَنْ صَلَّى الصُّبْحَ فَهُوَ فِي ذِمَّةِ اللَّهِ",
            translation = "Barang siapa menunaikan sholat Subuh, maka ia berada dalam jaminan perlindungan Allah.",
            source = "HR. Muslim"
        ),
        WisdomEntry(
            id = "ayat-ali-imran-103",
            kind = "ayat",
            arabic = "وَاعْتَصِمُوا بِحَبْلِ اللَّهِ جَمِيعًا وَلَا تَفَرَّقُوا",
            translation = "Dan berpegangteguhlah kamu semuanya pada tali (agama) Allah, dan janganlah kamu bercerai-berai.",
            source = "QS. Ali ‘Imran: 103",
            surahNum = 3,
            ayatNum = 103
        ),
        WisdomEntry(
            id = "hadits-dua-rakaat-fajar",
            kind = "hadits",
            arabic = "رَكْعَتَا الْفَجْرِ خَيْرٌ مِنَ الدُّنْيَا وَمَا فِيهَا",
            translation = "Dua rakaat sholat sunnah sebelum Subuh (qabliyah) lebih baik daripada dunia dan seisinya.",
            source = "HR. Muslim"
        ),
        WisdomEntry(
            id = "ayat-ali-imran-134",
            kind = "ayat",
            arabic = "وَالْكَاظِمِينَ الْغَيْظَ وَالْعَافِينَ عَنِ النَّاسِ ۗ وَاللَّهُ يُحِبُّ الْمُحْسِنِينَ",
            translation = "Dan orang-orang yang menahan amarahnya serta memaafkan (kesalahan) orang lain. Allah mencintai orang yang berbuat kebaikan.",
            source = "QS. Ali ‘Imran: 134",
            surahNum = 3,
            ayatNum = 134
        ),
        WisdomEntry(
            id = "hadits-puasa-perisai",
            kind = "hadits",
            arabic = "الصِّيَامُ جُنَّةٌ، فَلَا يَرْفُثْ وَلَا يَجْهَلْ",
            translation = "Puasa adalah perisai, maka janganlah orang yang berpuasa berkata keji dan berbuat bodoh.",
            source = "HR. Bukhari & Muslim"
        ),
        WisdomEntry(
            id = "ayat-nisa-103",
            kind = "ayat",
            arabic = "إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَوْقُوتًا",
            translation = "Sesungguhnya sholat itu adalah kewajiban yang ditentukan waktunya atas orang-orang yang beriman.",
            source = "QS. An-Nisa’: 103",
            surahNum = 4,
            ayatNum = 103
        ),
        WisdomEntry(
            id = "hadits-dua-kebahagiaan-puasa",
            kind = "hadits",
            arabic = "لِلصَّائِمِ فَرْحَتَانِ يَفْرَحُهُمَا: إِذَا أَفْطَرَ فَرِحَ، وَإِذَا لَقِيَ رَبَّهُ فَرِحَ بِصَوْمِهِ",
            translation = "Orang yang berpuasa memiliki dua kebahagiaan: bergembira ketika berbuka, dan bergembira ketika berjumpa dengan Tuhannya karena puasanya.",
            source = "HR. Bukhari & Muslim"
        ),
        WisdomEntry(
            id = "ayat-ankabut-45",
            kind = "ayat",
            arabic = "إِنَّ الصَّلَاةَ تَنْهَىٰ عَنِ الْفَحْشَاءِ وَالْمُنْكَرِ ۗ وَلَذِكْرُ اللَّهِ أَكْبَرُ",
            translation = "Sesungguhnya sholat itu mencegah dari (perbuatan) keji dan mungkar. Dan ketahuilah mengingat Allah (sholat) itu lebih besar (keutamaannya).",
            source = "QS. Al-‘Ankabut: 45",
            surahNum = 29,
            ayatNum = 45
        ),
        WisdomEntry(
            id = "hadits-pahala-baca-quran",
            kind = "hadits",
            arabic = "الْمَاهِرُ بِالْقُرْآنِ مَعَ السَّفَرَةِ الْكِرَامِ الْبَرَرَةِ، وَالَّذِي يَقْرَأُ الْقُرْآنَ وَيَتَتَعْتَعُ فِيهِ وَهُوَ عَلَيْهِ شَاقٌّ لَهُ أَجْرَانِ",
            translation = "Orang yang mahir membaca Al-Qur’an bersama para malaikat yang mulia, sedangkan yang membacanya terbata-bata dan bersusah payah mendapat dua pahala.",
            source = "HR. Bukhari & Muslim"
        ),
        WisdomEntry(
            id = "ayat-hud-114",
            kind = "ayat",
            arabic = "إِنَّ الْحَسَنَاتِ يُذْهِبْنَ السَّيِّئَاتِ",
            translation = "Sesungguhnya perbuatan-perbuatan baik itu menghapus kesalahan-kesalahan (dosa kecil).",
            source = "QS. Hud: 114",
            surahNum = 11,
            ayatNum = 114
        ),
        WisdomEntry(
            id = "hadits-satu-huruf-sepuluh-pahala",
            kind = "hadits",
            arabic = "مَنْ قَرَأَ حَرْفًا مِنْ كِتَابِ اللَّهِ فَلَهُ بِهِ حَسَنَةٌ، وَالْحَسَنَةُ بِعَشْرِ أَمْثَالِهَا",
            translation = "Barang siapa membaca satu huruf dari Kitabullah (Al-Qur’an), baginya satu kebaikan, dan satu kebaikan dilipatgandakan menjadi sepuluh kali lipat.",
            source = "HR. Tirmidzi"
        ),
        WisdomEntry(
            id = "ayat-hud-6",
            kind = "ayat",
            arabic = "وَمَا مِنْ دَابَّةٍ فِي الْأَرْضِ إِلَّا عَلَى اللَّهِ رِزْقُهَا",
            translation = "Dan tidak satu pun makhluk bergerak di bumi melainkan semuanya dijamin rezekinya oleh Allah.",
            source = "QS. Hud: 6",
            surahNum = 11,
            ayatNum = 6
        ),
        WisdomEntry(
            id = "hadits-subhanallah-seratus-kali",
            kind = "hadits",
            arabic = "مَنْ قَالَ سُبْحَانَ اللَّهِ وَبِحَمْدِهِ فِي يَوْمٍ مِائَةَ مَرَّةٍ حُطَّتْ خَطَايَاهُ وَإِنْ كَانَتْ مِثْلَ زَبَدِ الْبَحْرِ",
            translation = "Barang siapa mengucapkan Subhanallahi wa bihamdihi seratus kali dalam sehari, dihapuskan dosa-dosanya walaupun sebanyak buih di lautan.",
            source = "HR. Bukhari & Muslim"
        ),
        WisdomEntry(
            id = "ayat-yusuf-87",
            kind = "ayat",
            arabic = "وَلَا تَيْأَسُوا مِنْ رَوْحِ اللَّهِ ۖ إِنَّهُ لَا يَيْأَسُ مِنْ رَوْحِ اللَّهِ إِلَّا الْقَوْمُ الْكَافِرُونَ",
            translation = "Dan janganlah kamu berputus asa dari rahmat Allah. Sesungguhnya yang berputus asa dari rahmat Allah hanyalah orang-orang yang kafir.",
            source = "QS. Yusuf: 87",
            surahNum = 12,
            ayatNum = 87
        ),
        WisdomEntry(
            id = "hadits-hauqalah-harta-surga",
            kind = "hadits",
            arabic = "لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ، كَنْزٌ مِنْ كُنُوزِ الْجَنَّةِ",
            translation = "Ucapan La haula wa la quwwata illa billah merupakan salah satu simpanan harta karun surga.",
            source = "HR. Bukhari & Muslim"
        ),
        WisdomEntry(
            id = "ayat-ibrahim-40",
            kind = "ayat",
            arabic = "رَبِّ اجْعَلْنِي مُقِيمَ الصَّلَاةِ وَمِنْ ذُرِّيَّتِي ۚ رَبَّنَا وَتَقَبَّلْ دُعَاءِ",
            translation = "Ya Tuhanku, jadikanlah aku dan anak cucuku orang yang tetap melaksanakan sholat. Ya Tuhan kami, perkenankanlah doaku.",
            source = "QS. Ibrahim: 40",
            surahNum = 14,
            ayatNum = 40
        ),
        WisdomEntry(
            id = "hadits-shalawat-sepuluh-kali",
            kind = "hadits",
            arabic = "مَنْ صَلَّى عَلَيَّ وَاحِدَةً صَلَّى اللَّهُ عَلَيْهِ عَشْرًا",
            translation = "Barang siapa bershalawat kepadaku satu kali, niscaya Allah akan bershalawat (melimpahkan rahmat) kepadanya sepuluh kali.",
            source = "HR. Muslim"
        ),
        WisdomEntry(
            id = "ayat-isra-78",
            kind = "ayat",
            arabic = "أَقِمِ الصَّلَاةَ لِدُلُوكِ الشَّمْسِ إِلَىٰ غَسَقِ اللَّيْلِ وَقُرْآنَ الْفَجْرِ ۖ إِنَّ قُرْآنَ الْفَجْرِ كَانَ مَشْهُودًا",
            translation = "Dirikanlah sholat sejak matahari tergelincir sampai gelapnya malam dan laksanakanlah sholat Subuh; sungguh sholat Subuh itu disaksikan (oleh malaikat).",
            source = "QS. Al-Isra’: 78",
            surahNum = 17,
            ayatNum = 78
        ),
        WisdomEntry(
            id = "hadits-silaturahim-lapang-rezeki",
            kind = "hadits",
            arabic = "مَنْ أَحَبَّ أَنْ يُبْسَطَ لَهُ فِي رِزْقِهِ، وَيُنْسَأَ لَهُ فِي أَثَرِهِ، فَلْيَصِلْ رَحِمَهُ",
            translation = "Barang siapa ingin dilapangkan rezekinya dan dipanjangkan jejak umurnya, hendaklah ia menyambung tali silaturahim.",
            source = "HR. Bukhari & Muslim"
        ),
        WisdomEntry(
            id = "ayat-isra-80",
            kind = "ayat",
            arabic = "رَبِّ أَدْخِلْنِي مُدْخَلَ صِدْقٍ وَأَخْرِجْنِي مُخْرَجَ صِدْقٍ وَاجْعَلْ لِي مِنْ لَدُنْكَ سُلْطَانًا نَصِيرًا",
            translation = "Ya Tuhanku, masukkanlah aku dengan cara yang benar dan keluarkanlah aku dengan cara yang benar, serta berikanlah kepadaku dari sisi-Mu kekuasaan yang menolong.",
            source = "QS. Al-Isra’: 80",
            surahNum = 17,
            ayatNum = 80
        ),
        WisdomEntry(
            id = "hadits-muliakan-tetangga-tamu",
            kind = "hadits",
            arabic = "مَنْ كَانَ يُؤْمِنُ بِاللَّهِ وَالْيَوْمِ الْآخِرِ فَلْيُكْرِمْ جَارَهُ، وَمَنْ كَانَ يُؤْمِنُ بِاللَّهِ وَالْيَوْمِ الْآخِرِ فَلْيُكْرِمْ ضَيْفَهُ",
            translation = "Barang siapa beriman kepada Allah dan hari akhir, hendaklah ia memuliakan tetangganya, dan hendaklah ia memuliakan tamunya.",
            source = "HR. Bukhari & Muslim"
        ),
        WisdomEntry(
            id = "ayat-qasas-77",
            kind = "ayat",
            arabic = "وَأَحْسِنْ كَمَا أَحْسَنَ اللَّهُ إِلَيْكَ",
            translation = "Dan berbuat baiklah (kepada orang lain) sebagaimana Allah telah berbuat baik kepadamu.",
            source = "QS. Al-Qasas: 77",
            surahNum = 28,
            ayatNum = 77
        ),
        WisdomEntry(
            id = "hadits-terbaik-keluarga",
            kind = "hadits",
            arabic = "خَيْرُكُمْ خَيْرُكُمْ لِأَهْلِهِ، وَأَنَا خَيْرُكُمْ لِأَهْلِي",
            translation = "Sebaik-baik kalian adalah yang paling baik sikapnya kepada keluarganya, dan aku adalah orang yang paling baik terhadap keluargaku.",
            source = "HR. Tirmidzi"
        ),
        WisdomEntry(
            id = "ayat-ahzab-41",
            kind = "ayat",
            arabic = "يَا أَيُّهَا الَّذِينَ آمَنُوا اذْكُرُوا اللَّهَ ذِكْرًا كَثِيرًا",
            translation = "Wahai orang-orang yang beriman! Berzikirlah (dengan menyebut nama) Allah, dengan zikir yang sebanyak-banyaknya.",
            source = "QS. Al-Ahzab: 41",
            surahNum = 33,
            ayatNum = 41
        ),
        WisdomEntry(
            id = "hadits-ridha-orang-tua",
            kind = "hadits",
            arabic = "رِضَا الرَّبِّ فِي رِضَا الْوَالِدِ، وَسَخَطُ الرَّبِّ فِي سَخَطِ الْوَالِدِ",
            translation = "Keridhaan Allah tergantung pada keridhaan orang tua, dan kemurkaan Allah tergantung pada kemurkaan orang tua.",
            source = "HR. Tirmidzi"
        ),
        WisdomEntry(
            id = "ayat-saba-39",
            kind = "ayat",
            arabic = "وَمَا أَنْفَقْتُمْ مِنْ شَيْءٍ فَهُوَ يُخْلِفُهُ ۖ وَهُوَ خَيْرُ الرَّازِقِينَ",
            translation = "Dan apa saja yang kamu infakkan, Allah akan menggantinya dan Dialah pemberi rezeki yang terbaik.",
            source = "QS. Saba’: 39",
            surahNum = 34,
            ayatNum = 39
        ),
        WisdomEntry(
            id = "hadits-teguhkan-hati",
            kind = "hadits",
            arabic = "يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ",
            translation = "Wahai Dzat yang membolak-balikkan hati, teguhkanlah hatiku di atas agama-Mu.",
            source = "HR. Tirmidzi"
        ),
        WisdomEntry(
            id = "ayat-syura-40",
            kind = "ayat",
            arabic = "فَمَنْ عَفَا وَأَصْلَحَ فَأَجْرُهُ عَلَى اللَّهِ",
            translation = "Barang siapa memaafkan dan berbuat baik (mengadakan perdamaian), maka pahalanya atas (tanggungan) Allah.",
            source = "QS. Asy-Syura: 40",
            surahNum = 42,
            ayatNum = 40
        ),
        WisdomEntry(
            id = "hadits-paham-agama",
            kind = "hadits",
            arabic = "مَنْ يُرِدِ اللَّهُ بِهِ خَيْرًا يُفَقِّهْهُ فِي الدِّينِ",
            translation = "Barang siapa yang Allah kehendaki kebaikan baginya, niscaya Allah akan memberinya pemahaman dalam urusan agama.",
            source = "HR. Bukhari & Muslim"
        ),
        WisdomEntry(
            id = "ayat-hujurat-13",
            kind = "ayat",
            arabic = "إِنَّ أَكْرَمَكُمْ عِنْدَ اللَّهِ أَتْقَاكُمْ",
            translation = "Sesungguhnya yang paling mulia di antara kamu di sisi Allah ialah orang yang paling bertakwa.",
            source = "QS. Al-Hujurat: 13",
            surahNum = 49,
            ayatNum = 13
        ),
        WisdomEntry(
            id = "hadits-tunjuk-kebaikan",
            kind = "hadits",
            arabic = "مَنْ دَلَّ عَلَى خَيْرٍ فَلَهُ مِثْلُ أَجْرِ فَاعِلِهِ",
            translation = "Barang siapa menunjukkan kepada suatu kebaikan, maka ia akan memperoleh pahala seperti orang yang mengerjakannya.",
            source = "HR. Muslim"
        ),
        WisdomEntry(
            id = "ayat-hadid-4",
            kind = "ayat",
            arabic = "وَهُوَ مَعَكُمْ أَيْنَ مَا كُنْتُمْ ۚ وَاللَّهُ بِمَا تَعْمَلُونَ بَصِيرٌ",
            translation = "Dan Dia bersama kamu di mana saja kamu berada. Dan Allah Maha Melihat apa yang kamu kerjakan.",
            source = "QS. Al-Hadid: 4",
            surahNum = 57,
            ayatNum = 4
        ),
        WisdomEntry(
            id = "hadits-kelembutan",
            kind = "hadits",
            arabic = "إِنَّ الرِّفْقَ لَا يَكُونُ فِي شَيْءٍ إِلَّا زَانَهُ، وَلَا يُنْزَعُ مِنْ شَيْءٍ إِلَّا شَانَهُ",
            translation = "Sesungguhnya kelembutan tidaklah berada pada sesuatu kecuali akan menghiasinya, dan tidaklah dicabut darinya kecuali akan memperburuknya.",
            source = "HR. Muslim"
        ),
        WisdomEntry(
            id = "ayat-muzzammil-8",
            kind = "ayat",
            arabic = "وَاذْكُرِ اسْمَ رَبِّكَ وَتَبَتَّلْ إِلَيْهِ تَبْتِيلًا",
            translation = "Dan sebutlah nama Tuhanmu, dan beribadahlah kepada-Nya dengan penuh ketekunan.",
            source = "QS. Al-Muzzammil: 8",
            surahNum = 73,
            ayatNum = 8
        ),
        WisdomEntry(
            id = "hadits-zuhud-cinta-allah",
            kind = "hadits",
            arabic = "ازْهَدْ فِي الدُّنْيَا يُحِبَّكَ اللَّهُ، وَازْهَدْ فِيمَا عِنْدَ النَّاسِ يُحِبَّكَ النَّاسُ",
            translation = "Bersikap zuhudlah terhadap dunia niscaya Allah mencintaimu, dan tidak tamak terhadap apa yang dimiliki manusia niscaya manusia mencintaimu.",
            source = "HR. Ibnu Majah"
        ),
        WisdomEntry(
            id = "ayat-mulk-2",
            kind = "ayat",
            arabic = "الَّذِي خَلَقَ الْمَوْتَ وَالْحَيَاةَ لِيَبْلُوَكُمْ أَيُّكُمْ أَحْسَنُ عَمَلًا",
            translation = "Yang menciptakan mati dan hidup untuk menguji kamu, siapa di antara kamu yang lebih baik amalnya.",
            source = "QS. Al-Mulk: 2",
            surahNum = 67,
            ayatNum = 2
        ),
        WisdomEntry(
            id = "hadits-husnuzan-qudsi",
            kind = "hadits",
            arabic = "أَنَا عِنْدَ ظَنِّ عَبْدِي بِي، وَأَنَا مَعَهُ إِذَا ذَكَرَنِي",
            translation = "Aku sesuai dengan prasangka hamba-Ku kepada-Ku, dan Aku bersamanya apabila ia mengingat-Ku.",
            source = "HR. Bukhari & Muslim"
        ),
        WisdomEntry(
            id = "ayat-nuh-10",
            kind = "ayat",
            arabic = "فَقُلْتُ اسْتَغْفِرُوا رَبَّكُمْ إِنَّهُ كَانَ غَفَّارًا",
            translation = "Maka aku berkata (kepada mereka): Mohonlah ampunan kepada Tuhanmu, sungguh Dia Maha Pengampun.",
            source = "QS. Nuh: 10",
            surahNum = 71,
            ayatNum = 10
        ),
        WisdomEntry(
            id = "hadits-takwa-akhlak",
            kind = "hadits",
            arabic = "اتَّقِ اللَّهَ حَيْثُمَا كُنْتَ، وَأَتْبِعِ السَّيِّئَةَ الْحَسَنَةَ تَمْحُهَا، وَخَالِقِ النَّاسَ بِخُلُقٍ حَسَنٍ",
            translation = "Bertakwalah kepada Allah di mana saja engkau berada, iringilah keburukan dengan kebaikan niscaya kebaikan itu menghapusnya, dan pergaulilah manusia dengan akhlak yang baik.",
            source = "HR. Tirmidzi"
        ),
        WisdomEntry(
            id = "ayat-dzariyat-56",
            kind = "ayat",
            arabic = "وَمَا خَلَقْتُ الْجِنَّ وَالْإِنْسَ إِلَّا لِيَعْبُدُونِ",
            translation = "Aku tidak menciptakan jin dan manusia melainkan agar mereka beribadah kepada-Ku.",
            source = "QS. Adh-Dhariyat: 56",
            surahNum = 51,
            ayatNum = 56
        ),
        WisdomEntry(
            id = "hadits-tangan-di-atas",
            kind = "hadits",
            arabic = "الْيَدُ الْعُلْيَا خَيْرٌ مِنَ الْيَدِ السُّفْلَى",
            translation = "Tangan yang di atas (yang memberi) lebih baik daripada tangan yang di bawah (yang meminta).",
            source = "HR. Bukhari & Muslim"
        ),
        WisdomEntry(
            id = "ayat-syuara-80",
            kind = "ayat",
            arabic = "وَإِذَا مَرِضْتُ فَهُوَ يَشْفِينِ",
            translation = "Dan apabila aku sakit, Dialah yang menyembuhkan aku.",
            source = "QS. Asy-Syu‘ara’: 80",
            surahNum = 26,
            ayatNum = 80
        ),
        WisdomEntry(
            id = "hadits-mukmin-bangunan",
            kind = "hadits",
            arabic = "الْمُؤْمِنُ لِلْمُؤْمِنِ كَالْبُنْيَانِ يَشُدُّ بَعْضُهُ بَعْضًا",
            translation = "Seorang mukmin bagi mukmin lainnya bagaikan satu bangunan yang saling menguatkan sebagian dengan sebagian lainnya.",
            source = "HR. Bukhari & Muslim"
        ),
        WisdomEntry(
            id = "ayat-baqarah-216",
            kind = "ayat",
            arabic = "وَعَسَىٰ أَنْ تَكْرَهُوا شَيْئًا وَهُوَ خَيْرٌ لَكُمْ",
            translation = "Boleh jadi kamu membenci sesuatu, padahal itu amat baik bagimu.",
            source = "QS. Al-Baqarah: 216",
            surahNum = 2,
            ayatNum = 216
        ),
        WisdomEntry(
            id = "hadits-sebaik-baik-taubat",
            kind = "hadits",
            arabic = "كُلُّ ابْنِ آدَمَ خَطَّاءٌ، وَخَيْرُ الْخَطَّائِينَ التَّوَّابُونَ",
            translation = "Setiap anak Adam pernah berbuat salah, dan sebaik-baik orang yang bersalah adalah mereka yang segera bertaubat.",
            source = "HR. Tirmidzi"
        )
    )

    fun selectCurrent(context: Context, nowMs: Long = System.currentTimeMillis()): Pair<WisdomEntry, Long> {
        val cfg = PrayerStorage.loadWisdomConfig(context)
        val pool = when (cfg.filter) {
            "ayat" -> ITEMS.filter { it.kind == "ayat" }
            "hadits" -> ITEMS.filter { it.kind == "hadits" }
            else -> ITEMS
        }.ifEmpty { ITEMS }

        val intervalMs = cfg.intervalHours.coerceIn(1, 24) * 3_600_000L
        val bucket = nowMs / intervalMs
        val size = pool.size.toLong()
        val idx = (((bucket + cfg.offset.toLong()) % size + size) % size).toInt()
        val nextRotateAtMs = (bucket + 1L) * intervalMs
        return pool[idx] to nextRotateAtMs
    }
}

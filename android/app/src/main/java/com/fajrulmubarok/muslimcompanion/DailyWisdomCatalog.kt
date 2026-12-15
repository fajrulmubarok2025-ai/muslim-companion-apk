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

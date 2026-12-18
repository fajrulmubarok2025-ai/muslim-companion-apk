import type { WajibPrayerKey } from '../types/app';

export interface JenazahTakbirItem {
  id: string;
  takbirNum: number;
  title: string;
  summary: string;
  dalil: string;
  maleArabic: string;
  maleLatin: string;
  maleIndo: string;
  femaleArabic?: string;
  femaleLatin?: string;
  femaleIndo?: string;
  childArabic?: string;
  childLatin?: string;
  childIndo?: string;
}

export const JENAZAH_TAKBIR_STEPS: JenazahTakbirItem[] = [
  {
    id: 'takbir-1',
    takbirNum: 1,
    title: 'Takbir Pertama: Membaca Al-Fatihah',
    summary:
      'Berdiri menghadap kiblat (imam di arah kepala jenazah laki-laki, atau di tengah jenazah perempuan), bertakbir tanpa rukuk maupun sujud, lalu membaca Al-Fatihah dengan suara lirih.',
    dalil: 'HR. Al-Bukhari no. 1335 (sunnah membaca Al-Fatihah pada takbir pertama sholat jenazah)',
    maleArabic: 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ ۝ اَلْحَمْدُ لِلّٰهِ رَبِّ الْعٰلَمِيْنَ ...',
    maleLatin: 'Bismillāhir-raḥmānir-raḥīm. Al-ḥamdu lillāhi rabbil-‘ālamīn ... (membaca Surah Al-Fatihah lengkap).',
    maleIndo: 'Membaca Surah Al-Fatihah secara lengkap dari ayat 1 hingga 7 dengan khusyuk.',
  },
  {
    id: 'takbir-2',
    takbirNum: 2,
    title: 'Takbir Kedua: Shalawat Ibrahimiyah',
    summary: 'Setelah takbir kedua, membaca shalawat kepada Nabi Muhammad ﷺ sebagaimana bacaan tasyahud akhir.',
    dalil: 'HR. Asy-Syafi‘i & Al-Hakim dari Abu Umamah radhiyallahu ‘anhu',
    maleArabic:
      'اَللّٰهُمَّ صَلِّ عَلٰى مُحَمَّدٍ وَعَلٰى آلِ مُحَمَّدٍ، كَمَا صَلَّيْتَ عَلٰى إِبْرَاهِيْمَ وَعَلٰى آلِ إِبْرَاهِيْمَ، إِنَّكَ حَمِيْدٌ مَجِيْدٌ',
    maleLatin:
      'Allāhumma ṣalli ‘alā Muḥammad wa ‘alā āli Muḥammad, kamā ṣallaita ‘alā Ibrāhīm wa ‘alā āli Ibrāhīm, innaka ḥamīdun majīd.',
    maleIndo:
      'Ya Allah, limpahkanlah rahmat kepada Nabi Muhammad dan keluarga beliau, sebagaimana Engkau melimpahkan rahmat kepada Nabi Ibrahim dan keluarga beliau. Sungguh Engkau Maha Terpuji lagi Maha Mulia.',
  },
  {
    id: 'takbir-3',
    takbirNum: 3,
    title: 'Takbir Ketiga: Doa Khusus Jenazah',
    summary: 'Mendoakan ampunan, rahmat, kelapangan kubur, dan pembersihan dosa bagi jenazah.',
    dalil: 'HR. Muslim no. 963 (dari ‘Auf bin Malik radhiyallahu ‘anhu)',
    maleArabic:
      'اَللّٰهُمَّ اغْفِرْ لَهُ وَارْحَمْهُ وَعَافِهِ وَاعْفُ عَنْهُ، وَأَكْرِمْ نُزُلَهُ، وَوَسِّعْ مُدْخَلَهُ، وَاغْسِلْهُ بِالْمَاءِ وَالثَّلْجِ وَالْبَرَدِ',
    maleLatin:
      'Allāhummagfir lahu warḥamhu wa ‘āfihi wa‘fu ‘anhu, wa akrim nuzulahu, wa wassi‘ mudkhalahu, wagsilhu bil-mā’i wats-tsalji wal-barad.',
    maleIndo:
      'Ya Allah, ampunilah dia (laki-laki), rahmatilah dia, sejahterakanlah dia, maafkanlah kesalahannya, muliakan tempat kembalinya, lapangkan kuburnya, dan sucikanlah ia dengan air, salju, dan embun.',
    femaleArabic:
      'اَللّٰهُمَّ اغْفِرْ لَهَا وَارْحَمْهَا وَعَافِهَا وَاعْفُ عَنْهَا، وَأَكْرِمْ نُزُلَهَا، وَوَسِّعْ مُدْخَلَهَا، وَاغْسِلْهَا بِالْمَاءِ وَالثَّلْجِ وَالْبَرَدِ',
    femaleLatin:
      'Allāhummagfir lahā warḥamhā wa ‘āfihā wa‘fu ‘anhā, wa akrim nuzulahā, wa wassi‘ mudkhalahā, wagsilhā bil-mā’i wats-tsalji wal-barad.',
    femaleIndo:
      'Ya Allah, ampunilah dia (perempuan), rahmatilah dia, sejahterakanlah dia, maafkanlah kesalahannya, muliakan tempat kembalinya, dan lapangkanlah kuburnya.',
    childArabic:
      'اَللّٰهُمَّ اجْعَلْهُ فَرَطًا وَذُخْرًا لِوَالِدَيْهِ، وَشَفِيْعًا مُجَابًا',
    childLatin: 'Allāhummaj‘alhu faraṭan wa dzukhran liwālidaihi, wa syafī‘an mujābā.',
    childIndo:
      'Ya Allah, jadikanlah anak ini sebagai pahala yang mendahului, simpanan berharga bagi kedua orang tuanya, dan pemberi syafaat yang dikabulkan.',
  },
  {
    id: 'takbir-4',
    takbirNum: 4,
    title: 'Takbir Keempat & Salam',
    summary: 'Membaca doa penutup bagi orang yang masih hidup dan yang telah wafat, lalu mengucap salam ke kanan.',
    dalil: 'HR. Abu Dawud no. 3201 & Ahmad',
    maleArabic:
      'اَللّٰهُمَّ لَا تَحْرِمْنَا أَجْرَهُ وَلَا تَفْتِنَّا بَعْدَهُ وَاغْفِرْ لَنَا وَلَهُ',
    maleLatin: 'Allāhumma lā taḥrimnā ajrahu wa lā taftinnā ba‘dahu wagfir lanā wa lahu.',
    maleIndo:
      'Ya Allah, janganlah Engkau halangi kami dari pahalanya, janganlah Engkau uji kami sepeninggalnya, dan ampunilah kami serta dirinya. Kemudian salam.',
    femaleArabic:
      'اَللّٰهُمَّ لَا تَحْرِمْنَا أَجْرَهَا وَلَا تَفْتِنَّا بَعْدَهَا وَاغْفِرْ لَنَا وَلَهَا',
    femaleLatin: 'Allāhumma lā taḥrimnā ajrahā wa lā taftinnā ba‘dahā wagfir lanā wa lahā.',
    femaleIndo:
      'Ya Allah, janganlah Engkau halangi kami dari pahalanya (perempuan), jangan Engkau fitnah kami sepeninggalnya, dan ampunilah kami serta dirinya.',
  },
];

export interface ZiarahAqiqahGuide {
  id: string;
  category: 'takziah' | 'ziarah' | 'aqiqah';
  title: string;
  arabic?: string;
  latin?: string;
  indo: string;
  dalil: string;
}

export const ZIARAH_AQIQAH_GUIDES: ZiarahAqiqahGuide[] = [
  {
    id: 'doa-takziah',
    category: 'takziah',
    title: 'Ucapan & Doa Takziah Menguatkan Keluarga Duka',
    arabic: 'إِنَّ لِلّٰهِ مَا أَخَذَ، وَلَهُ مَا أَعْطٰى، وَكُلٌّ عِنْدَهُ بِأَجَلٍ مُسَمًّى، فَلْتَصْبِرْ وَلْتَحْتَسِبْ',
    latin: 'Inna lillāhi mā akhadza wa lahu mā a‘ṭā, wa kullun ‘indahu bi ajalin musammā, faltaṣbir wal-taḥtasib.',
    indo: 'Sesungguhnya milik Allah apa yang Dia ambil dan milik-Nya pula apa yang Dia beri. Segala sesuatu di sisi-Nya memiliki batas waktu yang ditetapkan; maka bersabarlah dan berharaplah pahala kepada-Nya.',
    dalil: 'HR. Al-Bukhari no. 1284 & Muslim no. 923',
  },
  {
    id: 'ziarah-salam',
    category: 'ziarah',
    title: 'Salam & Doa Saat Memasuki Pemakaman',
    arabic:
      'اَلسَّلَامُ عَلَيْكُمْ أَهْلَ الدِّيَارِ مِنَ الْمُؤْمِنِيْنَ وَالْمُسْلِمِيْنَ، وَإِنَّا إِنْ شَاءَ اللّٰهُ بِكُمْ لَلَاحِقُوْنَ، نَسْأَلُ اللّٰهَ لَنَا وَلَكُمُ الْعَافِيَةَ',
    latin:
      'Assalāmu ‘alaikum ahlad-diyāri minal-mu’minīna wal-muslimīn, wa innā insyā’allāhu bikum lalāḥiqūn, nas’alullāha lanā wa lakumul-‘āfiyah.',
    indo: 'Semoga keselamatan tercurah bagi kalian penghuni kubur dari kaum mukminin dan muslimin. InsyaAllah kami pun akan menyusul kalian; kami memohon kepada Allah keselamatan bagi kami dan bagi kalian.',
    dalil: 'HR. Muslim no. 975',
  },
  {
    id: 'ziarah-adab',
    category: 'ziarah',
    title: 'Adab Ziarah Kubur Sesuai Sunnah',
    indo: 'Melepas alas kaki ketika berjalan di antara pusara, tidak duduk atau menginjak bagian atas kuburan, mendoakan ahli kubur dengan menghadap kiblat tanpa meminta-minta kepada penghuni kubur, dan mengingat akhirat.',
    dalil: 'HR. Muslim no. 970 & no. 976',
  },
  {
    id: 'aqiqah-ketentuan',
    category: 'aqiqah',
    title: 'Ketentuan Hewan, Waktu Pelaksanaan & Cukur Rambut',
    indo: 'Sunnah muakkadah disembelih pada hari ke-7 kelahiran (atau hari ke-14 / ke-21 jika belum mampu): 2 ekor kambing untuk anak laki-laki dan 1 ekor kambing untuk anak perempuan. Disertai mencukur rambut bayi, menimbangnya dengan perak untuk disedekahkan, dan memberi nama yang baik.',
    dalil: 'HR. Abu Dawud no. 2838 & At-Tirmidzi no. 1519',
  },
  {
    id: 'aqiqah-doa',
    category: 'aqiqah',
    title: 'Doa Menyembelih Hewan Aqiqah & Mendoakan Bayi',
    arabic: 'بِسْمِ اللّٰهِ وَاللّٰهُ أَكْبَرُ، اَللّٰهُمَّ لَكَ وَإِلَيْكَ، هٰذِهِ عَقِيْقَةُ ...',
    latin: 'Bismillāhi wallāhu akbar, Allāhumma laka wa ilaika, hādzihi ‘aqīqatu (sebut nama anak).',
    indo: 'Dengan nama Allah, Allah Mahabesar. Ya Allah, untuk-Mu dan kembali kepada-Mu, inilah hewan aqiqah bagi (sebut nama anak). Lalu doakan keberkahan usia dan keshalihannya.',
    dalil: 'HR. Al-Baihaqi 9/300 & riwayat tahnik Al-Bukhari no. 5467',
  },
];

export interface RawatibSlotDef {
  id: string;
  label: string;
  timing: string;
  rakaat: number;
  emphasis: 'Muakkadah';
}

export const RAWATIB_SLOTS: RawatibSlotDef[] = [
  { id: 'q_subuh', label: '2 Rakaat Sebelum Subuh', timing: 'Antara adzan & iqomah Subuh', rakaat: 2, emphasis: 'Muakkadah' },
  { id: 'q_dzuhur', label: '4 Rakaat Sebelum Dzuhur', timing: '2+2 rakaat setelah masuk Dzuhur', rakaat: 4, emphasis: 'Muakkadah' },
  { id: 'b_dzuhur', label: "2 Rakaat Sesudah Dzuhur", timing: 'Setelah sholat wajib Dzuhur', rakaat: 2, emphasis: 'Muakkadah' },
  { id: 'b_maghrib', label: "2 Rakaat Sesudah Maghrib", timing: 'Setelah sholat wajib Maghrib', rakaat: 2, emphasis: 'Muakkadah' },
  { id: 'b_isya', label: "2 Rakaat Sesudah Isya", timing: 'Setelah sholat wajib Isya', rakaat: 2, emphasis: 'Muakkadah' },
];

export interface NightRoutineStepItem {
  id: string;
  title: string;
  subtitle: string;
  arabic?: string;
  latin?: string;
  indo?: string;
  repeatTarget?: number;
}

export const NIGHT_ROUTINE_STEPS: NightRoutineStepItem[] = [
  {
    id: 'wudhu_tidur',
    title: 'Berwudhu & Kibaskan Tempat Tidur',
    subtitle: 'Tidur dalam keadaan suci miring ke sisi kanan (HR. Al-Bukhari no. 247 & 6320)',
  },
  {
    id: 'ayat_kursi',
    title: 'Membaca Ayat Kursi (QS. Al-Baqarah: 255)',
    subtitle: 'Allah menjaganya sepanjang malam dan terlindungi dari gangguan setan (HR. Al-Bukhari no. 2311)',
    arabic: 'اَللّٰهُ لَا إِلٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّوْمُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَّلَا نَوْمٌ ...',
    latin: 'Allāhu lā ilāha illā huwal-ḥayyul-qayyūm, lā ta’khudzuhū sinatuw wa lā naum...',
    indo: 'Allah, tidak ada tuhan selain Dia. Yang Mahahidup, yang terus-menerus mengurus makhluk-Nya, tidak mengantuk dan tidak tidur...',
  },
  {
    id: 'tiga_qul',
    title: 'Membaca Al-Ikhlas, Al-Falaq & An-Nas (3x)',
    subtitle: 'Kumpulkan kedua telapak tangan, tiup perlahan lalu usapkan ke kepala, wajah, dan seluruh tubuh (HR. Al-Bukhari no. 5017)',
    repeatTarget: 3,
    arabic: 'قُلْ هُوَ اللّٰهُ أَحَدٌ ۝ قُلْ أَعُوْذُ بِرَبِّ الْفَلَقِ ۝ قُلْ أَعُوْذُ بِرَبِّ النَّاسِ',
    latin: 'Qul huwallāhu aḥad · Qul a‘ūdzu birabbil-falaq · Qul a‘ūdzu birabbin-nās',
    indo: 'Surah Al-Ikhlas, Al-Falaq, dan An-Nas masing-masing dibaca 3 kali sebelum memejamkan mata.',
  },
  {
    id: 'baqarah_akhir',
    title: '2 Ayat Terakhir Al-Baqarah (Ayat 285–286)',
    subtitle: 'Barangsiapa membacanya di malam hari maka keduanya sudah mencukupinya (HR. Al-Bukhari no. 5009)',
    arabic: 'اٰمَنَ الرَّسُوْلُ بِمَا أُنْزِلَ إِلَيْهِ مِنْ رَّبِّهِ وَالْمُؤْمِنُوْنَ ... رَبَّنَا لَا تُؤَاخِذْنَا إِنْ نَّسِيْنَا أَوْ أَخْطَأْنَا',
    latin: 'Āmanar-rasūlu bimā unzila ilaihi mir-rabbihī wal-mu’minūn ... Rabbanā lā tu’ākhidznā in nasīnā au akhṭa’nā...',
    indo: 'Rasul beriman kepada Al-Qur’an yang diturunkan kepadanya dari Tuhannya, demikian pula orang-orang yang beriman... Ya Tuhan kami, janganlah Engkau hukum kami jika kami lupa atau bersalah.',
  },
  {
    id: 'doa_tidur',
    title: 'Doa Hendak Tidur',
    subtitle: 'HR. Al-Bukhari no. 6324',
    arabic: 'بِاسْمِكَ اللّٰهُمَّ أَمُوْتُ وَأَحْيَا',
    latin: 'Bismikallāhumma amūtu wa aḥyā.',
    indo: 'Dengan nama-Mu ya Allah, aku mati (tidur) dan dengan nama-Mu pula aku hidup (bangun).',
  },
];

export interface KeluargaSakinahGuide {
  id: string;
  topic: string;
  title: string;
  guidance: string;
  arabic?: string;
  latin?: string;
  indo?: string;
  dalil: string;
}

export const KELUARGA_SAKINAH_GUIDES: KeluargaSakinahGuide[] = [
  {
    id: 'doa-pasangan-anak',
    topic: 'Keharmonisan & Keturunan',
    title: 'Doa Keluarga Penyejuk Hati',
    guidance: 'Amalkan setiap selesai sholat wajib agar pasangan dan anak menjadi sumber ketenangan serta teladan kebaikan.',
    arabic: 'رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِيْنَ إِمَامًا',
    latin: 'Rabbanā hab lanā min azwājinā wa dzurriyyātinā qurrata a‘yunin waj‘alnā lil-muttaqīna imāmā.',
    indo: 'Ya Tuhan kami, anugerahkanlah kepada kami pasangan kami dan keturunan kami sebagai penyenang hati, dan jadikanlah kami pemimpin bagi orang-orang yang bertakwa.',
    dalil: 'QS. Al-Furqan: 74',
  },
  {
    id: 'doa-ortu',
    topic: 'Berbakti Orang Tua',
    title: 'Doa Kasih Sayang untuk Kedua Orang Tua',
    guidance: 'Berbuat baik kepada ibu dan bapak adalah pintu berkah rezeki dan ridha Allah, termasuk mendoakan keduanya setiap hari.',
    arabic: 'رَبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِيْ صَغِيْرًا',
    latin: 'Rabbir-ḥamhumā kamā rabbayānī ṣaghīrā.',
    indo: 'Wahai Tuhanku, sayangilah keduanya sebagaimana mereka berdua telah mendidik aku di waktu kecil.',
    dalil: 'QS. Al-Isra’: 24',
  },
  {
    id: 'didik-sholat',
    topic: 'Pendidikan Anak',
    title: 'Membiasakan Anak Sholat Sejak Dini',
    guidance: 'Kenalkan sholat dengan lemah lembut melalui keteladanan orang tua sejak usia dini, perintahkan secara konsisten saat usia 7 tahun, dan beri ketegasan mendidik saat usia 10 tahun.',
    arabic: 'رَبِّ اجْعَلْنِيْ مُقِيْمَ الصَّلٰوةِ وَمِنْ ذُرِّيَّتِيْ ۖ رَبَّنَا وَتَقَبَّلْ دُعَاءِ',
    latin: 'Rabbij‘alnī muqīmaṣ-ṣalāti wa min dzurriyyatī, rabbanā wa taqabbal du‘ā’.',
    indo: 'Ya Tuhanku, jadikanlah aku dan anak cucuku orang-orang yang tetap melaksanakan sholat, ya Tuhan kami perkenankanlah doaku.',
    dalil: 'QS. Ibrahim: 40 & HR. Abu Dawud no. 495',
  },
  {
    id: 'rumah-quran',
    topic: 'Rumah Berkah',
    title: 'Hidupkan Rumah dengan Sholat Sunnah & Al-Qur’an',
    guidance: 'Jangan jadikan rumah bagai kuburan; biasakan membaca Surah Al-Baqarah atau ayat Al-Qur’an di rumah serta mengerjakan sholat sunnah di dalamnya agar rumah dipenuhi ketenangan dan dijauhkan dari setan.',
    arabic: 'اَللّٰهُمَّ بَارِكْ لَنَا فِيْ بُيُوْتِنَا وَأَهْلِنَا وَأَوْلَادِنَا',
    latin: 'Allāhumma bārik lanā fī buyūtinā wa ahlinā wa aulādinā.',
    indo: 'Ya Allah, berkahilah rumah kami, keluarga kami, dan anak-anak keturunan kami.',
    dalil: 'HR. Muslim no. 779 & no. 780',
  },
];

export const QURBAN_GUIDE_DATA = {
  waktu: '10 Dzulhijjah (setelah sholat Idul Adha) hingga terbenam matahari 13 Dzulhijjah (akhir Hari Tasyrik).',
  pembagian: 'Disunnahkan dibagi tiga: sepertiga untuk keluarga shahibul qurban, sepertiga dihadiahkan kepada kerabat/tetangga, dan sepertiga disedekahkan kepada fakir miskin (QS. Al-Hajj: 28 & 36).',
  syaratHewan: [
    'Domba minimal berumur 1 tahun (atau ≥6 bulan jika sulit mendapat yang 1 tahun).',
    'Kambing kacang/jawa minimal berumur 1–2 tahun.',
    'Sapi atau kerbau minimal berumur 2 tahun dan dapat dipakai patungan maksimal 7 orang.',
    'Sehat, tidak buta sebelah jelas, tidak sakit parah, tidak pincang jelas, dan tidak sangat kurus (HR. Abu Dawud no. 2802).',
  ],
  doaArabic: 'بِسْمِ اللّٰهِ وَاللّٰهُ أَكْبَرُ، اَللّٰهُمَّ هٰذَا مِنْكَ وَلَكَ، اَللّٰهُمَّ تَقَبَّلْ مِنِّيْ',
  doaLatin: 'Bismillāhi wallāhu akbar, Allāhumma hādzā minka wa laka, Allāhumma taqabbal minnī.',
  doaIndo: 'Dengan nama Allah, Allah Mahabesar. Ya Allah, kurban ini berasal dari-Mu dan untuk-Mu; ya Allah terimalah kurban dariku (atau sebut nama shahibul qurban).',
  dalil: 'HR. Muslim no. 1967 & QS. Al-Kautsar: 2',
};

export interface QuranVocabWord {
  id: string;
  category: 'sifat' | 'ibadah' | 'alam' | 'manusia' | 'kata_kunci';
  arabic: string;
  latin: string;
  meaning: string;
  freqLabel: string;
  exampleRef: string;
}

export const QURAN_VOCAB_WORDS: QuranVocabWord[] = [
  { id: 'v1', category: 'sifat', arabic: 'رَبّ', latin: 'Rabb', meaning: 'Tuhan Pemelihara & Pengatur', freqLabel: '~970x', exampleRef: 'Al-Fatihah: 2' },
  { id: 'v2', category: 'sifat', arabic: 'رَحْمٰن / رَحِيْم', latin: 'Raḥmān / Raḥīm', meaning: 'Maha Pengasih / Maha Penyayang', freqLabel: '~330x', exampleRef: 'Al-Fatihah: 1, 3' },
  { id: 'v3', category: 'sifat', arabic: 'عَلِيْم', latin: '‘Alīm', meaning: 'Maha Mengetahui', freqLabel: '~160x', exampleRef: 'Al-Baqarah: 29' },
  { id: 'v4', category: 'sifat', arabic: 'حَكِيْم', latin: 'Ḥakīm', meaning: 'Maha Bijaksana', freqLabel: '~97x', exampleRef: 'Al-Baqarah: 32' },
  { id: 'v5', category: 'sifat', arabic: 'غَفُوْر', latin: 'Ghafūr', meaning: 'Maha Pengampun', freqLabel: '~91x', exampleRef: 'Al-Baqarah: 173' },
  { id: 'v6', category: 'sifat', arabic: 'عَزِيْز', latin: '‘Azīz', meaning: 'Mahaperkasa', freqLabel: '~92x', exampleRef: 'Ali ‘Imran: 6' },
  { id: 'v7', category: 'sifat', arabic: 'قَدِيْر', latin: 'Qadīr', meaning: 'Mahakuasa atas segala sesuatu', freqLabel: '~45x', exampleRef: 'Al-Baqarah: 20' },
  { id: 'v8', category: 'ibadah', arabic: 'إِيْمَان / آمَنُوا', latin: 'Īmān / Āmanū', meaning: 'Keimanan / Orang-orang beriman', freqLabel: '~800x', exampleRef: 'Al-Baqarah: 183' },
  { id: 'v9', category: 'ibadah', arabic: 'صَلَاة', latin: 'Ṣalāh', meaning: 'Sholat / Doa ibadah wajib', freqLabel: '~83x', exampleRef: 'Al-Baqarah: 43' },
  { id: 'v10', category: 'ibadah', arabic: 'تَقْوٰى', latin: 'Taqwā', meaning: 'Ketakwaan (menjaga diri dari dosa)', freqLabel: '~250x', exampleRef: 'Al-Baqarah: 2' },
  { id: 'v11', category: 'ibadah', arabic: 'هُدًى', latin: 'Hudan', meaning: 'Petunjuk jalan yang lurus', freqLabel: '~85x', exampleRef: 'Al-Baqarah: 2' },
  { id: 'v12', category: 'ibadah', arabic: 'ذِكْر', latin: 'Dzikr', meaning: 'Mengingat Allah / Peringatan', freqLabel: '~290x', exampleRef: 'Ar-Ra‘d: 28' },
  { id: 'v13', category: 'ibadah', arabic: 'شُكْر', latin: 'Syukr', meaning: 'Bersyukur atas nikmat', freqLabel: '~75x', exampleRef: 'Ibrahim: 7' },
  { id: 'v14', category: 'ibadah', arabic: 'صَبْر', latin: 'Ṣabr', meaning: 'Kesabaran & keteguhan hati', freqLabel: '~103x', exampleRef: 'Al-Baqarah: 153' },
  { id: 'v15', category: 'alam', arabic: 'سَمَاوَات', latin: 'Samāwāt', meaning: 'Langit-langit', freqLabel: '~310x', exampleRef: 'Al-Baqarah: 29' },
  { id: 'v16', category: 'alam', arabic: 'أَرْض', latin: 'Arḍ', meaning: 'Bumi', freqLabel: '~460x', exampleRef: 'Al-Baqarah: 22' },
  { id: 'v17', category: 'alam', arabic: 'مَاء', latin: 'Mā’', meaning: 'Air (hujan / kehidupan)', freqLabel: '~63x', exampleRef: 'Al-Anbiya’: 30' },
  { id: 'v18', category: 'alam', arabic: 'لَيْل / نَهَار', latin: 'Lail / Nahār', meaning: 'Malam hari / Siang hari', freqLabel: '~145x', exampleRef: 'Al-Lail: 1–2' },
  { id: 'v19', category: 'alam', arabic: 'شَمْس / قَمَر', latin: 'Syams / Qamar', meaning: 'Matahari / Bulan', freqLabel: '~60x', exampleRef: 'Yasin: 38–40' },
  { id: 'v20', category: 'alam', arabic: 'نُوْر / ظُلُمَات', latin: 'Nūr / Ẓulumāt', meaning: 'Cahaya / Kegelapan', freqLabel: '~66x', exampleRef: 'An-Nur: 35' },
  { id: 'v21', category: 'manusia', arabic: 'نَاس', latin: 'Nās', meaning: 'Manusia seluruhnya', freqLabel: '~241x', exampleRef: 'An-Nas: 1' },
  { id: 'v22', category: 'manusia', arabic: 'نَفْس', latin: 'Nafs', meaning: 'Jiwa / Diri sendiri', freqLabel: '~295x', exampleRef: 'Asy-Syams: 7' },
  { id: 'v23', category: 'manusia', arabic: 'قَلْب / قُلُوْب', latin: 'Qalb / Qulūb', meaning: 'Hati / Kalbu', freqLabel: '~132x', exampleRef: 'Al-Hajj: 46' },
  { id: 'v24', category: 'manusia', arabic: 'قَوْم', latin: 'Qaum', meaning: 'Kaum / Sekelompok umat', freqLabel: '~383x', exampleRef: 'Al-Hujurat: 11' },
  { id: 'v25', category: 'manusia', arabic: 'عَبْد / عِبَاد', latin: '‘Abd / ‘Ibād', meaning: 'Hamba Allah', freqLabel: '~275x', exampleRef: 'Al-Furqan: 63' },
  { id: 'v26', category: 'manusia', arabic: 'رَسُوْل', latin: 'Rasūl', meaning: 'Utusan Allah', freqLabel: '~330x', exampleRef: 'Al-Fath: 29' },
  { id: 'v27', category: 'kata_kunci', arabic: 'إِنَّ', latin: 'Inna', meaning: 'Sesungguhnya / Sungguh', freqLabel: '~1.600x', exampleRef: 'Al-‘Ashr: 2' },
  { id: 'v28', category: 'kata_kunci', arabic: 'قَالُوا', latin: 'Qālū', meaning: 'Mereka telah berkata', freqLabel: '~500x', exampleRef: 'Al-Baqarah: 14' },
  { id: 'v29', category: 'kata_kunci', arabic: 'عَلِمَ / يَعْلَمُ', latin: '‘Alima / Ya‘lamu', meaning: 'Mengetahui', freqLabel: '~380x', exampleRef: 'Al-‘Alaq: 5' },
  { id: 'v30', category: 'kata_kunci', arabic: 'جَنَّة', latin: 'Jannah', meaning: 'Surga / Kebun yang indah', freqLabel: '~147x', exampleRef: 'Al-Baqarah: 25' },
  { id: 'v31', category: 'kata_kunci', arabic: 'نَار', latin: 'Nār', meaning: 'Api / Neraka', freqLabel: '~145x', exampleRef: 'At-Tahrim: 6' },
  { id: 'v32', category: 'kata_kunci', arabic: 'يَوْمُ الدِّيْن', latin: 'Yaumud-Dīn', meaning: 'Hari Pembalasan', freqLabel: '~13x', exampleRef: 'Al-Fatihah: 4' },
  { id: 'v33', category: 'kata_kunci', arabic: 'حَقّ', latin: 'Ḥaqq', meaning: 'Kebenaran yang pasti', freqLabel: '~247x', exampleRef: 'Al-‘Ashr: 3' },
  { id: 'v34', category: 'kata_kunci', arabic: 'رِزْق', latin: 'Rizq', meaning: 'Rezeki / Karunia penghidupan', freqLabel: '~123x', exampleRef: 'Hud: 6' },
  { id: 'v35', category: 'kata_kunci', arabic: 'مَغْفِرَة', latin: 'Maghfirah', meaning: 'Ampunan Allah', freqLabel: '~28x', exampleRef: 'Ali ‘Imran: 133' },
  { id: 'v36', category: 'kata_kunci', arabic: 'عَمَل صَالِح', latin: '‘Amal Ṣāliḥ', meaning: 'Amal kebaikan yang diterima', freqLabel: '~65x', exampleRef: 'Al-‘Ashr: 3' },
];

export const OBLIGATORY_PRAYER_META: Array<{ key: WajibPrayerKey; label: string }> = [
  { key: 'Fajr', label: 'Subuh' },
  { key: 'Dhuhr', label: 'Dzuhur' },
  { key: 'Asr', label: 'Ashar' },
  { key: 'Maghrib', label: 'Maghrib' },
  { key: 'Isha', label: 'Isya' },
];

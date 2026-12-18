import type { GuideStep } from './guides';

export const HAJJ_UMRAH_STEPS: GuideStep[] = [
  // --- UMROH & IHRAM ---
  {
    title: 'Rukun, Wajib & Miqat Ihram Umroh',
    type: 'rukun',
    badge: 'Rukun 1: Ihram',
    category: 'Umroh',
    desc: 'Umroh memiliki 3 rukun: (1) Ihram dari Miqat, (2) Thawaf, (3) Sa’i (ditambah mencukur/memendekkan rambut sebagai Tahallul menurut jumhur). Sebelum niat dari Miqat (seperti Dzulhulaifah/Bir Ali, Yalamlam, atau Qarnul Manazil), disunnahkan mandi, memakai wewangian di badan (bukan di kain ihram), dan mengenakan dua helai kain ihram putih bagi pria.',
    arab: 'لَبَّيْكَ اللّٰهُمَّ عُمْرَةً',
    latin: 'Labbaikallāhumma ‘Umratan.',
    arti: '"Aku memenuhi panggilan-Mu ya Allah untuk menunaikan ibadah Umroh."',
    dalil: 'Dalil: QS. Al-Baqarah: 196 ("Dan sempurnakanlah ibadah haji dan umroh karena Allah") & HR. Bukhari no. 1524.',
  },
  {
    title: 'Membaca Talbiyah Sepanjang Perjalanan Menuju Makkah',
    type: 'sunnah',
    badge: 'Sunnah Muakkadah',
    category: 'Umroh',
    desc: 'Setelah berniat ihram di Miqat, perbanyak melantunkan Talbiyah dengan suara terdengar lembut bagi pria dan pelan bagi wanita hingga tiba di Ka’bah untuk memulai Thawaf.',
    arab: 'لَبَّيْكَ اللّٰهُمَّ لَبَّيْكَ، لَبَّيْكَ لَا شَرِيْكَ لَكَ لَبَّيْكَ، إِنَّ الْحَمْدَ وَالنِّعْمَةَ لَكَ وَالْمُلْكَ، لَا شَرِيْكَ لَكَ',
    latin: 'Labbaikallāhumma labbaik, labbaika lā syarīka laka labbaik, innal-ḥamda wan-ni‘mata laka wal-mulk, lā syarīka lak.',
    arti: '"Aku datang memenuhi panggilan-Mu ya Allah. Tiada sekutu bagi-Mu. Sesungguhnya segala puji, nikmat, dan kerajaan hanya milik-Mu; tiada sekutu bagi-Mu."',
    dalil: 'Dalil: HR. Bukhari no. 1549 & Muslim no. 1184.',
  },
  {
    title: 'Larangan Selama Berihram (Haji & Umroh)',
    type: 'rukun',
    badge: 'Wajib Dijaga',
    category: 'Umroh',
    desc: 'Selama ihram dilarang: memakai pakaian berjahit/penutup kepala bagi pria, memakai cadar/sarung tangan bagi wanita, memakai wewangian, memotong kuku atau rambut, berburu hewan darat, akad nikah/bersetubuh, serta bertengkar atau berkata kotor (rafats/fusuq). Jika melanggar karena lupa atau uzur, wajib membayar Dam (fidyah puasa 3 hari, memberi makan 6 miskin, atau menyembelih kambing sesuai jenisnya).',
    arab: 'فَمَنْ فَرَضَ فِيْهِنَّ الْحَجَّ فَلَا رَفَثَ وَلَا فُسُوْقَ وَلَا جِدَالَ فِي الْحَجِّ',
    latin: 'Fa man faraḍa fīhinnal-ḥajja falā rafaṡa wa lā fusūqa wa lā jidāla fil-ḥajj.',
    arti: '"Barang siapa menetapkan niatnya dalam bulan itu akan mengerjakan haji, maka tidak boleh rafats (kata/perbuatan tak senonoh), berbuat fasik, dan berbantah-bantahan selama haji."',
    dalil: 'Dalil: QS. Al-Baqarah: 197 & QS. Al-Baqarah: 196; HR. Bukhari no. 1838.',
  },
  {
    title: 'Masuk Masjidil Haram & Melihat Ka’bah',
    type: 'sunnah',
    badge: 'Adab Masuk Masjid',
    category: 'Umroh',
    desc: 'Dahulukan kaki kanan saat masuk Masjidil Haram dengan doa masuk masjid. Saat pertama kali memandang Ka’bah, angkat kedua tangan dan berdoalah dengan doa kebaikan dunia akhirat.',
    arab: 'اَللّٰهُمَّ افْتَحْ لِيْ أَبْوَابَ رَحْمَتِكَ',
    latin: 'Allāhummaftaḥ lī abwāba raḥmatik.',
    arti: '"Ya Allah, bukakanlah untukku pintu-pintu rahmat-Mu."',
    dalil: 'Dalil: HR. Muslim no. 713.',
  },
  {
    title: 'Thawaf Mengelilingi Ka’bah 7 Putaran',
    type: 'rukun',
    badge: 'Rukun 2: Thawaf',
    category: 'Umroh',
    desc: 'Dimulai dan diakhiri tepat sejajar garis Hajar Aswad dengan posisi Ka’bah berada di sebelah kiri. Pada 3 putaran pertama thawaf qudum/umroh, pria disunnahkan idhtiba’ (bahu kanan terbuka) dan raml (jalan cepat berlangkah pendek). Isyaratkan tangan kanan ke arah Hajar Aswad setiap awal putaran sambil membaca Bismillāhi Allāhu Akbar.',
    arab: 'بِسْمِ اللّٰهِ وَاللّٰهُ أَكْبَرُ',
    latin: 'Bismillāhi wallāhu akbar (saat menghadap Hajar Aswad tiap memulai putaran).',
    arti: '"Dengan nama Allah, dan Allah Maha Besar."',
    dalil: 'Dalil: QS. Al-Hajj: 29 ("Hendaklah mereka melakukan thawaf di Rumah Tua/Ka’bah") & HR. Bukhari no. 1612.',
  },
  {
    title: 'Doa Di Antara Rukun Yamani & Hajar Aswad',
    type: 'sunnah',
    badge: 'Sunnah Nabi SAW',
    category: 'Umroh',
    desc: 'Pada setiap putaran Thawaf tidak ada doa wajib per putaran dari Nabi SAW; perbanyak dzikir, Al-Qur’an, atau doa pribadi. Namun saat melintas di antara Rukun Yamani menuju Hajar Aswad, Rasulullah SAW selalu membaca doa sapu jagat berikut.',
    arab: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
    latin: 'Rabbanā ātinā fid-dunyā ḥasanatan wa fil-ākhirati ḥasanatan wa qinā ‘ażāban-nār.',
    arti: '"Ya Tuhan kami, berilah kami kebaikan di dunia dan kebaikan di akhirat, serta lindungilah kami dari azab neraka."',
    dalil: 'Dalil: QS. Al-Baqarah: 201 & HR. Abu Dawud no. 1892.',
  },
  {
    title: 'Sholat Sunnah di Belakang Maqam Ibrahim & Minum Zamzam',
    type: 'sunnah',
    badge: 'Sunnah Ba’da Thawaf',
    category: 'Umroh',
    desc: 'Setelah selesai 7 putaran Thawaf, tutuplah bahu kanan, menuju belakang Maqam Ibrahim sambil membaca QS. Al-Baqarah: 125, lalu sholat sunnah 2 rakaat (rakaat 1 baca Al-Kafirun, rakaat 2 Al-Ikhlas), kemudian minum air Zamzam dan berdoa.',
    arab: 'وَاتَّخِذُوْا مِنْ مَّقَامِ إِبْرَاهِيْمَ مُصَلًّى',
    latin: 'Wattakhiżū mim maqāmi Ibrāhīma muṣallā.',
    arti: '"Dan jadikanlah sebagian Maqam Ibrahim sebagai tempat sholat."',
    dalil: 'Dalil: QS. Al-Baqarah: 125 & HR. Muslim no. 1218.',
  },
  {
    title: 'Sa’i Antara Bukit Shafa dan Marwah (7 Perjalanan)',
    type: 'rukun',
    badge: 'Rukun 3: Sa’i',
    category: 'Umroh',
    desc: 'Berjalan dari Bukit Shafa ke Bukit Marwah dihitung 1 kali, dan kembali dari Marwah ke Shafa dihitung putaran ke-2 hingga berakhir di Marwah pada hitungan ke-7. Di antara dua pilar lampu hijau, jamaah pria disunnahkan berlari kecil. Di puncak Shafa dan Marwah, menghadap Ka’bah sambil berdzikir dan berdoa.',
    arab: 'إِنَّ الصَّفَا وَالْمَرْوَةَ مِنْ شَعَائِرِ اللّٰهِ',
    latin: 'Innaṣ-ṣafā wal-marwata min sya‘ā’irillāh. Abda’u bimā bada’allāhu bih.',
    arti: '"Sesungguhnya Shafa dan Marwah adalah sebagian dari syiar Allah. Aku memulai dengan apa yang Allah mulai."',
    dalil: 'Dalil: QS. Al-Baqarah: 158 & HR. Muslim no. 1218.',
  },
  {
    title: 'Tahallul (Mencukur / Memendekkan Rambut)',
    type: 'rukun',
    badge: 'Penutup Umroh',
    category: 'Umroh',
    desc: 'Setelah selesai Sa’i di Marwah, pria mencukur gundul (lebih utama, didoakan ampunan 3x oleh Nabi SAW) atau memendekkan rambut merata. Wanita cukup menggunting ujung rambutnya kira-kira seukuran seruas jari. Setelah Tahallul, semua larangan ihram selesai.',
    arab: 'اَللّٰهُمَّ اغْفِرْ لِلْمُحَلِّقِيْنَ',
    latin: 'Allāhummaghfir lil-muḥalliqīn (doa Nabi SAW bagi yang mencukur gundul) wal-muqaṣṣirīn.',
    arti: '"Ya Allah, ampunilah orang-orang yang mencukur gundul dan yang memendekkan rambutnya."',
    dalil: 'Dalil: QS. Al-Fath: 27 & HR. Bukhari no. 1727, Muslim no. 1301.',
  },

  // --- TATA CARA HAJI ---
  {
    title: 'Tiga Jenis Haji (Tamattu’, Ifrad, & Qiran) dan Rukun Haji',
    type: 'rukun',
    badge: 'Rukun & Jenis Haji',
    category: 'Haji',
    desc: 'Rukun Haji ada 4: (1) Ihram dari Miqat, (2) Wukuf di Arafah, (3) Thawaf Ifadhah, (4) Sa’i Haji. Jamaah Indonesia umumnya memakai Haji Tamattu’: Umroh lebih dulu (lalu Tahallul), kemudian berihram Haji pada 8 Dzulhijjah beserta wajib membayar Dam/Hadyu (1 kambing). Haji Ifrad: hanya Haji tanpa Dam. Haji Qiran: niat Haji & Umroh sekaligus dengan membayar Dam.',
    arab: 'لَبَّيْكَ اللّٰهُمَّ حَجًّا (إفراد / تمتع) ۝ لَبَّيْكَ اللّٰهُمَّ عُمْرَةً وَحَجًّا (قران)',
    latin: 'Labbaikallāhumma Ḥajjan (Tamattu’/Ifrad) • Labbaikallāhumma ‘Umratan wa Ḥajjan (Qiran).',
    arti: '"Aku memenuhi panggilan-Mu ya Allah untuk menunaikan ibadah Haji."',
    dalil: 'Dalil: QS. Ali ‘Imran: 97, QS. Al-Baqarah: 196 & HR. Bukhari no. 1562.',
  },
  {
    title: '8 Dzulhijjah (Hari Tarwiyah): Ihram Haji & Menuju Mina',
    type: 'sunnah',
    badge: 'Tanggal 8 Dzulhijjah',
    category: 'Haji',
    desc: 'Bagi pelaku Haji Tamattu’, pada pagi 8 Dzulhijjah mandi, memakai wewangian, mengenakan kain ihram, dan berniat Haji dari penginapan di Makkah, lalu berangkat ke Mina untuk sholat Dzuhur, Ashar, Maghrib, Isya (diqashar tanpa dijamak), dan bermalam hingga Subuh 9 Dzulhijjah.',
    arab: 'لَبَّيْكَ اللّٰهُمَّ حَجًّا، لَبَّيْكَ اللّٰهُمَّ لَبَّيْكَ',
    latin: 'Labbaikallāhumma Ḥajjan, labbaikallāhumma labbaik...',
    arti: '"Aku memenuhi panggilan-Mu ya Allah untuk berhaji..."',
    dalil: 'Dalil: HR. Muslim no. 1218 (hadits Jabir radhiyallahu ‘anhu tentang manasik haji Nabi SAW).',
  },
  {
    title: '9 Dzulhijjah: Wukuf di Arafah (Puncak Ibadah Haji)',
    type: 'rukun',
    badge: 'Rukun Terbesar Haji',
    category: 'Haji',
    desc: 'Setelah matahari terbit 9 Dzulhijjah, bertolak menuju Padang Arafah. Setelah tergelincir matahari (waktu Dzuhur), sholat Dzuhur & Ashar dijamak taqdim dan diqashar (masing-masing 2 rakaat) satu adzan dua iqamah, lalu memperbanyak doa dan istighfar menghadap kiblat hingga matahari terbenam.',
    arab: 'لَا إِلٰهَ إِلَّا اللّٰهُ وَحْدَهُ لَا شَرِيْكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلٰى كُلِّ شَيْءٍ قَدِيْرٌ',
    latin: 'Lā ilāha illallāhu waḥdahū lā syarīka lah, lahul-mulku wa lahul-ḥamdu wa huwa ‘alā kulli syai’in qadīr.',
    arti: '"Tiada sesembahan yang berhak disembah selain Allah semata tiada sekutu bagi-Nya; milik-Nya kerajaan dan segala pujian, dan Dia Maha Kuasa atas segala sesuatu."',
    dalil: 'Dalil: HR. Tirmidzi no. 3585 ("Sebaik-baik doa adalah doa pada hari Arafah...") & HR. Tirmidzi no. 889 ("Haji adalah Arafah").',
  },
  {
    title: 'Mabit di Muzdalifah (Malam 10 Dzulhijjah)',
    type: 'rukun',
    badge: 'Wajib Haji',
    category: 'Haji',
    desc: 'Begitu matahari terbenam di Arafah, jamaah berangkat ke Muzdalifah dengan tenang. Setibanya di Muzdalifah, sholat Maghrib (3 rakaat) & Isya (2 rakaat) dijamak ta’khir, bermalam hingga lewat tengah malam atau Subuh (lansia/wanita/lemah dibolehkan berangkat ke Mina setelah tengah malam), serta memungut 7 butir kerikil (atau secukupnya) untuk melontar Jumrah.',
    arab: 'فَإِذَا أَفَضْتُمْ مِّنْ عَرَفَاتٍ فَاذْكُرُوا اللّٰهَ عِنْدَ الْمَشْعَرِ الْحَرَامِ',
    latin: 'Fa iżā afaḍtum min ‘Arafātin fażkurullāha ‘indal-masy‘aril-ḥarām.',
    arti: '"Maka apabila kamu telah bertolak dari Arafah, berdzikirlah kepada Allah di Masy’aril Haram (Muzdalifah)."',
    dalil: 'Dalil: QS. Al-Baqarah: 198 & HR. Muslim no. 1218.',
  },
  {
    title: '10 Dzulhijjah (Yaumun Nahr): Aqabah, Hadyu, Cukur & Thawaf Ifadhah',
    type: 'rukun',
    badge: '4 Amalan Hari Nahar',
    category: 'Haji',
    desc: 'Urutan amalan utama 10 Dzulhijjah di Mina & Makkah: (1) Melempar Jumrah Aqabah 7 kerikil sambil membaca Allāhu Akbar setiap lemparan, (2) Menyembelih Hadyu/Kurban (untuk Tamattu’ & Qiran), (3) Mencukur/memendekkan rambut -> Tahallul Awal (halal semua larangan ihram kecuali hubungan suami-istri), (4) Thawaf Ifadhah & Sa’i di Masjidil Haram -> Tahallul Tsani.',
    arab: 'اَللّٰهُ أَكْبَرُ (pada setiap lemparan kerikil Jumrah)',
    latin: 'Allāhu Akbar (dibaca tiap kali melempar 1 dari 7 kerikil ke tugu Jumrah).',
    arti: '"Allah Maha Besar."',
    dalil: 'Dalil: HR. Bukhari no. 1732, no. 1749 & QS. Al-Hajj: 29.',
  },
  {
    title: '11–13 Dzulhijjah (Hari Tasyrik): Mabit Mina & Lempar 3 Jumrah',
    type: 'rukun',
    badge: 'Wajib Haji',
    category: 'Haji',
    desc: 'Bermalam di Mina pada malam-malam Tasyrik. Setelah waktu Dzuhur (tergelincir matahari), lempar berurutan: Jumrah Ula (7 kerikil + berdoa menghadap kiblat), Jumrah Wustha (7 kerikil + berdoa menghadap kiblat), dan Jumrah Aqabah (7 kerikil tanpa berhenti berdoa). Boleh mengambil Nafar Awal (pulang 12 Dzulhijjah sebelum Maghrib) atau Nafar Tsani (13 Dzulhijjah).',
    arab: 'وَاذْكُرُوا اللّٰهَ فِيْ أَيَّامٍ مَّعْدُوْدَاتٍ فَمَنْ تَعَجَّلَ فِيْ يَوْمَيْنِ فَلَا إِثْمَ عَلَيْهِ',
    latin: 'Ważkurullāha fī ayyāmim ma‘dūdāt...',
    arti: '"Dan berdzikirlah kepada Allah pada hari-hari yang telah ditentukan jumlahnya (Hari Tasyrik). Barang siapa mempercepat meninggalkan Mina setelah dua hari, maka tiada dosa baginya."',
    dalil: 'Dalil: QS. Al-Baqarah: 203 & HR. Bukhari no. 1751.',
  },
  {
    title: 'Thawaf Wada’ (Thawaf Perpisahan Sebelum Pulang)',
    type: 'rukun',
    badge: 'Wajib Terakhir Haji',
    category: 'Haji',
    desc: 'Sebelum meninggalkan Kota Makkah, wajib melaksanakan Thawaf Wada’ sebanyak 7 putaran mengelilingi Ka’bah (dikecualikan/diringankan bagi wanita yang sedang haid atau nifas agar tidak memberatkan kepulangan).',
    arab: 'لَا يَنْفِرَنَّ أَحَدٌ حَتّٰى يَكُوْنَ آخِرُ عَهْدِهِ بِالْبَيْتِ',
    latin: 'Lā yanfiranna aḥadun ḥattā yakūna ākhiru ‘ahdihī bil-bait.',
    arti: '"Janganlah sekali-kali salah seorang meninggalkan Makkah sebelum akhir amalan yang dilakukannya adalah thawaf di Baitullah."',
    dalil: 'Dalil: HR. Muslim no. 1327 & Bukhari no. 1755.',
  },

  // --- KUMPULAN DOA MANASIK ---
  {
    title: 'Doa Meminum Air Zamzam',
    type: 'sunnah',
    badge: 'Doa Mustajab',
    category: 'Doa Manasik',
    desc: 'Air Zamzam berkhasiat sesuai niat orang yang meminumnya. Disunnahkan menghadap Ka’bah, membaca Basmalah, minum 3 tegukan sambil duduk jika memungkinkan, lalu membaca doa Ibnu Abbas radhiyallahu ‘anhuma.',
    arab: 'اَللّٰهُمَّ إِنِّيْ أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا وَاسِعًا، وَشِفَاءً مِنْ كُلِّ دَاءٍ',
    latin: 'Allāhumma innī as’aluka ‘ilman nāfi‘an, wa rizqan wāsi‘an, wa syifā’an min kulli dā’. ',
    arti: '"Ya Allah, aku memohon kepada-Mu ilmu yang bermanfaat, rezeki yang luas, dan kesembuhan dari segala penyakit."',
    dalil: 'Dalil: HR. Ad-Daruquthni & Ibnu Majah no. 3062 (Air Zamzam sesuai niat peminumnya).',
  },
  {
    title: 'Dzikir di Puncak Bukit Shafa & Marwah Saat Sa’i',
    type: 'sunnah',
    badge: 'Doa Sa’i',
    category: 'Doa Manasik',
    desc: 'Setibanya di Bukit Shafa maupun Bukit Marwah, menghadap ke arah Ka’bah, mengangkat kedua tangan, mengucapkan dzikir tauhid 3x dan menyelinginya dengan doa kebaikan pribadi.',
    arab: 'لَا إِلٰهَ إِلَّا اللّٰهُ وَحْدَهُ لَا شَرِيْكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلٰى كُلِّ شَيْءٍ قَدِيْرٌ، لَا إِلٰهَ إِلَّا اللّٰهُ وَحْدَهُ أَنْجَزَ وَعْدَهُ وَنَصَرَ عَبْدَهُ وَهَزَمَ الْأَحْزَابَ وَحْدَهُ',
    latin: 'Lā ilāha illallāhu waḥdahū lā syarīka lah... Lā ilāha illallāhu waḥdah, anjaza wa‘dah, wa naṣara ‘abdah, wa hazamal-aḥzāba waḥdah.',
    arti: '"Tiada Tuhan selain Allah semata; Dia telah menepati janji-Nya, menolong hamba-Nya, dan mengalahkan pasukan sekutu seorang diri."',
    dalil: 'Dalil: HR. Muslim no. 1218.',
  },
  {
    title: 'Doa Saat Berangkat Safar Haji / Umroh',
    type: 'sunnah',
    badge: 'Doa Keberangkatan',
    category: 'Doa Manasik',
    desc: 'Dibaca saat menaiki kendaraan atau pesawat menuju Tanah Suci agar diberikan keselamatan, ketakwaan, dan kemabruran ibadah.',
    arab: 'اَللّٰهُمَّ إِنَّا نَسْأَلُكَ فِيْ سَفَرِنَا هٰذَا الْبِرَّ وَالتَّقْوٰى، وَمِنَ الْعَمَلِ مَا تَرْضٰى',
    latin: 'Allāhumma innā nas’aluka fī safarinā hāżal-birra wat-taqwā, wa minal-‘amali mā tarḍā.',
    arti: '"Ya Allah, sesungguhnya kami memohon kepada-Mu dalam perjalanan kami ini kebaikan, ketakwaan, dan amal yang Engkau ridhai."',
    dalil: 'Dalil: HR. Muslim no. 1342.',
  },
];

export interface ContextualDoaCardData {
  id: string;
  triggerLabel: string;
  title: string;
  arab: string;
  latin: string;
  arti: string;
  dalil: string;
}

export const CONTEXTUAL_DOAS: Record<
  'rain' | 'storm' | 'safar' | 'iftar' | 'morning' | 'evening' | 'general',
  ContextualDoaCardData
> = {
  rain: {
    id: 'rain',
    triggerLabel: 'Cuaca Saat Ini: Hujan',
    title: 'Doa Saat Turun Hujan (Waktu Mustajab)',
    arab: 'اَللّٰهُمَّ صَيِّبًا نَافِعًا',
    latin: 'Allāhumma ṣayyiban nāfi‘an.',
    arti: '"Ya Allah, turunkanlah kepada kami hujan yang lebat lagi membawa manfaat."',
    dalil: 'HR. Bukhari no. 1032 (Doa saat hujan termasuk waktu dikabulkannya doa).',
  },
  storm: {
    id: 'storm',
    triggerLabel: 'Cuaca Saat Ini: Petir / Badai',
    title: 'Doa Ketika Mendengar Petir & Angin Kencang',
    arab: 'سُبْحَانَ الَّذِيْ يُسَبِّحُ الرَّعْدُ بِحَمْدِهِ وَالْمَلَائِكَةُ مِنْ خِيْفَتِهِ',
    latin: 'Subḥānallażī yusabbiḥur-ra‘du biḥamdihī wal-malā’ikatu min khīfatih.',
    arti: '"Maha Suci Allah yang petir bertasbih memuji-Nya dan para malaikat takut kepada-Nya."',
    dalil: 'HR. Malik dalam Al-Muwaththa’ no. 3641 (shahih mawquf) & QS. Ar-Ra’d: 13.',
  },
  safar: {
    id: 'safar',
    triggerLabel: 'Mode Safar Aktif (Perjalanan)',
    title: 'Doa Naik Kendaraan & Safar',
    arab: 'سُبْحَانَ الَّذِيْ سَخَّرَ لَنَا هٰذَا وَمَا كُنَّا لَهُ مُقْرِنِيْنَ، وَإِنَّا إِلٰى رَبِّنَا لَمُنْقَلِبُوْنَ',
    latin: 'Subḥānallażī sakhkhara lanā hāżā wa mā kunnā lahū muqrinīn, wa innā ilā rabbinā lamunqalibūn.',
    arti: '"Maha Suci Allah yang menundukkan kendaraan ini bagi kami padahal kami sebelumnya tidak mampu menguasainya, dan sungguh kami akan kembali kepada Tuhan kami."',
    dalil: 'QS. Az-Zukhruf: 13–14 & HR. Muslim no. 1342 (Doa musafir itu mustajab).',
  },
  iftar: {
    id: 'iftar',
    triggerLabel: 'Menjelang Berbuka Hari Puasa',
    title: 'Doa Berbuka Puasa (Shahih)',
    arab: 'ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوْقُ وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللّٰهُ',
    latin: 'Żahabaẓ-ẓama’u wabtallatil-‘urūqu wa ṡabatal-ajru in syā’allāh.',
    arti: '"Telah hilang dahaga, urat-urat telah basah, dan pahala telah ditetapkan, insyaAllah."',
    dalil: 'HR. Abu Dawud no. 2357.',
  },
  morning: {
    id: 'morning',
    triggerLabel: 'Dzikir Pagi Hari',
    title: 'Doa Memohon Ilmu, Rezeki & Amal Pagi Hari',
    arab: 'اَللّٰهُمَّ إِنِّيْ أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا',
    latin: 'Allāhumma innī as’aluka ‘ilman nāfi‘an, wa rizqan ṭayyiban, wa ‘amalan mutaqabbalā.',
    arti: '"Ya Allah, aku memohon kepada-Mu ilmu yang bermanfaat, rezeki yang baik lagi halal, dan amal yang diterima."',
    dalil: 'HR. Ibnu Majah no. 925 (Dibaca Rasulullah SAW setiap selesai sholat Subuh).',
  },
  evening: {
    id: 'evening',
    triggerLabel: 'Dzikir Sore / Petang',
    title: 'Dzikir Perlindungan Menjelang Petang',
    arab: 'بِسْمِ اللّٰهِ الَّذِيْ لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيْعُ الْعَلِيْمُ',
    latin: 'Bismillāhillażī lā yaḍurru ma‘asmihī syai’un fil-arḍi wa lā fis-samā’i wa huwas-samī‘ul-‘alīm.',
    arti: '"Dengan nama Allah yang bersama nama-Nya tidak ada sesuatu pun di bumi dan di langit yang dapat membahayakan, dan Dia Maha Mendengar lagi Maha Mengetahui."',
    dalil: 'HR. Abu Dawud no. 5088 & Tirmidzi no. 3388 (Dibaca 3x pagi & petang).',
  },
  general: {
    id: 'general',
    triggerLabel: 'Pengingat Doa Harian',
    title: 'Sayyidul Istighfar (Penghulu Istighfar)',
    arab: 'اَللّٰهُمَّ أَنْتَ رَبِّيْ لَا إِلٰهَ إِلَّا أَنْتَ خَلَقْتَنِيْ وَأَنَا عَبْدُكَ',
    latin: 'Allāhumma anta rabbī lā ilāha illā anta khalaqtanī wa ana ‘abduka...',
    arti: '"Ya Allah, Engkau adalah Tuhanku, tiada sesembahan selain Engkau; Engkau menciptakanku dan aku adalah hamba-Mu..."',
    dalil: 'HR. Bukhari no. 6306.',
  },
};

export interface FridaySunnahItem {
  id: string;
  label: string;
  detail: string;
  openAlKahfi?: boolean;
}

export const FRIDAY_SUNNAH_ITEMS: FridaySunnahItem[] = [
  {
    id: 'mandi_jumat',
    label: 'Mandi Besar Hari Jumat',
    detail: 'Wajib/sangat ditekankan sebelum berangkat Sholat Jumat (HR. Bukhari no. 877).',
  },
  {
    id: 'bersiwak_kuku',
    label: 'Potong Kuku & Bersiwak',
    detail: 'Menjaga kebersihan diri, merapikan kumis/kuku, dan menyikat gigi.',
  },
  {
    id: 'pakaian_wangi',
    label: 'Pakaian Terbaik & Wewangian',
    detail: 'Memakai baju paling bersih (putih disukai) dan wewangian bagi laki-laki (HR. Abu Dawud).',
  },
  {
    id: 'baca_alkahfi',
    label: 'Membaca Surat Al-Kahfi (QS. 18)',
    detail: 'Disinari cahaya di antara dua Jumat bagi yang membacanya (HR. Al-Hakim & Al-Baihaqi).',
    openAlKahfi: true,
  },
  {
    id: 'perbanyak_shalawat',
    label: 'Memperbanyak Shalawat Nabi SAW',
    detail: 'Shalawat pada hari & malam Jumat disampaikan langsung kepada Rasulullah SAW (HR. Abu Dawud).',
  },
  {
    id: 'berangkat_awal',
    label: 'Berangkat Lebih Awal & Jalan Kaki',
    detail: 'Meraih keutamaan pahala datang di awal waktu dan duduk tenang menyimak khutbah (HR. Bukhari).',
  },
  {
    id: 'doa_ashar_jumat',
    label: 'Berdoa di Waktu Mustajab Ba’da Ashar',
    detail: 'Terdapat satu saat mustajab pada akhir waktu Ashar sebelum Maghrib di hari Jumat (HR. Abu Dawud).',
  },
];

export const SAFAR_FIQH_SUMMARY = {
  minDistanceKm: 81,
  dalil: 'QS. An-Nisa: 101 ("Tidak mengapa kamu mengqashar sholat jika dalam perjalanan") & HR. Muslim no. 685, 705.',
  qasharRules:
    'Sholat Dzuhur, Ashar, dan Isya yang berjumlah 4 rakaat diringkas menjadi 2 rakaat. Subuh (2) dan Maghrib (3) tetap seperti biasa.',
  jamakTaqdim:
    'Menggabungkan Dzuhur & Ashar di waktu Dzuhur, atau Maghrib & Isya di waktu Maghrib (niat jamak saat takbir sholat pertama, berurutan/muwalat).',
  jamakTakhir:
    'Menggabungkan Dzuhur & Ashar di waktu Ashar, atau Maghrib & Isya di waktu Isya (berniat jamak sebelum waktu sholat pertama habis).',
};

export interface HijaiyahLetter {
  letter: string;
  name: string;
  baseLatin: string;
  makhraj: string;
}

export type HijaiyahHarakatId = 'asli' | 'fathah' | 'kasrah' | 'dhammah' | 'fathatain' | 'kasratain' | 'dhammatain' | 'sukun';

export const HIJAIYAH_HARAKAT: Array<{
  id: HijaiyahHarakatId;
  label: string;
  mark: string;
  vowelSuffix: string;
}> = [
  { id: 'asli', label: 'Huruf Asli', mark: '', vowelSuffix: '' },
  { id: 'fathah', label: 'Fathah (a)', mark: '\u064E', vowelSuffix: 'a' },
  { id: 'kasrah', label: 'Kasrah (i)', mark: '\u0650', vowelSuffix: 'i' },
  { id: 'dhammah', label: 'Dhammah (u)', mark: '\u064F', vowelSuffix: 'u' },
  { id: 'fathatain', label: 'Fathatain (an)', mark: '\u064B', vowelSuffix: 'an' },
  { id: 'kasratain', label: 'Kasratain (in)', mark: '\u064D', vowelSuffix: 'in' },
  { id: 'dhammatain', label: 'Dhammatain (un)', mark: '\u064C', vowelSuffix: 'un' },
  { id: 'sukun', label: 'Sukun', mark: '\u0652', vowelSuffix: '' },
];

export const HIJAIYAH_LETTERS: HijaiyahLetter[] = [
  { letter: 'ا', name: 'Alif', baseLatin: 'a', makhraj: 'Rongga mulut' },
  { letter: 'ب', name: 'Ba', baseLatin: 'b', makhraj: 'Kedua bibir' },
  { letter: 'ت', name: 'Ta', baseLatin: 't', makhraj: 'Ujung lidah & pangkal gigi atas' },
  { letter: 'ث', name: 'Tsa', baseLatin: 'ts', makhraj: 'Ujung lidah & ujung gigi atas' },
  { letter: 'ج', name: 'Jim', baseLatin: 'j', makhraj: 'Tengah lidah' },
  { letter: 'ح', name: 'Ha', baseLatin: 'ḥ', makhraj: 'Tengah tenggorokan' },
  { letter: 'خ', name: 'Kha', baseLatin: 'kh', makhraj: 'Ujung tenggorokan' },
  { letter: 'د', name: 'Dal', baseLatin: 'd', makhraj: 'Ujung lidah & pangkal gigi atas' },
  { letter: 'ذ', name: 'Dzal', baseLatin: 'dz', makhraj: 'Ujung lidah & ujung gigi atas' },
  { letter: 'ر', name: 'Ra', baseLatin: 'r', makhraj: 'Punggung ujung lidah' },
  { letter: 'ز', name: 'Zai', baseLatin: 'z', makhraj: 'Ujung lidah & gigi bawah' },
  { letter: 'س', name: 'Sin', baseLatin: 's', makhraj: 'Ujung lidah & gigi bawah' },
  { letter: 'ش', name: 'Syin', baseLatin: 'sy', makhraj: 'Tengah lidah' },
  { letter: 'ص', name: 'Shad', baseLatin: 'sh', makhraj: 'Ujung lidah (tebal)' },
  { letter: 'ض', name: 'Dhad', baseLatin: 'dh', makhraj: 'Sisi lidah & geraham atas' },
  { letter: 'ط', name: 'Tha', baseLatin: 'th', makhraj: 'Ujung lidah & pangkal gigi (tebal)' },
  { letter: 'ظ', name: 'Zha', baseLatin: 'zh', makhraj: 'Ujung lidah & ujung gigi (tebal)' },
  { letter: 'ع', name: '‘Ain', baseLatin: '‘', makhraj: 'Tengah tenggorokan' },
  { letter: 'غ', name: 'Ghain', baseLatin: 'gh', makhraj: 'Atas tenggorokan' },
  { letter: 'ف', name: 'Fa', baseLatin: 'f', makhraj: 'Bibir bawah & ujung gigi atas' },
  { letter: 'ق', name: 'Qaf', baseLatin: 'q', makhraj: 'Pangkal lidah & langit lunak' },
  { letter: 'ك', name: 'Kaf', baseLatin: 'k', makhraj: 'Pangkal lidah & langit keras' },
  { letter: 'ل', name: 'Lam', baseLatin: 'l', makhraj: 'Tepi ujung lidah' },
  { letter: 'م', name: 'Mim', baseLatin: 'm', makhraj: 'Kedua bibir (berdengung)' },
  { letter: 'ن', name: 'Nun', baseLatin: 'n', makhraj: 'Ujung lidah (berdengung)' },
  { letter: 'و', name: 'Wawu', baseLatin: 'w', makhraj: 'Kedua bibir membulat' },
  { letter: 'هـ', name: 'Ha Besar', baseLatin: 'h', makhraj: 'Pangkal tenggorokan' },
  { letter: 'ء', name: 'Hamzah', baseLatin: '’', makhraj: 'Pangkal tenggorokan' },
  { letter: 'ي', name: 'Ya', baseLatin: 'y', makhraj: 'Tengah lidah' },
];

export const JUZ_AMMA_SHORTLIST: Array<{ nomor: number; nama: string; ayat: number; arti: string }> = [
  { nomor: 78, nama: "An-Naba'", ayat: 40, arti: 'Berita Besar' },
  { nomor: 87, nama: "Al-A'la", ayat: 19, arti: 'Yang Paling Tinggi' },
  { nomor: 88, nama: 'Al-Ghasyiyah', ayat: 26, arti: 'Hari Pembalasan' },
  { nomor: 89, nama: 'Al-Fajr', ayat: 30, arti: 'Fajar' },
  { nomor: 91, nama: 'Asy-Syams', ayat: 15, arti: 'Matahari' },
  { nomor: 93, nama: 'Adh-Dhuha', ayat: 11, arti: 'Waktu Dhuha' },
  { nomor: 94, nama: 'Asy-Syarh', ayat: 8, arti: 'Kelapangan' },
  { nomor: 95, nama: 'At-Tin', ayat: 8, arti: 'Buah Tin' },
  { nomor: 97, nama: 'Al-Qadr', ayat: 5, arti: 'Kemuliaan' },
  { nomor: 99, nama: 'Az-Zalzalah', ayat: 8, arti: 'Kegoncangan' },
  { nomor: 102, nama: 'At-Takatsur', ayat: 8, arti: 'Bermegah-megahan' },
  { nomor: 103, nama: "Al-'Asr", ayat: 3, arti: 'Masa' },
  { nomor: 105, nama: 'Al-Fil', ayat: 5, arti: 'Gajah' },
  { nomor: 106, nama: 'Quraisy', ayat: 4, arti: 'Suku Quraisy' },
  { nomor: 107, nama: "Al-Ma'un", ayat: 7, arti: 'Barang Berguna' },
  { nomor: 108, nama: 'Al-Kautsar', ayat: 3, arti: 'Nikmat Berlimpah' },
  { nomor: 109, nama: 'Al-Kafirun', ayat: 6, arti: 'Orang Kafir' },
  { nomor: 110, nama: 'An-Nasr', ayat: 3, arti: 'Pertolongan' },
  { nomor: 112, nama: 'Al-Ikhlas', ayat: 4, arti: 'Ikhlas' },
  { nomor: 113, nama: 'Al-Falaq', ayat: 5, arti: 'Waktu Subuh' },
  { nomor: 114, nama: 'An-Nas', ayat: 6, arti: 'Manusia' },
];

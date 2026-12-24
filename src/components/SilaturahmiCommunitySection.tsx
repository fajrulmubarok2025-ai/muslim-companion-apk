import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  Check,
  Copy,
  MessageCircle,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { copyTextSafe, openExternalUrlSafe } from '../utils/notifications';
import { EmptyStateIslamic } from './UiPrimitives';

interface SilaturahmiCommunitySectionProps {
  onToast: (msg: string) => void;
}

interface SilaturahmiContact {
  id: string;
  name: string;
  relation: string;
  lastContactedAt: string; // YYYY-MM-DD
  note: string;
}

interface CommunityAgendaItem {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time: string;
  location: string;
  note: string;
}

const CONTACTS_KEY = 'silaturahmiContacts';
const AGENDA_KEY = 'communityAgendaList';

const MESSAGE_TEMPLATES = [
  {
    id: 'aqiqah',
    title: 'Kelahiran & Aqiqah',
    category: 'Ucapan',
    build: (name: string, date: string, place: string) =>
      `Assalamu’alaikum warahmatullahi wabarakatuh.\n\nBarakallahu laka fil-mawhubi laka, wa syakartal-wahiba, wa balagha asyuddahu, wa ruziqta birrahu.\n\nSelamat atas kelahiran putra/putri tercinta ${name || '[Nama]'}${date ? ` (${date})` : ''}. Semoga menjadi anak yang sholeh/sholehah, berbakti kepada orang tua, dan bermanfaat bagi agama serta sesama.${place ? `\nLokasi/Catatan: ${place}` : ''}\n\nWassalamu’alaikum warahmatullahi wabarakatuh.`,
  },
  {
    id: 'nikah',
    title: 'Pernikahan / Walimah',
    category: 'Ucapan',
    build: (name: string, date: string, place: string) =>
      `Assalamu’alaikum warahmatullahi wabarakatuh.\n\nBārakallāhu laka wa bāraka ‘alaika wa jama‘a bainakumā fī khair.\n\nSelamat menempuh hidup baru untuk ${name || '[Nama Pengantin]'}${date ? ` pada ${date}` : ''}${place ? ` di ${place}` : ''}. Semoga Allah melimpahkan sakinah, mawaddah, warahmah, serta keturunan yang shalih.\n\nWassalamu’alaikum warahmatullahi wabarakatuh.`,
  },
  {
    id: 'sakit',
    title: 'Doa Kesembuhan',
    category: 'Ucapan',
    build: (name: string) =>
      `Assalamu’alaikum warahmatullahi wabarakatuh.\n\nLā ba’sa ṭahūrun in syā’allāh. As’alullāhal-‘aẓīm, rabbal-‘arsyil-‘aẓīm an yasyfiyaka.\n\nTurut mendoakan untuk kesembuhan ${name || '[Nama]'}. Semoga Allah segera mengangkat sakitnya, menggugurkan dosa-dosanya, dan mengembalikan kesehatan seperti sedia kala. Aamiin.`,
  },
  {
    id: 'takziah',
    title: 'Belasungkawa / Takziah',
    category: 'Ucapan',
    build: (name: string) =>
      `Assalamu’alaikum warahmatullahi wabarakatuh.\n\nInnā lillāhi wa innā ilaihi rāji‘ūn.\n\nTurut berduka cita yang mendalam atas wafatnya ${name || '[Nama Almarhum/ah]'}. Semoga Allah mengampuni segala khilafnya, melapangkan kuburnya, menerima amal ibadahnya, serta memberikan kesabaran dan ketabahan bagi keluarga yang ditinggalkan. Aamiin.`,
  },
  {
    id: 'pengajian',
    title: 'Undangan Pengajian / Tahlilan',
    category: 'Undangan',
    build: (name: string, date: string, place: string) =>
      `Assalamu’alaikum warahmatullahi wabarakatuh.\n\nDengan memohon rahmat dan ridho Allah SWT, kami mengundang Bapak/Ibu/Saudara/i untuk hadir dalam acara ${name || 'Pengajian / Silaturahmi'} yang insya Allah dilaksanakan pada:\n\n📅 Hari/Tanggal: ${date || '[Tanggal & Jam]'}\n📍 Tempat: ${place || '[Alamat / Musholla / Rumah]'}\n\nMerupakan kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan turut mendoakan.\n\nWassalamu’alaikum warahmatullahi wabarakatuh.`,
  },
  {
    id: 'ramadhan',
    title: 'Selamat Ramadhan',
    category: 'Hari Besar',
    build: (name: string) =>
      `Assalamu’alaikum warahmatullahi wabarakatuh.\n\nMarhaban ya Ramadhan. Selamat menunaikan ibadah puasa untuk ${name || 'keluarga & sahabat sekalian'}. Mohon maaf lahir dan batin atas segala khilaf ucapan maupun perbuatan. Semoga Ramadhan tahun ini dipenuhi keberkahan, ampunan, dan kesehatan.\n\nWassalamu’alaikum warahmatullahi wabarakatuh.`,
  },
  {
    id: 'idulfitri',
    title: 'Selamat Idul Fitri',
    category: 'Hari Besar',
    build: (name: string) =>
      `Assalamu’alaikum warahmatullahi wabarakatuh.\n\nTaqabbalallāhu minnā wa minkum, shiyāmanā wa shiyāmakum.\n\nSelamat Hari Raya Idul Fitri untuk ${name || 'keluarga & sahabat sekalian'}. Mohon maaf lahir dan batin. Semoga kita dipertemukan kembali dengan Ramadhan berikutnya dalam keadaan iman dan sehat wal afiat.`,
  },
  {
    id: 'sapa',
    title: 'Sapaan Silaturahmi',
    category: 'Silaturahmi',
    build: (name: string) =>
      `Assalamu’alaikum warahmatullahi wabarakatuh. Apa kabar ${name || 'Bapak/Ibu/Saudara'} sekeluarga? Semoga selalu sehat, dilancarkan urusan, dan dalam lindungan Allah SWT. Sekadar menyapa dan menjaga tali silaturahmi.`,
  },
];

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function daysSince(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return 0;
  const dt = new Date(y, m - 1, d);
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(0, Math.round((todayMidnight.getTime() - dt.getTime()) / 86_400_000));
}

function daysUntil(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return 0;
  const dt = new Date(y, m - 1, d);
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((dt.getTime() - todayMidnight.getTime()) / 86_400_000);
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const SilaturahmiCommunitySection: React.FC<SilaturahmiCommunitySectionProps> = React.memo(({ onToast }) => {
  const [subTab, setSubTab] = useState<'template' | 'agenda' | 'kontak'>('template');

  // Template state
  const [selectedTplId, setSelectedTplId] = useState(MESSAGE_TEMPLATES[0].id);
  const [tplName, setTplName] = useState('');
  const [tplDate, setTplDate] = useState('');
  const [tplPlace, setTplPlace] = useState('');

  // Agenda state
  const [agendas, setAgendas] = useState<CommunityAgendaItem[]>(() => {
    const items = loadJson<CommunityAgendaItem[]>(AGENDA_KEY, []);
    return Array.isArray(items) ? items : [];
  });
  const [agTitle, setAgTitle] = useState('');
  const [agDate, setAgDate] = useState(todayStr());
  const [agTime, setAgTime] = useState('19:30');
  const [agLoc, setAgLoc] = useState('');
  const [agNote, setAgNote] = useState('');

  // Contacts state
  const [contacts, setContacts] = useState<SilaturahmiContact[]>(() => {
    const items = loadJson<SilaturahmiContact[]>(CONTACTS_KEY, []);
    return Array.isArray(items) ? items : [];
  });
  const [cName, setCName] = useState('');
  const [cRel, setCRel] = useState('');
  const [cNote, setCNote] = useState('');

  const activeTpl = useMemo(
    () => MESSAGE_TEMPLATES.find((t) => t.id === selectedTplId) || MESSAGE_TEMPLATES[0],
    [selectedTplId]
  );
  const previewMsg = useMemo(
    () => activeTpl.build(tplName.trim(), tplDate.trim(), tplPlace.trim()),
    [activeTpl, tplDate, tplName, tplPlace]
  );

  const shareWhatsApp = (text: string) => {
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    openExternalUrlSafe(url);
  };

  const persistAgendas = (next: CommunityAgendaItem[]) => {
    const sorted = [...next].sort((a, b) => a.date.localeCompare(b.date));
    setAgendas(sorted);
    try {
      localStorage.setItem(AGENDA_KEY, JSON.stringify(sorted));
    } catch {
      // ignore
    }
  };

  const handleAddAgenda = () => {
    if (!agTitle.trim()) {
      onToast('Isi nama acara atau pengajian terlebih dahulu');
      return;
    }
    persistAgendas([
      ...agendas,
      {
        id: `ag-${Date.now()}`,
        title: agTitle.trim(),
        date: agDate || todayStr(),
        time: agTime.trim(),
        location: agLoc.trim(),
        note: agNote.trim(),
      },
    ]);
    setAgTitle('');
    setAgLoc('');
    setAgNote('');
    onToast('Agenda kemasyarakatan ditambahkan');
  };

  const persistContacts = (next: SilaturahmiContact[]) => {
    setContacts(next);
    try {
      localStorage.setItem(CONTACTS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleAddContact = () => {
    if (!cName.trim()) {
      onToast('Isi nama kerabat atau tetangga terlebih dahulu');
      return;
    }
    persistContacts([
      {
        id: `ct-${Date.now()}`,
        name: cName.trim(),
        relation: cRel.trim() || 'Kerabat',
        lastContactedAt: todayStr(),
        note: cNote.trim(),
      },
      ...contacts,
    ]);
    setCName('');
    setCRel('');
    setCNote('');
    onToast('Catatan silaturahmi tersimpan');
  };

  const dueContactsCount = contacts.filter((c) => daysSince(c.lastContactedAt) >= 14).length;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
        {(
          [
            { id: 'template', label: 'Ucapan & Undangan' },
            { id: 'agenda', label: `Agenda (${agendas.length})` },
            {
              id: 'kontak',
              label: dueContactsCount > 0 ? `Silaturahmi (${dueContactsCount})` : 'Silaturahmi',
            },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`min-h-[38px] px-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-colors leading-tight ${
              subTab === t.id
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'template' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {MESSAGE_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => setSelectedTplId(tpl.id)}
                className={`min-h-[36px] px-3 py-1 rounded-xl border text-xs font-semibold transition-colors ${
                  selectedTplId === tpl.id
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {tpl.title}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              value={tplName}
              onChange={(e) => setTplName(e.target.value)}
              placeholder="Nama orang / acara (opsional)"
              className="min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
            <input
              type="text"
              value={tplDate}
              onChange={(e) => setTplDate(e.target.value)}
              placeholder="Tanggal & jam (opsional)"
              className="min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
            <input
              type="text"
              value={tplPlace}
              onChange={(e) => setTplPlace(e.target.value)}
              placeholder="Tempat / catatan (opsional)"
              className="min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Pratinjau Pesan · {activeTpl.category}
            </div>
            <pre className="whitespace-pre-wrap font-sans text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
              {previewMsg}
            </pre>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={async () => {
                  const ok = await copyTextSafe(previewMsg);
                  onToast(ok ? 'Pesan disalin ke clipboard' : 'Gagal menyalin pesan');
                }}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold flex items-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Salin Teks</span>
              </button>
              <button
                type="button"
                onClick={() => shareWhatsApp(previewMsg)}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Kirim via WhatsApp</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {subTab === 'agenda' && (
        <div className="space-y-4">
          <div className="rounded-2xl surface-subtle border border-slate-200/80 dark:border-slate-800 p-3.5 space-y-2.5">
            <div className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              <CalendarDays className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Tambah Agenda Pengajian / Acara Lingkungan</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={agTitle}
                onChange={(e) => setAgTitle(e.target.value)}
                placeholder="Nama acara (mis. Pengajian RT, Kerja Bakti Masjid)"
                className="min-h-[42px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-slate-100"
              />
              <input
                type="text"
                value={agLoc}
                onChange={(e) => setAgLoc(e.target.value)}
                placeholder="Tempat (mis. Musholla Al-Ikhlas)"
                className="min-h-[42px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-slate-100"
              />
              <input
                type="date"
                value={agDate}
                onChange={(e) => setAgDate(e.target.value)}
                className="min-h-[42px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-slate-100"
              />
              <input
                type="time"
                value={agTime}
                onChange={(e) => setAgTime(e.target.value)}
                className="min-h-[42px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <input
              type="text"
              value={agNote}
              onChange={(e) => setAgNote(e.target.value)}
              placeholder="Catatan (opsional, mis. bawa Al-Qur'an / konsumsi)"
              className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={handleAddAgenda}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Simpan Agenda</span>
            </button>
          </div>

          {agendas.length === 0 ? (
            <EmptyStateIslamic
              compact
              title="Belum ada agenda lokal"
              description="Catat jadwal pengajian, arisan keluarga, atau kegiatan masjid agar tidak terlewat dan mudah dibagikan ke WhatsApp."
            />
          ) : (
            <div className="space-y-2">
              {agendas.map((item) => {
                const diff = daysUntil(item.date);
                const statusLabel =
                  diff === 0
                    ? 'Hari Ini'
                    : diff === 1
                      ? 'Besok (H-1)'
                      : diff > 1
                        ? `${diff} hari lagi`
                        : `${Math.abs(diff)} hari lalu`;
                const inviteText = `Assalamu’alaikum warahmatullahi wabarakatuh.\n\nMengingatkan acara:\n*${item.title}*\nTanggal: ${item.date}${item.time ? ` · ${item.time}` : ''}${item.location ? `\nTempat: ${item.location}` : ''}${item.note ? `\nCatatan: ${item.note}` : ''}\n\nSemoga dimudahkan hadir. Wassalamu’alaikum.`;
                return (
                  <article
                    key={item.id}
                    className={`rounded-2xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      diff === 0 || diff === 1
                        ? 'bg-emerald-50/75 dark:bg-emerald-950/35 border-emerald-400/70 dark:border-emerald-700'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 tabular-nums">
                        {statusLabel} · {item.date}{item.time ? ` · ${item.time}` : ''}
                      </div>
                      <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {item.title}
                      </div>
                      {item.location && (
                        <div className="text-xs text-slate-600 dark:text-slate-400">
                          {item.location}
                        </div>
                      )}
                      {item.note && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {item.note}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => shareWhatsApp(inviteText)}
                        className="min-h-[36px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Bagikan</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          persistAgendas(agendas.filter((a) => a.id !== item.id));
                          onToast('Agenda dihapus');
                        }}
                        aria-label="Hapus agenda"
                        className="min-h-[36px] min-w-[36px] rounded-lg bg-slate-100 dark:bg-slate-800 text-rose-600 dark:text-rose-400 flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {subTab === 'kontak' && (
        <div className="space-y-4">
          <div className="rounded-2xl surface-subtle border border-slate-200/80 dark:border-slate-800 p-3.5 space-y-2.5">
            <div className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Catatan Kerabat &amp; Tetangga untuk Dijaga Silaturahminya</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={cName}
                onChange={(e) => setCName(e.target.value)}
                placeholder="Nama (mis. Bude Siti)"
                className="min-h-[42px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-slate-100"
              />
              <input
                type="text"
                value={cRel}
                onChange={(e) => setCRel(e.target.value)}
                placeholder="Hubungan (Keluarga/Tetangga)"
                className="min-h-[42px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-slate-100"
              />
              <input
                type="text"
                value={cNote}
                onChange={(e) => setCNote(e.target.value)}
                placeholder="Catatan (opsional)"
                className="min-h-[42px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <button
              type="button"
              onClick={handleAddContact}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Catatan</span>
            </button>
          </div>

          {contacts.length === 0 ? (
            <EmptyStateIslamic
              compact
              title="Belum ada daftar silaturahmi"
              description="Simpan nama orang tua, saudara, guru, atau tetangga agar mudah diingatkan bila sudah lama belum menyapa."
            />
          ) : (
            <div className="space-y-2">
              {contacts.map((c) => {
                const gap = daysSince(c.lastContactedAt);
                const needsPing = gap >= 14;
                return (
                  <article
                    key={c.id}
                    className={`rounded-2xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                      needsPing
                        ? 'bg-amber-50/70 dark:bg-amber-950/25 border-amber-300 dark:border-amber-800/70'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {c.name}{' '}
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          · {c.relation}
                        </span>
                      </div>
                      <div
                        className={`text-xs tabular-nums ${
                          needsPing
                            ? 'text-amber-800 dark:text-amber-300 font-semibold'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {gap === 0
                          ? 'Baru disapa hari ini'
                          : needsPing
                            ? `Sudah ${gap} hari belum menyapa — yuk kirim salam`
                            : `Terakhir disapa ${gap} hari lalu`}
                      </div>
                      {c.note && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {c.note}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          persistContacts(
                            contacts.map((x) =>
                              x.id === c.id ? { ...x, lastContactedAt: todayStr() } : x
                            )
                          );
                          onToast(`Silaturahmi dengan ${c.name} dicatat hari ini`);
                        }}
                        className="min-h-[36px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Sudah Menyapa</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          shareWhatsApp(
                            `Assalamu’alaikum ${c.name}, semoga sehat selalu dan dalam lindungan Allah SWT. Sekadar menyapa dan menjaga silaturahmi.`
                          )
                        }
                        className="min-h-[36px] px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          persistContacts(contacts.filter((x) => x.id !== c.id));
                          onToast('Catatan dihapus');
                        }}
                        aria-label="Hapus kontak silaturahmi"
                        className="min-h-[36px] min-w-[36px] rounded-lg bg-slate-100 dark:bg-slate-800 text-rose-600 dark:text-rose-400 flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
});

// Proqramın məlumatı. Mənbə: "12 həftəlik tam bədən məşq proqramı" (PDF).
// Burada yalnız rəqəmlər və mətnlər var, məntiq engine.js-dədir.

export { EXERCISES, GROUPS } from './exercises.js';

export const WORKOUTS = {
  A: ['squat', 'bench', 'row', 'rdl', 'lateral', 'pushdown', 'plank'],
  B: ['legpress', 'pulldown', 'shoulder', 'legcurl', 'incline', 'curl', 'crunch'],
};

export const CUES = {
  squat: 'Daban yerdən qalxmır, dizlər ayaq barmaqlarının istiqamətinə gedir.',
  rdl: 'Bel düz qalır, çanağı arxaya itələ. Bel yumrulanırsa, çəki ağırdır.',
  press: 'Kürəkləri bir-birinə yığ, dirsəkləri gövdəyə təxminən 45–60° saxla.',
  pull: 'Gövdəni yelləmə, dirsəyi arxaya çək.',
  tempo: 'Çəkini 2–3 saniyəyə nəzarətlə endir, sonra güclə qaldır.',
  plank: 'Bütün setlərdə 45 saniyə alınanda hədəf 5 saniyə artır.',
};

// Bazar ertəsi = 0
export const WEEKDAYS = ['Bazar ertəsi', 'Çərşənbə axşamı', 'Çərşənbə', 'Cümə axşamı', 'Cümə', 'Şənbə', 'Bazar'];
export const WEEKDAYS_SHORT = ['B.e.', 'Ç.a.', 'Ç.', 'C.a.', 'C.', 'Ş.', 'B.'];
export const SCHEDULE = ['strength', 'cardio', 'strength', 'walk', 'strength', 'cardio', 'rest'];

export const PHASES = [
  { from: 1, to: 2, sets: 'Hər hərəkət 2 set', long: 'Hər hərəkət 2–3 set', rir: '3–4', goal: 'Texnikanı öyrənmək' },
  { from: 3, to: 6, sets: 'Cədvəldəki kimi', long: 'İlk 4 hərəkət 4 set', rir: '2–3', goal: 'Çəkini addım-addım artırmaq' },
  { from: 7, to: 7, sets: 'Setlərin yarısı, eyni çəki', rir: '4', goal: 'Yüngül həftə, bərpa' },
  { from: 8, to: 8, sets: 'Cədvəldəki kimi', long: 'İlk 4 hərəkət 4 set', rir: '2', goal: 'Əvvəlki çəkilərə qayıtmaq' },
  { from: 9, to: 12, sets: 'Hər məşqin ilk 4 hərəkəti 4 set', long: 'İlk 4 hərəkət 4 set, qalanlar +1 set', rir: '1–2', goal: 'Həcmi və çəkini artırmaq' },
];

export const TARGETS = { kcal: 2300, proteinLo: 145, proteinHi: 160, fat: '60–70 q', carbs: '~280 q', steps: 8000, sleepLo: 7 };

// Zülal PDF-dəndir. Yemək üzrə kkal PDF-də yoxdur: cəmi 2 250 olmaqla təxmini bölünüb.
export const MEALS = [
  { name: 'Səhər', text: '3 yumurta, 50 q pendir, 2 dilim çörək, pomidor-xiyar', kcal: 535, protein: 35 },
  { name: 'Nahar', text: '120 q bişmiş toyuq filesi, 200 q bişmiş qarabaşaq, salat, 1 xörək qaşığı zeytun yağı', kcal: 570, protein: 44 },
  { name: 'Qəlyanaltı', text: '200 q kəsmik, 1 banan', kcal: 345, protein: 35 },
  { name: 'Şam', text: '120 q bişmiş balıq və ya yağsız mal əti, 200 q bişmiş düyü, tərəvəz', kcal: 530, protein: 35 },
  { name: 'Əlavə', text: '25 q qoz-fındıq, 1 meyvə, 1 stəkan ayran', kcal: 270, protein: 8 },
];

export const SAFETY = [
  'Ürək, təzyiq, astma, bel və ya oynaq problemin varsa, başlamazdan əvvəl həkimlə danış.',
  'Sinə ağrısı, bayılma, güclü təngnəfəslik və ya kəskin oynaq ağrısı olarsa, məşqi dayandır və həkimə müraciət et.',
  'Əzələnin 1–3 gün ağrıması normaldır.',
];

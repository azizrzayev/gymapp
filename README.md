# Gym köməkçisi

12 həftəlik tam bədən məşq proqramı üçün iPhone veb-tətbiqi (PWA). Ana ekrana əlavə olunur, internetsiz işləyir. Hesab və server yoxdur: qeydlər və şəkillər yalnız telefonda qalır.

## Kompüterdə açmaq

`npm start`, sonra http://localhost:4173

## iPhone-a qurmaq

1. Qovluğu HTTPS ünvanında yerləşdir (oflayn rejim HTTPS tələb edir).
2. Ünvanı Safari-də aç: Paylaş → "Ana ekrana əlavə et".
3. Qeydlərə ana ekrandakı ikondan başla. Safari-də yazılanlar ora keçmir.

## Fayllar

- `js/plan.js`: hərəkətlər, set və təkrarlar, mərhələlər, menyu
- `js/engine.js`: cədvəl, çəki artımı, kalori məsləhəti (testlər: `npm test`)
- `js/store.js`: yaddaş və ehtiyat nüsxəsi; `js/photodb.js`: şifrəli şəkil yaddaşı
- `js/figures.js`: 173 hərəkətin 3D pozası; `js/view3d.js`: WebGL manken və fırlatma; `js/form.js`: düzgün forma və səhvlər; `js/start.js`: qeydiyyat, gündəlik pəncərə, 12 həftənin təqvimi
- `js/home.js`: ev versiyası (hər zal hərəkətinin evdəki qarşılığı); `js/steps.js`: addımlar
- `js/exercises.js`: hərəkət kitabxanası; `js/library.js`: kitabxana ekranı və əvəz seçimi
- `js/insight.js`: şəkil + qeyd qaydaları; `js/photos.js`: İrəliləyiş ekranları və kamera
- `js/geo.js`: GPS məsafəsi, temp, qalxış, kalori
- `js/main.js`: ekranlar; `js/workout.js`: zal rejimi; `js/cardio.js`: canlı GPS; `js/card.js`: nəticə şəkli
- `js/art.js`: texnika sxemləri və çəkilişlər; `js/words.js`: günün sözləri
- `app.css`: dizayn və 4 mövzu
- `sw.js`: oflayn rejim. Hər dəyişiklikdən sonra `VERSION`-u artır.
- `tools/icons.js`: ikonları yenidən çəkir (`npm run icons`)

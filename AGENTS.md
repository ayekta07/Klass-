# TikLiona geliştirme kuralları

Bu kurallar projede çalışan insanlar ve yapay zekâ ajanları için geçerlidir.

## Her değişiklikte

1. Uzak `main` dalını güncelle ve bu sürümden yeni bir dal aç. Çalışma arkadaşlarının değişikliklerini koru. Davranışla ilgili seçim gerektiren çakışmaları proje sorumlusuna açıkla.
2. Yayındaki siteyi etkileyen her değişiklikte `index.html` başındaki `<meta name="app-version" content="1.0.0">` etiketinin `content` değerini artır. Bu örnekteki numara ilk sürümdür. Güncel numarayı her zaman son `main` dalından oku. Aynı yayına giren değişiklikler tek bir sürüm numarası kullanır.
3. Sürümü üç tam sayı olarak yaz. Hata düzeltmesi, metin veya görsel düzenleme için son sayıyı artır (1.0.1). Yeni özellik için orta sayıyı artırıp son sayıyı sıfırla (1.1.0). Eski sürümle uyumsuz değişikliklerde ilk sayıyı artırıp kalanları sıfırla (2.0.0). Yalnızca dokümantasyon değiştiyse sürümü koru.
4. Yeni numarayı ve kullanıcıya yansıyan değişiklikleri `CHANGELOG.md` başına yaz. Dalı birleştirmeden önce güncel `main` ile yeniden karşılaştır. Aynı numara kullanılmışsa yenisini seç.
5. Telefon ve masaüstünde ilgili akışı test et. Dalı kaydettikten sonra `python3 .github/check_version.py "$(git rev-parse origin/main)"` ile sürüm kontrolünü çalıştır. GitHub Actions bu kontrolü çekme isteğinde ve yayından önce de çalıştırır.
6. Kontroller geçince dalı `main` ile birleştir ve çalışma dalını sil. GitHub Pages yayını tamamlandığında normal yenileme yap. **Ayarlar** bölümündeki sürümü, kısa kodu ve **Güncel** bilgisini doğrula. Test edecek kişiye numarayı ve kısa kodu bildir.

## Yayın bilgisi

Ayarlar, açık belgenin sürüm numarasını ve yayında belgeye eklenen Git kodunu gösterir. `version.txt` yalnızca yayındaki Git kodunu taşır. Bu dosya ve koda eklenen yayın bilgisi GitHub Actions tarafından oluşturulur. Elle düzenleme. Uzak sürüm doğrulanamazsa uygulama güncel olduğunu iddia etmeden çalışmaya devam eder.

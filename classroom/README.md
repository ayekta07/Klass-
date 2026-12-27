# Zaman Profesörü dersleri

İlk örnek `core0.json` dosyasında. Yalnızca onaylanmış dersleri bu klasöre ekleyin. Üretici klasördeki her JSON için bir MP3 ve zaman çizelgesi hazırlar. Öğrencinin cihazına model veya API anahtarı gönderilmez.

- Dosya adını ve `id` değerini müfredattaki ders kimliğiyle aynı tutun. Konu ve düzey için `title` ve `level` kullanılır.
- Beş bölüm sırasıyla yolculuk, anlatım, örnekler, tekrar ve test girişidir. Her kart başlık, ipucu ve cümleler dizisinden oluşur.
- Cümle biçimi `["tr", "Türkçe metin", "English text"]`. İlk değer seslendirilecek dili belirler. İngilizce örnekte ilk değer `"en"` olmalı. Sesli tekrar için dördüncü değer olarak beklenecek saniyeyi ekleyin.
- Başlangıçta kuralları Türkçe anlatın. A2 ve B1'de kısa yönergeleri İngilizceye taşıyın. B2'de Türkçeyi zor açıklamalarla sınırlayın. C1 ve C2'de İngilizce anlatım ve iki dilde altyazı kullanın. Her düzeyde aynı Zaman Profesörü karakteri ve aynı ses stili korunur.
- Sorularda `answer` doğru seçeneğin sıfırdan başlayan numarası, `why` açıklamasıdır. Kayıtlı sonuçların geçerli kalması için yayındaki seçenek sıralarını değiştirmeyin.
- Oynatıcıyı `Classroom.open(id)` ile açın. Yeni bağlantıları `openPublicLesson` izin listesine ve ilgili müfredat kartına ekleyin. Örnek adres `/#ders=zaman-0`.

GitHub Actions dosyaları otomatik üretip süreyi ve ses dosyalarını kontrol eder. `python3 .github/render_classroom.py` aynı işi yerelde yapar. Python bağımlılıkları Pages iş akışında sabitlenmiştir. Ses ve altyazı zamanlarını ayrı ayrı elle güncellemeyin.

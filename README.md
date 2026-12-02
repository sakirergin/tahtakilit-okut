# TahtaKilit karekod okuyucu

https adresinde duran tek sayfa: telefonun kamerasını açar, tahtadaki TahtaKilit karekodunu okur ve öğretmeni
karekoddaki adrese (okulun kendi sunucusundaki öğretmen sayfasına) gönderir. Kilidi okulun sunucusu açar.

Neden ayrı: telefon tarayıcıları canlı kamerayı yalnız https sayfalara verir; okul sunucusu okul içinde çoğu zaman
`http://192.168…` adresindedir.

- Hiçbir sunucuya istek atmaz, hiçbir şey saklamaz (yalnız seçilen kamerayı o telefonda hatırlar).
- Yalnız `…/t/#u=…` ve `…/t/#p=…` biçimindeki TahtaKilit karekodlarına yönlendirir; başka karekodları reddeder.
- Kaynak: ana depodaki `server/public/okut/`. Değişiklik orada yapılır, buraya kopyalanır.

jsQR: Apache-2.0 (jsQR-LICENSE.txt).

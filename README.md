# TahtaKilit karekod okuyucu

https adresinde duran tek sayfa: telefonun kamerasını açar, tahtadaki TahtaKilit karekodunu okur ve öğretmeni
karekoddaki adrese (okulun kendi sunucusundaki öğretmen sayfasına) gönderir. Kilidi okulun sunucusu açar.

Neden ayrı: telefon tarayıcıları canlı kamerayı yalnız https sayfalara verir; okul sunucusu okul içinde çoğu zaman
`http://192.168…` adresindedir.

- Hiçbir sunucuya istek atmaz, hiçbir şey saklamaz (yalnız seçilen kamerayı o telefonda hatırlar).
- Yalnız `…/t/#u=…` ve `…/t/#p=…` biçimindeki TahtaKilit karekodlarına yönlendirir; başka karekodları reddeder.
- Kaynak: ana depodaki `server/public/okut/`. Değişiklik orada yapılır, buraya kopyalanır.

jsQR: Apache-2.0 (jsQR-LICENSE.txt).

## Deneme

`t/` klasörü yalnız denemek içindir: `https://sakirergin.github.io/tahtakilit-okut/t/#u=DENEME.1.123456` karekodunu
okuyucuyla okutunca "Deneme başarılı" sayfası açılır. Gerçek tahtaların karekodu her zaman okulun kendi sunucusunu gösterir.

## pin/ — İnternetsiz PIN uygulaması

`https://sakirergin.github.io/tahtakilit-okut/pin/` — telefona kaydedilen (ana ekrana eklenen) küçük uygulama. Okulun
öğretmen uygulamasındaki **Ben → İnternetsiz PIN uygulaması** bu sayfayı `#e=…` ile açar; içinde yalnız öğretmenin tahta
anahtarları (her tahta için ayrı) vardır. Sayfa hiçbir yere istek atmaz; anahtarlar yalnız telefonda durur. Ana bilgisayar
kapalıyken de açılır: tahtadaki "PIN ile aç" karekodunu okur (ya da soru kodu yazılır) ve 6 haneli PIN'i verir.

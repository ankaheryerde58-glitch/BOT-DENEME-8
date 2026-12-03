# ANKA SANAL NUMARA BOT

ANKA SMS için Türkçe, siyah-altın temalı Telegram satış yönlendirme botu. Bot satın alma ve destek işlemleri için kullanıcıyı doğrudan belirlenmiş bağlantılara yönlendirir; kullanıcıdan kişisel bilgi istemez ve veritabanı kullanmaz.

## Gereksinimler

- Node.js 22 veya üzeri
- Telegram BotFather üzerinden alınmış bot tokeni
- Botun `@SANALNUMARASATISI` kanalında **yönetici** olması

## Yerelde çalıştırma

1. `.env.example` dosyasını `.env` adıyla kopyalayın ve `BOT_TOKEN` alanını doldurun. `CHANNEL_ID` boş bırakılırsa `@SANALNUMARASATISI` kullanılır. İsteğe bağlı olarak kanalın sayısal ID'sini yazabilirsiniz.
2. Proje klasöründe çalıştırın:

   ```bash
   npm install
   npm start
   ```

3. Telegram'da bota `/start` gönderin. Botu kanala yönetici yaptıktan sonra üyelik kontrolünü deneyin.

Varsayılan olarak bot Telegram güncellemelerini **polling** ile alır. `PORT` verilmezse sağlık sunucusu `3000` portunda açılır. `GET /health` yanıtı servis durumunu JSON olarak döndürür.

## Render'a dağıtım

1. Bu klasörü **yeni ve bağımsız** bir GitHub deposuna yükleyin. Bu proje mevcut ANKA SMS web sitesinden ve `smsonayanka` deposundan bağımsızdır.
2. Render'da **New → Blueprint** ile depoyu bağlayıp `render.yaml` dosyasını kullanın veya Node web servisi oluşturun. Blueprint, Node 22, `npm install`, `npm start` ve `/health` sağlık kontrolünü tanımlar.
3. Render servisinin Environment bölümünde `BOT_TOKEN` değerini ekleyin. İsterseniz `CHANNEL_ID` değerini kanalın sayısal kimliği olarak girin. `PORT` Render tarafından sağlanır.
4. BotFather ile aldığınız botu Telegram'daki `@SANALNUMARASATISI` kanalına yönetici olarak ekleyin. `getChatMember` ile üyelik kontrolünün çalışması için bu gereklidir.
5. Deploy tamamlanınca `/health` adresini ve Telegram'da `/start` akışını kontrol edin.

`render.yaml` sürekli çalışan `starter` web servisi seçer; bu ayar Render'da ücretlidir. Ücretsiz plan seçilirse Render servisi boşta kaldığında uyuyabilir ve bot güncellemeleri gecikebilir.

## Webhook seçeneği

Varsayılan polling yapılandırması Render'da tek servisle kullanılabilir. Webhook tercih ederseniz Render Environment bölümüne `WEBHOOK_URL` (ör. `https://servis-adiniz.onrender.com`) ve Telegram'ın izin verdiği karakterlerden oluşan rastgele `WEBHOOK_SECRET` (1–256 karakter; harf, rakam, `_`, `-`) ekleyin. Bu durumda uygulama yalnızca webhook modunda başlar, `POST /telegram` uç noktasını açar ve Telegram gizli başlık doğrulaması uygular. Aynı süreçte polling başlatılmaz. Webhook kullanırken aynı bot tokeniyle başka bir polling süreci çalıştırmayın.

## Komutlar

- `/start` — Hoş geldin ve üyelik kapısı
- `/menu` — Üyelik doğrulamasından sonra ana menü
- `/help` — Komut yardımı
- `/id` — Telegram kullanıcı ID'si
- `/stats` — Yöneticiye süreçteki toplam `/start` ve farklı kullanıcı sayısı

İstatistikler veritabanı kullanılmadığı için uygulama yeniden başladığında sıfırlanır. Yönetici komutu `ADMIN_USERNAME` ile ayarlanır; varsayılan `SONPATRONN` kullanıcı adıdır.

## Güvenlik ve davranış

- Token yalnızca `BOT_TOKEN` ortam değişkeninden okunur; `.env` Git'e eklenmez.
- Üyelik yalnızca Telegram Bot API `getChatMember` çağrısıyla kontrol edilir. Kontrol hatası erişim vermez ve kullanıcı tekrar denemeye yönlendirilir.
- Kanal üyeliği her `/menu` ve ana menü dönüşünde yeniden doğrulanır.
- Satış, kanal ve yönetici düğmeleri sabit bağlantılara gider.
- Başka bir veritabanı veya kullanıcı profili depolaması yoktur.

# NARD
تخته‌نرد آفلاین اندروید (Android 8+): موتور Kotlin، رابط WebView.

## ساخت
محتوای ZIP را در ریشه مخزن GitHub بگذارید (پوشه `.github` هم باید باشد). سپس Actions ← Build APK ← فایل `NARD-apk`.
در Android Studio هم پوشه را باز کنید (JDK 17). فایل Gradle wrapper اجرایی همراه نیست.
نسخه release با کلید debug امضا می‌شود؛ برای نصب ساخت جدید CI روی قبلی شاید لازم باشد برنامه قبلی را حذف کنید.

## LAN
هر دو گوشی روی یک Wi-Fi یا هات‌اسپات باشند. میزبان (سفید) اتاق می‌سازد و مهمان (سیاه) کد را وارد می‌کند.
پس از قطع ارتباط، همان کد را دوباره وارد کنید. شبکه‌هایی که Client Isolation دارند کار نمی‌کنند.
ارتباط رمزنگاری نشده و فقط برای شبکه مورد اعتماد است. پورت‌ها: TCP 47000 و UDP 47001.

## تست نشده
کد Kotlin کامپایل نشده و تست‌های واحد، APK، WebView، LAN و Workflow اجرا نشده‌اند. فقط سینتکس JavaScript بررسی شده است.

## پیاده‌سازی نشده
صدا، لرزش، تنظیم سرعت انیمیشن، صفحه راهنما، صفحه شروع جدا، دکمه Undo، رابط کاملا فارسی.
بافت چوب با گرادیان رنگی ساده است. دوبل‌کیوب و مسابقه امتیازی ندارد.

## Playing over a hotspot

1. Phone A: turn on the mobile hotspot, open NARD, choose LAN and tap **Create room**.
2. Phone B: join phone A's hotspot in Wi-Fi settings. If Android says there is no internet, stay connected.
3. Phone B: open NARD, choose LAN, enter the 6-character code and tap **Join room**.

If it fails, turn off any VPN on both phones and keep the app open on phone A.

<!-- trigger APK build after uploaded ZIP replacement -->

import { terms } from './launchReview';
import type { PricingLocale } from './locales';
import type { BasketQuote } from './basketQuote';
const copy:Record<PricingLocale,string> = {
 en:'{launch} months free on your base plan|Pay the one-time setup fee at signing. Base access is free from signing for up to {sites} sites, or {cap} total with approval. Starter is limited to 5. Your paid term starts in month {start} if you continue.|Setup at signing|Months 1–{launch}|Rollout in month {start}|{total} months if you continue|{paid} months · paid monthly',
 ar:'عرض الإطلاق|الباقة الأساسية مجانًا {launch} أشهر حتى {sites} فروع أو {cap} إجمالًا بموافقة. تُطبق رسوم الإعداد.|عند التوقيع|الأشهر ١–{launch}|التوسّع في الشهر {start}|{total} شهرًا عند الاستمرار|{paid} شهرًا · بدفع شهري',
 fr:'Offre de lancement|Forfait de base offert {launch} mois pour {sites} sites maximum, {cap} au total sur accord. Frais de mise en place en sus.|À la signature|Mois 1 à {launch}|Déploiement au mois {start}|{total} mois si vous poursuivez|{paid} mois · paiement mensuel',
 de:'Startangebot|Basistarif {launch} Monate kostenlos für bis zu {sites} Standorte, mit Genehmigung insgesamt {cap}. Einrichtung separat.|Bei Abschluss|Monate 1–{launch}|Ausbau im {start}. Monat|{total} Monate bei Fortsetzung|{paid} Monate · monatliche Zahlung',
 es:'Oferta de lanzamiento|Plan base gratis {launch} meses para hasta {sites} locales o {cap} en total con aprobación. Alta aparte.|Al firmar|Meses 1–{launch}|Ampliación en el mes {start}|{total} meses si continúas|{paid} meses · pago mensual',
 nl:'Introductieaanbod|Basisplan {launch} maanden gratis voor maximaal {sites} vestigingen, na goedkeuring {cap} in totaal. Opstartkosten apart.|Bij ondertekening|Maand 1–{launch}|Uitrol in maand {start}|{total} maanden bij voortzetting|{paid} maanden · maandbetaling',
 pt:'Oferta de lançamento|Plano base gratuito por {launch} meses para até {sites} unidades ou {cap} no total com aprovação. Instalação à parte.|Na assinatura|Meses 1–{launch}|Expansão no mês {start}|{total} meses se continuar|{paid} meses · pagamento mensal',
 it:'Offerta di lancio|Piano base gratuito per {launch} mesi fino a {sites} sedi, {cap} in totale su approvazione. Avvio a parte.|Alla firma|Mesi 1–{launch}|Estensione al mese {start}|{total} mesi se prosegui|{paid} mesi · pagamento mensile',
 pl:'Oferta na start|Plan bazowy bezpłatny przez {launch} miesiące do {sites} lokali lub łącznie {cap} po akceptacji. Wdrożenie osobno.|Przy podpisaniu|Miesiące 1–{launch}|Rozszerzenie w {start}. miesiącu|{total} miesięcy przy kontynuacji|{paid} miesięcy · płatność co miesiąc',
 tr:'Lansman teklifi|Temel paket {sites} şubeye kadar, onayla toplam {cap} şubeye kadar {launch} ay ücretsiz. Kurulum ayrı.|İmza sırasında|1–{launch}. aylar|{start}. ayda genişleme|Devam ederseniz {total} ay|{paid} ay · aylık ödeme',
 'zh-Hans':'上线优惠|基础套餐免费使用{launch}个月，最多{sites}家门店，获批后总计最多{cap}家。实施费另计。|签约时|第1–{launch}个月|第{start}个月扩展|继续订阅时的{total}个月总额|{paid}个月 · 按月付款',
 ja:'導入特典|基本プランは最大{sites}店舗、承認後は合計{cap}店舗まで{launch}か月無料。初期費用は別途。|契約時|1〜{launch}か月目|{start}か月目の追加導入|継続時の{total}か月合計|{paid}か月契約・月払い',
 ko:'출시 혜택|기본 요금제 최대 {sites}개 지점, 승인 시 총 {cap}개 지점까지 {launch}개월 무료. 설치비는 별도입니다.|계약 시|1~{launch}개월|{start}개월 차 확장|계속 이용 시 {total}개월 합계|{paid}개월 · 매월 결제',
 id:'Penawaran peluncuran|Paket dasar gratis {launch} bulan hingga {sites} lokasi, atau total {cap} dengan persetujuan. Penyiapan terpisah.|Saat tanda tangan|Bulan 1–{launch}|Perluasan bulan ke-{start}|{total} bulan jika lanjut|{paid} bulan · bayar bulanan',
 vi:'Ưu đãi ra mắt|Miễn phí gói cơ bản {launch} tháng cho tối đa {sites} cơ sở, tổng cộng {cap} nếu được duyệt. Phí triển khai riêng.|Khi ký|Tháng 1–{launch}|Mở rộng tháng {start}|{total} tháng nếu tiếp tục|{paid} tháng · trả hằng tháng',
 ro:'Ofertă de lansare|Plan de bază gratuit {launch} luni pentru cel mult {sites} locații, {cap} în total cu aprobare. Instalare separată.|La semnare|Lunile 1–{launch}|Extindere în luna {start}|{total} luni dacă continuați|{paid} luni · plată lunară',
 sv:'Lanseringserbjudande|Grundplanen är gratis i {launch} månader för upp till {sites} enheter, totalt {cap} efter godkännande. Startavgift tillkommer.|Vid avtal|Månad 1–{launch}|Utökning månad {start}|{total} månader vid fortsatt avtal|{paid} månader · månadsbetalning',
 ms:'Tawaran pelancaran|Pelan asas percuma {launch} bulan sehingga {sites} lokasi atau jumlah {cap} dengan kelulusan. Persediaan berasingan.|Semasa tandatangan|Bulan 1–{launch}|Peluasan bulan ke-{start}|{total} bulan jika diteruskan|{paid} bulan · bayaran bulanan',
 ru:'Стартовое предложение|Базовый план бесплатно на {launch} месяца до {sites} точек, при согласовании до {cap} всего. Внедрение отдельно.|При подписании|Месяцы 1–{launch}|Расширение в {start}-м месяце|{total} месяцев при продлении|{paid} месяцев · оплата ежемесячно',
 az:'Başlanğıc təklifi|Əsas paket {sites} məkanadək, təsdiqlə cəmi {cap} məkanadək {launch} ay pulsuzdur. Quraşdırma ayrıdır.|İmzalananda|1–{launch}-cü aylar|Ay {start}da genişlənmə|Davam etdikdə {total} ay|{paid} ay · aylıq ödəniş',
 pap:'Oferta di lansamentu|Plan básiko gratis {launch} luna pa te {sites} lokalidat, òf {cap} na total ku aprobashon. Instalashon apart.|Na firma|Luna 1–{launch}|Ekspanshon den luna {start}|{total} luna si bo sigui|{paid} luna · pago mensual',
 hi:'लॉन्च ऑफ़र|बेस प्लान {sites} स्थानों तक {launch} महीने मुफ़्त, मंज़ूरी पर कुल {cap} तक। सेटअप अलग।|हस्ताक्षर पर|महीने 1–{launch}|महीना {start} · विस्तार|जारी रखने पर {total} महीने|{paid} महीने · मासिक भुगतान',
 ur:'آغاز کی پیشکش|بنیادی پلان {sites} مقامات تک {launch} ماہ مفت، منظوری پر کل {cap} تک۔ سیٹ اپ الگ۔|دستخط پر|ماہ 1–{launch}|ماہ {start} میں توسیع|جاری رکھنے پر {total} ماہ|{paid} ماہ · ماہانہ ادائیگی',
 bn:'উদ্বোধনী অফার|{sites}টি শাখা পর্যন্ত {launch} মাস বেস প্ল্যান বিনামূল্যে, অনুমোদনে মোট {cap}টি। সেটআপ আলাদা।|স্বাক্ষরের সময়|মাস ১–{launch}|মাস {start}-এ সম্প্রসারণ|চালু রাখলে {total} মাস|{paid} মাস · মাসিক পেমেন্ট',
 th:'ข้อเสนอเปิดตัว|แพ็กเกจหลักฟรี {launch} เดือน สูงสุด {sites} สาขา หรือรวม {cap} สาขาเมื่ออนุมัติ ค่าติดตั้งแยกต่างหาก|เมื่อเซ็นสัญญา|เดือน 1–{launch}|ขยายในเดือนที่ {start}|รวม {total} เดือนหากใช้ต่อ|{paid} เดือน · จ่ายรายเดือน',
};
const rates: Record<PricingLocale, [string, string, string]> = {
  "en": ["Extra sites", "Eligible add-ons", "{rate} of list price"],
  "ar": ["الفروع الإضافية", "الإضافات المؤهلة", "{rate} من السعر المعلن"],
  "fr": ["Sites supplémentaires", "Options éligibles", "{rate} du tarif catalogue"],
  "de": ["Zusätzliche Standorte", "Berechtigte Zusatzoptionen", "{rate} des Listenpreises"],
  "es": ["Locales adicionales", "Extras elegibles", "{rate} del precio de lista"],
  "nl": ["Extra vestigingen", "Geselecteerde extra’s", "{rate} van de catalogusprijs"],
  "pt": ["Unidades adicionais", "Extras elegíveis", "{rate} do preço de tabela"],
  "it": ["Sedi aggiuntive", "Extra idonei", "{rate} del prezzo di listino"],
  "pl": ["Dodatkowe lokale", "Wybrane dodatki", "{rate} ceny katalogowej"],
  "tr": ["Ek şubeler", "Uygun ek hizmetler", "liste fiyatı üzerinden {rate}"],
  "zh-Hans": ["额外门店", "符合条件的附加项", "按标价 {rate}"],
  "ja": ["追加店舗", "対象オプション", "定価の {rate}"],
  "ko": ["추가 지점", "해당 옵션", "정가의 {rate}"],
  "id": ["Lokasi tambahan", "Tambahan yang memenuhi syarat", "{rate} dari harga normal"],
  "vi": ["Cơ sở bổ sung", "Tiện ích đủ điều kiện", "{rate} giá niêm yết"],
  "ro": ["Locații suplimentare", "Opțiuni eligibile", "{rate} din prețul de listă"],
  "sv": ["Extra enheter", "Utvalda tillägg", "{rate} av ordinarie pris"],
  "ms": ["Lokasi tambahan", "Tambahan yang layak", "{rate} daripada harga senarai"],
  "ru": ["Дополнительные точки", "Доступные дополнения", "{rate} от цены по прайс-листу"],
  "az": ["Əlavə məkanlar", "Uyğun əlavələr", "siyahı qiymətinin {rate}"],
  "pap": ["Lokalidat ekstra", "Ekstranan eligibel", "{rate} di preis di lista"],
  "hi": ["अतिरिक्त स्थान", "पात्र ऐड-ऑन", "सूची मूल्य का {rate}"],
  "ur": ["اضافی شاخیں", "اہل اضافے", "فہرست قیمت کا {rate}"],
  "bn": ["অতিরিক্ত শাখা", "যোগ্য অতিরিক্ত সুবিধা", "তালিকামূল্যের {rate}"],
  "th": ["สาขาเพิ่มเติม", "ส่วนเสริมที่ร่วมรายการ", "{rate} ของราคาปกติ"],
};
export function launchCopy(locale:PricingLocale) {
  const n = new Intl.NumberFormat(locale);
  const launch = terms.launchCalendarMonths;
  const values: Record<string,number> = {launch,start:launch+1,paid:terms.paidCalendarMonths,
    total:launch+terms.paidCalendarMonths,sites:terms.standardSites,cap:terms.approvedMaxSites};
  const render = (value:string) => value.replace(/\{(launch|start|paid|total|sites|cap)\}/g,(_,key)=>n.format(values[key]));
  const [title,localizedOffer,signing,months,rollout,total,monthly] = render(copy[locale]).split('|');
  const startLabel=render(paidStart[locale]);
  const [sites,options,price] = rates[locale];
  const percent = new Intl.NumberFormat(locale, {style:'percent', maximumFractionDigits:2});
  const share = (n:number) => price.replace('{rate}', percent.format(n/100));
  const detail = [options+' · '+share(terms.launchEligibleAddonPercentOfList),sites+' · '+share(terms.launchExtraSitePercentOfList)];
  return {startLabel,title:locale==='en' && launch===1?'1 month free on your base plan':title,offer:[localizedOffer,...detail].join(' — '),signing,months:locale==='en' && launch===1?'Month 1':months,rollout,total,monthly};
}
const paidStart:Record<PricingLocale,string> = {
  en:'Month {start} if you continue',ar:'الشهر {start} عند الاستمرار',fr:'Mois {start} si vous continuez',de:'Monat {start} bei Fortsetzung',es:'Mes {start} si continúas',nl:'Maand {start} als je doorgaat',pt:'Mês {start} se continuar',it:'Mese {start} se continui',pl:'Miesiąc {start} przy kontynuacji',tr:'Devam ederseniz {start}. ay','zh-Hans':'如继续订阅，第{start}个月',ja:'継続する場合の{start}か月目',ko:'계속 이용 시 {start}개월 차',id:'Bulan ke-{start} jika dilanjutkan',vi:'Tháng thứ {start} nếu tiếp tục',ro:'Luna {start} dacă continui',sv:'Månad {start} om du fortsätter',ms:'Bulan ke-{start} jika diteruskan',ru:'{start}-й месяц при продолжении',az:'Davam etsəniz Ay {start}',pap:'Luna {start} si bo sigui',hi:'जारी रखने पर महीना {start}',ur:'جاری رکھنے پر ماہ {start}',bn:'চালিয়ে গেলে মাস {start}',th:'เดือนที่ {start} หากใช้ต่อ',
};
export function launchRows(launch:NonNullable<BasketQuote['launch']>, locale:PricingLocale, sites:string, perMonth:string, money:(n:number)=>string, payment:string, amount:number, workforceUnknown:boolean) {
  const t = launchCopy(locale);
  const floor = launch.staffUnknown ? '≥ ' : '';
  return [
    [t.signing+' · '+sites+' × '+launch.initial, money(launch.signing)],
    [t.months,floor+money(launch.monthly)+perMonth],
    ...(launch.rollout ? [[t.rollout,money(launch.rollout)]] : []),
    [t.startLabel+' · '+payment,(workforceUnknown?'≥ ':'')+money(amount)],
    [t.total,floor+money(launch.total)],
  ];
}

import { terms } from './launchReview';
import type { PricingLocale } from './locales';
import type { BasketQuote } from './basketQuote';
const copy:Record<PricingLocale,string> = {
 en:'3 months free on your base plan|Pay the one-time setup fee at signing. Base access is free from signing for up to 10 sites, or 20 total with approval. Starter is limited to 5. Your paid year starts in month 4 if you continue.|Setup at signing|Months 1–3|Rollout in month 4|15 months if you continue|12 months · paid monthly',
 ar:'عرض الإطلاق|الباقة الأساسية مجانًا ٣ أشهر حتى ١٠ فروع أو ٢٠ إجمالًا بموافقة. تُطبق رسوم الإعداد.|عند التوقيع|الأشهر ١–٣|التوسّع في الشهر الرابع|١٥ شهرًا عند الاستمرار|١٢ شهرًا بدفع شهري',
 fr:'Offre de lancement|Forfait de base offert 3 mois pour 10 sites maximum, 20 au total sur accord. Frais de mise en place en sus.|À la signature|Mois 1 à 3|Déploiement au mois 4|15 mois si vous poursuivez|12 mois · paiement mensuel',
 de:'Startangebot|Basistarif 3 Monate kostenlos für bis zu 10 Standorte, mit Genehmigung insgesamt 20. Einrichtung separat.|Bei Abschluss|Monate 1–3|Ausbau im 4. Monat|15 Monate bei Fortsetzung|12 Monate · monatliche Zahlung',
 es:'Oferta de lanzamiento|Plan base gratis 3 meses para hasta 10 locales o 20 en total con aprobación. Alta aparte.|Al firmar|Meses 1–3|Ampliación en el mes 4|15 meses si continúas|12 meses · pago mensual',
 nl:'Introductieaanbod|Basisplan 3 maanden gratis voor maximaal 10 vestigingen, na goedkeuring 20 in totaal. Opstartkosten apart.|Bij ondertekening|Maand 1–3|Uitrol in maand 4|15 maanden bij voortzetting|12 maanden · maandbetaling',
 pt:'Oferta de lançamento|Plano base gratuito por 3 meses para até 10 unidades ou 20 no total com aprovação. Instalação à parte.|Na assinatura|Meses 1–3|Expansão no mês 4|15 meses se continuar|12 meses · pagamento mensal',
 it:'Offerta di lancio|Piano base gratuito per 3 mesi fino a 10 sedi, 20 in totale su approvazione. Avvio a parte.|Alla firma|Mesi 1–3|Estensione al mese 4|15 mesi se prosegui|12 mesi · pagamento mensile',
 pl:'Oferta na start|Plan bazowy bezpłatny przez 3 miesiące do 10 lokali lub łącznie 20 po akceptacji. Wdrożenie osobno.|Przy podpisaniu|Miesiące 1–3|Rozszerzenie w 4. miesiącu|15 miesięcy przy kontynuacji|12 miesięcy · płatność co miesiąc',
 tr:'Lansman teklifi|Temel paket 10 şubeye kadar, onayla toplam 20 şubeye kadar 3 ay ücretsiz. Kurulum ayrı.|İmza sırasında|1–3. aylar|4. ayda genişleme|Devam ederseniz 15 ay|12 ay · aylık ödeme',
 'zh-Hans':'上线优惠|基础套餐免费使用3个月，最多10家门店，获批后总计最多20家。实施费另计。|签约时|第1–3个月|第4个月扩展|继续订阅时的15个月总额|12个月 · 按月付款',
 ja:'導入特典|基本プランは最大10店舗、承認後は合計20店舗まで3か月無料。初期費用は別途。|契約時|1〜3か月目|4か月目の追加導入|継続時の15か月合計|12か月契約・月払い',
 ko:'출시 혜택|기본 요금제 최대 10개 지점, 승인 시 총 20개 지점까지 3개월 무료. 설치비는 별도입니다.|계약 시|1~3개월|4개월 차 확장|계속 이용 시 15개월 합계|12개월 · 매월 결제',
 id:'Penawaran peluncuran|Paket dasar gratis 3 bulan hingga 10 lokasi, atau total 20 dengan persetujuan. Penyiapan terpisah.|Saat tanda tangan|Bulan 1–3|Perluasan bulan ke-4|15 bulan jika lanjut|12 bulan · bayar bulanan',
 vi:'Ưu đãi ra mắt|Miễn phí gói cơ bản 3 tháng cho tối đa 10 cơ sở, tổng cộng 20 nếu được duyệt. Phí triển khai riêng.|Khi ký|Tháng 1–3|Mở rộng tháng 4|15 tháng nếu tiếp tục|12 tháng · trả hằng tháng',
 ro:'Ofertă de lansare|Plan de bază gratuit 3 luni pentru cel mult 10 locații, 20 în total cu aprobare. Instalare separată.|La semnare|Lunile 1–3|Extindere în luna 4|15 luni dacă continuați|12 luni · plată lunară',
 sv:'Lanseringserbjudande|Grundplanen är gratis i 3 månader för upp till 10 enheter, totalt 20 efter godkännande. Startavgift tillkommer.|Vid avtal|Månad 1–3|Utökning månad 4|15 månader vid fortsatt avtal|12 månader · månadsbetalning',
 ms:'Tawaran pelancaran|Pelan asas percuma 3 bulan sehingga 10 lokasi atau jumlah 20 dengan kelulusan. Persediaan berasingan.|Semasa tandatangan|Bulan 1–3|Peluasan bulan ke-4|15 bulan jika diteruskan|12 bulan · bayaran bulanan',
 ru:'Стартовое предложение|Базовый план бесплатно на 3 месяца до 10 точек, при согласовании до 20 всего. Внедрение отдельно.|При подписании|Месяцы 1–3|Расширение в 4-м месяце|15 месяцев при продлении|12 месяцев · оплата ежемесячно',
 az:'Başlanğıc təklifi|Əsas paket 10 məkanadək, təsdiqlə cəmi 20 məkanadək 3 ay pulsuzdur. Quraşdırma ayrıdır.|İmzalananda|1–3-cü aylar|4-cü ayda genişlənmə|Davam etdikdə 15 ay|12 ay · aylıq ödəniş',
 pap:'Oferta di lansamentu|Plan básiko gratis 3 luna pa te 10 lokalidat, òf 20 na total ku aprobashon. Instalashon apart.|Na firma|Luna 1–3|Ekspanshon den luna 4|15 luna si bo sigui|12 luna · pago mensual',
 hi:'लॉन्च ऑफ़र|बेस प्लान 10 स्थानों तक 3 महीने मुफ़्त, मंज़ूरी पर कुल 20 तक। सेटअप अलग।|हस्ताक्षर पर|महीने 1–3|चौथे महीने में विस्तार|जारी रखने पर 15 महीने|12 महीने · मासिक भुगतान',
 ur:'آغاز کی پیشکش|بنیادی پلان 10 مقامات تک 3 ماہ مفت، منظوری پر کل 20 تک۔ سیٹ اپ الگ۔|دستخط پر|ماہ 1–3|چوتھے ماہ میں توسیع|جاری رکھنے پر 15 ماہ|12 ماہ · ماہانہ ادائیگی',
 bn:'উদ্বোধনী অফার|১০টি শাখা পর্যন্ত ৩ মাস বেস প্ল্যান বিনামূল্যে, অনুমোদনে মোট ২০টি। সেটআপ আলাদা।|স্বাক্ষরের সময়|মাস ১–৩|৪র্থ মাসে সম্প্রসারণ|চালু রাখলে ১৫ মাস|১২ মাস · মাসিক পেমেন্ট',
 th:'ข้อเสนอเปิดตัว|แพ็กเกจหลักฟรี 3 เดือน สูงสุด 10 สาขา หรือรวม 20 สาขาเมื่ออนุมัติ ค่าติดตั้งแยกต่างหาก|เมื่อเซ็นสัญญา|เดือน 1–3|ขยายในเดือนที่ 4|รวม 15 เดือนหากใช้ต่อ|12 เดือน · จ่ายรายเดือน',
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
  const [title,offer,signing,months,rollout,total,monthly] = copy[locale].split('|');
  const format = new Intl.NumberFormat(locale);
  const localizedOffer = offer.replace(/10|20|١٠|٢٠|১০|২০/g, n =>
    format.format(['10','١٠','১০'].includes(n) ? terms.standardSites : terms.approvedMaxSites));
  const [sites,options,price] = rates[locale];
  const percent = new Intl.NumberFormat(locale, {style:'percent', maximumFractionDigits:2});
  const share = (n:number) => price.replace('{rate}', percent.format(n/100));
  const detail = [options+' · '+share(terms.launchEligibleAddonPercentOfList),sites+' · '+share(terms.launchExtraSitePercentOfList)];
  return {title,offer:[localizedOffer,...detail].join(' — '),signing,months,rollout,total,monthly};
}
const paidStart:Record<PricingLocale,string> = {
  en:'Month 4 if you continue',ar:'الشهر الرابع عند الاستمرار',fr:'Mois 4 si vous continuez',de:'Monat 4 bei Fortsetzung',es:'Mes 4 si continúas',nl:'Maand 4 als je doorgaat',pt:'Mês 4 se continuar',it:'Mese 4 se continui',pl:'Miesiąc 4 przy kontynuacji',tr:'Devam ederseniz 4. ay','zh-Hans':'如继续订阅，第4个月',ja:'継続する場合の4か月目',ko:'계속 이용 시 4개월 차',id:'Bulan ke-4 jika dilanjutkan',vi:'Tháng thứ 4 nếu tiếp tục',ro:'Luna 4 dacă continui',sv:'Månad 4 om du fortsätter',ms:'Bulan ke-4 jika diteruskan',ru:'4-й месяц при продолжении',az:'Davam etsəniz 4-cü ay',pap:'Luna 4 si bo sigui',hi:'जारी रखने पर चौथा महीना',ur:'جاری رکھنے پر چوتھا مہینہ',bn:'চালিয়ে গেলে চতুর্থ মাস',th:'เดือนที่ 4 หากใช้ต่อ',
};
export function launchRows(launch:NonNullable<BasketQuote['launch']>, locale:PricingLocale, sites:string, perMonth:string, money:(n:number)=>string, payment:string, amount:number, workforceUnknown:boolean) {
  const t = launchCopy(locale);
  const floor = launch.staffUnknown ? '≥ ' : '';
  return [
    [t.signing+' · '+sites+' × '+launch.initial, money(launch.signing)],
    [t.months,floor+money(launch.monthly)+perMonth],
    ...(launch.rollout ? [[t.rollout,money(launch.rollout)]] : []),
    [paidStart[locale]+' · '+payment,(workforceUnknown?'≥ ':'')+money(amount)],
    [t.total,floor+money(launch.total)],
  ];
}

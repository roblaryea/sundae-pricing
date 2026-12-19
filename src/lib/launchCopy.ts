import { terms } from './launchReview';
import type { PricingLocale } from './locales';
import type { BasketQuote } from './basketQuote';
const copy:Record<PricingLocale,string> = {
 en:'3 months free on your base plan|Pay the one-time setup fee at signing. Base access is free from signing for up to 10 sites, or 20 total with approval. Starter is limited to 5. Eligible add-ons and extra sites are half price. Your paid year starts in month 4 if you continue.|Setup at signing|Months 1–3|Rollout in month 4|15 months if you continue|12 months · paid monthly',
 ar:'معاينة الإطلاق|الباقة الأساسية مجانًا ٣ أشهر حتى ١٠ فروع أو ٢٠ إجمالًا بموافقة. الإضافات المؤهلة بنصف السعر. تُطبق رسوم الإعداد.|عند التوقيع|الأشهر ١–٣|التوسّع في الشهر الرابع|١٥ شهرًا عند الاستمرار|١٢ شهرًا بدفع شهري',
 fr:'Aperçu du lancement|Forfait de base offert 3 mois pour 10 sites maximum, 20 au total sur accord. Options éligibles à moitié prix. Frais de mise en place en sus.|À la signature|Mois 1 à 3|Déploiement au mois 4|15 mois si vous poursuivez|12 mois · paiement mensuel',
 de:'Startangebot · Vorschau|Basistarif 3 Monate kostenlos für bis zu 10 Standorte, mit Genehmigung insgesamt 20. Geeignete Extras zum halben Preis. Einrichtung separat.|Bei Abschluss|Monate 1–3|Ausbau im 4. Monat|15 Monate bei Fortsetzung|12 Monate · monatliche Zahlung',
 es:'Vista previa del lanzamiento|Plan base gratis 3 meses para hasta 10 locales o 20 en total con aprobación. Extras elegibles a mitad de precio. Alta aparte.|Al firmar|Meses 1–3|Ampliación en el mes 4|15 meses si continúas|12 meses · pago mensual',
 nl:'Voorbeeld startaanbod|Basisplan 3 maanden gratis voor maximaal 10 vestigingen, na goedkeuring 20 in totaal. Geselecteerde extra’s voor de halve prijs. Opstartkosten apart.|Bij ondertekening|Maand 1–3|Uitrol in maand 4|15 maanden bij voortzetting|12 maanden · maandbetaling',
 pt:'Prévia do lançamento|Plano base gratuito por 3 meses para até 10 unidades ou 20 no total com aprovação. Extras elegíveis a metade do preço. Instalação à parte.|Na assinatura|Meses 1–3|Expansão no mês 4|15 meses se continuar|12 meses · pagamento mensal',
 it:'Anteprima lancio|Piano base gratuito per 3 mesi fino a 10 sedi, 20 in totale su approvazione. Extra idonei a metà prezzo. Avvio a parte.|Alla firma|Mesi 1–3|Estensione al mese 4|15 mesi se prosegui|12 mesi · pagamento mensile',
 pl:'Podgląd oferty|Plan bazowy bezpłatny przez 3 miesiące do 10 lokali lub łącznie 20 po akceptacji. Wybrane dodatki za pół ceny. Wdrożenie osobno.|Przy podpisaniu|Miesiące 1–3|Rozszerzenie w 4. miesiącu|15 miesięcy przy kontynuacji|12 miesięcy · płatność co miesiąc',
 tr:'Başlangıç önizlemesi|Temel paket 10 şubeye kadar, onayla toplam 20 şubeye kadar 3 ay ücretsiz. Uygun ekler yarı fiyatına. Kurulum ayrı.|İmza sırasında|1–3. aylar|4. ayda genişleme|Devam ederseniz 15 ay|12 ay · aylık ödeme',
 'zh-Hans':'启动方案预览|基础套餐免费使用3个月，最多10家门店，获批后总计最多20家。符合条件的附加项半价，实施费另计。|签约时|第1–3个月|第4个月扩展|继续订阅时的15个月总额|12个月 · 按月付款',
 ja:'導入プレビュー|基本プランは最大10店舗、承認後は合計20店舗まで3か月無料。対象オプションは半額。初期費用は別途。|契約時|1〜3か月目|4か月目の追加導入|継続時の15か月合計|12か月契約・月払い',
 ko:'도입 미리보기|기본 요금제 최대 10개 지점, 승인 시 총 20개 지점까지 3개월 무료. 해당 옵션은 반값이며 설치비는 별도입니다.|계약 시|1~3개월|4개월 차 확장|계속 이용 시 15개월 합계|12개월 · 매월 결제',
 id:'Pratinjau peluncuran|Paket dasar gratis 3 bulan hingga 10 lokasi, atau total 20 dengan persetujuan. Tambahan tertentu setengah harga. Penyiapan terpisah.|Saat tanda tangan|Bulan 1–3|Perluasan bulan ke-4|15 bulan jika lanjut|12 bulan · bayar bulanan',
 vi:'Xem trước ưu đãi|Miễn phí gói cơ bản 3 tháng cho tối đa 10 cơ sở, tổng cộng 20 nếu được duyệt. Tiện ích đủ điều kiện giảm 50%. Phí triển khai riêng.|Khi ký|Tháng 1–3|Mở rộng tháng 4|15 tháng nếu tiếp tục|12 tháng · trả hằng tháng',
 ro:'Previzualizare lansare|Plan de bază gratuit 3 luni pentru cel mult 10 locații, 20 în total cu aprobare. Opțiuni eligibile la jumătate de preț. Instalare separată.|La semnare|Lunile 1–3|Extindere în luna 4|15 luni dacă continuați|12 luni · plată lunară',
 sv:'Förhandsvisning|Grundplanen är gratis i 3 månader för upp till 10 enheter, totalt 20 efter godkännande. Utvalda tillägg till halva priset. Startavgift tillkommer.|Vid avtal|Månad 1–3|Utökning månad 4|15 månader vid fortsatt avtal|12 månader · månadsbetalning',
 ms:'Pratonton pelancaran|Pelan asas percuma 3 bulan sehingga 10 lokasi atau jumlah 20 dengan kelulusan. Tambahan yang layak separuh harga. Persediaan berasingan.|Semasa tandatangan|Bulan 1–3|Peluasan bulan ke-4|15 bulan jika diteruskan|12 bulan · bayaran bulanan',
 ru:'Предварительный расчёт|Базовый план бесплатно на 3 месяца до 10 точек, при согласовании до 20 всего. Отдельные дополнения за полцены. Внедрение отдельно.|При подписании|Месяцы 1–3|Расширение в 4-м месяце|15 месяцев при продлении|12 месяцев · оплата ежемесячно',
 az:'İlkin təklif|Əsas paket 10 məkanadək, təsdiqlə cəmi 20 məkanadək 3 ay pulsuzdur. Uyğun əlavələr yarı qiymətədir. Quraşdırma ayrıdır.|İmzalananda|1–3-cü aylar|4-cü ayda genişlənmə|Davam etdikdə 15 ay|12 ay · aylıq ödəniş',
 pap:'Oferta di lansamentu|Plan básiko gratis 3 luna pa te 10 lokalidat, òf 20 na total ku aprobashon. Ekstranan eligibel na mitar di preis. Instalashon apart.|Na firma|Luna 1–3|Ekspanshon den luna 4|15 luna si bo sigui|12 luna · pago mensual',
 hi:'लॉन्च का पूर्वावलोकन|बेस प्लान 10 स्थानों तक 3 महीने मुफ़्त, मंज़ूरी पर कुल 20 तक। पात्र ऐड-ऑन आधी कीमत पर। सेटअप अलग।|हस्ताक्षर पर|महीने 1–3|चौथे महीने में विस्तार|जारी रखने पर 15 महीने|12 महीने · मासिक भुगतान',
 ur:'ابتدائی پیشکش|بنیادی پلان 10 مقامات تک 3 ماہ مفت، منظوری پر کل 20 تک۔ اہل اضافے آدھی قیمت پر۔ سیٹ اپ الگ۔|دستخط پر|ماہ 1–3|چوتھے ماہ میں توسیع|جاری رکھنے پر 15 ماہ|12 ماہ · ماہانہ ادائیگی',
 bn:'প্রাথমিক অফার|১০টি শাখা পর্যন্ত ৩ মাস বেস প্ল্যান বিনামূল্যে, অনুমোদনে মোট ২০টি। যোগ্য অতিরিক্ত সুবিধা অর্ধেক দামে। সেটআপ আলাদা।|স্বাক্ষরের সময়|মাস ১–৩|৪র্থ মাসে সম্প্রসারণ|চালু রাখলে ১৫ মাস|১২ মাস · মাসিক পেমেন্ট',
 th:'ตัวอย่างข้อเสนอ|แพ็กเกจหลักฟรี 3 เดือน สูงสุด 10 สาขา หรือรวม 20 สาขาเมื่ออนุมัติ ส่วนเสริมที่ร่วมรายการครึ่งราคา ค่าติดตั้งแยกต่างหาก|เมื่อเซ็นสัญญา|เดือน 1–3|ขยายในเดือนที่ 4|รวม 15 เดือนหากใช้ต่อ|12 เดือน · จ่ายรายเดือน',
};
export function launchCopy(locale:PricingLocale) {
  const [title,offer,signing,months,rollout,total,monthly] = copy[locale].split('|');
  const format = new Intl.NumberFormat(locale);
  const localizedOffer = offer.replace(/10|20|١٠|٢٠|১০|২০/g, n =>
    format.format(['10','١٠','১০'].includes(n) ? terms.standardSites : terms.approvedMaxSites));
  return {title,offer:localizedOffer,signing,months,rollout,total,monthly};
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

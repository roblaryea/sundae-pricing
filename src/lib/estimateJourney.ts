import type { PricingLocale } from './locales';

export const PLAN = 0;
export const CUSTOMISE = 1;
export const VALUE = 2;
export const REVIEW = 3;

const labels: Record<PricingLocale, [string, string, string, string]> = {
  en: ['Compare costs', 'Skip to estimate', 'Change in monthly spend', 'Current software you could replace'],
  ar: ['مقارنة التكاليف', 'انتقل إلى التقدير', 'التغير في الإنفاق الشهري', 'البرامج الحالية التي يمكنك استبدالها'],
  fr: ['Comparer les coûts', 'Voir directement le devis', 'Écart de dépenses mensuelles', 'Logiciels actuels remplaçables'],
  es: ['Comparar costes', 'Ir a la estimación', 'Cambio en el gasto mensual', 'Software actual que podrías sustituir'],
  de: ['Kosten vergleichen', 'Direkt zur Schätzung', 'Änderung der monatlichen Ausgaben', 'Ersetzbare bestehende Software'],
  nl: ['Kosten vergelijken', 'Direct naar de raming', 'Verschil in maanduitgaven', 'Huidige software die je kunt vervangen'],
  pt: ['Comparar custos', 'Ir à estimativa', 'Variação da despesa mensal', 'Software atual que pode substituir'],
  hi: ['लागत की तुलना करें', 'सीधे अनुमान देखें', 'मासिक खर्च में बदलाव', 'मौजूदा सॉफ़्टवेयर जिसे आप बदल सकते हैं'],
  ur: ['اخراجات کا موازنہ', 'تخمینے پر جائیں', 'ماہانہ خرچ میں تبدیلی', 'موجودہ سافٹ ویئر جسے آپ بدل سکتے ہیں'],
  it: ['Confronta i costi', 'Vai al preventivo', 'Variazione della spesa mensile', 'Software attuale sostituibile'],
  pl: ['Porównaj koszty', 'Przejdź do wyceny', 'Zmiana miesięcznych wydatków', 'Oprogramowanie, które możesz zastąpić'],
  tr: ['Maliyetleri karşılaştır', 'Tahmine geç', 'Aylık harcama farkı', 'Değiştirebileceğiniz mevcut yazılımlar'],
  'zh-Hans': ['比较费用', '直接查看估算', '每月支出变化', '可替换的现有软件'],
  ja: ['費用を比較', '見積もりへ進む', '月額支出の変化', '置き換えられる現在のソフトウェア'],
  ko: ['비용 비교', '견적으로 이동', '월 지출 변화', '교체 가능한 기존 소프트웨어'],
  id: ['Bandingkan biaya', 'Langsung ke estimasi', 'Perubahan biaya bulanan', 'Perangkat lunak yang dapat diganti'],
  vi: ['So sánh chi phí', 'Đến dự toán', 'Thay đổi chi phí hằng tháng', 'Phần mềm hiện tại có thể thay thế'],
  ro: ['Compară costurile', 'Mergi la estimare', 'Diferența de cheltuieli lunare', 'Programe actuale pe care le poți înlocui'],
  sv: ['Jämför kostnader', 'Till uppskattningen', 'Förändring i månadsutgifter', 'Nuvarande program som kan ersättas'],
  bn: ['খরচ তুলনা করুন', 'সরাসরি হিসাব দেখুন', 'মাসিক খরচের পরিবর্তন', 'বর্তমান সফটওয়্যার যা আপনি বদলাতে পারেন'],
  th: ['เปรียบเทียบค่าใช้จ่าย', 'ไปที่ประมาณการ', 'ส่วนต่างค่าใช้จ่ายรายเดือน', 'ซอฟต์แวร์ปัจจุบันที่ทดแทนได้'],
  ms: ['Bandingkan kos', 'Terus ke anggaran', 'Perubahan perbelanjaan bulanan', 'Perisian semasa yang boleh diganti'],
  az: ['Xərcləri müqayisə et', 'Təxminə keç', 'Aylıq xərc fərqi', 'Əvəz edə biləcəyiniz cari proqramlar'],
  ru: ['Сравнить расходы', 'Перейти к расчёту', 'Изменение расходов в месяц', 'Программы, которые можно заменить'],
  pap: ['Kompará gastunan', 'Bai na estimashon', 'Kambio den gastu mensual', 'Software aktual ku bo por remplasá'],
};

export function estimateJourney(locale: PricingLocale) {
  const [compare, skip, change, current] = labels[locale];
  return { compare, skip, change, current };
}

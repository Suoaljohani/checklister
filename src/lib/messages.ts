/** Arabic for the messages the server sends in English. */
const AR: Record<string, string> = {
  "A signature is required": "التوقيع مطلوب",
  "Another employee already has that number": "هذا الرقم مستخدم لموظف آخر",
  "Checklist not found": "القائمة غير موجودة",
  "Incorrect password": "كلمة المرور غير صحيحة",
  "Invalid request": "الطلب غير صحيح",
  "Not allowed": "غير مسموح",
  "Not available": "غير متاح",
  "Not found": "غير موجود",
  "Password must be at least 6 characters": "كلمة المرور 6 أحرف على الأقل",
  "Please enter your name": "اكتب اسمك",
  "Please sign in again": "سجّل الدخول مرة أخرى",
  "Please sign in with your staff account first": "سجّل الدخول بحسابك أولاً",
  "Read the admin's note first": "اقرأ ملاحظة الإدارة أولاً",
  "Record not found": "السجل غير موجود",
  "That link name is already used by another department": "اسم الرابط مستخدم لقسم آخر",
  "The upload didn't finish. Please try again.": "لم يكتمل الرفع، حاول مرة أخرى",
  "This checklist is locked. Enter your password again.": "القائمة مقفلة، أدخل كلمة مرورك مرة أخرى",
  "This report link is not valid": "رابط التقرير غير صالح",
  "This shift is not allowed for your account": "هذا الشفت غير مسموح لحسابك",
  "Too many attempts. Try again in a few minutes.": "محاولات كثيرة، حاول بعد دقائق",
  "Wrong employee number or password": "الرقم الوظيفي أو كلمة المرور غير صحيحة",
  "Wrong password": "كلمة المرور غير صحيحة",
  "Department name is required": "اسم القسم مطلوب",
  "Link name must use English letters or numbers": "اسم الرابط بحروف إنجليزية أو أرقام",
  "Checklist title is required": "عنوان القائمة مطلوب",
  "Choose a department": "اختر القسم",
  "Name is required": "الاسم مطلوب",
  "Employee number is required": "الرقم الوظيفي مطلوب",
  "Password needs at least 4 characters": "كلمة المرور 4 أحرف على الأقل",
  "Allow at least one shift": "اسمح بشفت واحد على الأقل",
  "Choose a photo, a video or text": "اختر صورة أو فيديو أو نصًا",
  "Write the news text": "اكتب نص الخبر",
  "Upload the file first": "ارفع الملف أولاً",
  "Something went wrong": "حدث خطأ، حاول مرة أخرى",
  "Add at least one field": "أضف حقلاً واحدًا على الأقل",
  "Every field needs an English label": "اكتب الاسم الإنجليزي لكل حقل",
  "Allowed shifts are not valid": "الشفتات المسموحة غير صحيحة",
  "Shift settings are not valid": "إعدادات الشفتات غير صحيحة",
  "Unknown shift": "شفت غير معروف",
  "Cover image is not valid": "غلاف الفيديو غير صالح",
  "Could not save the photo": "تعذّر حفظ الصورة",
  "This file type is not supported": "نوع الملف غير مدعوم",
  "Records are created by staff from the checklist page": "السجلات يضيفها الموظفون من صفحة القائمة",
  "The news table is not set up yet (database update 0006).": "الأخبار تحتاج تحديث قاعدة البيانات رقم 0006",
  "Endorsements are not available (database update 0009)": "التسليم يحتاج تحديث قاعدة البيانات رقم 0009",
  "That is your own code. Type the other nurse's code.": "هذا رمزك أنت، اكتب رمز زميلك",
  "This endorsement is already with someone else. Cancel and start again.": "هذا التسليم مع شخص آخر، ألغِه وابدأ من جديد",
  "Wrong or expired code": "الرمز خطأ أو انتهت مدته",
  Unauthorized: "سجّل الدخول مرة أخرى",
  "Signed out": "سجّل الدخول مرة أخرى",
};

/** Messages with a name, a time or a number in them. */
const PATTERNS: [RegExp, string][] = [
  [/^Already checked by (.+) at (.+)$/, "شيّكها $1 الساعة $2"],
  [/^Please take a photo for (.+)$/, "التقط صورة: $1"],
  [/^Outside check time\. Next check: \w+ at (.+)$/, "خارج وقت التشييك، الوقت القادم $1"],
  [/^File is too large \(max (\d+) MB\)$/, "الملف كبير، الحد $1 ميجا"],
  [/^Enter start and end times for shift (\w)$/, "اكتب وقت بداية ونهاية الشفت $1"],
  [/^Shift (\w) must end at a different time than it starts$/, "وقت بداية الشفت $1 نفس وقت نهايته"],
  [/^Shift (\w) is listed twice$/, "الشفت $1 مكرر"],
  [/^Shifts (\w) and (\w) overlap$/, "وقت الشفت $1 يتداخل مع الشفت $2"],
];

function arabic(en: string) {
  if (AR[en]) return AR[en];
  const found = PATTERNS.find(([pattern]) => pattern.test(en));
  return found && en.replace(found[0], found[1]);
}

/** A server message in both languages, or the fallback when the server sent none. */
export function errorText(en: string | undefined, fallback: string) {
  if (!en) return fallback;
  const ar = arabic(en);
  return ar ? `${ar} · ${en}` : en;
}

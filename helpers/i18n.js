/**
 * Arabic versions of the API's error messages.
 * The storefront sends `Accept-Language: ar` when the visitor uses Arabic;
 * the error handler passes every message through translate().
 * Unknown messages fall back to English, so adding a new error never breaks anything.
 */
const EXACT = {
  "Please sign in to continue": "من فضلك سجّلي الدخول للمتابعة",
  "You don't have access to this resource": "ليس لديك صلاحية للوصول",
  "Not found": "غير موجود",
  "Something went wrong": "حدث خطأ ما",
  "Something went wrong. Please try again.": "حدث خطأ ما. حاولي مرة أخرى.",
  "Invalid id": "معرّف غير صالح",
  "Image must be 5 MB or smaller": "يجب ألا يتجاوز حجم الصورة 5 ميجابايت",
  "Request body is too large": "حجم الطلب كبير جدًا",
  "Too many requests. Please slow down.": "طلبات كثيرة جدًا. حاولي بعد قليل.",
  "Too many attempts. Try again in 15 minutes.": "محاولات كثيرة. حاولي بعد 15 دقيقة.",
  "Too many checkout attempts. Try again shortly.": "محاولات طلب كثيرة. حاولي بعد قليل.",
  "Invalid email or password": "البريد الإلكتروني أو كلمة المرور غير صحيحة",
  "An account with this email or user name already exists": "يوجد حساب بهذا البريد أو الاسم بالفعل",
  "Password must be at least 8 characters": "يجب أن تكون كلمة المرور 8 أحرف على الأقل",
  "User name must be at least 3 characters": "يجب أن يكون الاسم 3 أحرف على الأقل",
  "Enter a valid email address": "اكتبي بريدًا إلكترونيًا صحيحًا",
  "Enter a valid phone number": "اكتبي رقم هاتف صحيح",
  "Your cart is empty": "حقيبتك فارغة",
  "Too many items in one order": "عدد القطع كبير جدًا في طلب واحد",
  "A product in your cart is no longer available": "أحد المنتجات في حقيبتك لم يعد متاحًا",
  "Quantity must be at least 1": "يجب أن تكون الكمية 1 على الأقل",
  "Invalid cart item": "عنصر غير صالح في الحقيبة",
  "Invalid product": "منتج غير صالح",
  "Invalid product id": "معرّف منتج غير صالح",
  "Invalid order id": "رقم طلب غير صالح",
  "Invalid address id": "معرّف عنوان غير صالح",
  "Item is not in your cart": "هذا العنصر ليس في حقيبتك",
  "Cart not found": "الحقيبة غير موجودة",
  "Product not found": "المنتج غير موجود",
  "Order not found": "الطلب غير موجود",
  "Address not found": "العنوان غير موجود",
  "Review not found": "التقييم غير موجود",
  "Enter a coupon code": "اكتبي كود الخصم",
  "This coupon code is not valid": "كود الخصم غير صالح",
  "This coupon has expired": "انتهت صلاحية كود الخصم",
  "This coupon has reached its usage limit": "وصل كود الخصم للحد الأقصى من الاستخدام",
  "Choose a rating from 1 to 5 stars": "اختاري تقييمًا من 1 إلى 5 نجوم",
  "Write a short review": "اكتبي تقييمًا قصيرًا",
  "You already reviewed this product": "لقد قيّمتِ هذا المنتج من قبل",
  "You can review products you have ordered": "يمكنك تقييم المنتجات التي طلبتِها فقط",
  "Choose an image to upload": "اختاري صورة للرفع",
  "Only JPG, PNG, WEBP, GIF or AVIF images are allowed": "مسموح فقط بصور JPG أو PNG أو WEBP أو GIF أو AVIF",
  "Product title is required": "اسم المنتج مطلوب",
  "Main product image is required": "الصورة الرئيسية للمنتج مطلوبة",
  "Choose a category": "اختاري القسم",
  "Choose a brand": "اختاري الماركة",
  "Sale price must be lower than the regular price": "يجب أن يكون سعر الخصم أقل من السعر الأصلي",
  "Category name is required": "اسم القسم مطلوب",
  "Brand name is required": "اسم الماركة مطلوب",
  "Banner image and title are required": "صورة البانر والعنوان مطلوبان",
  "This category is used by products. Move or delete them first.": "هذا القسم مستخدم في منتجات. انقليها أو احذفيها أولًا.",
  "This brand is used by products. Move or delete them first.": "هذه الماركة مستخدمة في منتجات. انقليها أو احذفيها أولًا.",
  "Code must be 3-40 letters, numbers, - or _": "يجب أن يتكون الكود من 3 إلى 40 حرفًا أو رقمًا أو - أو _",
  "Discount value must be greater than 0": "يجب أن تكون قيمة الخصم أكبر من 0",
  "Type must be percent or fixed": "النوع يجب أن يكون نسبة أو مبلغًا ثابتًا",
  "A valid URL is required": "مطلوب رابط صحيح",
  "Image URL is required": "رابط الصورة مطلوب",
  "Image not found": "الصورة غير موجودة",
  "Invalid social platform": "منصة غير صالحة",
};

const PATTERNS = [
  [/^Only (\d+) of "(.+)" available$/, (m) => `متاح ${m[1]} فقط من "${m[2]}"`],
  [/^Only (\d+) left of "(.+)"/, (m) => `متبقٍ ${m[1]} فقط من "${m[2]}"`],
  [/^Spend at least (\d+(?:\.\d+)?) EGP to use this coupon$/, (m) => `اشتري بما لا يقل عن ${m[1]} ج.م لاستخدام هذا الكود`],
  [/^You can save up to (\d+) addresses$/, (m) => `يمكنك حفظ حتى ${m[1]} عناوين`],
  [/^A percent discount can.t exceed 100$/i, () => "لا يمكن أن تزيد نسبة الخصم عن 100"],
  [/^Missing required fields: (.+)$/, (m) => `حقول مطلوبة ناقصة: ${m[1]}`],
  [/^This (\w+) is already in use$/, (m) => `قيمة ${m[1]} مستخدمة بالفعل`],
];

function preferredLanguage(req) {
  const header = String(req?.headers?.["accept-language"] || "").toLowerCase();
  return header.startsWith("ar") ? "ar" : "en";
}

function translate(message, lang) {
  if (lang !== "ar" || typeof message !== "string") return message;
  if (EXACT[message]) return EXACT[message];
  for (const [pattern, build] of PATTERNS) {
    const match = message.match(pattern);
    if (match) return build(match);
  }
  return message;
}

module.exports = { translate, preferredLanguage };

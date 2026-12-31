// Luật cho code giao diện: màu chỉ lấy từ packages/ui/src/tokens, chữ chỉ lấy từ file ngôn ngữ, không rẽ nhánh theo từng ngôn ngữ.
// eslint.config.mjs bật luật và chọn thư mục. Kiểm thử: ui-lint.test.mjs.

const HEX = /#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})(?![\p{L}\p{N}_-])/iu;
const COLOR_FUNCTION = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/i;
const NAMED = new RegExp(`(?<![\\w-])(?:${`aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue
  chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgr[ae]y darkgreen darkkhaki darkmagenta darkolivegreen
  darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategr[ae]y darkturquoise darkviolet deeppink deepskyblue dimgr[ae]y dodgerblue
  firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gr[ae]y green greenyellow honeydew hotpink indianred indigo ivory khaki
  lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgr[ae]y lightgreen lightpink lightsalmon
  lightseagreen lightskyblue lightslategr[ae]y lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid
  mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy
  oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple
  rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategr[ae]y snow springgreen
  steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen`.split(/\s+/).join('|')})(?![\\w-])`, 'i');
/** Thuộc tính nhận màu, gồm cả biến CSS tự đặt. */
const COLOR_PROP = /(?:color|shadow|gradient)$|^(?:fill|stroke|background|border|outline|textDecoration|filter|--)/i;
/** Thuộc tính CSS nhận tên tự đặt, có thể trùng tên màu. */
const NOT_COLOR_PROP = /^(?:font|animation|grid|transition|counter|container|view-transition|will-change)/;
/** Chữ hay đi cùng mã màu trong một giá trị CSS. Có chữ khác thì là câu nói, ví dụ "Phòng #101". */
const CSS_WORD = /^(?:thin|medium|thick|solid|dashed|dotted|double|groove|ridge|inset|outset|none|auto|important|transparent|currentcolor|to|at|from|in|top|right|bottom|left|center|circle|ellipse|srgb|oklab|oklch|hsl|px|r?em|deg|turn|vw|vh|m?s)$/i;

/** Mã màu đứng sau tên thuộc tính CSS ("color: #fff", "fill:#fff") hoặc trong ngoặc vuông ("bg-[#fff]"). "Order: #1234" thì không phải. */
const CSS_PLACE = new RegExp(String.raw`(?:(?:(?:color|fill|stroke|shadow|background[\w-]*|border[\w-]*|outline)\s*:|(?:gradient|shadow)\()[^:]*|\w:|\[)${HEX.source}`, 'iu');

const VISIBLE = 'label|title|subtitle|description|text|message|placeholder|hint';
const VISIBLE_FIELD = new RegExp(`^(?:${VISIBLE})$`);
const VISIBLE_ATTRIBUTE = new RegExp(`^(?:${VISIBLE}|alt|legend|error|aria-(?:label|description|valuetext|roledescription|placeholder)|accessibility(?:Label|Hint))$`);
const WORDS = /[\p{L}\p{N}]/u;
/** đ, hoặc nguyên âm mang dấu tiếng Việt. So trên chuỗi đã tách dấu (NFD). */
const VIETNAMESE = /đ|[aeiouy][\u0300-\u0303\u0306\u0309\u031b\u0323]/i;

/** Ngôn ngữ đang mở và sắp mở (docs/QUYET-DINH.md). Kiểm thử bắt danh sách này gồm đủ `languages` của packages/contracts; không import thẳng vì Node 22.13 chưa đọc được file .ts. */
export const LANGUAGE_CODES = ['vi', 'en', 'zh', 'ko', 'ru', 'fr', 'de'];
/** Gồm cả "en-US", "en_US", "en-us", "zh-Hant", "en-". */
const LANGUAGE = new RegExp(`^(?:${LANGUAGE_CODES.join('|')})(?:[-_](?:[A-Z]\\w*|[a-z]{2})?)?$`);

const colorMessage = 'Không viết thẳng mã màu. Web dùng var(--color-...), app dùng colors từ @rider-trip/ui/tokens.';
const textMessage = 'Không viết thẳng chữ hiển thị. Đưa vào file ngôn ngữ: file tên messages.ts, hoặc file trong thư mục messages/ (messages/vi.ts, messages/en.ts).';
const languageMessage = 'Không rẽ nhánh theo từng ngôn ngữ, mở thêm ngôn ngữ là sai. Đưa phần khác nhau vào file ngôn ngữ, hoặc bảng Record<Language, ...>.';

/** @type {(text: string) => boolean} Có tên màu, không tính tên nằm trong url(...) hay trong chuỗi con. */
const hasNamedColor = (text) => NAMED.test(text.replace(/url\([^)]*\)|"[^"]*"|'[^']*'/g, ''));

/** @type {(text: string) => boolean} */
function hasColorCode(text) {
  if (COLOR_FUNCTION.test(text)) return true;
  if (!HEX.test(text)) return false;
  // Có { hoặc ; là cả đoạn CSS. Còn lại: bỏ mã màu, tên hàm, tên biến rồi xem có chữ nào không thuộc về CSS.
  const words = text.replace(new RegExp(HEX, 'giu'), ' ').replace(/[a-z-]+\(|--[\w-]+/gi, ' ').match(/\p{L}+/gu) ?? [];
  return /[{;]/.test(text) || CSS_PLACE.test(text) || words.every((word) => CSS_WORD.test(word));
}

/**
 * Các mẩu chữ có thể thành kết quả của một biểu thức: gồm cả hai nhánh của ?:, ||, &&, + và phần chữ trong `...`.
 * @type {(node: any) => { node: any, text: string }[]}
 */
function textsOf(node) {
  switch (node?.type) {
    case 'Literal': return [{ node, text: node.regex ? '' : String(node.value) }];
    case 'TemplateLiteral': return node.quasis.map((/** @type {any} */ part) => ({ node: part, text: part.value.raw }));
    case 'ConditionalExpression': return [node.consequent, node.alternate].flatMap(textsOf);
    case 'LogicalExpression': return [node.left, node.right].flatMap(textsOf);
    case 'BinaryExpression': return node.operator === '+' ? [node.left, node.right].flatMap(textsOf) : [];
    case 'ArrayExpression': return node.elements.flatMap(textsOf);
    case 'AssignmentPattern': return textsOf(node.right); // Giá trị mặc định: ({ title = '...' }) => ...
    case 'JSXExpressionContainer': case 'TSAsExpression': case 'TSSatisfiesExpression': case 'TSNonNullExpression': return textsOf(node.expression);
    default: return [];
  }
}

/** @type {(node: any) => string} */
const keyOf = ({ key }) => String(key.name ?? key.value);

/** @type {import('eslint').Rule.RuleModule} */
const noRawColor = {
  // names: false thì chỉ bắt mã màu. Dành cho file ngôn ngữ, nơi { color: 'Red' } là chữ để đọc.
  meta: { type: 'problem', schema: [{ type: 'object', properties: { names: { type: 'boolean' } }, additionalProperties: false }] },
  create(context) {
    /** @type {(node: any, text: unknown) => void} */
    const check = (node, text) => {
      if (typeof text === 'string' && hasColorCode(text)) context.report({ node, message: colorMessage });
    };
    // Tên màu tiếng Anh như "white" chỉ bắt ở chỗ chắc chắn là màu.
    /** @type {(name: string, value: any) => void} */
    const checkNamed = (name, value) => {
      if (context.options[0]?.names === false || !COLOR_PROP.test(name)) return;
      for (const { node, text } of textsOf(value)) if (hasNamedColor(text) && !hasColorCode(text)) context.report({ node, message: colorMessage });
    };
    return {
      Literal: (node) => check(node, node.value),
      TemplateElement: (node) => check(node, node.value.raw),
      Property: (/** @type {any} */ node) => checkNamed(keyOf(node), node.value),
      JSXAttribute: (/** @type {any} */ node) => checkNamed(String(node.name.name), node.value),
    };
  },
};

/** @type {(node: any) => boolean} Chữ cho người lập trình đọc: throw ..., new ...Error(...), console.*(...). */
const forDeveloper = (node) => !!node && (node.type === 'ThrowStatement' || (node.type === 'NewExpression' && /Error$/.test(node.callee.name))
  || (node.type === 'CallExpression' && node.callee.object?.name === 'console') || forDeveloper(node.parent));

/** @type {import('eslint').Rule.RuleModule} */
const noRawText = {
  meta: { type: 'problem', schema: [] },
  create(context) {
    /** @type {(value: any) => void} */
    const check = (value) => {
      for (const { node, text } of textsOf(value)) if (WORDS.test(text) && (node.type !== 'Literal' || typeof node.value === 'string')) report(node);
    };
    const reported = new Set();
    /** @type {(node: any) => void} */
    const report = (node) => {
      if (!reported.has(node)) context.report({ node, message: textMessage });
      reported.add(node);
    };
    // Không cần biết chữ nằm ở prop hay hàm nào: có dấu tiếng Việt thì là chữ cho người đọc. Chú thích trong đoạn CSS thì không.
    /** @type {(node: any, text: unknown) => void} */
    const checkVietnamese = (node, text) => {
      if (typeof text === 'string' && VIETNAMESE.test(text.replace(/\/\*[\s\S]*?\*\//g, '').normalize('NFD')) && !forDeveloper(node)) report(node);
    };
    return {
      Literal: (node) => checkVietnamese(node, node.value),
      TemplateElement: (node) => checkVietnamese(node, node.value.cooked),
      JSXText: (/** @type {any} */ node) => {
        if (WORDS.test(node.value)) report(node);
      },
      ':matches(JSXElement, JSXFragment) > JSXExpressionContainer': (/** @type {any} */ node) => typeof node.expression.value === 'number' ? report(node) : check(node),
      JSXAttribute: (/** @type {any} */ node) => {
        // <Image placeholder="blur"> của Next.js là chế độ hiện ảnh, không phải chữ.
        if (node.name.name === 'placeholder' && /^(?:blur|empty)$/.test(node.value?.value)) return;
        if (VISIBLE_ATTRIBUTE.test(node.name.name)) check(node.value);
      },
      Property: (/** @type {any} */ node) => {
        if (VISIBLE_FIELD.test(keyOf(node))) check(node.value);
      },
      // alert(...), window.alert(...), Alert.alert(...) của React Native.
      ':matches(CallExpression[callee.name="alert"], CallExpression[callee.property.name="alert"])': (/** @type {any} */ node) => node.arguments.forEach(check),
    };
  },
};

/** @type {import('eslint').Rule.RuleModule} */
const noLanguageBranch = {
  meta: { type: 'problem', schema: [] },
  create(context) {
    /** @type {(node: any, values: any[]) => void} */
    const check = (node, values) => {
      if (values.flatMap(textsOf).some(({ text }) => LANGUAGE.test(text))) context.report({ node, message: languageMessage });
    };
    return {
      'BinaryExpression[operator=/^[!=]==?$/]': (/** @type {any} */ node) => check(node, [node.left, node.right]),
      SwitchCase: (/** @type {any} */ node) => check(node, [node.test]),
      'CallExpression[callee.property.name=/^(?:includes|indexOf|startsWith)$/]': (/** @type {any} */ node) => check(node, [node.callee.object, ...node.arguments]),
    };
  },
};

/** @type {any} Luật cho file CSS, chạy với ngôn ngữ của @eslint/css. */
const noRawCssColor = {
  meta: { type: 'problem', schema: [], languages: ['css/css'] },
  create(/** @type {any} */ context) {
    return {
      Declaration: (/** @type {any} */ node) => {
        const value = context.sourceCode.getText(node.value).replace(/"[^"]*"|'[^']*'|url\([^)]*\)/g, '');
        if (HEX.test(value) || COLOR_FUNCTION.test(value) || (!NOT_COLOR_PROP.test(node.property) && hasNamedColor(value))) {
          context.report({ node, message: colorMessage });
        }
      },
    };
  },
};

export default { rules: { 'no-raw-color': noRawColor, 'no-raw-text': noRawText, 'no-raw-css-color': noRawCssColor, 'no-language-branch': noLanguageBranch } };

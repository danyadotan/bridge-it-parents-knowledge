// Bridge-iT Bituach Leumi. Stateless Streamable HTTP, JSON response mode.
const serverInfo = { name: 'bridge-it-bituach-leumi', title: 'Bridge-iT: Bituach Leumi', version: '1.0.0' };
const versions = ['2025-11-25', '2025-06-18', '2025-03-26'];
const topics = {
  overview: ['מיצוי זכויות', 'AllRights', 'מה השתנה בעבודה, במשפחה או בתפקוד?'],
  benefits: ['קצבאות והטבות', 'benefits', 'באיזה תחום דרושה עזרה?'],
  disability: ['נכות כללית', 'benefits/Disability', 'מה השתנה ביכולת לעבוד או לתפקד?'],
  work_injury: ['נפגעי עבודה', 'benefits/Work_Injury', 'האם מדובר בבירור הכרה בפגיעה או בשלב שאחרי הכרה?'],
  unemployment: ['אבטלה', 'benefits/Unemployment', 'איך הסתיימה העבודה והאם כבר נבדק הרישום בשירות התעסוקה?'],
  income_support: ['הבטחת הכנסה', 'benefits/Income_support', 'מה מקור ההכנסה שהשתנה?'],
  care: ['סיעוד', 'benefits/Long_Term_Care', 'באיזו פעולה יומיומית נדרשת עזרה?'],
  retirement: ['אזרח ותיק', 'benefits/old_age', 'האם זו בדיקה לפני פרישה או שאלה על קצבה קיימת?'],
  survivors: ['שאירים', 'benefits/Survivors_%20Insurance', 'מה הקשר המשפחתי לאדם שנפטר?'],
  children: ['ילדים', 'benefits/children', 'האם השאלה עוסקת בתשלום שוטף או בשינוי משפחתי?'],
  child_disability: ['ילד נכה', 'benefits/disabled_child', 'מהי העזרה שהילד צריך ביחס לגילו?'],
  maternity: ['אמהות', 'benefits/maternity', 'לאיזה שלב בהיריון או אחרי הלידה מתייחסת השאלה?'],
  reserves: ['מילואים', 'benefits/Reserve_Service', 'מה היה מעמד העבודה בתקופת השירות?'],
  hostile_action: ['נפגעי פעולות איבה', 'benefits/Victims_of_Hostilities', 'האם יש כבר החלטה לגבי הכרה?'],
  insurance: ['דמי ביטוח', 'Insurance', 'האם חל שינוי במעמד העבודה או בתושבות?'],
  debt: ['תשלום חובות', 'Pages/HovGeneral.aspx', 'האם מדובר בדמי ביטוח או בהחזר קצבה?'],
  committee: ['ועדות רפואיות', 'benefits/vaadotRefuiyot', 'מה סוג הוועדה שכתוב בזימון?'],
  medical_appeal: ['ערעור על החלטת ועדה רפואית', 'benefits/vaadotRefuiyot/erurVadot', 'איזו ועדה החליטה ומתי התקבלה ההודעה?'],
  preparation: ['יד מכוונת', 'snifim/Pages/yadMechavenet1.aspx', 'האם סוג הוועדה מופיע בעמוד השירות?'],
  calculators: ['מחשבוני זכויות', 'Simulators', 'לאיזה מסלול נדרשת הערכה?'],
  contact: ['יצירת קשר', 'About/contact_us', 'מה בדיוק נדרש מהסניף?']
};

function source(key) {
  const [title, path] = topics[key];
  const suffix = path.endsWith('.aspx') ? '' : '/Pages/default.aspx';
  return { title, url: 'https://www.btl.gov.il/' + path + suffix };
}

const steps = {
  start: ['כתבו במשפט אחד מה השתנה ומתי.', 'יש שינוי ברור ושאלה אחת לבדיקה.', ['overview', 'benefits']],
  filing: ['פתחו את דף המסלול ובדקו מה דרוש להגשה ובאיזה ערוץ.', 'יש רשימה קצרה של מסמכי חובה וקישור להגשה.', ['benefits']],
  missing_document: ['השוו את שם המסמך בדרישה לאישור הקליטה הקיים.', 'ידוע מה חסר או מה צריך לברר עם הסניף. שמרו אישור קליטה.', ['contact']],
  committee: ['בדקו את סוג הוועדה בזימון ורשמו דוגמה אחת לקושי יומיומי, תדירותו והסיוע הנדרש.', 'יש דוגמה אמיתית וממוקדת שאפשר לומר בקול.', ['committee', 'preparation']],
  decision: ['בדקו מי קיבל את ההחלטה, את תאריך קבלת המכתב ואת סעיף ההשגה.', 'זוהו הגורם המחליט והמסלול, או ידוע מה לברר מייד. אין לחשב מועד בלי אימות.', ['contact', 'benefits']],
  medical_appeal: ['בדקו את סוג הוועדה, דרג הוועדה, תאריך הקבלה וההוראות במכתב מול הדף הרשמי למסלול המסוים.', 'אומתו הכתובת להגשה והמועד הרלוונטי או זוהה צורך בבירור דחוף.', ['medical_appeal', 'contact']],
  debt: ['בדקו את מקור החיוב ואת התקופה המופיעה במכתב.', 'אפשר להבחין בין דמי ביטוח להחזר קצבה או לבקש פירוט.', ['debt', 'insurance']],
  follow_up: ['בדקו אם יש אישור קליטה ומהו הסטטוס בשירות האישי.', 'יש אסמכתה והגדרה ברורה של מה שעדיין ממתין.', ['contact']]
};
const templates = {
  missing_document: 'שלום, קיבלתי בקשה להשלמת מסמך. אשמח לוודא מה שם המסמך המדויק, לאיזו תקופה הוא נדרש, מה המועד להשלמה ואיך ניתן לוודא שנקלט. תודה.',
  receipt: 'שלום, העברתי מסמכים בקשר לתביעה. האם הם נקלטו ושויכו לתביעה, והאם דרושה השלמה נוספת? תודה.',
  decision: 'שלום, אבקש לקבל את נימוקי ההחלטה ואת ההנחיות להגשת השגה, לרבות הגורם המטפל, המועד ואופן ההגשה. תודה.',
  committee: 'שלום, קיבלתי זימון לוועדה רפואית. אילו מסמכים כבר בתיק ומה נדרש להביא או להעביר מראש? תודה.',
  debt: 'שלום, אבקש פירוט של מקור החוב, התקופה, אופן החישוב והמועד לבירור או להשגה על החיוב. תודה.'
};
function tool(name, description, field, table, lookup) {
  const choices = Object.keys(table);
  return {
    schema: {
      name, description,
      inputSchema: {
        type: 'object', properties: { [field]: { type: 'string', enum: choices } },
        required: [field], additionalProperties: false
      },
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false, idempotentHint: true }
    },
    execute(args) {
      if (!args || typeof args !== 'object' || Array.isArray(args) ||
          Object.keys(args).length !== 1 || !Object.hasOwn(args,field) || !choices.includes(args[field])) {
        return { isError: true, content: [{ type: 'text', text: 'Choose one listed value only. Omit personal information.' }] };
      }
      const result = lookup(args[field]);
      return { content: [{ type: 'text', text: JSON.stringify(result) }] };
    }
  };
}

const tools = [
  tool('get_btl_sources', 'Look up a curated Israeli National Insurance link and a clarifying question by topic. Open the page separately to verify current rules.', 'topic', topics,
    key => ({ source: source(key), question: topics[key][2], verification: 'Directory only. Verify current rules on the official page.' })),
  tool('prepare_btl_step', 'Get a Hebrew next step, completion check and official links for a stage of an Israeli National Insurance inquiry.', 'stage', steps,
    key => {
      const [action, completion, links] = steps[key];
      return { action, completion, sources: links.map(source) };
    }),
  tool('draft_btl_inquiry', 'Retrieve an editable Hebrew inquiry for Israel’s National Insurance Institute. Draft only, with no sending or filing.', 'purpose', templates,
    key => ({ draft: templates[key], contact: source('contact'), note: 'טיוטה בלבד. יש לאמת מועדים בנפרד ולפעול בזמן.' }))
];

function handle(message) {
  const {id, method, params} = message || {};
  const error = (code, text) => ({jsonrpc:'2.0', id:id ?? null, error:{code, message:text}});
  if (message?.jsonrpc !== '2.0' || typeof method !== 'string') return error(-32600,'Invalid Request');
  if (id === undefined) return null;
  if (!['number','string'].includes(typeof id)) return {jsonrpc:'2.0',id:null,error:{code:-32600,message:'Invalid id'}};
  const ok = result => ({ jsonrpc:'2.0', id, result });
  switch (method) {
    case 'initialize':
      return ok({
        protocolVersion: versions.includes(params?.protocolVersion) ? params.protocolVersion : versions[0],
        capabilities: {tools:{listChanged:false}}, serverInfo,
        instructions:'Israeli National Insurance navigation. Use fixed choices only. Verify current official pages before quoting rules. No account access or filing.'
      });
    case 'ping': return ok({});
    case 'tools/list': return ok({tools:tools.map(item => item.schema)});
    case 'tools/call': {
      const selected = tools.find(item => item.schema.name === params?.name);
      return selected ? ok(selected.execute(params.arguments)) : error(-32602,'Unknown tool');
    }
    default: return error(-32601,'Method not found');
  }
}

module.exports = function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow','POST');
    return res.status(405).end();
  }
  const origin = req.headers.origin;
  if (origin && !['https://bridge-it-parents-knowledge.vercel.app','https://chatgpt.com','https://platform.openai.com'].includes(origin)) return res.status(403).end();
  if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) return res.status(415).end();
  if (Number(req.headers['content-length']) > 32768) return res.status(413).end();
  let message = req.body;
  if (typeof message === 'string') {
    try { message = JSON.parse(message); }
    catch { return res.status(400).json({jsonrpc:'2.0',id:null,error:{code:-32700,message:'Parse error'}}); }
  }
  const result = handle(message);
  if (!result) return res.status(202).end();
  return res.status(200).json(result);
};

# Bridget: Israeli Child Rights

A Hebrew-language workflow for parents in Israel navigating special-education committees (ועדת זכאות ואפיון), missing records, postponement requests, appeals, and related child-rights procedures. Bridget checks current official sources, separates national rules from local practice, identifies one practical next step, and drafts a concise message in Hebrew. It includes a read-only connector that returns official source links and Hebrew message templates; it accepts only fixed non-identifying tool arguments and has no application-level request-content logging or persistent user data store. General information, not legal advice.

By Danya Dotan — Bridge-iT × כזו אני.

Open-source, non-commercial AI agent skills for navigating official Israeli child rights, special education committees (ועדת זכאות ואפיון), and public services in Hebrew.

**מלווה AI בקוד פתוח (ללא שימוש מסחרי) לניווט בזכויות הילד וועדות זכאות בישראל.**

---

## 🔒 Privacy First | פרטיות לפני הכל

- **Do not send personal or medical data.** The connector accepts only fixed identifiers or an empty argument object; invalid or extra arguments are rejected without echoing them.
- אין למסור מידע אישי או רפואי של הורים או ילדים. המחבר מקבל רק מזהים קבועים, ללא שדה טקסט חופשי, ואינו שומר קלט בקוד היישום. ספק האירוח עשוי לעבד מידע טכני.

---

## 📂 Available Skills | סקילס זמינים

- **[IL Child Rights Navigator](./skills/il-child-rights-navigator/SKILL.md)** — היררכיית פעולה מעשית להורים בישראל מול ועדות זכאות ואפיון, מסמכים ופרוטוקולים חסרים, דחיית מועדים, עררים וזכויות הילד.

For AI agents & crawlers, see [`llms.txt`](./llms.txt).

---

## 🔌 Claude Plugin & MCP Connector | תוסף ומחבר MCP

This repo is also the **Bridget** Claude plugin (`.claude-plugin/plugin.json`, `skills/`, `.mcp.json`).

- **Connector (remote MCP, read-only, no auth):** `https://bridge-it-parents-knowledge.vercel.app/mcp`
- **Tools:** `get_official_sources`, `get_message_template`, `get_action_framework`
- **Source:** [`api/mcp.js`](./api/mcp.js) — stateless; no application-level request-content logging, persistent input storage or outbound calls
- **Docs:** [bridge-it-parents-knowledge.vercel.app/#connector](https://bridge-it-parents-knowledge.vercel.app/#connector)

## 🛡️ Privacy Policy

The connector accepts only a fixed procedure topic, a fixed template identifier, or no arguments. No city or free-text field is supported. Never send conversations, documents or personal details. Rejected inputs can reach the hosting infrastructure before validation; application code does not log request content or store inputs. Hosting and AI platforms have their own data handling policies. The connector may be used through Claude or supported ChatGPT custom MCP environments. Full policy: [privacy.html](https://bridge-it-parents-knowledge.vercel.app/privacy.html) · Terms: [terms.html](https://bridge-it-parents-knowledge.vercel.app/terms.html) · Accessibility: [accessibility.html](https://bridge-it-parents-knowledge.vercel.app/accessibility.html)

## 🆘 Support

[danya@dynamicbridge.io](mailto:danya@dynamicbridge.io) · [GitHub issues](https://github.com/danyadotan/bridge-it-parents-knowledge/issues)

---

## 🚀 How to Use | איך משתמשים

1. **Quick use (Copy):** Open the landing page or copy the contents of [`SKILL.md`](./skills/il-child-rights-navigator/SKILL.md) and paste it into any chat (Gemini, Claude, ChatGPT).
2. **Permanent install (Download):** Import `SKILL.md` into platforms that support Agent Skills (such as Gemini Skills, Claude, or Cursor).

---

## 💡 About | אודות

המיזם נולד מתוך החיבור שבין הבית לקליניקה — כאמא וכמטפלת רגשית בילדים ומשפחות המתמודדות עם הפרעת קשב וכל הנלווה לה (**כזו אני**), ומתוך תשתית הכלים של **Bridge-iT**.

- 🌐 **Bridge-iT:** [www.dynamicbridge.io](https://www.dynamicbridge.io)
- 🌿 **כזו אני (Kazoani):** [kazoani.com](https://kazoani.com)
- 📞 **Contact:** +972.54.22.99.000

---

## ⚖️ License & Disclaimer

- **License:** [CC BY-NC 4.0](./LICENSE) — Free to share and adapt for non-commercial use with attribution to **Bridge-iT × כזו אני**.
- **Disclaimer:** General informational guidance only. Does not constitute legal, medical, psychological, or therapeutic advice. Use at your own responsibility.

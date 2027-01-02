# dsh-local-ai

**Ollama को DeepSeek Harness से जोड़ें ताकि स्थानीय मॉडल प्रथम-श्रेणी के रूट करने योग्य प्रदाता बन जाएं — अनुरोध नियम के अनुसार स्थानीय रूप से जाते हैं और विफल होने पर क्लाउड पर फ़ॉलबैक करते हैं।**

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · **हिन्दी** · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md) · [त्वरित शुरुआत](#त्वरित-शुरुआत) · [कॉन्फ़िगरेशन](#कॉन्फ़िगरेशन) · [सामान्य प्रश्न](#सामान्य-प्रश्न)

[![npm](https://img.shields.io/npm/v/dsh-local-ai?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-local-ai) [![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-local-ai/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-local-ai/actions/workflows/ci.yml) [![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE) [![npm downloads](https://img.shields.io/npm/dm/dsh-local-ai?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-local-ai) [![dshfind](https://dshfind.com/api/badge/PerryLink/dsh-local-ai?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-local-ai?ref=badge)

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0` (सत्यापित `0.1.2-rc.1` से `0.4.0-rc.1`) · Node `>=24.9.0 <25 || >=26.13.1` · Apache-2.0 · कम्युनिटी प्लगइन, DeepSeek से संबद्ध नहीं
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm कुल डाउनलोड: **25,858** (2026-08-17 से 2026-12-21, [आधिकारिक API](https://api.npmjs.org/downloads/point/2026-08-17:2026-12-21/dsh-local-ai); npm आधिकारिक गणना, CI/मिरर/बॉट सहित)
<!-- /automd:npm-downloads -->

![dsh-local-ai real tool-result card](docs/assets/dsh-local-ai-tool-card-2026-12-13.png)

*वास्तविक टूल-परिणाम कार्ड (2026-12-13, DSH `dsh-v0.3.0-rc.1`): `ollama_list` 3 स्थानीय मॉडल सूचीबद्ध करता है (कुल 6.6 GB, `llama3.2:3b` चल रहा है); उसी टर्न में `ollama_show` (3.2B / Q4_K_M / संदर्भ 131072) और `ollama_health` (API ok v0.5.1, प्रक्रिया नहीं मिली) भी चले।*

## अवलोकन

`dsh-local-ai` DeepSeek Harness के लिए एक हेडलेस, होस्ट-ओनली स्थानीय-मॉडल प्लगइन है। यह `ctx.llm.registerAdapter` के माध्यम से Ollama और किसी भी OpenAI-संगत स्थानीय सर्वर (LM Studio, vLLM, llama.cpp) को प्रथम-श्रेणी प्रदाता के रूप में पंजीकृत करता है, पाँच मॉडल-प्रबंधन टूल और `/ollama` स्थिति कमांड प्रदान करता है, और कार्य उद्देश्य या कीवर्ड के अनुसार अनुरोधों को स्थानीय रूप से रूट करता है।

यदि कोई स्थानीय बैकएंड अनुपलब्ध है या पहला टोकन उत्सर्जित करने से पहले टाइमआउट हो जाता है, तो राउटर स्वच्छ रूप से क्लाउड पर फ़ॉलबैक करता है ताकि ऑफ़लाइन डेमन कभी सत्र को न तोड़े।

## त्वरित शुरुआत

### 1. इंस्टॉल करें

```sh
dsh plugin --profile <name> add dsh-local-ai
```

### 2. स्थानीय बैकएंड और रूटिंग नियम कॉन्फ़िगर करें (वैकल्पिक)

डिफ़ॉल्ट रूप से प्लगइन `http://127.0.0.1:11434` को लक्षित करता है और स्वतः कुछ भी रूट नहीं करता (`route: []`)। अपने प्रोफ़ाइल पैच में रूटिंग नियम या OpenAI-संगत बैकएंड जोड़ें:

```yaml
- insert:
    - id: dsh-local-ai
      name: dsh-local-ai
      config:
        baseURL: http://127.0.0.1:11434
        backends:
          - name: lmstudio
            baseURL: http://127.0.0.1:1234/v1
        route:
          - model: llama3.2
            keywords: ["confidential", "offline"]
          - model: qwen2.5-7b
            provider: openai:lmstudio
            always: true
```

### 3. स्थानीय मॉडल स्थिति जांचें

प्रोफ़ाइल पुनरारंभ करें और `/ollama` चलाएं, या एजेंट से `ollama_list` और `ollama_health` कॉल करने को कहें।

## मुख्य क्षमताएँ

- **प्रथम-श्रेणी के स्थानीय `LlmAdapter` प्रदाता**: `ctx.llm.registerAdapter` के माध्यम से `ollama` तथा प्रत्येक कॉन्फ़िगर किए गए OpenAI-संगत बैकएंड (LM Studio, vLLM, llama.cpp) के लिए `openai:<name>` पंजीकृत करता है।
- **स्वचालित फ़ॉलबैक के साथ नियम-आधारित रूटिंग**: `purpose` (`compaction` / `session-title`), केस-इनसेंसिटिव `keywords`, या `always` द्वारा अनुरोधों का मिलान करता है, और पहले टोकन से पहले स्थानीय कॉल विफल होने पर `next()` के जरिए फ़ॉलबैक करता है।
- **पाँच मॉडल-प्रबंधन टूल**: खोज, निरीक्षण, पुलिंग, सफ़ाई और निदान के लिए `ollama_list`, `ollama_show`, `ollama_pull`, `ollama_remove` और `ollama_health` शामिल हैं।
- **वन-शॉट स्थिति कमांड**: `/ollama` डेमन बंद होने पर भी त्रुटि फेंके बिना सर्वोत्तम-प्रयास के आधार पर API स्वास्थ्य, चल रहे मॉडल, इंस्टॉल की गई सूची और रूटिंग स्थिति रिपोर्ट करता है।
- **समवर्तीता और टाइमआउट नियंत्रण**: मानक `requestTimeoutMs` को लंबे चलने वाले `compactionTimeoutMs` से अलग करता है, और `maxConcurrentRequests` व `queueTimeoutMs` से समवर्ती GPU/RAM लोड सीमित करता है।
- **फ़ेल-क्लोज़्ड अनुमोदन और संपादित आउटपुट**: `modelChangeApproval: true` उपयोगकर्ता अनुमोदन के पीछे `ollama_pull` और `ollama_remove` को नियंत्रित करता है; सभी त्रुटियाँ और एंडपॉइंट स्ट्रिंग userinfo, गुप्त क्वेरी पैरामीटर और नियंत्रण वर्ण हटाती हैं।

## यह कैसे काम करता है

![dsh-local-ai workflow](docs/assets/dsh-local-ai-flow-v5-light.svg)

स्टार्टअप पर प्लगइन `ctx.llm` के साथ `ollama` और `openai:<name>` एडाप्टर पंजीकृत करता है और `route` के लिए रूटिंग लिसनर जोड़ता है। प्रत्येक अनुरोध पहला मेल खाने वाला नियम लेता है और सीमित समवर्तीता कतार में प्रवेश करता है। पहले डेल्टा से पहले की कोई भी विफलता क्लाउड फ़ॉलबैक के लिए `next()` को सौंप दी जाती है (स्पष्ट `IMAGE_OFFLOAD_REQUIRED` त्रुटियों को छोड़कर)।

## कमांड, टूल और UI

| सतह | प्रकार | उद्देश्य |
|---|---|---|
| `/ollama` | कमांड | Ollama API स्वास्थ्य, चल रहे मॉडल और स्थानीय सूची का सर्वोत्तम-प्रयास अवलोकन |
| `ollama_list` | टूल | इंस्टॉल किए गए Ollama मॉडल, डिस्क आकार और चल रही स्थिति सूचीबद्ध करें |
| `ollama_show` | टूल | किसी मॉडल के पैरामीटर गणना, क्वांटाइज़ेशन और संदर्भ विंडो का निरीक्षण करें |
| `ollama_pull` | टूल | Ollama मॉडल पुल करें (डिफ़ॉल्ट रूप से `modelChangeApproval` द्वारा नियंत्रित) |
| `ollama_remove` | टूल | स्थानीय Ollama मॉडल हटाएं (डिफ़ॉल्ट रूप से `modelChangeApproval` द्वारा नियंत्रित) |
| `ollama_health` | टूल | Ollama HTTP API पहुंच, संस्करण और स्थानीय प्रक्रिया स्थिति जांचें |
| `ollama` / `openai:<name>` | LlmAdapter | उपयोगकर्ताओं या रूटिंग नियमों द्वारा चयन योग्य प्रथम-श्रेणी स्थानीय मॉडल प्रदाता |

## कॉन्फ़िगरेशन

11 सबसे सामान्य कुंजियाँ नीचे दिखाई गई हैं; नेस्टेड `models[]`, `backends[]` और `route[]` फ़ील्ड सहित सभी 30 कुंजियों के लिए [docs/configuration.md](docs/configuration.md) देखें।

| कुंजी | डिफ़ॉल्ट | अर्थ |
|---|---|---|
| `baseURL` | `http://127.0.0.1:11434` | Ollama HTTP सर्वर बेस URL |
| `requestTimeoutMs` | `30000` | मानक इन्फ़रेंस और API कॉल के लिए मिलीसेकंड में टाइमआउट |
| `compactionTimeoutMs` | `1800000` | सत्र `compaction` अनुरोधों के लिए मिलीसेकंड में टाइमआउट |
| `maxConcurrentRequests` | `2` | स्थानीय बैकएंड को भेजे जाने वाले अधिकतम समवर्ती अनुरोध |
| `queueTimeoutMs` | `30000` | समवर्तीता कतार भरी होने पर मिलीसेकंड में प्रतीक्षा टाइमआउट |
| `defaultContextWindow` | `8192` | मॉडल द्वारा घोषित न होने पर फ़ॉलबैक संदर्भ विंडो |
| `maxTokens` | `4096` | वैश्विक डिफ़ॉल्ट अधिकतम आउटपुट टोकन |
| `vision` | `true` | विज़न-सक्षम स्थानीय मॉडलों को छवि संलग्नक अग्रेषित करें |
| `models` | `[]` | स्पष्ट Ollama मॉडल ओवरराइड और मेटाडेटा |
| `backends` | `[]` | `openai:<name>` के रूप में पंजीकृत OpenAI-संगत स्थानीय बैकएंड |
| `route` | `[]` | क्रम में मूल्यांकित स्थानीय रूटिंग नियम (पहला मिलान जीतता है) |

## सुरक्षा सीमाएँ, अनुमतियाँ और सीमाएँ

- **घोषित अनुमतियाँ**: `network:outbound`, `native-code:none`। बाहरी अनुरोध केवल `baseURL` और `backends[].baseURL` पर जाते हैं; प्लगइन कोई स्थानीय फ़ाइल नहीं पढ़ता, कोई स्टोरेज नहीं बनाता और कोई क्रेडेंशियल संग्रहीत नहीं करता।
- **फ़ेल-क्लोज़्ड मॉडल परिवर्तन**: `modelChangeApproval` डिफ़ॉल्ट रूप से `true` है, जो `ollama_pull` और `ollama_remove` के लिए उपयोगकर्ता अनुमोदन मांगता है और अनुमोदक न होने पर सुरक्षित रूप से विफल होता है।
- **फ़ॉलबैक सीमाएँ**: स्वचालित क्लाउड फ़ॉलबैक केवल पहला टोकन आने से पहले लागू होता है; मध्य-स्ट्रीम विफलताएँ सीधे आगे बढ़ती हैं। `IMAGE_OFFLOAD_REQUIRED` चिह्नित त्रुटियाँ क्लाउड पर फ़ॉलबैक होने के बजाय पुनः फेंकी जाती हैं ताकि निजी छवियाँ अनपेक्षित रूप से होस्ट के बाहर न जाएं।
- **गैर-हस्तक्षेपकारी डिफ़ॉल्ट**: `route: []` के साथ कोई ट्रैफ़िक स्थानीय रूप से पुनर्निर्देशित नहीं होता जब तक कि कोई नियम मेल न खाए या आप स्पष्ट रूप से `ollama` या `openai:<name>` न चुनें।

## संगतता

| आयाम | आवश्यकता |
|---|---|
| DeepSeek Harness | `>=0.4.0-rc.1 <0.5.0-0` (सत्यापित `0.1.2-rc.1` से `0.4.0-rc.1`) |
| Node.js | `>=24.9.0 <25 || >=26.13.1` |
| पीयर निर्भरताएँ | `@deepseek-ai/dsh-attachment`, `@deepseek-ai/dsh-commands`, `@deepseek-ai/dsh-llm`, `@deepseek-ai/dsh-subprocess`, `@deepseek-ai/dsh-timeout`, `@deepseek-ai/dsh-tools` |
| जीवनचक्र | ट्रांज़ैक्शनल प्रोफ़ाइल-बंडल इंस्टॉल, प्रोफ़ाइल पुनरारंभ पर सक्रिय होता है, `dispose` समर्थित |

## एक्सटेंशन और उन्नत उपयोग

- **LM Studio, vLLM और llama.cpp**: `openai:<name>` पंजीकृत करने और `route[].provider` में लक्षित करने के लिए `backends` के अंतर्गत कोई भी `/v1` OpenAI-संगत सर्वर जोड़ें।
- **सत्र कॉम्पैक्शन को स्थानीय रूप से ऑफ़लोड करें**: `route: [{ model: "llama3.2", purpose: "compaction" }]` कॉन्फ़िगर करें और लंबे स्थानीय सारांशों के लिए `compactionTimeoutMs` का उपयोग करें।
- **कीवर्ड-ट्रिगर गोपनीयता रूटिंग**: संवेदनशील टर्न को स्थानीय हार्डवेयर पर रखने के लिए `keywords: ["confidential", "offline"]` का मिलान करें।

## सामान्य प्रश्न

### क्या बंद या अनुपलब्ध Ollama डेमन मेरे सत्र को क्रैश कर देगा?

नहीं। पहले डेल्टा से पहले की विफलताएँ `next()` के जरिए स्वतः क्लाउड पर फ़ॉलबैक करती हैं, और `/ollama` बिना त्रुटि फेंके सर्वोत्तम-प्रयास में चलता है। एकमात्र अपवाद `IMAGE_OFFLOAD_REQUIRED` है, जो क्लाउड पर फ़ॉलबैक करने के बजाय पुनः फेंका जाता है; पहले टोकन के बाद की विफलताएँ जैसी हैं वैसी ही आगे बढ़ती हैं।

### अनुरोध कहाँ जाते हैं, और क्या प्लगइन मेरा डेटा संग्रहीत करता है?

अनुरोध केवल आपके कॉन्फ़िगर किए गए `baseURL` और `backends[].baseURL` पर जाते हैं। प्लगइन फ़ाइलें नहीं पढ़ता, स्टोरेज सहेजता नहीं और क्रेडेंशियल संग्रहीत नहीं करता, तथा आउटपुट से userinfo, गुप्त क्वेरी पैरामीटर और नियंत्रण वर्ण हटा देता है।

### क्या यह डिफ़ॉल्ट रूप से चुपचाप मेरे अनुरोधों को स्थानीय रूप से रीरूट कर देगा?

नहीं। `route` डिफ़ॉल्ट रूप से खाली रहता है; अनुरोध स्थानीय मॉडल तक केवल तभी पहुंचते हैं जब कोई स्पष्ट नियम मेल खाता है या आप `ollama` या `openai:<name>` चुनते हैं।

### कौन से गैर-Ollama स्थानीय सर्वर समर्थित हैं?

OpenAI-संगत `/v1` API देने वाला कोई भी स्थानीय या LAN सर्वर (जैसे LM Studio, vLLM, या llama.cpp) `backends` के माध्यम से काम करता है।

## पारिस्थितिकी तंत्र और अंतर-संचालनीयता

- बिना UI स्लॉट या `webServer` रूट वाला होस्ट-ओनली सेवा प्लगइन; टकराव से बचने के लिए सभी टूल `ollama_` उपसर्ग से शुरू होते हैं।
- कीवर्ड-आधारित स्थानीय रूटिंग के साथ डेटा संपादन जोड़ने के लिए [dsh-mask](https://github.com/PerryLink/dsh-mask) के साथ सहजता से काम करता है।
- परिवार के सभी 99 प्लगइन [docs/family.md](docs/family.md) में देखें।

## विकास और लाइसेंस

मुख्य रिपॉजिटरी: [PerryLink/dsh-local-ai](https://github.com/PerryLink/dsh-local-ai) ([Gitee मिरर](https://gitee.com/perrylink/dsh-local-ai))। समस्याएँ [Issues](https://github.com/PerryLink/dsh-local-ai/issues) में रिपोर्ट करें।

```sh
pnpm run check
pnpm run verify:readme-sync
```

लाइसेंस: [Apache-2.0](LICENSE)।

<!-- automd:footer -->
<!-- /automd:footer -->

// ==UserScript==
// @name         A3GS - Impressão Segura com DOM Dinâmico (v2.3 Tailwind)
// @namespace    https://a3gs.com.br/
// @version      2.3
// @description  Gera página pronta para impressão com CSS, fontes e Tailwind — por André (A3GS Tec)
// @author       A3GS / André
// @match        *://aulas.descomplica.com.br/*/aula/*
// @icon         https://www.svgrepo.com/show/354221/print.svg
// @grant        none
// @run-at       document-idle
// ==/UserScript==

/*
  ==========================================================
  🔧 CONFIGURAÇÕES GERAIS (EDITÁVEIS)
  ==========================================================

  - TARGET_PATTERNS: domínios onde o script será executado.
  - SELECTORS_CONTEUDO: seletor principal do conteúdo (ex: article, .post, main).
  - SELECTORS_TITULO: seletor do título principal.
  - TITULO_PADRAO: usado quando o título não é encontrado.
  - SELECTORS_STYLE_MOD: estilos CSS personalizados aplicados à versão de impressão.
  - INLINE_COMPUTED_STYLES: clona estilos computados dos elementos.
  - AUTO_PRINT: abre a nova aba direto no modo de impressão.
  - TAILWIND_URL: endereço do TailwindCSS (CDN).
*/

(() => {
  'use strict';

  // ===========================
  // 🔹 VARIÁVEIS DE CONFIGURAÇÃO
  // ===========================
  const TARGET_PATTERNS = ['aulas.descomplica.com.br'];
  const SELECTORS_CONTEUDO = ['article'];
  const SELECTORS_TITULO = 'h1';
  const TITULO_PADRAO = 'Impressão A3GS Tec';
  const INLINE_COMPUTED_STYLES = true;
  const AUTO_PRINT = false;
  const ACTIVATED_HEADER_FOOTER = true;
  const TAILWIND_URL = 'https://cdn.jsdelivr.net/npm/tailwindcss@3.4.14/dist/tailwind.min.css';

  // 🔸 Estilos customizados — CSS padrão ou SCSS plano
  const SELECTORS_STYLE_MOD = createDynamicStyle({
    className: [{
      'article__body': {
        'display': 'flex !important',
        'align-items': 'center !important',
        'justify-content': 'center !important'
      },
      'article__content': {
        'max-width': '800px !important',
        'width': '100% !important',
        'padding': '20px !important'
      }
    }],
    idName: [],
    tagName: [
      {
        'body': {
          'display': 'flex !important',
          'flex-direction': 'column !important',
          'align-items': 'center !important',
          'justify-content': 'center !important',
          'background-color': 'white !important'
        }
      }
    ]
  });

  // ==========================================================
  // 🔍 Verificação de Domínio
  // ==========================================================
  if (!TARGET_PATTERNS.some(p => location.href.includes(p))) return;

  // ==========================================================
  // 🧩 Observador de mutações (para React/Vue)
  // ==========================================================
  const observer = new MutationObserver(ensureButton);
  observer.observe(document.body, { childList: true, subtree: true });

  /**
   * Garante que o botão "🖨️ A3GS Imprimir" exista e esteja funcional.
   */
  function ensureButton() {
    if (document.getElementById('a3gs-print-btn')) return;

    const el = document.querySelector(SELECTORS_CONTEUDO.join(','));
    if (!el) return;

    // 🔘 Criação do botão Tailwind
    const btn = document.createElement('button');
    btn.id = 'a3gs-print-btn';
    btn.textContent = '🖨️ A3GS Imprimir';
    btn.className = `
      fixed bottom-5 right-5 z-[999999] px-4 py-2 rounded-lg font-semibold
      bg-blue-800 text-white shadow-lg hover:bg-blue-700 transition-all
    `;

    // Evento de clique no botão
    btn.onclick = () => {
      const newWin = window.open('', '_blank');
      if (!newWin) {
        alert('⚠️ Pop-up bloqueado. Permita pop-ups para este site.');
        return;
      }

      const tituloEncontrado = document.querySelector(SELECTORS_TITULO)?.textContent?.trim();
      const tituloFinal = tituloEncontrado || TITULO_PADRAO;

      newWin.document.write(`
        <!DOCTYPE html>
        <html lang="pt-BR">
          <head>
            <meta charset="utf-8">
            <title>${tituloFinal}</title>
            <link rel="stylesheet" href="${TAILWIND_URL}">
          </head>
          <body class="bg-gray-50 flex flex-col items-center justify-center min-h-screen text-gray-900">
            <p class="text-sm text-gray-500">⏳ Gerando página para impressão...</p>
          </body>
        </html>
      `);
      newWin.document.close();

      setTimeout(() => buildPrintableContent(newWin, tituloFinal), 400);
    };

    document.body.appendChild(btn);
  }

  /**
   * Monta o conteúdo da nova aba, copiando estilos, fontes e conteúdo principal.
   */
  async function buildPrintableContent(newWin, tituloFinal) {
    const doc = newWin.document;
    doc.body.innerHTML = '';
    doc.title = tituloFinal;

    // Adiciona o Tailwind e o CSS dinâmico A3GS
    const styleElement = await createDynamicStyle(SELECTORS_STYLE_MOD);
    doc.head.appendChild(styleElement);

    // Copia estilos originais
    document.querySelectorAll('link[rel="stylesheet"]').forEach(link => {
      const l = doc.createElement('link');
      l.rel = 'stylesheet';
      l.href = link.href;
      doc.head.appendChild(l);
    });

    // Cabeçalho elegante com Tailwind
    if (ACTIVATED_HEADER_FOOTER) {
      const header = doc.createElement('header');
      header.className = 'text-center mb-6 mt-6';
      header.innerHTML = `
      <h1 class="text-2xl font-bold text-blue-900 mb-2">${tituloFinal}</h1>
      <p class="text-sm text-gray-500">Gerado por <b>A3GS Tec</b> — ${new Date().toLocaleString()}</p>
      <p class="text-xs text-gray-400 italic">Origem: ${location.href}</p>
    `;
      doc.body.appendChild(header);
    }

    // Clona o conteúdo principal
    SELECTORS_CONTEUDO.forEach(sel => {
      document.querySelectorAll(sel).forEach(el => {
        const cloned = INLINE_COMPUTED_STYLES
          ? cloneWithStyles(el, doc)
          : el.cloneNode(true);
        doc.body.appendChild(cloned);
      });
    });

    await waitForFonts(doc);
    newWin.focus();
    if (AUTO_PRINT) newWin.print();
  }

  /**
   * Clona um elemento HTML preservando seus estilos computados.
   */
  function cloneWithStyles(src, docTarget) {
    const clone = docTarget.createElement(src.tagName.toLowerCase());

    for (const attr of src.attributes)
      clone.setAttribute(attr.name, attr.value);

    const cs = getComputedStyle(src);
    clone.style.cssText = Array.from(cs)
      .map(prop => `${prop}:${cs.getPropertyValue(prop)};`)
      .join('');

    src.childNodes.forEach(child => {
      if (child.nodeType === Node.TEXT_NODE)
        clone.appendChild(docTarget.createTextNode(child.textContent));
      else if (child.nodeType === Node.ELEMENT_NODE)
        clone.appendChild(cloneWithStyles(child, docTarget));
    });

    return clone;
  }

  /**
   * Aguarda o carregamento das fontes antes de imprimir.
   */
  async function waitForFonts(doc, timeout = 3000) {
    try {
      if (doc.fonts?.ready)
        await Promise.race([
          doc.fonts.ready,
          new Promise(res => setTimeout(res, timeout))
        ]);
    } catch {
      // Ignora erros
    }
  }

  /**
   * Gera dinamicamente regras CSS a partir de um objeto de configuração.
   * Aceita SCSS simples (sem nesting) e aplica no documento.
   */
  async function createDynamicStyle(selectors) {
    const styleElement = document.createElement('style');
    styleElement.type = 'text/css';

    const buildCSSRules = (prefix, rulesObj) => {
      let css = '';
      for (const [selector, styles] of Object.entries(rulesObj)) {
        const fullSelector = `${prefix}${selector}`;
        css += `${fullSelector} {\n`;
        for (const [prop, value] of Object.entries(styles)) {
          css += `  ${prop}: ${value};\n`;
        }
        css += '}\n\n';
      }
      return css;
    };

    let cssContent = '';

    if (selectors.className && selectors.className.length)
      selectors.className.forEach(ruleObj => cssContent += buildCSSRules('.', ruleObj));

    if (selectors.idName && selectors.idName.length)
      selectors.idName.forEach(ruleObj => cssContent += buildCSSRules('#', ruleObj));

    if (selectors.tagName && selectors.tagName.length)
      selectors.tagName.forEach(ruleObj => cssContent += buildCSSRules('', ruleObj));

    styleElement.textContent = cssContent.trim();
    return styleElement;
  }

  // Executa a verificação inicial
  ensureButton();
})();

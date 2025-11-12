// ==UserScript==
// @name         A3GS - Gerador de Página para Impressão
// @namespace    https://a3gs.example.org/
// @version      1.0
// @description  Cria uma nova página com fontes e CSS do documento original a partir de um selector (id/class/tag) para imprimir. Script para Tampermonkey. — André
// @author       A3GS / André
// @match        *://*/*
// @icon         data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==
// @grant        none
// @run-at       document-idle
// ==/UserScript==

/*
  INSTRUÇÕES RÁPIDAS (edite aqui conforme necessidade):
  - TARGET_PATTERNS: lista de padrões (substrings) da URL onde o botão deve aparecer.
    Ex: ['example.com', 'minha-intranet.local']  -> botão aparece só em páginas que contenham essas substrings.
    Se quiser que apareça em TODO site, deixe array vazio [] (atenção: aparecerá sempre).
  - DEFAULT_SELECTORS: se quiser pular o prompt e usar seletores fixos, coloque aqui em formato de array.
    Ex: ['#conteudo-principal', '.post .article', 'article']
  - INLINE_COMPUTED_STYLES_DEFAULT: true => copia estilos computados inline (mais fiel, mais pesado).
  - AUTO_PRINT_DEFAULT: true => já chama print() automaticamente ao criar a página.
*/

(() => {
  'use strict';

  // ----------------- CONFIGURAÇÕES -----------------
  const TARGET_PATTERNS = ['example.com']; // <= coloque os domínios/padrões desejados; [] = todos
  const DEFAULT_SELECTORS = []; // <= ou ['#id', '.classe', 'main'] para pré-definir
  const INLINE_COMPUTED_STYLES_DEFAULT = true;
  const AUTO_PRINT_DEFAULT = false;
  // --------------------------------------------------

  // --- util: checa se o script deve rodar nesta URL ---
  function isTargetUrl() {
    if (!TARGET_PATTERNS || TARGET_PATTERNS.length === 0) return true;
    const href = location.href;
    return TARGET_PATTERNS.some(pat => href.includes(pat));
  }

  if (!isTargetUrl()) return; // não injeta em urls fora da lista

  // --- cria botão e menu ---
  const container = document.createElement('div');
  container.id = 'a3gs-print-helper';
  container.style.position = 'fixed';
  container.style.right = '16px';
  container.style.bottom = '20px';
  container.style.zIndex = 2147483647;
  container.style.fontFamily = 'Arial, Helvetica, sans-serif';

  // botão principal
  const btn = document.createElement('button');
  btn.id = 'a3gs-print-btn';
  btn.textContent = 'A3GS → Imprimir';
  btn.title = 'Criar página para impressão';
  btn.style.padding = '10px 14px';
  btn.style.borderRadius = '10px';
  btn.style.border = 'none';
  btn.style.boxShadow = '0 4px 10px rgba(0,0,0,0.16)';
  btn.style.cursor = 'pointer';
  btn.style.background = '#024'; // discreto
  btn.style.color = 'white';
  btn.style.fontSize = '13px';

  // menu pequeno (toggle)
  const menu = document.createElement('div');
  menu.id = 'a3gs-print-menu';
  menu.style.display = 'none';
  menu.style.marginTop = '8px';
  menu.style.background = 'white';
  menu.style.color = '#111';
  menu.style.padding = '8px';
  menu.style.borderRadius = '8px';
  menu.style.boxShadow = '0 6px 20px rgba(0,0,0,0.12)';
  menu.style.minWidth = '210px';
  menu.style.fontSize = '13px';

  const checkboxInline = document.createElement('input');
  checkboxInline.type = 'checkbox';
  checkboxInline.id = 'a3gs-inline-css';
  checkboxInline.checked = INLINE_COMPUTED_STYLES_DEFAULT;
  const labelInline = document.createElement('label');
  labelInline.htmlFor = 'a3gs-inline-css';
  labelInline.textContent = ' Copiar estilos computados (mais fiel)';
  labelInline.style.marginLeft = '6px';

  const checkboxAuto = document.createElement('input');
  checkboxAuto.type = 'checkbox';
  checkboxAuto.id = 'a3gs-auto-print';
  checkboxAuto.checked = AUTO_PRINT_DEFAULT;
  const labelAuto = document.createElement('label');
  labelAuto.htmlFor = 'a3gs-auto-print';
  labelAuto.textContent = ' Imprimir automaticamente';
  labelAuto.style.marginLeft = '6px';

  const hideBtn = document.createElement('button');
  hideBtn.textContent = 'Ocultar botão';
  hideBtn.style.marginTop = '8px';
  hideBtn.style.padding = '6px 8px';
  hideBtn.style.borderRadius = '6px';
  hideBtn.style.border = '1px solid #ccc';
  hideBtn.style.background = '#fff';
  hideBtn.style.cursor = 'pointer';
  hideBtn.style.fontSize = '13px';

  menu.appendChild(checkboxInline);
  menu.appendChild(labelInline);
  menu.appendChild(document.createElement('br'));
  menu.appendChild(checkboxAuto);
  menu.appendChild(labelAuto);
  menu.appendChild(document.createElement('br'));
  menu.appendChild(hideBtn);

  container.appendChild(btn);
  container.appendChild(menu);
  document.documentElement.appendChild(container);

  // exibir/ocultar menu ao clicar no botão secundário (botão)
  btn.addEventListener('contextmenu', e => {
    e.preventDefault();
    menu.style.display = menu.style.display === 'none' ? 'block' : 'none';
  });

  // ocultar botão permanentemente na sessão
  hideBtn.addEventListener('click', () => {
    container.style.display = 'none';
    alert('Botão ocultado — recarregue a página para voltar a exibi-lo.');
  });

  // clique normal: cria página/preview/impressão
  btn.addEventListener('click', async () => {
    // define selectors: usa DEFAULT_SELECTORS se houver, senão prompt
    let selectors = DEFAULT_SELECTORS.slice();
    if (selectors.length === 0) {
      const input = prompt('Informe seletor(s) CSS (ex: #id, .classe, article). Separe múltiplos por vírgula:', '');
      if (!input) return;
      selectors = input.split(',').map(s => s.trim()).filter(Boolean);
    }

    if (selectors.length === 0) {
      alert('Nenhum seletor informado.');
      return;
    }

    const inlineStyles = document.getElementById('a3gs-inline-css').checked;
    const autoPrint = document.getElementById('a3gs-auto-print').checked;

    try {
      await createPrintableWindow(selectors, { inlineStyles, autoPrint });
    } catch (err) {
      console.error('A3GS print helper error:', err);
      alert('Erro ao gerar página para impressão. Veja console para detalhes.');
    }
  });

  // ----------------- Funções principais -----------------

  /**
   * Cria uma nova janela contendo:
   *  - <base> para preservar resolução de URLs relativas
   *  - <meta> de charset e viewport
   *  - todos os <link rel="stylesheet"> e <style> copiados
   *  - o(s) elemento(s) selecionados (com clone e possivelmente estilos inline)
   * Em seguida foca e, se solicitado, chama print().
   */
  async function createPrintableWindow(selectors, opts = { inlineStyles: true, autoPrint: false }) {
    const newWin = window.open('', '_blank', 'noopener');
    if (!newWin) throw new Error('Pop-up bloqueado ou não foi possível abrir nova janela.');

    // prepara o head (meta, base)
    const doc = newWin.document;
    doc.open();
    doc.write('<!doctype html><html><head></head><body></body></html>');
    doc.close();

    // meta charset + viewport
    const head = doc.head;
    const metaCharset = doc.createElement('meta');
    metaCharset.setAttribute('charset', document.characterSet || 'utf-8');
    head.appendChild(metaCharset);

    // copia meta viewport se existir
    const origViewport = document.querySelector('meta[name="viewport"]');
    if (origViewport) {
      const mv = doc.createElement('meta');
      mv.name = 'viewport';
      mv.content = origViewport.content;
      head.appendChild(mv);
    }

    // base para URLs relativas funcionarem
    const base = doc.createElement('base');
    base.href = location.origin + location.pathname;
    head.appendChild(base);

    // copia todos os estilos externos (link rel=stylesheet) e style internos
    // OBS: mantemos a ordem original (importante para especificidade).
    const links = Array.from(document.querySelectorAll('link[rel="stylesheet"]'));
    for (const l of links) {
      try {
        const cloneLink = doc.createElement('link');
        // copiar atributos úteis
        for (const attr of ['rel', 'href', 'media', 'type']) {
          if (l.getAttribute(attr)) cloneLink.setAttribute(attr, l.getAttribute(attr));
        }
        head.appendChild(cloneLink);
      } catch (e) {
        // se algo falhar, ignoramos e continuamos
        console.warn('Erro copiando <link>', e);
      }
    }

    // Copiar <style> inline
    const styleTags = Array.from(document.querySelectorAll('style'));
    for (const s of styleTags) {
      const newStyle = doc.createElement('style');
      newStyle.textContent = s.textContent;
      head.appendChild(newStyle);
    }

    // Adicional: tentar copiar <link rel="preload" as="style"> que algumas páginas usam
    const preloads = Array.from(document.querySelectorAll('link[rel="preload"][as="style"]'));
    for (const p of preloads) {
      const link = doc.createElement('link');
      link.rel = 'preload';
      link.as = 'style';
      if (p.href) link.href = p.href;
      head.appendChild(link);
    }

    // Corpo: monta um container limpo
    const body = doc.body;
    body.style.margin = '12mm'; // margem de impressão agradável

    // inserimos um cabeçalho simples
    const header = doc.createElement('div');
    header.innerHTML = `<div style="font-family:system-ui,Segoe UI,Roboto,Helvetica,Arial; margin-bottom:8px;">
                          <strong>Impressão gerada por A3GS</strong>
                        </div>`;
    body.appendChild(header);

    // Para cada seletor, pega elementos e clona com / sem estilos inline
    const addedAny = [];
    for (const sel of selectors) {
      const elements = Array.from(document.querySelectorAll(sel));
      if (!elements || elements.length === 0) {
        console.warn(`Seletor '${sel}' não encontrou elementos.`);
        continue;
      }
      for (const el of elements) {
        // clonagem profunda mas sem estilos inline ainda
        if (opts.inlineStyles) {
          const cloned = cloneWithComputedStyles(el, doc);
          body.appendChild(cloned);
        } else {
          const cloned = el.cloneNode(true);
          body.appendChild(cloned);
        }
        addedAny.push(el);
      }
    }

    if (addedAny.length === 0) {
      // nada adicionado: mostra aviso e fecha a janela criada
      newWin.close();
      throw new Error('Nenhum elemento encontrado com os seletores informados.');
    }

    // finalização: recarregar recursos e esperar um pouco para garantir que fontes externos carreguem
    await waitForFontsAndResources(doc);

    // foco e imprimir se desejado
    newWin.focus();
    if (opts.autoPrint) {
      // slight delay para garantir render
      setTimeout(() => {
        newWin.print();
      }, 500);
    }

    return true;
  }

  /**
   * Espera que a nova janela carregue fontes e recursos básicos.
   * Tenta aguardar Promise de document.fonts (se disponível).
   */
  function waitForFontsAndResources(doc, timeout = 3000) {
    return new Promise((resolve) => {
      let done = false;
      function finish() {
        if (done) return;
        done = true;
        resolve();
      }

      // se document.fonts disponível, aguardar ready
      try {
        if (doc.fonts && doc.fonts.ready) {
          Promise.race([doc.fonts.ready, new Promise(res => setTimeout(res, timeout))]).then(finish).catch(finish);
        } else {
          // fallback: aguardar um pequeno timeout
          setTimeout(finish, 700);
        }
      } catch (e) {
        setTimeout(finish, 700);
      }
    });
  }

  /**
   * Clona um elemento e copia os estilos computados (getComputedStyle) para style inline.
   * Faz uma recursão manual para evitar perda de eventos e transformar em árvore só de elemento.
   * Retorna um Node pertencente ao documento target (docTarget).
   */
  function cloneWithComputedStyles(sourceEl, docTarget) {
    // cria um clone "vazio" do node (sem filhos)
    const clone = docTarget.createElement(sourceEl.tagName.toLowerCase());

    // copia atributos essenciais (id, class, src, href, alt, title e outros)
    for (const attr of sourceEl.attributes || []) {
      try {
        clone.setAttribute(attr.name, attr.value);
      } catch (e) {
        // ignora atributos inválidos
      }
    }

    // aplica styles computados
    applyComputedStylesInline(sourceEl, clone);

    // se for imagem, tentar clonar srcset etc via elementos <img>
    if (sourceEl.tagName.toLowerCase() === 'img') {
      try {
        clone.src = sourceEl.src;
        if (sourceEl.srcset) clone.srcset = sourceEl.srcset;
        if (sourceEl.alt) clone.alt = sourceEl.alt;
      } catch (e) { /* ignore */ }
    }

    // se elemento possui texto direto, copiar
    if (sourceEl.childNodes && sourceEl.childNodes.length > 0) {
      for (const child of Array.from(sourceEl.childNodes)) {
        if (child.nodeType === Node.TEXT_NODE) {
          clone.appendChild(docTarget.createTextNode(child.textContent));
        } else if (child.nodeType === Node.ELEMENT_NODE) {
          // recursão
          clone.appendChild(cloneWithComputedStyles(child, docTarget));
        } else {
          // ignorar comentários, etc
        }
      }
    }

    return clone;
  }

  /**
   * Aplica estilos computados do elemento fonte no elemento alvo (inline cssText).
   * Usamos getComputedStyle e copiamos todo cssText quando disponível.
   */
  function applyComputedStylesInline(source, target) {
    try {
      const cs = window.getComputedStyle(source);
      // construir cssText manualmente para máxima compatibilidade
      let cssText = '';
      for (let i = 0; i < cs.length; i++) {
        const prop = cs[i];
        // filtragem mínima: algumas propriedades são grandes; mas melhor copiar tudo
        const val = cs.getPropertyValue(prop);
        cssText += `${prop}: ${val}; `;
      }
      target.style.cssText = cssText;
    } catch (e) {
      // fallback simples: copiar algumas propriedades comuns
      try {
        target.style.font = window.getComputedStyle(source).font || '';
        target.style.color = window.getComputedStyle(source).color || '';
      } catch (err) { /* ignore */ }
    }
  }

})();

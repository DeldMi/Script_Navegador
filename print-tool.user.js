// ==UserScript==
// @name         A3GS Print Tool
// @namespace    https://a3gstec.com/
// @version      1.0
// @description  Adiciona botão personalizável para imprimir ou salvar seções específicas de uma página, carregando configurações externas em JSON.
// @author       André Felipe
// @match        *://*/*
// @grant        GM_xmlhttpRequest
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_addStyle
// @connect      raw.githubusercontent.com
// ==/UserScript==

(function () {
  'use strict';

  // ======================================================
  // ⚙️ CONFIGURAÇÃO GERAL
  // ======================================================

  // URL do arquivo JSON hospedado (exemplo: GitHub Raw)
  // const CONFIG_URL = "https://raw.githubusercontent.com/a3gstec/print-config/main/config.json";
    const CONFIG_URL = "https://raw.githubusercontent.com/DeldMi/DeldMi/refs/heads/Front-End/config/tool-config.json";


  // Variável global para armazenar a configuração atual
  let config = null;

  // ======================================================
  // 🧩 FUNÇÃO: Carregar Configuração Externa
  // ======================================================
  function loadConfig() {
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: "GET",
        url: CONFIG_URL,
        onload: (response) => {
          try {
            const data = JSON.parse(response.responseText);
            GM_setValue("a3gsConfig", data); // Salva localmente
            resolve(data);
          } catch (err) {
            console.error("❌ Erro ao processar JSON remoto:", err);
            reject(err);
          }
        },
        onerror: (err) => {
          console.warn("⚠️ Erro ao carregar JSON remoto, usando localStorage...");
          const localConfig = GM_getValue("a3gsConfig", null);
          if (localConfig) resolve(localConfig);
          else reject("Sem configuração disponível.");
        },
      });
    });
  }

  // ======================================================
  // 🧱 FUNÇÃO: Criar Botão Flutuante
  // ======================================================
  function createPrintButton() {
    const btn = document.createElement("button");
    btn.innerText = config.button.text;
    btn.id = "a3gs-print-btn";

    // Estilo base do botão
    GM_addStyle(`
      #a3gs-print-btn {
        position: fixed;
        ${config.button.position.includes("bottom") ? "bottom: 20px;" : "top: 20px;"}
        ${config.button.position.includes("right") ? "right: 20px;" : "left: 20px;"}
        background: ${config.button.background};
        color: ${config.button.color};
        padding: ${config.button.padding};
        font-size: ${config.button.fontSize};
        border: none;
        border-radius: ${config.button.borderRadius};
        cursor: pointer;
        z-index: 9999;
        transition: 0.3s;
      }
      #a3gs-print-btn:hover {
        background: ${config.button.hoverColor};
      }
    `);

    // Ação do botão — gerar página de impressão
    btn.addEventListener("click", handlePrint);

    document.body.appendChild(btn);
  }

  // ======================================================
  // 🖨️ FUNÇÃO: Preparar Página para Impressão
  // ======================================================
  function handlePrint() {
    const selector = config.printOptions.targetSelector;
    const elements = document.querySelectorAll(selector);

    if (!elements.length) {
      alert("Nenhum elemento encontrado para imprimir!");
      return;
    }

    // Cria uma nova janela
    const printWindow = window.open("", "_blank");
    printWindow.document.write("<html><head><title>Impressão A3GS</title>");

    // Inclui estilos e fontes, se habilitado
    if (config.printOptions.includeStyles) {
      document.querySelectorAll("link[rel='stylesheet']").forEach(link => {
        printWindow.document.write(`<link rel="stylesheet" href="${link.href}">`);
      });
    }

    if (config.printOptions.includeFonts) {
      document.querySelectorAll("style, link[rel='preload']").forEach(font => {
        printWindow.document.write(font.outerHTML);
      });
    }

    printWindow.document.write("</head><body>");

    // Adiciona cabeçalho customizado (se ativado)
    if (config.printOptions.includeHeader) {
      printWindow.document.write(`
        <header style="
          text-align: ${config.header.alignment};
          font-family: ${config.header.fontFamily};
          font-size: ${config.header.fontSize};
          color: ${config.header.color};
          margin-bottom: 20px;
        ">${config.header.text}</header>
      `);
    }

    // Copia o conteúdo dos elementos selecionados
    elements.forEach(el => {
      printWindow.document.write(el.outerHTML);
    });

    printWindow.document.write("</body></html>");
    printWindow.document.close();

    // Abre diálogo de impressão
    if (config.printOptions.allowSave) {
      printWindow.print();
    }
  }

  // ======================================================
  // 🚀 INICIALIZAÇÃO DO SCRIPT
  // ======================================================
  async function init() {
    try {
      config = await loadConfig();

      // Verifica se o site atual está na lista de ativação
      const siteAtivo = config.activeSites.some(site => window.location.href.startsWith(site));

      if (siteAtivo) {
        console.log("✅ A3GS Print Tool ativado neste site.");
        createPrintButton();
      } else {
        console.log("🔕 A3GS Print Tool desativado neste site.");
      }
    } catch (err) {
      console.error("❌ Falha ao inicializar A3GS Print Tool:", err);
    }
  }

  // Executa o script
  init();

})();
